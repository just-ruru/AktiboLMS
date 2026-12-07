import { useEffect, useState } from 'react'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { backend } from '../../lib/backendAdapter'
/**
 * Figma frame 140:2 — "Student · Progress".
 *
 * Reproduces the learning-progress frame panel for panel: page introduction band,
 * learning-view tabs, stat tiles, progress-by-course, recommendation and recent
 * activity.
 *
 * Completion records are loaded from the backend. Time and quiz metrics remain
 * unavailable because the current progress response does not provide them.
 *
 * Layout notes: containers use max-width and side-by-side regions stack below the
 * lg breakpoint so the page stays within the viewport at narrow widths.
 */

export function StudentProgress() {
  const [progress, setProgress] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    backend
      .getMyProgress()
      .then((records) => {
        if (active) setProgress(records)
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'We couldn’t load progress.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const completedCount = progress.filter((item) => item.status === 'COMPLETED').length

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses/progress" />

      <section className="bg-aktif-navy px-6 pb-[36px] pt-[22px] lg:px-[72px]">
        <div className="flex flex-col gap-[9px]">
          <p className="font-display text-[11px] font-bold text-aktif-gold whitespace-nowrap">
            STUDENT WORKSPACE
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-[12px] lg:gap-0 w-full">
            <h1 className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-text-inverse sm:text-[36px] whitespace-normal">
              Your learning progress
            </h1>

            <div className="self-start lg:self-auto">
              <button
                className="bg-aktif-gold border border-black border-solid flex h-[48px] items-center justify-center overflow-clip relative rounded-[9px] shrink-0 w-[264px] font-display text-[12px] font-bold leading-[1.5] text-black whitespace-nowrap hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                type="button"
              >
                CONTINUE LEARNING
              </button>
            </div>
          </div>

          <p className="font-display text-[13px] leading-[1.5] text-[#d1d8ee] whitespace-pre-line">
            Your learning journey at a glance
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-6 pt-[32px] lg:px-[72px]">
        <div className="mx-auto flex w-full max-w-[1296px] flex-col gap-[32px] pb-[40px]">
          <div className="flex w-full flex-col gap-[16px] sm:flex-row sm:flex-wrap">
            <button
              className="bg-surface-white border border-border-light border-solid flex h-11 w-full items-center justify-center overflow-clip relative rounded-[9px] font-display text-[12px] font-bold leading-[1.5] text-aktif-navy whitespace-nowrap hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:w-auto sm:px-6"
              type="button"
            >
              OVERVIEW
            </button>

            <button
              className="bg-surface-white border border-border-light border-solid flex h-11 w-full items-center justify-center overflow-clip relative rounded-[9px] font-display text-[12px] font-bold leading-[1.5] text-aktif-navy whitespace-nowrap hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:w-auto sm:px-6"
              type="button"
            >
              ACTIVITY HISTORY
            </button>

            <button
              className="bg-surface-white border border-border-light border-solid flex h-11 w-full items-center justify-center overflow-clip relative rounded-[9px] font-display text-[12px] font-bold leading-[1.5] text-aktif-navy whitespace-nowrap hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:w-auto sm:px-6"
              type="button"
            >
              QUIZ RESULTS
            </button>
          </div>

          {error && <p role="alert" className="font-display text-[12px] text-state-danger">{error}</p>}

          <div className="flex w-full flex-col items-start gap-[24px] lg:flex-row lg:flex-wrap">
            {['MODULES COMPLETE', 'QUICK CHECK AVERAGE', 'PRACTICE COMPLETED', 'LEARNING TIME'].map(
              (label) => (
                <div
                  className="bg-surface-white border border-border-light border-solid flex min-h-[156px] w-full flex-col items-start gap-[13px] overflow-clip rounded-[16px] px-[20px] pb-[18px] pt-[16px] lg:w-[304px]"
                  key={label}
                >
                  <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">
                    {label}
                  </p>

                  <p className="font-display text-[26px] font-bold leading-[1.5] text-text-primary">
                    {label === 'MODULES COMPLETE' && !loading ? completedCount : '—'}
                  </p>

                  <p className="font-display text-[12px] leading-[1.5] text-text-secondary whitespace-pre-wrap">
                    {label === 'MODULES COMPLETE'
                      ? loading
                        ? 'Loading progress records…'
                        : `${completedCount} of ${progress.length} module progress records across your courses`
                      : 'Not included in current progress data'}
                  </p>
                </div>
              ),
            )}
          </div>

          <section className="bg-surface-white border border-border-light border-solid flex flex-col gap-[13px] h-[176px] items-start overflow-clip pb-[43px] pt-[18px] px-[24px] relative rounded-[16px] shrink-0 w-full">
            <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">
              YOUR COURSES
            </p>

            <h2 className="font-display text-[20px] font-bold text-text-primary whitespace-nowrap">
              Module completion
            </h2>

            <p className="font-display text-[14px] leading-[1.5] text-text-primary whitespace-pre-wrap">
              {loading
                ? 'Loading your recorded progress…'
                : `${progress.length} module progress records are saved across your courses.`}
            </p>
          </section>

          <section className="bg-surface-white border border-border-light border-solid flex flex-col gap-[13px] h-[176px] items-start overflow-clip pb-[43px] pt-[18px] px-[24px] relative rounded-[16px] shrink-0 w-full">
            <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">
              RECENT ACTIVITY
            </p>

            <h2 className="font-display text-[20px] font-bold text-text-primary whitespace-nowrap">
              Activity not available
            </h2>

            <p className="font-display text-[14px] leading-[1.5] text-text-primary whitespace-pre-wrap">
              {progress.length
                ? `${completedCount} modules completed · ${progress.length - completedCount} in progress`
                : 'No module progress has been recorded yet. Start a lesson to record your first completion.'}
            </p>
          </section>
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}
