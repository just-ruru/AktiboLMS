import { useEffect, useState } from 'react'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Link, useSearchParams } from 'react-router-dom'
import { backend } from '../../lib/backendAdapter'
/**
 * Figma frame 140:506 — "Instructor · Course analytics".
 *
 * Shows instructor-scoped enrollment, module progress, quiz scores, and learner activity.
 * Reads `courseId` from the query string and ignores stale responses after navigation.
 */

export function InstructorCourseAnalytics() {
  const [searchParams] = useSearchParams()
  const courseId = Number(searchParams.get('courseId'))
  const [activeTab, setActiveTab] = useState('overview')
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(Boolean(courseId))
  const [error, setError] = useState('')
  const learners = analytics?.learners ?? []
  const quizPerformance = analytics?.quizPerformance ?? []
  const totalPasses = quizPerformance.reduce((total, quiz) => total + quiz.passCount, 0)

  useEffect(() => {
    if (!courseId) return

    let active = true
    backend
      .getCourseAnalytics(courseId)
      .then((result) => {
        if (active) setAnalytics(result)
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'We couldn’t load analytics.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [courseId])

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/instructor/analytics" navIndicator="full" />

      <section className="flex min-h-[176px] flex-col gap-2 bg-aktif-navy px-6 pb-5 pt-[22px] lg:px-[72px]">
        <p className="font-display text-[10px] font-bold text-aktif-gold">INSTRUCTOR WORKSPACE</p>

        <div className="flex min-h-[60px] items-start justify-between shrink-0 w-full gap-4 flex-wrap sm:flex-nowrap">
          <h1 className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-text-inverse lg:text-[40px]">
            Course performance
          </h1>
        </div>

        <p className="font-display text-[14px] text-[#d1d8ee]">
          View analytics and insights for your courses.
        </p>
      </section>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-6 px-6 pt-[32px] lg:px-[72px]">
        <div className="flex w-full flex-wrap items-start gap-4" role="tablist" aria-label="Course analytics">
          {[
            { id: 'overview', label: 'OVERVIEW' },
            { id: 'learners', label: 'LEARNERS' },
            { id: 'activities', label: 'ACTIVITIES' },
          ].map((tab) => (
            <button
              key={tab.id}
              id={`${tab.id}-tab`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`${tab.id}-panel`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex h-[44px] items-center justify-center rounded-[9px] border px-[10px] py-[10px] text-center font-display text-[12px] font-bold leading-[1.5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                activeTab === tab.id
                  ? 'border-aktif-navy bg-aktif-navy text-text-inverse'
                  : 'border-[#dee4ee] bg-surface-white text-aktif-navy hover:border-aktif-navy'
              }`}
            >
              {tab.label}
            </button>
          ))}

          <Link
            to="/instructor/courses"
            className="flex h-[44px] items-center justify-center rounded-[9px] border border-[#dee4ee] border-solid bg-surface-white px-[10px] py-[10px] text-center font-display text-[12px] font-bold leading-[1.5] text-aktif-navy transition-colors hover:border-[#000e53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            BACK TO COURSES
          </Link>
        </div>

        <section className="flex w-full flex-col gap-4 rounded-lg border border-[#dee4ee] border-solid bg-surface-white p-6 lg:p-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-[21px] font-bold text-text-primary">
              {analytics?.courseCode ? `Analytics · ${analytics.courseCode}` : 'Course analytics'}
            </h2>

            <p className="font-display text-[12px] text-text-secondary">
              {loading ? 'Loading…' : courseId ? 'Summary metrics' : 'No course selected'}
            </p>
          </div>

          {error && <p role="alert" className="font-display text-[12px] text-state-danger">{error}</p>}
          {analytics?.unassignedEnrollmentCount > 0 && (
            <p role="status" className="font-display text-[12px] leading-[1.5] text-state-danger">
              {analytics.unassignedEnrollmentCount} enrollment(s) still need a section assignment, so they
              cannot be listed under a specific instructor. Ask those students to choose your section on
              the course enrollment page.
            </p>
          )}
          <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
            {courseId
              ? 'Progress and quiz results include learners enrolled in your course sections.'
              : 'Choose Analytics from a course card to view learner progress and scores.'}
          </p>

        </section>

        {activeTab === 'overview' && (
          <section
            id="overview-panel"
            role="tabpanel"
            aria-labelledby="overview-tab"
            className="flex w-full flex-col gap-4 rounded-lg border border-[#dee4ee] border-solid bg-surface-white p-6 lg:p-10"
          >
            <h2 className="font-display text-[21px] font-bold text-text-primary">Course overview</h2>
            <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-3">
              <SummaryStat
                label="Enrolled learners"
                value={loading ? '…' : analytics?.activeEnrollmentCount ?? '—'}
              />
              <SummaryStat
                label="Average learner progress"
                value={analytics ? `${analytics.averageProgressPercent}%` : loading ? '…' : '—'}
              />
              <SummaryStat
                label="Average quiz score"
                value={analytics ? `${analytics.averageQuizScorePercent}%` : loading ? '…' : '—'}
              />
            </div>
            <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
              {analytics
                ? `${analytics.moduleCompletionCount} module completions across ${analytics.publishedModuleCount} published modules.`
                : loading ? 'Loading module progress…' : 'No module progress data is available yet.'}
            </p>
          </section>
        )}

        {activeTab === 'learners' && (
          <section
            id="learners-panel"
            role="tabpanel"
            aria-labelledby="learners-tab"
            className="flex w-full flex-col gap-5 rounded-lg border border-[#dee4ee] border-solid bg-surface-white p-6 lg:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[21px] font-bold text-text-primary">Learner summary</h2>
                <p className="mt-1 font-display text-[12px] text-text-secondary">
                  Progress and quiz results for students in your sections.
                </p>
              </div>
              <p className="font-display text-[12px] text-text-secondary">
                {loading ? 'Loading…' : `${learners.length} learners`}
              </p>
            </div>

            <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-3">
              <SummaryStat label="Enrolled learners" value={loading ? '…' : learners.length} />
              <SummaryStat
                label="Average progress"
                value={analytics ? `${analytics.averageProgressPercent}%` : loading ? '…' : '—'}
              />
              <SummaryStat
                label="Average quiz score"
                value={analytics ? `${analytics.averageQuizScorePercent}%` : loading ? '…' : '—'}
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#dee4ee]">
                    <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Learner</th>
                    <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Progress</th>
                    <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Quiz average</th>
                    <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Last recorded progress</th>
                    <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {learners.length ? learners.map((learner) => (
                    <tr key={`${learner.assignmentId}-${learner.studentId}`} className="border-b border-[#dee4ee] last:border-0">
                      <td className="py-3 font-display text-[12px] text-text-primary">
                        <span className="block font-bold">{learner.studentName}</span>
                        <span className="text-text-secondary">
                          {learner.studentCode} · Section {learner.section}
                        </span>
                      </td>
                      <td className="py-3 font-display text-[12px] text-text-primary">
                        {learner.progressPercent}% ({learner.completedModules}/{learner.totalModules})
                      </td>
                      <td className="py-3 font-display text-[12px] text-text-primary">
                        {learner.quizAveragePercent == null ? '—' : `${learner.quizAveragePercent}%`}
                        <span className="block text-text-secondary">{learner.quizAttemptCount} attempts</span>
                      </td>
                      <td className="py-3 font-display text-[12px] text-text-primary">
                        {learner.lastActive ? new Date(learner.lastActive).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 font-display text-[12px] text-text-primary">
                        {learner.enrollmentStatus}
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td className="py-4 font-display text-[12px] text-text-secondary" colSpan={5}>
                        {loading ? 'Loading learners…' : 'No enrolled learners yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {activeTab === 'activities' && (
          <section
            id="activities-panel"
            role="tabpanel"
            aria-labelledby="activities-tab"
            className="flex w-full flex-col gap-5 rounded-lg border border-[#dee4ee] border-solid bg-surface-white p-6 lg:p-10"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[21px] font-bold text-text-primary">Activity summary</h2>
                <p className="mt-1 font-display text-[12px] text-text-secondary">
                  Published quizzes and learner results in your sections.
                </p>
              </div>
              <p className="font-display text-[12px] text-text-secondary">
                {loading ? 'Loading…' : `${quizPerformance.length} quizzes`}
              </p>
            </div>

            <div className="grid w-full grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <SummaryStat label="Published quizzes" value={loading ? '…' : quizPerformance.length} />
              <SummaryStat label="Quiz attempts" value={loading ? '…' : analytics?.quizAttemptCount ?? 0} />
              <SummaryStat
                label="Average score"
                value={analytics ? `${analytics.averageQuizScorePercent}%` : loading ? '…' : '—'}
              />
              <SummaryStat label="Passing attempts" value={loading ? '…' : totalPasses} />
            </div>

            {loading ? (
              <p className="font-display text-[12px] text-text-secondary">Loading activity scores…</p>
            ) : quizPerformance.length ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#dee4ee]">
                      <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Quiz</th>
                      <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Attempts</th>
                      <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Average score</th>
                      <th className="pb-2 font-display text-[11px] font-bold text-text-secondary">Passes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizPerformance.map((quiz) => (
                      <tr key={quiz.quizId} className="border-b border-[#dee4ee] last:border-0">
                        <td className="py-3 font-display text-[12px] text-text-primary">{quiz.title}</td>
                        <td className="py-3 font-display text-[12px] text-text-primary">{quiz.attemptCount}</td>
                        <td className="py-3 font-display text-[12px] text-text-primary">
                          {quiz.averageScorePercent == null ? '—' : `${quiz.averageScorePercent}%`}
                        </td>
                        <td className="py-3 font-display text-[12px] text-text-primary">{quiz.passCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
                No published quizzes or attempts are available yet.
              </p>
            )}
          </section>
        )}
      </main>

      <div className="pt-8">
        <SiteFooter />
      </div>
    </div>
  )
}

function SummaryStat({ label, value }) {
  return (
    <div className="flex min-h-[88px] flex-col justify-center gap-2 rounded-lg border border-[#dee4ee] bg-surface-light p-4">
      <p className="font-display text-[10px] font-bold text-text-secondary">{label}</p>
      <p className="font-display text-[24px] font-bold leading-[1.3] text-text-primary">{value}</p>
    </div>
  )
}
