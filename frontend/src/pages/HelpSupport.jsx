import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../components/ui/Navbar'
import { SiteFooter } from '../components/ui/SiteFooter'

const HELP_TOPICS = [
  {
    id: 'join-course',
    question: 'How do I join a course?',
    answer:
      'Sign in to your student account, open Courses, and enter the code shared by your instructor. Check the course preview before confirming.',
    action: {
      label: 'SIGN IN TO VIEW COURSES',
      to: '/login',
    },
  },
  {
    id: 'choose-role',
    question: 'Which role should I choose?',
    answer:
      'Choose the Student role for a student workspace with lessons, practice, and progress. Choose the Instructor role for course authoring and learner analytics.',
    action: {
      label: 'GO TO ROLE SELECTION',
      to: '/choose-role',
    },
  },
  {
    id: 'reset-password',
    question: 'How do I reset my password?',
    answer: 'Password resets are not currently available, so no reset email will be sent.',
    action: {
      label: 'GO TO PASSWORD RECOVERY',
      to: '/forgot-password',
    },
  },
  {
    id: 'run-activity',
    question: 'Why can’t I run an activity?',
    answer: 'Sign in to access published lessons from your course workspace.',
  },
]

/** Help center with a single selected topic and only currently supported actions. */
export function HelpSupport() {
  const [activeTopicId, setActiveTopicId] = useState(HELP_TOPICS[0].id)
  const activeTopic = HELP_TOPICS.find((topic) => topic.id === activeTopicId) ?? HELP_TOPICS[0]

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar />

      <section className="bg-aktif-navy lg:h-[176px]">
        <div className="mx-auto flex w-full max-w-page flex-col gap-2 px-6 pb-5 pt-[22px] lg:h-full">
          <p className="font-display text-[10px] font-bold text-aktif-gold">HELP & SUPPORT</p>

          <h1 className="font-['Castoro_Titling'] text-[36px] leading-[1.2] text-text-inverse">
            A little help, right here
          </h1>

          <p className="font-display text-[13px] text-[#d1d8ee]">
            Find an answer and see which support options are currently available.
          </p>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-page flex-1 flex-col px-6 pt-8">
        <div className="grid w-full grid-cols-1 gap-6 lg:h-[748px] lg:grid-cols-2">
          <section
            aria-labelledby="quick-answer-title"
            className="flex w-full flex-col gap-4 rounded-lg border border-[#dfe5f0] bg-surface-white p-6 lg:h-[748px]"
          >
            <h2
              id="quick-answer-title"
              className="font-display text-[20px] font-bold text-aktif-navy"
            >
              Find a quick answer
            </h2>

            <div className="flex flex-col gap-3">
              {HELP_TOPICS.map((topic) => {
                const isActive = topic.id === activeTopic.id

                return (
                  <button
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActiveTopicId(topic.id)}
                    className={`flex h-11 w-full items-center justify-center rounded-[9px] border px-[10px] font-display text-[11px] font-bold leading-[1.5] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${isActive ? 'border-aktif-navy bg-aktif-navy text-text-inverse' : 'border-[#dfe5f0] bg-surface-white text-aktif-navy hover:border-aktif-navy hover:bg-surface-light'}`}
                    key={topic.id}
                  >
                    {topic.question}
                  </button>
                )
              })}
            </div>

            <div className="flex min-h-[244px] flex-col gap-[14px] rounded-lg bg-surface-light p-5">
              <h3 className="font-display text-[17px] font-bold text-aktif-navy">
                {activeTopic.question}
              </h3>

              <p className="font-display text-[13px] leading-[1.5] text-text-secondary">
                {activeTopic.answer}
              </p>
            </div>

            {activeTopic.action && (
              <Link
                to={activeTopic.action.to}
                className="flex h-11 w-full max-w-[300px] items-center justify-center rounded-[9px] border border-[#dfe5f0] bg-surface-white px-[10px] font-display text-[11px] font-bold leading-[1.5] text-aktif-navy transition-colors duration-200 hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                {activeTopic.action.label}
              </Link>
            )}
          </section>

          <section
            aria-labelledby="support-title"
            className="flex w-full flex-col gap-4 rounded-lg border border-[#dfe5f0] bg-surface-white p-6 lg:h-[748px]"
          >
            <h2 id="support-title" className="font-display text-[20px] font-bold text-aktif-navy">
              Still need a hand?
            </h2>

            <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
              We’re not collecting support details until requests can be delivered.
            </p>

            <p
              role="status"
              aria-live="polite"
              className="rounded-lg border border-[#dfe5f0] bg-surface-light p-4 font-display text-[13px] leading-[1.5] text-text-primary"
            >
              Support requests are not currently available. No message will be sent. Please try
              again later.
            </p>
          </section>
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter />
      </div>
    </div>
  )
}
