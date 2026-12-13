import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Navbar } from '../components/ui/Navbar'
import { SiteFooter } from '../components/ui/SiteFooter'
import { ConfirmLogoutDialog } from '../components/overlays/ConfirmLogoutDialog'
import { backend, getSession } from '../lib/backendAdapter'

const UNAVAILABLE = 'Not available'

const STUDENT_DETAILS = [
  { label: 'First name', valueKey: 'firstName' },
  { label: 'Last name', valueKey: 'lastName' },
  { label: 'Email address', valueKey: 'email' },
  { label: 'Student ID', valueKey: 'studentId' },
  { label: 'Description', valueKey: 'description' },
]

const INSTRUCTOR_DETAILS = [
  [{ label: 'First name', valueKey: 'firstName' }, { label: 'Last name', valueKey: 'lastName' }],
  [{ label: 'Email address', valueKey: 'email' }],
]

/** Loads the signed-in user's profile and presents role-specific account details. */
export function AccountProfile() {
  const navigate = useNavigate()
  const location = useLocation()
  // The shared profile route also serves instructors under their distinct URL.
  const isInstructor = location.pathname.includes('/instructor/')

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [logoutOpen, setLogoutOpen] = useState(false)

  const handleLogoutClose = useCallback(() => setLogoutOpen(false), [])
  const handleLogout = useCallback(() => {
    setLogoutOpen(false)
    backend.logout()
    navigate('/login')
  }, [navigate])

  const loadProfile = useCallback(() => {
    return backend
      .getProfile()
      .then((nextProfile) => {
        setProfile(nextProfile)
        setError(null)
        setLoading(false)
      })
      .catch(() => {
        setError('We couldn’t load your account details. Please try again.')
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  useEffect(() => {
    if (!getSession()) {
      navigate('/login')
    }
  }, [navigate])

  const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : ''
  const details = isInstructor ? INSTRUCTOR_DETAILS : STUDENT_DETAILS

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar accountPath={isInstructor ? '/account/instructor-profile' : undefined} />

      <section className="bg-aktif-navy lg:h-[208px] lg:overflow-hidden">
        <div className="mx-auto flex flex-col items-start gap-[10px] px-6 pb-[33px] pt-[27px] md:w-full md:max-w-page lg:px-[72px]">
          <p className="font-['Inter'] text-[12px] font-bold text-aktif-gold">YOUR ACCOUNT</p>

          <h1 className="font-['Inter'] text-[40px] font-semibold leading-[1.4] text-text-inverse">
            Account profile
          </h1>

          <p className="font-['Inter'] text-[18px] text-[#cdd5f0]">
            Manage your personal information and account details.
          </p>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-8 px-6 py-10 lg:flex-row lg:px-[72px]">
        <aside className="flex w-full flex-col gap-10 py-1 lg:w-[312px] lg:shrink-0">
          <section className="flex w-full flex-col items-center gap-4 rounded-2xl border border-border-light bg-white px-7 py-4 text-center">
            <span className="h-1 w-10 rounded-full bg-aktif-gold" />

            <img
              src={isInstructor ? '/assets/instructor-avatar.svg' : '/assets/avatar.svg'}
              alt=""
              className="shrink-0"
            />

            <p className="font-['Inter'] text-[12px] font-semibold text-text-secondary">
              {isInstructor ? 'INSTRUCTOR ACCOUNT' : 'ACCOUNT HOLDER'}
            </p>

            <p className="font-['Inter'] text-[28px] font-semibold leading-[1.4] text-text-secondary">
              {loading ? 'Loading profile' : fullName || UNAVAILABLE}
            </p>

            {profile?.email ? (
              <p className="break-all font-['Inter'] text-[14px] text-text-secondary">
                {profile.email}
              </p>
            ) : (
              <p className="font-['Inter'] text-[14px] text-text-secondary">—</p>
            )}

            <div className="h-px w-full bg-border-light" />

            <button
              type="button"
              onClick={() => navigate('/account-profile/edit')}
              className="h-12 w-full rounded-lg border border-border-light font-['Inter'] text-[16px] font-semibold text-aktif-navy transition-colors hover:bg-surface-light"
            >
              Edit basic info
            </button>
          </section>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => navigate('/account/security')}
              className="text-left font-['Inter'] text-[16px] font-semibold text-text-primary underline"
            >
              Password & security
            </button>

            <p className="font-['Inter'] text-[14px] text-text-secondary">
              Finished learning for now?
            </p>

            <button
              type="button"
              onClick={() => setLogoutOpen(true)}
              className="h-11 w-full rounded-lg border border-border-light bg-white font-['Inter'] text-[16px] font-semibold text-state-danger transition-colors hover:bg-red-50"
            >
              Log out
            </button>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col gap-6 rounded-2xl border border-border-light bg-white px-8 pb-[78px] pt-7">
          <div className="flex min-h-[72px] flex-col gap-6 border-b border-border-light pb-[9px] sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-['Inter'] text-[26px] font-semibold text-text-primary">
                Account Details
              </h2>

              <p className="mt-1 font-['Inter'] text-[15px] text-text-secondary">
                Your personal and contact information.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/account-profile/edit')}
              className="h-12 shrink-0 rounded-lg bg-aktif-gold px-6 font-['Inter'] text-[16px] font-semibold text-aktif-navy transition-colors hover:bg-amber-400"
            >
              Edit Account Details
            </button>
          </div>

          {loading ? (
            <p className="font-['Inter'] text-[14px] text-text-secondary">
              Loading account details…
            </p>
          ) : error ? (
            <div role="alert" className="flex flex-wrap items-center gap-3">
              <p className="font-['Inter'] text-[14px] text-state-danger">{error}</p>

              <button
                type="button"
                onClick={() => {
                  setLoading(true)
                  void loadProfile()
                }}
                className="font-['Inter'] text-[14px] font-semibold text-aktif-navy underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="flex flex-col">
              {details.map((row, rowIndex) => {
                const fields = Array.isArray(row) ? row : [row]
                return (
                  <div
                    className="grid grid-cols-1 gap-8 border-b border-border-light md:grid-cols-2"
                    key={`row-${rowIndex}`}
                  >
                    {fields.map(({ label, valueKey }) => (
                      <div className="min-h-[112px] pt-5" key={label}>
                        <p className="font-['Inter'] text-[14px] font-medium text-text-secondary">
                          {label}
                        </p>

                        <p className="mt-2 font-['Inter'] text-[18px] text-text-secondary">
                          {valueKey ? (profile?.[valueKey] || UNAVAILABLE) : profile?.email || UNAVAILABLE}
                        </p>
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          )}

          <p className="pt-[30px] font-['Inter'] text-[15px] text-text-secondary">
            Keep your contact information up to date.
          </p>
        </section>
      </main>

      <ConfirmLogoutDialog
        open={logoutOpen}
        onClose={handleLogoutClose}
        onLogout={handleLogout}
      />

      <div className="pt-6">
        {!isInstructor && (
          <SiteFooter accountLabel="My account" accountPath="/account-profile" />
        )}
        {isInstructor && <SiteFooter />}
      </div>
    </div>
  )
}
