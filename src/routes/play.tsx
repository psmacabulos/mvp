import { Link, createFileRoute } from '@tanstack/react-router'
import { PersonStanding, RotateCcw, Sparkles, Trophy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePoseSquat } from '../hooks/usePoseSquat'

export const Route = createFileRoute('/play')({
  component: Play,
})

type PlayScreen = 'permission' | 'setup' | 'countdown' | 'running' | 'summary'

const MAX_VISIBLE_STEPS = 10

function Play() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const previousRepCountRef = useRef(0)

  const [screen, setScreen] = useState<PlayScreen>('permission')
  const [countdown, setCountdown] = useState(3)
  const [boosting, setBoosting] = useState(false)
  const [boostKey, setBoostKey] = useState(0)

  const pose = usePoseSquat({
    videoRef,
    overlayRef,
    collectMetrics: screen === 'running',
  })

  useEffect(() => {
    if (pose.permissionState === 'granted' && screen === 'permission') {
      setScreen('setup')
    }
  }, [pose.permissionState, screen])

  useEffect(() => {
    if (screen !== 'countdown') return

    if (countdown === 0) {
      setScreen('running')
      return
    }

    const timer = window.setTimeout(() => setCountdown((value) => value - 1), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown, screen])

  useEffect(() => {
    if (screen !== 'running') {
      previousRepCountRef.current = pose.repCount
      return
    }

    if (pose.repCount > previousRepCountRef.current) {
      setBoosting(true)
      setBoostKey((value) => value + 1)

      const timer = window.setTimeout(() => setBoosting(false), 700)
      previousRepCountRef.current = pose.repCount

      return () => window.clearTimeout(timer)
    }

    previousRepCountRef.current = pose.repCount
  }, [pose.repCount, screen])

  const startCounter = () => {
    pose.resetSession()
    setCountdown(3)
    setScreen('countdown')
  }

  const resetToSetup = () => {
    pose.resetSession()
    setBoosting(false)
    setBoostKey(0)
    setCountdown(3)
    setScreen('setup')
  }

  const stepIndex = Math.min(pose.repCount, MAX_VISIBLE_STEPS)
  const stepProgress = Math.min(stepIndex / MAX_VISIBLE_STEPS, 1)
  const figureLeft = 12 + stepIndex * 5.2
  const figureBottom = 13 + stepIndex * 5.4
  const visibleSteps = Array.from({ length: MAX_VISIBLE_STEPS }, (_, index) => index)

  return (
    <main className="page-wrap px-4 pb-12 pt-8">
      <section className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="panel-card p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="label-kicker m-0">Step Climb Mode</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="chip-button"
                onClick={() => pose.setSpeechEnabled(!pose.speechEnabled)}
              >
                Voice coach: {pose.speechEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          <div className="relative mx-auto aspect-9/16 w-full max-w-110 overflow-hidden rounded-3xl border border-(--line-strong) bg-[#09161d]">
            <video ref={videoRef} className="h-full w-full -scale-x-100 object-cover" muted playsInline />
            <canvas ref={overlayRef} className="pointer-events-none absolute inset-0 h-full w-full" />

            {screen === 'permission' && (
              <div className="overlay-panel">
                <h1 className="overlay-title">Camera Check</h1>
                <p className="overlay-text">One squat = one step. Keep the camera trained on your full body.</p>
                <button type="button" className="primary-button" onClick={pose.requestCamera}>
                  Allow Camera
                </button>
              </div>
            )}

            {screen === 'setup' && (
              <div className="overlay-panel">
                <h2 className="overlay-title">Setup</h2>
                <p className="overlay-text">{pose.setupMessage}</p>
                <button
                  type="button"
                  className="primary-button"
                  disabled={!pose.modelReady || !pose.setupReady}
                  onClick={startCounter}
                >
                  {pose.setupReady ? 'Start Counter' : 'Keep Adjusting'}
                </button>
              </div>
            )}

            {screen === 'countdown' && (
              <div className="overlay-panel">
                <h2 className="countdown-number">{countdown || 'Go!'}</h2>
                <p className="overlay-text">Each completed squat moves the climber one step higher.</p>
              </div>
            )}

            {screen === 'running' && (
              <div className="absolute inset-0">
                <div className="absolute inset-x-0 top-4 z-10 text-center">
                  <p className="m-0 text-xs font-bold tracking-[0.18em] text-white/85 uppercase">Completed Squats</p>
                </div>

                <div className="absolute left-4 top-4 z-10 rounded-2xl border border-white/15 bg-black/35 px-4 py-3 backdrop-blur-md">
                  <p className="m-0 text-[0.65rem] font-bold tracking-[0.22em] text-white/70 uppercase">Squat total</p>
                  <p className="m-0 text-4xl font-black leading-none text-white">{pose.repCount}</p>
                </div>

                <button
                  type="button"
                  className="chip-button absolute right-4 top-4 z-10"
                  onClick={() => setScreen('summary')}
                >
                  Done
                </button>

                <div className="climb-stage absolute inset-x-4 bottom-4 top-20 rounded-4xl p-4 sm:p-5">
                  <div className="absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-3">
                    <div className="rounded-2xl bg-black/30 px-3 py-2 backdrop-blur-sm">
                      <p className="m-0 text-[0.65rem] font-bold tracking-[0.22em] text-white/65 uppercase">Step progress</p>
                      <p className="m-0 text-sm font-semibold text-white">
                        {Math.min(stepIndex, MAX_VISIBLE_STEPS)} / {MAX_VISIBLE_STEPS} steps visible
                      </p>
                    </div>
                    <div className="rounded-2xl bg-black/30 px-3 py-2 text-right backdrop-blur-sm">
                      <p className="m-0 text-[0.65rem] font-bold tracking-[0.22em] text-white/65 uppercase">Climb meter</p>
                      <div className="mt-2 h-2 w-24 overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full bg-linear-to-r from-[#ffd86b] via-[#ff9d2e] to-[#f25f2b]"
                          style={{ width: `${Math.max(stepProgress * 100, 8)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="absolute inset-0 overflow-hidden rounded-3xl">
                    {visibleSteps.map((index) => {
                      const isReached = index <= stepIndex
                      return (
                        <div
                          key={index}
                          className="climb-step"
                          style={{
                            left: `${8 + index * 5.6}%`,
                            bottom: `${9 + index * 5.6}%`,
                            width: `${72 - index * 3.8}%`,
                            height: '8.5%',
                            opacity: isReached ? 1 : 0.4,
                            transform: isReached ? 'translateY(0)' : 'translateY(4px)',
                          }}
                        />
                      )
                    })}

                    <div
                      className={`climber-badge ${boosting ? 'is-boosting' : ''}`}
                      style={{ left: `${figureLeft}%`, bottom: `${figureBottom}%` }}
                    >
                      <PersonStanding className="h-6 w-6" />
                    </div>

                    {boosting && (
                      <div
                        key={boostKey}
                        className="star-burst"
                        style={{ left: `${figureLeft + 3}%`, bottom: `${figureBottom + 9}%` }}
                      >
                        <Sparkles className="h-9 w-9" />
                      </div>
                    )}

                    <div className="absolute inset-x-0 bottom-5 flex items-center justify-center">
                      <div className="rounded-full border border-white/20 bg-black/35 px-4 py-2 text-center backdrop-blur-sm">
                        <p className="m-0 text-[0.62rem] font-bold tracking-[0.22em] text-white/65 uppercase">Current step</p>
                        <p className="m-0 text-lg font-black leading-none text-white">
                          {Math.min(stepIndex, MAX_VISIBLE_STEPS)} climbed
                        </p>
                      </div>
                    </div>
                  </div>

                  {pose.callout && <div className="coach-bubble">{pose.callout}</div>}
                </div>
              </div>
            )}

            {screen === 'summary' && (
              <div className="overlay-panel summary-banner text-(--ink-strong)">
                <div className="mb-3 inline-flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#f25f2b] shadow-[0_16px_28px_rgba(0,0,0,0.12)]">
                  <Trophy className="h-7 w-7" />
                </div>
                <h2 className="overlay-title text-(--ink-strong)">Session complete</h2>
                <p className="overlay-text text-(--ink-muted)">
                  You climbed {pose.repCount} squat steps. That total is summarized below.
                </p>
                <div className="mb-4 rounded-3xl border border-white/70 bg-white/75 px-5 py-4 shadow-[0_14px_30px_rgba(0,0,0,0.08)]">
                  <p className="m-0 text-[0.65rem] font-bold tracking-[0.22em] text-[#8a5d1f] uppercase">Total squats</p>
                  <p className="m-0 text-6xl font-black leading-none text-[#10212a]">{pose.repCount}</p>
                </div>
                <button type="button" className="primary-button" onClick={resetToSetup}>
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Climb Again
                </button>
              </div>
            )}
          </div>
        </div>

        <aside className="panel-card space-y-4 p-4 sm:p-5">
          <h2 className="m-0 text-2xl font-black tracking-tight text-(--ink-strong)">Live Climb Panel</h2>
          <div className="stat-grid">
            <article className="stat-tile">
              <p className="stat-label">Squats</p>
              <p className="stat-value">{pose.repCount}</p>
            </article>
            <article className="stat-tile">
              <p className="stat-label">Model</p>
              <p className="stat-value">{pose.modelReady ? 'Ready' : 'Loading'}</p>
            </article>
            <article className="stat-tile">
              <p className="stat-label">Phase</p>
              <p className="stat-value">{pose.squatPhase}</p>
            </article>
            <article className="stat-tile">
              <p className="stat-label">Shoulder Y</p>
              <p className="stat-value">{pose.latestShoulderY ? pose.latestShoulderY.toFixed(2) : '...'}</p>
            </article>
          </div>

          <p className="m-0 text-sm text-(--ink-muted)">{pose.trackingState}. Each full squat pushes the climber up one step.</p>

          <button type="button" className="primary-button" onClick={startCounter}>
            Start Climb
          </button>

          <button type="button" className="chip-button" onClick={() => setScreen('summary')}>
            View Summary
          </button>

          <Link to="/tips" className="ghost-link">
            See Form Tips
          </Link>
        </aside>
      </section>
    </main>
  )
}
