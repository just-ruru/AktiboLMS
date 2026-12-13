import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/ui/Navbar'
import { SiteFooter } from '../components/ui/SiteFooter'
import { BackendRequestError, backend } from '../lib/backendAdapter'

/** Signs in through the backend adapter and replaces history with the role workspace. */
export function Login() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')

  const [password, setPassword] = useState('')

  const [showPassword, setShowPassword] = useState(false)

  const [status, setStatus] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setStatus('')
    setIsSubmitting(true)

    try {
      const session = await backend.login({ email: email.trim(), password })
      navigate(session.role === 'INSTRUCTOR' ? '/instructor/courses' : '/courses', {
        replace: true,
      })
    } catch (error) {
      setStatus(
        error instanceof BackendRequestError
          ? error.message
          : 'We couldn’t sign you in. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-aktif-navy animate-page-fade">
      <Navbar className="mx-auto" />

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <form
          onSubmit={handleSubmit}
          className="flex min-h-[570px] w-full max-w-[620px] flex-col justify-center rounded-[24px] bg-surface-white p-6 text-text-primary sm:p-8"
        >
          <header className="mb-6">
            <h1 className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-aktif-navy">
              Welcome back
            </h1>

            <p className="mt-2 font-display text-[12px] text-text-secondary">
              Sign in to return to your learning or teaching workspace.
            </p>
          </header>

          <div className="space-y-3">
            <label className="block font-display text-[12px] font-bold text-text-primary" htmlFor="email">
              Email address <span aria-hidden="true">*</span>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email"
                className="mt-2 h-12 w-full rounded-[9px] border border-border-light bg-surface-white px-4 font-display text-[14px] font-normal text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus"
              />
            </label>

            <label className="block font-display text-[12px] font-bold text-text-primary" htmlFor="password">
              Password <span aria-hidden="true">*</span>
              <input
                id="password"
                autoComplete="current-password"
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter password"
                className="mt-2 h-12 w-full rounded-[9px] border border-border-light bg-surface-white px-4 font-display text-[14px] font-normal text-text-primary placeholder:text-text-secondary focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus"
              />
            </label>
          </div>

          <button
            type="button"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            onClick={() => setShowPassword((shown) => !shown)}
            className="mt-2 block w-full text-right font-display text-[11px] font-bold text-aktif-navy"
          >
            SHOW / HIDE PASSWORDS
          </button>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-3 h-12 w-full rounded-[9px] border border-aktif-navy bg-aktif-gold px-4 font-display text-[13px] font-bold text-aktif-navy transition-colors hover:bg-amber-400 disabled:cursor-wait disabled:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            {isSubmitting ? 'SIGNING IN…' : 'SIGN IN'}
          </button>

          {status && (
            <p
              role="alert"
              className="mt-4 rounded-lg bg-red-50 p-[14px] font-display text-[12px] text-state-danger"
            >
              {status}
            </p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-4 text-center font-display text-[11px] font-bold text-text-primary">
            <Link to="/register" className="hover:underline">
              Don’t have an account?
            </Link>

            <Link to="/forgot-password" className="hover:underline">
              Forgot Password
            </Link>
          </div>

          <Link
            to="/help"
            className="mt-4 block text-center font-display text-[11px] font-bold text-aktif-navy underline"
          >
            Need help? Visit Help & support
          </Link>
        </form>
      </main>

      <SiteFooter />
    </div>
  )
}
