import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { getSession } from '../../lib/backendAdapter'

const NAV_LINKS = [
  {
    to: '/',
    label: 'HOME',
    width: 'w-[96px]',
  },
  {
    to: '/courses',
    label: 'COURSES',
    width: 'w-[144px]',
  },
]

/**
 * Responsive public/account navigation. Session role and profile are read
 * from the shared session store; `activePath`, `accountPath`, `contentAligned`,
 * and `navIndicator` tune the rendered links, with other props passed to header.
 */
export function Navbar({
  className = '',
  activePath,
  accountPath,
  contentAligned = false,
  navIndicator = 'bar',
  ...props
}) {
  const location = useLocation()
  const session = getSession()
  const sessionRole = ['STUDENT', 'INSTRUCTOR'].includes(session?.role) ? session.role : undefined
  const profileName = [session?.user?.firstName, session?.user?.lastName]
    .filter((part) => typeof part === 'string')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ')
  const resolvedAccountName =
    profileName ||
    (sessionRole
      ? sessionRole === 'INSTRUCTOR'
        ? 'Instructor workspace'
        : 'Student workspace'
      : undefined)
  const resolvedAccountPath =
    accountPath ??
    (sessionRole === 'INSTRUCTOR' ? '/account/instructor-profile' : '/account-profile')
  const visibleNavLinks = sessionRole ? [] : NAV_LINKS.filter(({ to }) => to !== '/courses')

  const [menuOpen, setMenuOpen] = useState(false)
  const currentPath = activePath ?? location.pathname

  const active = (to) => (to === '/' ? currentPath === '/' : currentPath === to)
  const mobileLinks = [
    ...visibleNavLinks,
    ...(resolvedAccountName
      ? [{ to: resolvedAccountPath, label: 'MY ACCOUNT' }]
      : [
          { to: '/login', label: 'LOG IN' },
          { to: '/register', label: 'REGISTER' },
        ]),
  ]

  return (
    <header {...props} className={`relative z-10 w-full bg-aktif-navy ${className}`}>
      <nav
        aria-label="Main navigation"
        className={`mx-auto flex h-[104px] w-full max-w-page items-center justify-between gap-4 px-6 ${contentAligned ? 'lg:px-[72px]' : ''}`}
      >
        <Link
          to="/"
          className="navbar-brand flex h-14 w-[224px] shrink-0 items-center gap-3 sm:w-[256px]"
        >
          <img src="/assets/aktibo-symbol.png" alt="" className="size-[52px] object-contain" />

          <span className="whitespace-nowrap font-display text-[20px] text-text-inverse">
            AKTIBO LMS
          </span>
        </Link>

        <div className="hidden h-12 items-center gap-4 xl:flex">
          {visibleNavLinks.map(({ to, label, width }) => (
            <NavLink
              to={to}
              end={to === '/'}
              className={`navbar-link ${width} relative flex h-12 items-center justify-center rounded-[9px] font-display text-[16px] ${active(to) ? 'text-aktif-gold' : 'text-text-inverse'}`}
              key={to}
            >
              {label}
              {active(to) &&
                (navIndicator === 'full' ? (
                  <span className="navbar-indicator absolute bottom-[3px] left-0 h-[2px] w-full bg-aktif-gold" />
                ) : (
                  <span className="navbar-indicator absolute bottom-[3px] left-1/2 h-[3px] w-24 -translate-x-1/2 bg-aktif-gold" />
                ))}
            </NavLink>
          ))}
        </div>

        <div className="hidden items-center gap-4 xl:flex">
          {resolvedAccountName ? (
            <>
              <Link
                to={resolvedAccountPath}
                aria-current={active(resolvedAccountPath) ? 'page' : undefined}
                className={`navbar-link relative flex h-12 w-40 items-center justify-center rounded-[9px] font-display text-[16px] ${active(resolvedAccountPath) ? 'text-aktif-gold' : 'text-text-inverse'}`}
              >
                MY ACCOUNT
                {active(resolvedAccountPath) && (
                  <span className="navbar-indicator absolute bottom-0 left-0 h-[2px] w-full bg-aktif-gold" />
                )}
              </Link>

              <span
                title={resolvedAccountName}
                className="flex h-12 w-40 items-center justify-center truncate rounded-[9px] border border-white/40 px-3 font-display text-[12px] text-text-inverse"
              >
                {resolvedAccountName}
              </span>
            </>
          ) : (
            <>
              <NavLink
                to="/login"
                className={({ isActive }) =>
                  `navbar-link relative flex h-12 w-40 items-center justify-center rounded-[9px] font-display text-[16px] ${isActive ? 'text-aktif-gold' : 'text-text-inverse'}`
                }
              >
                LOG IN
                {active('/login') && (
                  <span className="navbar-indicator absolute bottom-[3px] left-4 h-[3px] w-32 bg-aktif-gold" />
                )}
              </NavLink>

              <Link
                to="/register"
                className="navbar-cta flex h-12 w-40 items-center justify-center rounded-[9px] border border-black bg-aktif-gold font-display text-[16px] font-bold text-black"
              >
                REGISTER
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-expanded={menuOpen}
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
          className="navbar-menu-toggle rounded p-2 text-text-inverse focus-visible:ring-2 focus-visible:ring-border-focus xl:hidden"
        >
          {menuOpen ? '×' : '☰'}
        </button>
      </nav>

      <div
        className={`absolute bottom-0 left-1/2 hidden h-px -translate-x-1/2 bg-border-divider xl:block ${contentAligned ? 'w-[calc(100%-144px)] max-w-[1296px]' : 'w-[calc(100%-48px)] max-w-[1440px]'}`}
      />

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="absolute inset-x-0 top-full flex flex-col gap-2 bg-aktif-navy p-4 shadow-lg animate-slide-down xl:hidden"
        >
          {mobileLinks.map(({ to, label }) => (
            <Link
              onClick={() => setMenuOpen(false)}
              to={to}
              aria-current={active(to) ? 'page' : undefined}
              className="navbar-mobile-link rounded px-4 py-3 font-display text-text-inverse hover:bg-white/10"
              key={to}
            >
              {label}
            </Link>
          ))}
          {resolvedAccountName && (
            <span
              title={resolvedAccountName}
              className="truncate rounded border border-white/40 px-4 py-3 font-display text-[12px] text-text-inverse"
            >
              {resolvedAccountName}
            </span>
          )}
        </nav>
      )}
    </header>
  )
}
