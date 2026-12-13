import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Button } from '../../components/ui/Button'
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
 * Loads progress, enrollments, submissions, and quiz attempts for the signed-in student.
 */

export function StudentProgress() {
  const [progress, setProgress] = useState([])
  const [enrollments, setEnrollments] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [quizAttempts, setQuizAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('overview')
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    const session = backend.getSession()
    Promise.all([
      backend.getMyProgress(),
      backend.getMyEnrollments(),
      session ? backend.getStudentSubmissions(session.user.id) : Promise.resolve([]),
      session ? backend.getStudentQuizAttempts(session.user.id) : Promise.resolve([]),
    ])
      .then(([records, enrs, subs, attempts]) => {
        if (!active) return
        setProgress(records)
        setEnrollments(enrs.filter((e) => e.status !== 'CANCELLED'))
        setSubmissions(subs)
        setQuizAttempts(attempts)
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'We couldn\'t load progress.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  const completedCount = progress.filter((item) => item.status === 'COMPLETED').length

  function handleContinueLearning() {
    // Find first incomplete module from enrollments
    const incompleteProgress = progress.find((p) => p.status !== 'COMPLETED' && p.moduleId && p.courseId)
    if (incompleteProgress) {
      navigate(`/courses/lessons?courseId=${incompleteProgress.courseId}&moduleId=${incompleteProgress.moduleId}`)
      return
    }
    // Fallback: first enrolled course with modules
    const firstEnrolled = enrollments[0]
    if (firstEnrolled) {
      navigate(`/courses/modules?courseId=${firstEnrolled.courseId}`)
      return
    }
    navigate('/courses/enroll')
  }

  const tabContent = {
    overview: (
      <>
        <div className="flex w-full flex-col items-start gap-[24px] lg:flex-row lg:flex-wrap">
          {['MODULES COMPLETE', 'QUICK CHECK AVERAGE', 'PRACTICE COMPLETED', 'LEARNING TIME'].map(
            (label) => (
              <div
                className="bg-surface-white border border-border-light border-solid flex min-h-[156px] w-full flex-col items-start gap-[13px] overflow-clip rounded-[16px] px-[20px] pb-[18px] pt-[16px] lg:w-[304px]"
                key={label}
              >
                <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">{label}</p>
                <p className="font-display text-[26px] font-bold leading-[1.5] text-text-primary">
                  {label === 'MODULES COMPLETE' && !loading ? completedCount : '—'}
                </p>
                <p className="font-display text-[12px] leading-[1.5] text-text-secondary whitespace-pre-wrap">
                  {label === 'MODULES COMPLETE'
                    ? loading ? 'Loading progress records…' : `${completedCount} of ${progress.length} module progress records across your courses`
                    : 'Not included in current progress data'}
                </p>
              </div>
            ),
          )}
        </div>

        <section className="bg-surface-white border border-border-light border-solid flex flex-col gap-[13px] h-[176px] items-start overflow-clip pb-[43px] pt-[18px] px-[24px] relative rounded-[16px] shrink-0 w-full">
          <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">YOUR COURSES</p>
          <h2 className="font-display text-[20px] font-bold text-text-primary whitespace-nowrap">Module completion</h2>
          <p className="font-display text-[14px] leading-[1.5] text-text-primary whitespace-pre-wrap">
            {loading ? 'Loading your recorded progress…' : `${progress.length} module progress records are saved across your courses.`}
          </p>
        </section>

        <section className="bg-surface-white border border-border-light border-solid flex flex-col gap-[13px] h-[176px] items-start overflow-clip pb-[43px] pt-[18px] px-[24px] relative rounded-[16px] shrink-0 w-full">
          <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">RECENT ACTIVITY</p>
          <h2 className="font-display text-[20px] font-bold text-text-primary whitespace-nowrap">Activity not available</h2>
          <p className="font-display text-[14px] leading-[1.5] text-text-primary whitespace-pre-wrap">
            {progress.length
              ? `${completedCount} modules completed · ${progress.length - completedCount} in progress`
              : 'No module progress has been recorded yet. Start a lesson to record your first completion.'}
          </p>
        </section>
      </>
    ),
    activity: (
      <div className="flex w-full flex-col gap-4">
        {loading ? (
          <p className="font-display text-[14px] text-text-secondary">Loading activity…</p>
        ) : submissions.length > 0 ? (
          <ul className="divide-y border border-border-light rounded-xl bg-surface-white overflow-hidden">
            {submissions.slice(0, 20).map((sub) => (
              <li key={sub.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="font-display text-[14px] font-bold text-text-primary">
                    Code activity: {sub.language}
                  </p>
                  <p className="font-display text-[13px] text-text-secondary">
                    {sub.status === 'COMPLETED' ? '✓ Passed' : '✗ Failed'} · Exit code: {sub.exitCode ?? '—'}
                  </p>
                </div>
                <p className="font-display text-[13px] font-bold text-aktif-gold">
                  {sub.passed ? 'PASSED' : 'FAILED'}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-display text-[14px] text-text-secondary">No code activity submissions yet. Run code in a lesson to see it here.</p>
        )}
      </div>
    ),
    quizzes: (
      <div className="flex w-full flex-col gap-4">
        {loading ? (
          <p className="font-display text-[14px] text-text-secondary">Loading quiz results…</p>
        ) : quizAttempts.length > 0 ? (
          <ul className="divide-y border border-border-light rounded-xl bg-surface-white overflow-hidden">
            {quizAttempts.slice(0, 20).map((attempt) => (
              <li key={attempt.attemptId} className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="font-display text-[14px] font-bold text-text-primary">Quiz Attempt</p>
                  <p className="font-display text-[13px] text-text-secondary">
                    Score: {attempt.score}/{attempt.totalQuestions} ({Math.round((attempt.score / attempt.totalQuestions) * 100)}%)
                  </p>
                </div>
                <p className="font-display text-[13px] font-bold">
                  {attempt.passed ? <span className="text-state-success">PASSED</span> : <span className="text-state-danger">FAILED</span>}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-display text-[14px] text-text-secondary">No quiz attempts yet. Take a quiz in a lesson to see results here.</p>
        )}
      </div>
    ),
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses/progress" />

      <section className="bg-aktif-navy px-6 pb-[36px] pt-[22px] lg:px-[72px]">
        <div className="flex flex-col gap-[9px]">
          <p className="font-display text-[11px] font-bold text-aktif-gold whitespace-nowrap">STUDENT WORKSPACE</p>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-[12px] lg:gap-0 w-full">
            <div className="flex items-center gap-2">
              <Link
                to="/courses"
                className="flex items-center gap-1.5 font-display text-[13px] font-bold text-aktif-gold hover:text-aktif-gold/80 transition-colors"
              >
                ← Courses
              </Link>
              <span className="text-aktif-gold/50">/</span>
              <span className="font-display text-[13px] font-bold text-text-inverse">Progress</span>
            </div>
            <h1 className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-text-inverse sm:text-[36px] whitespace-normal">
              Your learning progress
            </h1>

            <div className="self-start lg:self-auto">
              <Button variant="primary" type="button" className="w-[264px]" onClick={handleContinueLearning}>
                CONTINUE LEARNING
              </Button>
            </div>
          </div>

          <p className="font-display text-[13px] leading-[1.5] text-[#d1d8ee] whitespace-pre-line">
            Your learning journey at a glance
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-6 pt-[32px] lg:px-[72px]">
        <div className="mx-auto flex w-full max-w-[1296px] flex-col gap-[32px] pb-[40px]">
          <div className="flex w-full flex-col gap-[16px] sm:flex-row sm:flex-wrap" role="tablist">
            {[
              { id: 'overview', label: 'OVERVIEW' },
              { id: 'activity', label: 'ACTIVITY HISTORY' },
              { id: 'quizzes', label: 'QUIZ RESULTS' },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full sm:w-auto sm:px-6 rounded-[9px] border font-display text-[14px] font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                  activeTab === tab.id
                    ? 'border-aktif-navy bg-aktif-navy text-text-inverse'
                    : 'border-border-light bg-surface-white text-aktif-navy hover:border-aktif-navy'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {error && <p role="alert" className="font-display text-[12px] text-state-danger">{error}</p>}

          {tabContent[activeTab] || tabContent.overview}
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}