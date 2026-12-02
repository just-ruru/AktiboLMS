import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Navbar } from '../components/ui/Navbar'
import { SiteFooter } from '../components/ui/SiteFooter'
import { ConfirmLogoutDialog } from '../components/overlays/ConfirmLogoutDialog'
import { backend } from '../lib/backendAdapter'

const DETAIL_ROWS = [
  [
    {
      label: 'First name',
    },
    {
      label: 'Last name',
    },
  ],
  [
    {
      label: 'Email address',
    },
  ],
]

const UNAVAILABLE = 'Not available'

export function InstructorAccountProfile() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [logoutOpen, setLogoutOpen] = useState(false)

  const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : ''

  useEffect(() => {
    let active = true
    backend
      .getProfile()
      .then((loaded) => {
        if (active) setProfile(loaded)
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'We couldn’t load your profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar accountName="Instructor account" accountPath="/account/instructor-profile" />

      <section className="bg-aktif-navy lg:h-[208px] lg:overflow-hidden">
        <div className="mx-auto flex min-h-[176px] w-full max-w-page flex-col items-start gap-[10px] px-6 pb-[33px] pt-[27px] lg:px-[72px]">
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

            <img src="/assets/instructor-avatar.svg" alt="" className="shrink-0" />

            <p className="font-['Inter'] text-[12px] font-semibold text-text-secondary">
              INSTRUCTOR ACCOUNT
            </p>

            <p className="font-['Inter'] text-[28px] font-semibold leading-[1.4] text-text-secondary">
              {loading ? 'Loading profile' : fullName || UNAVAILABLE}
            </p>

            {profile?.email && (
              <p className="break-all font-['Inter'] text-[14px] text-text-secondary">
                {profile.email}
              </p>
            )}

            <div className="h-px w-full bg-border-light" />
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

        <section className="flex min-w-0 flex-1 flex-col gap-6 rounded-2xl border border-border-light bg-white px-8 pb-[78px] pt-7 lg:h-[613px]">
          <div className="flex min-h-[72px] flex-col gap-6 border-b border-border-light pb-[9px] sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="font-['Inter'] text-[26px] font-semibold text-text-primary">
                Account Details
              </h2>

              <p className="mt-1 font-['Inter'] text-[15px] text-text-secondary">
                Your personal and contact information.
              </p>
            </div>

          </div>

          <div className="flex flex-col">
            {loading && (
              <p className="font-['Inter'] text-[14px] text-text-secondary">
                Loading account details…
              </p>
            )}

            {error && (
              <p role="alert" className="font-['Inter'] text-[14px] text-state-danger">
                {error}
              </p>
            )}

            {DETAIL_ROWS.map((row) => (
              <div
                className="grid grid-cols-1 gap-8 border-b border-border-light md:grid-cols-2"
                key={row.map((field) => field.label).join('-')}
              >
                {row.map(({ label }) => (
                  <div className="min-h-[112px] pt-5" key={label}>
                    <p className="font-['Inter'] text-[14px] font-medium text-text-secondary">
                      {label}
                    </p>

                    <p className="mt-2 font-['Inter'] text-[18px] text-text-secondary">
                      {label === 'First name'
                        ? profile?.firstName || UNAVAILABLE
                        : label === 'Last name'
                          ? profile?.lastName || UNAVAILABLE
                          : profile?.email || UNAVAILABLE}
                    </p>
                  </div>
                ))}
              </div>
            ))}
          </div>

          <p className="pt-[30px] font-['Inter'] text-[15px] text-text-secondary">
            Keep your contact information up to date.
          </p>
        </section>
      </main>

      <ConfirmLogoutDialog
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        onLogout={() => {
          setLogoutOpen(false)
          backend.logout()
          navigate('/login')
        }}
      />

      <div className="pt-6">
        <SiteFooter />
      </div>
    </div>
  )
}
