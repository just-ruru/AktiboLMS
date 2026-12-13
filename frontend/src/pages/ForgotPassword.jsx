import { Link } from 'react-router-dom'
import { Navbar } from '../components/ui/Navbar'
import { SiteFooter } from '../components/ui/SiteFooter'

/** Recovery placeholder that clearly reports the current lack of reset-service support. */
export function ForgotPassword() {
  return (
    <div className="flex min-h-screen flex-col bg-aktif-navy animate-page-fade">
      <Navbar className="mx-auto" />

      <main className="flex flex-1 items-center justify-center px-4">
        <section
          aria-labelledby="recovery-title"
          className="flex h-auto min-h-[420px] w-full max-w-[620px] flex-col gap-4 rounded-[24px] bg-surface-white p-6 text-text-primary sm:p-8"
        >
          <header className="flex min-h-[100px] flex-col gap-2">
            <h1
              id="recovery-title"
              className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-aktif-navy"
            >
              Forgot password?
            </h1>

            <p className="font-display text-[12px] text-text-secondary">
              Check the current password reset status below.
            </p>
          </header>

          <p
            role="status"
            aria-live="polite"
            className="rounded-lg border border-[#dfe5f0] bg-surface-light p-4 font-display text-[13px] leading-[1.5] text-text-primary"
          >
            Password reset is not currently available. No reset email will be sent. Please try
            again later.
          </p>

          <Link
            to="/login"
            className="flex h-11 items-center justify-center rounded-[9px] border border-aktif-navy bg-aktif-gold font-display text-[11px] font-bold text-aktif-navy transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Log in
          </Link>

          <Link
            to="/help"
            className="block text-center font-display text-[11px] font-bold text-aktif-navy underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            Need help? Visit Help & support
          </Link>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
