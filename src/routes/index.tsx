import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: App })

function App() {
  return (
    <main className="page-wrap px-4 pb-12 pt-8">
      <section className="hero-card rise-in relative overflow-hidden rounded-[2rem] px-6 py-10 sm:px-10 sm:py-12">
        <p className="label-kicker mb-3">Move-to-Play Fitness Game</p>
        <h1 className="m-0 max-w-3xl text-4xl leading-[1.02] font-black tracking-tight text-[var(--ink-strong)] sm:text-6xl">
          SquatBird
          <span className="block text-[var(--accent-strong)]">Squat to stay airborne.</span>
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--ink-muted)] sm:text-lg">
          Your camera tracks squats privately on-device. Every down-up rep flaps your bird through pipes while a live coach nudges depth, tempo, and posture.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <a href="/play" className="primary-button no-underline">
            Start Game
          </a>
          <a href="/tips" className="ghost-link no-underline">
            See Form Tips
          </a>
        </div>
      </section>

      <section className="mt-5 grid gap-4 md:grid-cols-3">
        {[
          ['1. Allow Camera', 'Pose tracking runs fully in your browser. No uploads.'],
          ['2. Lock Setup', 'Step back until hips, knees, and ankles are visible.'],
          ['3. Squat to Flap', 'Each rep gives one jump. Survive longer, score higher.'],
        ].map(([title, text], index) => (
          <article
            key={title}
            className="panel-card rise-in rounded-2xl p-5"
            style={{ animationDelay: `${index * 120 + 90}ms` }}
          >
            <h2 className="mb-2 text-xl font-black text-[var(--ink-strong)]">{title}</h2>
            <p className="m-0 text-sm leading-7 text-[var(--ink-muted)]">{text}</p>
          </article>
        ))}
      </section>

      <section className="panel-card mt-5 rounded-2xl p-5 sm:p-6">
        <p className="label-kicker mb-2">Privacy</p>
        <p className="m-0 max-w-3xl text-sm leading-7 text-[var(--ink-muted)] sm:text-base">
          SquatBird is 100% client-side. Camera frames are processed in-memory and discarded. No accounts, no database, and no video leaves your device.
        </p>
      </section>
    </main>
  )
}
