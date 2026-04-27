import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

export type FlappyGamePhase = 'idle' | 'running' | 'gameover'

type Pipe = {
  x: number
  gapY: number
  passed: boolean
}

type GameSnapshot = {
  score: number
  elapsedSeconds: number
}

type Options = {
  canvasRef: React.RefObject<HTMLCanvasElement | null>
  onGameOver?: (snapshot: GameSnapshot) => void
}

const PIPE_WIDTH = 60
const PIPE_GAP = 170
const PIPE_INTERVAL_SECONDS = 2.8
const BIRD_RADIUS = 14
const GRAVITY = 420
const FLAP_VELOCITY = -350
const PIPE_SPEED = 105

export function useFlappyGame({ canvasRef, onGameOver }: Options) {
  const [phase, setPhase] = useState<FlappyGamePhase>('idle')
  const [score, setScore] = useState(0)
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  const stateRef = useRef({
    birdY: 260,
    birdVelocity: 0,
    pipes: [] as Pipe[],
    spawnTimer: 0,
    score: 0,
    startedAt: 0,
    lastFrameAt: 0,
  })
  const rafRef = useRef<number | null>(null)

  const resetInternals = useCallback(() => {
    stateRef.current = {
      birdY: 260,
      birdVelocity: 0,
      pipes: [],
      spawnTimer: 0,
      score: 0,
      startedAt: 0,
      lastFrameAt: 0,
    }
    setScore(0)
    setElapsedSeconds(0)
  }, [])

  const drawScene = useCallback((ctx: CanvasRenderingContext2D) => {
    const canvas = ctx.canvas
    const width = canvas.width
    const height = canvas.height

    ctx.clearRect(0, 0, width, height)

    const backgroundGradient = ctx.createLinearGradient(0, 0, 0, height)
    backgroundGradient.addColorStop(0, '#e8fbff')
    backgroundGradient.addColorStop(1, '#d6f5df')
    ctx.fillStyle = backgroundGradient
    ctx.fillRect(0, 0, width, height)

    ctx.fillStyle = '#76c76b'
    ctx.fillRect(0, height - 42, width, 42)

    ctx.fillStyle = '#1f9d61'
    for (const pipe of stateRef.current.pipes) {
      const topHeight = Math.max(0, pipe.gapY - PIPE_GAP / 2)
      const bottomY = pipe.gapY + PIPE_GAP / 2
      const bottomHeight = Math.max(0, height - bottomY - 42)

      ctx.fillRect(pipe.x, 0, PIPE_WIDTH, topHeight)
      ctx.fillRect(pipe.x, bottomY, PIPE_WIDTH, bottomHeight)
    }

    const birdX = width * 0.28
    const birdY = stateRef.current.birdY

    ctx.beginPath()
    ctx.fillStyle = '#ffd447'
    ctx.arc(birdX, birdY, BIRD_RADIUS, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.fillStyle = '#ff8f1f'
    ctx.arc(birdX + 7, birdY + 2, 6, 0, Math.PI * 2)
    ctx.fill()

    ctx.beginPath()
    ctx.fillStyle = '#2d2d2d'
    ctx.arc(birdX + 4, birdY - 5, 2.5, 0, Math.PI * 2)
    ctx.fill()
  }, [])

  const finishGame = useCallback(() => {
    setPhase('gameover')
    const elapsed = stateRef.current.startedAt
      ? Math.max(0, (performance.now() - stateRef.current.startedAt) / 1000)
      : 0
    setElapsedSeconds(elapsed)
    onGameOver?.({ score: stateRef.current.score, elapsedSeconds: elapsed })
  }, [onGameOver])

  useEffect(() => {
    if (phase !== 'running') return

    const canvas = canvasRef.current
    if (!canvas) return

    const context = canvas.getContext('2d')
    if (!context) return

    const loop = (now: number) => {
      const previous = stateRef.current.lastFrameAt || now
      const dt = Math.min((now - previous) / 1000, 0.033)
      stateRef.current.lastFrameAt = now

      const width = canvas.clientWidth || 390
      const height = canvas.clientHeight || 620
      const pixelRatio = window.devicePixelRatio || 1
      const targetWidth = Math.floor(width * pixelRatio)
      const targetHeight = Math.floor(height * pixelRatio)

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth
        canvas.height = targetHeight
      }

      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)

      stateRef.current.spawnTimer += dt
      if (stateRef.current.spawnTimer >= PIPE_INTERVAL_SECONDS) {
        stateRef.current.spawnTimer = 0
        const gapY = 120 + Math.random() * (height - 320)
        stateRef.current.pipes.push({
          x: width + 40,
          gapY,
          passed: false,
        })
      }

      stateRef.current.birdVelocity += GRAVITY * dt
      stateRef.current.birdY += stateRef.current.birdVelocity * dt

      stateRef.current.pipes = stateRef.current.pipes
        .map((pipe) => ({
          ...pipe,
          x: pipe.x - PIPE_SPEED * dt,
        }))
        .filter((pipe) => pipe.x + PIPE_WIDTH > -20)

      const birdX = width * 0.28
      let isCollision = false

      if (stateRef.current.birdY < BIRD_RADIUS || stateRef.current.birdY > height - 42 - BIRD_RADIUS) {
        isCollision = true
      }

      for (const pipe of stateRef.current.pipes) {
        const overlapsX = birdX + BIRD_RADIUS > pipe.x && birdX - BIRD_RADIUS < pipe.x + PIPE_WIDTH
        const inGap =
          stateRef.current.birdY - BIRD_RADIUS > pipe.gapY - PIPE_GAP / 2 &&
          stateRef.current.birdY + BIRD_RADIUS < pipe.gapY + PIPE_GAP / 2

        if (overlapsX && !inGap) {
          isCollision = true
        }

        if (!pipe.passed && pipe.x + PIPE_WIDTH < birdX - BIRD_RADIUS) {
          pipe.passed = true
          stateRef.current.score += 1
          setScore(stateRef.current.score)
        }
      }

      setElapsedSeconds((now - stateRef.current.startedAt) / 1000)
      drawScene(context)

      if (isCollision) {
        finishGame()
        return
      }

      rafRef.current = window.requestAnimationFrame(loop)
    }

    rafRef.current = window.requestAnimationFrame(loop)

    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current)
      }
    }
  }, [canvasRef, drawScene, finishGame, phase])

  const start = useCallback(() => {
    resetInternals()
    stateRef.current.startedAt = performance.now()
    setPhase('running')
  }, [resetInternals])

  const reset = useCallback(() => {
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    resetInternals()
    setPhase('idle')
  }, [resetInternals])

  const flap = useCallback(() => {
    if (phase !== 'running') return
    stateRef.current.birdVelocity = FLAP_VELOCITY
  }, [phase])

  const snapshot = useMemo(
    () => ({
      phase,
      score,
      elapsedSeconds,
    }),
    [elapsedSeconds, phase, score],
  )

  return {
    ...snapshot,
    start,
    reset,
    flap,
  }
}
