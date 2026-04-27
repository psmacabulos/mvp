import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/tips')({
  component: Tips,
})

function Tips() {
  const cues = [
    {
      title: 'Sit Back First',
      text: 'Start each rep by sending your hips back, then bend your knees. This helps you reach depth without tipping forward.',
    },
    {
      title: 'Tripod Foot Pressure',
      text: 'Keep pressure through heel, big toe, and little toe equally. Balanced feet improve left-right symmetry.',
    },
    {
      title: 'Chest Proud, Core Tight',
      text: 'Keep your chest lifted and brace your abs before descending to reduce excessive torso lean.',
    },
    {
      title: 'Controlled Descent',
      text: 'Aim for roughly 1 to 2 seconds down. Fast drops reduce control and usually hurt depth quality.',
    },
  ]

  return (
    <main className="page-wrap px-4 pb-12 pt-8">
      <section className="panel-card p-5 sm:p-8">
        <p className="label-kicker mb-2">Form Tips</p>
        <h1 className="m-0 max-w-2xl text-4xl font-black tracking-tight text-[var(--ink-strong)] sm:text-5xl">
          Build cleaner squats while you play.
        </h1>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--ink-muted)] sm:text-base">
          SquatBird counts every full down-up rep, but better mechanics make sessions safer and more powerful. Use these cues during play.
        </p>
      </section>

      <section className="mt-5 grid gap-4 sm:grid-cols-2">
        {cues.map((cue) => (
          <article key={cue.title} className="panel-card p-5">
            <h2 className="mb-2 text-xl font-black text-[var(--ink-strong)]">{cue.title}</h2>
            <p className="m-0 text-sm leading-7 text-[var(--ink-muted)]">{cue.text}</p>
          </article>
        ))}
      </section>
    </main>
  )
}
