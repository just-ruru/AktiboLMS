import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { backend, BackendRequestError } from '../../lib/backendAdapter'

/**
 * Re-authenticates after the adapter broadcasts an expired session, returning
 * to the interrupted URL only when the same account signs back in.
 */
export function SessionExpiredDialog() {
  const location = useLocation()
  const locationRef = useRef(location)
  const passwordRef = useRef(null)
  const [expiredSession, setExpiredSession] = useState(null)
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    locationRef.current = location
  }, [location])

  useEffect(() => {
    function handleSessionExpired(event) {
      const currentLocation = locationRef.current
      const email = event.detail?.email ?? ''
      setExpiredSession({
        email,
        originalEmail: email,
        userId: event.detail?.userId ?? null,
        returnTo: `${currentLocation.pathname}${currentLocation.search}${currentLocation.hash}`,
      })
      // Remember the original identity separately because the email field is editable.
      setPassword('')
      setError('')
    }

    window.addEventListener('aktibo:session-expired', handleSessionExpired)
    return () => window.removeEventListener('aktibo:session-expired', handleSessionExpired)
  }, [])

  useEffect(() => {
    if (expiredSession) passwordRef.current?.focus()
  }, [expiredSession])

  async function handleSubmit(event) {
    event.preventDefault()
    if (!expiredSession || submitting) return

    setSubmitting(true)
    setError('')
    try {
      const session = await backend.login({
        email: expiredSession.email.trim(),
        password,
      })
      const home = session.role === 'INSTRUCTOR' ? '/instructor/courses' : '/courses'
      const matchesAccount =
        expiredSession.userId != null && session.user.id != null
          ? session.user.id === expiredSession.userId
          : !expiredSession.originalEmail ||
            session.user.email?.toLowerCase() === expiredSession.originalEmail.toLowerCase()

      // Reload the interrupted route only for the same account; another login starts at its home.
      window.location.assign(matchesAccount ? expiredSession.returnTo : home)
    } catch (cause) {
      setError(
        cause instanceof BackendRequestError
          ? cause.message
          : 'We couldn’t sign you in. Please try again.',
      )
      setSubmitting(false)
    }
  }

  function keepFocusInDialog(event) {
    if (event.key !== 'Tab') return

    const focusableElements = event.currentTarget.querySelectorAll(
      'input:not([disabled]), button:not([disabled])',
    )
    const first = focusableElements[0]
    const last = focusableElements[focusableElements.length - 1]

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  if (!expiredSession) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#000e53]/75 p-4 sm:p-6">
      <form
        onSubmit={(event) => void handleSubmit(event)}
        onKeyDown={keepFocusInDialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="session-expired-title"
        className="flex w-full max-w-[520px] flex-col gap-5 rounded-2xl bg-surface-white p-6 text-text-primary shadow-xl sm:p-8"
      >
        <div>
          <p className="font-display text-[11px] font-bold tracking-wide text-aktif-navy">
            SESSION ENDED
          </p>
          <h2
            id="session-expired-title"
            className="mt-2 font-display text-[24px] font-bold leading-tight text-aktif-navy"
          >
            Please sign in again
          </h2>
          <p className="mt-2 font-display text-[13px] leading-relaxed text-text-secondary">
            Your session has ended. Sign in to continue where you left off.
          </p>
        </div>

        <label className="block font-display text-[12px] font-bold text-text-primary" htmlFor="reauth-email">
          Email address
          <input
            id="reauth-email"
            type="email"
            autoComplete="username"
            required
            value={expiredSession.email}
            onChange={(event) =>
              setExpiredSession((current) => ({ ...current, email: event.target.value }))
            }
            placeholder="Enter your email"
            className="mt-2 h-12 w-full rounded-[9px] border border-border-light bg-surface-white px-4 font-display text-[14px] font-normal text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          />
        </label>

        <label className="block font-display text-[12px] font-bold text-text-primary" htmlFor="reauth-password">
          Password
          <input
            ref={passwordRef}
            id="reauth-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Enter your password"
            className="mt-2 h-12 w-full rounded-[9px] border border-border-light bg-surface-white px-4 font-display text-[14px] font-normal text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          />
        </label>

        {error && (
          <p role="alert" className="rounded-lg bg-red-50 p-3 font-display text-[12px] text-state-danger">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="h-12 w-full rounded-[9px] border border-aktif-navy bg-aktif-gold px-4 font-display text-[13px] font-bold text-aktif-navy transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {submitting ? 'SIGNING IN…' : 'SIGN IN TO CONTINUE'}
        </button>
      </form>
    </div>
  )
}
