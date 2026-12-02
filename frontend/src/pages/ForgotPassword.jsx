import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../components/ui/Navbar'
import { SiteFooter } from '../components/ui/SiteFooter'

export function ForgotPassword() {
  const [email, setEmail] = useState('')

  const [status, setStatus] = useState('')

  function handleSubmit(event) {
    event.preventDefault()
    setStatus('Password reset is unavailable right now. Please try again later.')
  }

  function updateEmail(value) {
    setEmail(value)
    setStatus('')
  }

  return (
    <div className="flex min-h-screen flex-col bg-aktif-navy animate-page-fade">
      <Navbar className="mx-auto" />

      <main className="flex flex-1 items-center justify-center px-4">
        <form
          onSubmit={handleSubmit}
          aria-labelledby="recovery-title"
          className="flex h-auto min-h-[560px] w-full max-w-[620px] flex-col gap-4 rounded-[24px] bg-surface-white p-6 text-text-primary sm:p-8"
        >
          <header className="flex min-h-[100px] flex-col gap-2">
            <h1
              id="recovery-title"
              className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-aktif-navy"
            >
              Forgot password?
            </h1>

            <p className="font-display text-[12px] text-text-secondary">
              Enter the email address associated with your account.
            </p>
          </header>

          <label
            className="block h-[74px] font-display text-[12px] font-bold text-[#15203a]"
            htmlFor="recovery-email"
          >
            Email address <span aria-hidden="true">*</span>
            <input
              id="recovery-email"
              name="email"
              autoComplete="email"
              required
              type="email"
              value={email}
              onChange={(event) => updateEmail(event.target.value)}
              placeholder="name@example.com"
              className="mt-2 h-12 w-full rounded-lg border border-[#dfe5f0] bg-white px-3 font-display text-[12px] font-normal text-text-primary placeholder:text-text-secondary focus:border-aktif-navy focus:outline-none focus:ring-2 focus:ring-border-focus"
            />
          </label>

          <button
            type="submit"
            className="h-11 w-full rounded-[9px] border border-aktif-navy bg-aktif-gold font-display text-[11px] font-bold text-aktif-navy transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            SEND RESET LINK
          </button>

          <Link
            to="/login"
            className="flex h-7 items-center justify-center font-display text-[11px] font-bold text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Log in
          </Link>

          {status && (
            <p role="alert" className="font-display text-[12px] text-state-danger">
              {status}
            </p>
          )}

          <Link
            to="/help"
            className="block text-center font-display text-[11px] font-bold text-aktif-navy underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Need help? Visit Help & support
          </Link>
        </form>
      </main>

      <SiteFooter />
    </div>
  )
}
