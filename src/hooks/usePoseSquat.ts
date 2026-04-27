import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { midpoint } from '../lib/poseMath'

export type RepMetric = {
  depth: number
  tempo: number
  symmetry: number
  backLean: number
  confidence: 'low' | 'high'
}

type PosePoint = {
  x: number
  y: number
  z?: number
  visibility?: number
}

type UsePoseSquatOptions = {
  videoRef: React.RefObject<HTMLVideoElement | null>
  overlayRef: React.RefObject<HTMLCanvasElement | null>
  collectMetrics: boolean
  onRep?: (rep: RepMetric) => void
}

const REQUIRED_INDICES = [11, 12]
const POSE_CONNECTIONS: [number, number][] = [
  [11, 12],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
]

const MODEL_ASSET_PATH =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'
const SHOULDER_DOWN_DELTA = 0.08
const SHOULDER_UP_DELTA = 0.04

export function usePoseSquat({
  videoRef,
  overlayRef,
  collectMetrics,
  onRep,
}: UsePoseSquatOptions) {
  const [permissionState, setPermissionState] = useState<'idle' | 'granted' | 'denied'>('idle')
  const [setupReady, setSetupReady] = useState(false)
  const [setupMessage, setSetupMessage] = useState('Allow camera access to begin setup.')
  const [modelReady, setModelReady] = useState(false)
  const [callout, setCallout] = useState<string | null>(null)
  const [speechEnabled, setSpeechEnabled] = useState(false)
  const [repCount, setRepCount] = useState(0)
  const [repMetrics, setRepMetrics] = useState<RepMetric[]>([])
  const [latestShoulderY, setLatestShoulderY] = useState<number | null>(null)
  const [squatPhase, setSquatPhase] = useState<'up' | 'down' | 'waiting'>('waiting')
  const [trackingState, setTrackingState] = useState('Waiting for shoulder tracking...')

  const streamRef = useRef<MediaStream | null>(null)
  const landmarkerRef = useRef<PoseLandmarker | null>(null)
  const rafRef = useRef<number | null>(null)
  const setupVisibleFramesRef = useRef(0)
  const cooldownRef = useRef(0)
  const calloutTimeoutRef = useRef<number | null>(null)
  const baselineShoulderYRef = useRef<number | null>(null)

  const repStateRef = useRef({
    phase: 'up' as 'up' | 'down',
    downStartMs: 0,
    minKneeAngle: 180,
    symmetrySum: 0,
    backLeanSum: 0,
    sampleCount: 0,
    lowConfidence: false,
  })

  const speak = useCallback(
    (message: string) => {
      if (!speechEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return
      }
      const utterance = new SpeechSynthesisUtterance(message)
      utterance.rate = 1
      utterance.pitch = 1
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(utterance)
    },
    [speechEnabled],
  )

  const showCallout = useCallback(
    (message: string) => {
      setCallout(message)
      speak(message)
      if (calloutTimeoutRef.current) {
        window.clearTimeout(calloutTimeoutRef.current)
      }
      calloutTimeoutRef.current = window.setTimeout(() => setCallout(null), 1700)
    },
    [speak],
  )

  const drawPoseOverlay = useCallback(
    (landmarks: PosePoint[] | null) => {
      const canvas = overlayRef.current
      const video = videoRef.current
      if (!canvas || !video) return

      const width = video.videoWidth || 640
      const height = video.videoHeight || 480
      if (!width || !height) return

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.clearRect(0, 0, width, height)
      if (!landmarks) return

      ctx.save()
      ctx.translate(width, 0)
      ctx.scale(-1, 1)

      ctx.lineWidth = 3
      ctx.strokeStyle = 'rgba(90, 221, 149, 0.85)'
      ctx.fillStyle = 'rgba(28, 124, 66, 0.95)'

      for (const [start, end] of POSE_CONNECTIONS) {
        const a = landmarks[start]
        const b = landmarks[end]
        if (!a || !b) continue

        ctx.beginPath()
        ctx.moveTo(a.x * width, a.y * height)
        ctx.lineTo(b.x * width, b.y * height)
        ctx.stroke()
      }

      for (const idx of REQUIRED_INDICES) {
        const point = landmarks[idx]
        if (!point) continue
        ctx.beginPath()
        ctx.arc(point.x * width, point.y * height, 5, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.fillStyle = 'rgba(120, 244, 186, 0.75)'
      for (let index = 0; index < landmarks.length; index += 1) {
        const point = landmarks[index]
        if (!point) continue
        ctx.beginPath()
        ctx.arc(point.x * width, point.y * height, 2.2, 0, Math.PI * 2)
        ctx.fill()
      }

      ctx.restore()
    },
    [overlayRef, videoRef],
  )

  const evaluateCallout = useCallback(
    (completedRep: RepMetric, allReps: RepMetric[]) => {
      const now = performance.now()
      if (now - cooldownRef.current < 2000) {
        return
      }

      const recent3 = allReps.slice(-3)
      const recent2 = allReps.slice(-2)

      const shallowStreak = recent3.length === 3 && recent3.every((rep) => rep.depth > 110)
      const fastStreak = recent2.length === 2 && recent2.every((rep) => rep.tempo < 0.8)
      const leanStreak = recent2.length === 2 && recent2.every((rep) => rep.backLean > 20)

      if (shallowStreak) {
        cooldownRef.current = now
        showCallout('Go deeper!')
        return
      }

      if (fastStreak) {
        cooldownRef.current = now
        showCallout('Slow it down')
        return
      }

      if (leanStreak) {
        cooldownRef.current = now
        showCallout('Stand tall')
        return
      }

      if (completedRep.depth <= 95 && completedRep.symmetry < 10) {
        cooldownRef.current = now
        showCallout('Nice depth!')
      }
    },
    [showCallout],
  )

  const processPose = useCallback(
    (landmarks: PosePoint[], nowMs: number) => {
      const allVisible = REQUIRED_INDICES.every((index) => {
        const point = landmarks[index]
        return (
          point &&
          (point.visibility ?? 1) > 0.3 &&
          point.x > 0.02 &&
          point.x < 0.98 &&
          point.y > 0.02 &&
          point.y < 0.98
        )
      })

      if (allVisible) {
        setupVisibleFramesRef.current += 1
        setSetupMessage('Tracking looks good. Keep your shoulders visible.')
        setTrackingState('Tracking shoulders')
      } else {
        setupVisibleFramesRef.current = 0
        setSetupMessage('Step back so we can see both shoulders clearly.')
        setTrackingState('Need both shoulders visible')
      }

      setSetupReady(setupVisibleFramesRef.current >= 20)
      if (!collectMetrics || !allVisible) return

      const leftShoulder = landmarks[11]
      const rightShoulder = landmarks[12]

      if (!leftShoulder || !rightShoulder) {
        return
      }

      const shoulderMid = midpoint(leftShoulder, rightShoulder)
      const shoulderY = shoulderMid.y
      setLatestShoulderY(shoulderY)

      if (baselineShoulderYRef.current === null) {
        baselineShoulderYRef.current = shoulderY
      }

      const baselineShoulderY = baselineShoulderYRef.current ?? shoulderY
      const shoulderDelta = shoulderY - baselineShoulderY
      const confidenceLow = [leftShoulder, rightShoulder].some((point) => (point.visibility ?? 1) < 0.5)

      const repState = repStateRef.current
      if (repState.phase === 'up' && shoulderDelta > SHOULDER_DOWN_DELTA) {
        repState.phase = 'down'
        repState.downStartMs = nowMs
        repState.minKneeAngle = shoulderY
        repState.symmetrySum = shoulderDelta
        repState.backLeanSum = shoulderDelta
        repState.sampleCount = 1
        repState.lowConfidence = confidenceLow
        setSquatPhase('down')
        return
      }

      if (repState.phase === 'down') {
        repState.minKneeAngle = Math.max(repState.minKneeAngle, shoulderY)
        repState.symmetrySum += shoulderDelta
        repState.backLeanSum += shoulderDelta
        repState.sampleCount += 1
        repState.lowConfidence = repState.lowConfidence || confidenceLow

        if (shoulderDelta < SHOULDER_UP_DELTA) {
          repState.phase = 'up'
          const tempo = Math.max(0.15, (nowMs - repState.downStartMs) / 1000)
          const metric: RepMetric = {
            depth: repState.minKneeAngle,
            tempo,
            symmetry: Math.abs(repState.symmetrySum / repState.sampleCount),
            backLean: Math.abs(repState.backLeanSum / repState.sampleCount) * 100,
            confidence: repState.lowConfidence ? 'low' : 'high',
          }

          setRepCount((current) => current + 1)
          setRepMetrics((current) => {
            const next = [...current, metric]
            evaluateCallout(metric, next)
            return next
          })
          onRep?.(metric)
          setSquatPhase('up')
          baselineShoulderYRef.current = shoulderY
        }
        return
      }

      setSquatPhase('waiting')
    },
    [collectMetrics, evaluateCallout, onRep],
  )

  const requestCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 1280 },
        },
        audio: false,
      })

      const video = videoRef.current
      if (!video) return false

      video.srcObject = stream
      await video.play()
      streamRef.current = stream
      setPermissionState('granted')
      setSetupMessage('Loading pose model...')
      return true
    } catch {
      setPermissionState('denied')
      setSetupMessage('Camera access is required to play SquatBird.')
      return false
    }
  }, [videoRef])

  useEffect(() => {
    if (permissionState !== 'granted') return

    let isActive = true

    const startPoseLoop = async () => {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm',
      )

      if (!isActive) return

      const landmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_ASSET_PATH,
        },
        runningMode: 'VIDEO',
        numPoses: 1,
      })

      if (!isActive) {
        landmarker.close()
        return
      }

      landmarkerRef.current = landmarker
      setModelReady(true)
      setSetupMessage('Step back so we can see both shoulders clearly.')
      setTrackingState('Pose model loaded')

      const run = () => {
        const video = videoRef.current
        if (!video || !landmarkerRef.current) {
          rafRef.current = window.requestAnimationFrame(run)
          return
        }

        if (video.readyState >= 2) {
          const now = performance.now()
          const result = landmarkerRef.current.detectForVideo(video, now)
          const landmarks = result.landmarks?.[0] as PosePoint[] | undefined

          drawPoseOverlay(landmarks ?? null)
          if (landmarks) {
            processPose(landmarks, now)
          }
        }

        rafRef.current = window.requestAnimationFrame(run)
      }

      rafRef.current = window.requestAnimationFrame(run)
    }

    startPoseLoop()

    return () => {
      isActive = false
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current)
      }
      landmarkerRef.current?.close()
      landmarkerRef.current = null
    }
  }, [drawPoseOverlay, permissionState, processPose, videoRef])

  useEffect(() => {
    return () => {
      if (calloutTimeoutRef.current) {
        window.clearTimeout(calloutTimeoutRef.current)
      }
      streamRef.current?.getTracks().forEach((track) => {
        track.stop()
      })
    }
  }, [])

  const resetSession = useCallback(() => {
    repStateRef.current = {
      phase: 'up',
      downStartMs: 0,
      minKneeAngle: 180,
      symmetrySum: 0,
      backLeanSum: 0,
      sampleCount: 0,
      lowConfidence: false,
    }
    cooldownRef.current = 0
    setRepCount(0)
    setRepMetrics([])
    setCallout(null)
  }, [])

  return useMemo(
    () => ({
      permissionState,
      setupReady,
      setupMessage,
      modelReady,
      latestShoulderY,
      squatPhase,
      trackingState,
      callout,
      speechEnabled,
      setSpeechEnabled,
      repCount,
      repMetrics,
      requestCamera,
      resetSession,
    }),
    [
      callout,
      modelReady,
      latestShoulderY,
      permissionState,
      repCount,
      repMetrics,
      squatPhase,
      requestCamera,
      resetSession,
      setupMessage,
      setupReady,
      trackingState,
      speechEnabled,
    ],
  )
}
