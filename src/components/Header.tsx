import { Link } from '@tanstack/react-router'

export default function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-[var(--line)] bg-[rgba(255,250,241,0.82)] px-4 backdrop-blur-lg">
      <nav className="page-wrap flex flex-wrap items-center gap-x-3 gap-y-2 py-3 sm:py-4">
        <h2 className="m-0 flex-shrink-0 text-base font-semibold tracking-tight">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-white/80 px-3 py-1.5 text-sm text-[var(--ink-strong)] no-underline shadow-[0_8px_24px_rgba(120,64,20,0.1)] sm:px-4 sm:py-2"
          >
            <span className="h-2 w-2 rounded-full bg-[linear-gradient(90deg,#f25f2b,#ff9d2e)]" />
            SquatBird
          </Link>
        </h2>

        <div className="ml-auto" />

        <div className="order-3 flex w-full flex-wrap items-center gap-x-4 gap-y-1 pb-1 text-sm font-semibold sm:order-2 sm:w-auto sm:flex-nowrap sm:pb-0">
          <Link
            to="/"
            className="nav-link"
            activeProps={{ className: 'nav-link is-active' }}
          >
            Home
          </Link>
          <Link
            to="/play"
            className="nav-link"
            activeProps={{ className: 'nav-link is-active' }}
          >
            Play
          </Link>
          <Link
            to="/tips"
            className="nav-link"
            activeProps={{ className: 'nav-link is-active' }}
          >
            Form Tips
          </Link>
        </div>
      </nav>
    </header>
  )
}
