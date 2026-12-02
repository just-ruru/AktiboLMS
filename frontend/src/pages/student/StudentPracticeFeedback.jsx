import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
/**
 * Figma frame 140:254 — "Student · Practice feedback".
 *
 * Reproduces the practice feedback frame panel for panel: page introduction band,
 * quick-check navigation, question panel, answer options (A / B), feedback and
 * the next-question action.
 *
 * Practice content (question text, answers, feedback, scores) has no backend
 * endpoint at all, so every record value is expressed as neutral content inside
 * the reproduced structure. No question, answer or score is presented as real
 * data, and no attempt result is claimed.
 */

export function StudentPracticeFeedback() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses/practice/feedback" />

      <section className="bg-aktif-navy px-0 py-[22px]">
        <div className="mx-auto flex min-h-[132px] w-full max-w-page flex-col gap-[9px] px-6 lg:px-[72px]">
          <p className="font-display text-[11px] font-bold text-aktif-gold whitespace-nowrap">
            STUDENT WORKSPACE
          </p>

          <div className="flex w-full flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-text-inverse sm:text-[36px]">
              Practice feedback
            </h1>

            <button
              className="flex h-12 w-full max-w-[264px] shrink-0 items-center justify-center rounded-[9px] border border-border-light bg-surface-white font-display text-[12px] font-bold leading-[1.5] text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              type="button"
            >
              BACK TO LESSON
            </button>
          </div>

          <p className="font-display text-[13px] leading-[1.5] text-[#d1d8ee] whitespace-pre-line">
            Practice · Answer options · Feedback
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-6 pt-[32px] lg:px-[72px]">
        <div className="mx-auto flex w-full max-w-[1296px] flex-col gap-[32px] pb-[40px]">
          <section className="flex min-h-[202px] w-full flex-col items-start gap-[17px] rounded-[16px] border border-border-light bg-surface-white px-[24px] pb-[22px] pt-[16px]">
            <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">
              QUICK CHECK
            </p>

            <h2 className="font-display text-[15px] font-bold text-text-primary whitespace-nowrap">
              Question not available
            </h2>

            <div className="w-full pt-[2px]">
              <p className="w-full max-w-[904px] font-display text-[14px] leading-[1.5] text-text-primary">
                The backend does not provide practice questions, so no question can be shown yet.
              </p>
            </div>

            <div className="flex w-full flex-wrap items-start gap-[16px]">
              <button
                className="flex h-11 w-full items-center justify-center rounded-[9px] border border-border-light bg-surface-white font-display text-[12px] font-bold leading-[1.5] text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:w-[144px]"
                type="button"
              >
                A
              </button>

              <button
                className="flex h-11 w-full items-center justify-center rounded-[9px] border border-border-light bg-surface-white font-display text-[12px] font-bold leading-[1.5] text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:w-[176px]"
                type="button"
              >
                B
              </button>

              <a
                href="/courses/practice/feedback"
                className="flex h-11 w-full items-center justify-center rounded-[9px] border border-black bg-aktif-gold font-display text-[12px] font-bold leading-[1.5] text-black hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:w-[264px]"
              >
                NEXT QUESTION
              </a>
            </div>

            <div className="w-full">
              <p className="font-display text-[10px] leading-[1.5] text-text-secondary whitespace-nowrap">
                Answer result not saved
              </p>
            </div>
          </section>
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}
