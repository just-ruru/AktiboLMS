import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Button } from '../../components/ui/Button'
import { CodeActivity } from '../../components/student/CodeActivity'
import { LessonMedia } from '../../components/student/LessonMedia'
import { QuickCheck } from '../../components/student/QuickCheck'
import { parseQuickCheckQuestions } from '../../components/student/quickCheckUtils'
import { backend } from '../../lib/backendAdapter'
/**
 * Figma frame 109:118 — "Student · Interactive lesson".
 *
 * Shows published lesson blocks, module navigation, and completion controls.
 *
 * Published lesson blocks and completion status are loaded from the backend.
 * Query parameters select the course/module and optionally a lesson; no props are required.
 *
 * Layout notes: the desktop frame uses fixed pixel widths, but the page must stay
 * within the viewport at narrow widths, so containers use max-width and side-by-side
 * regions stack below the lg breakpoint.
 */

export function StudentInteractiveLesson() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const courseId = Number(searchParams.get('courseId'))
  const moduleId = Number(searchParams.get('moduleId'))
  const lessonId = Number(searchParams.get('lessonId'))
  const [modules, setModules] = useState([])
  const [lessons, setLessons] = useState([])
  const [blocks, setBlocks] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [module, setModule] = useState(null)
  const [lesson, setLesson] = useState(null)
  const [lessonProgress, setLessonProgress] = useState(null)
  const [loadedRequestKey, setLoadedRequestKey] = useState(null)
  const requestKey = `${courseId}:${moduleId}:${lessonId}`
  const loading = Boolean(courseId && moduleId) && loadedRequestKey !== requestKey
  const [savingProgress, setSavingProgress] = useState(false)
  const [submittingQuizId, setSubmittingQuizId] = useState(null)
  const [answersByQuiz, setAnswersByQuiz] = useState({})
  const [quizResults, setQuizResults] = useState({})
  const [error, setError] = useState('')
  const [completed, setCompleted] = useState(false)
  // Module completion is only enabled after every currently loaded quiz has a passing result.
  const quizzesPassed = quizzes.every((quiz) => quizResults[quiz.id]?.passed === true)
  // Blocks and quizzes use separate endpoints, so combine them before ordering the lesson flow.
  const orderedActivities = [
    ...blocks.map((activity) => ({ ...activity, activityKind: 'BLOCK' })),
    ...quizzes.map((activity) => ({ ...activity, activityKind: 'QUIZ' })),
  ].sort((first, second) => {
    const firstOrder = Number.isInteger(first.sequenceOrder)
      ? first.sequenceOrder
      : Number.MAX_SAFE_INTEGER
    const secondOrder = Number.isInteger(second.sequenceOrder)
      ? second.sequenceOrder
      : Number.MAX_SAFE_INTEGER
    return firstOrder - secondOrder
  })

  useEffect(() => {
    if (!courseId || !moduleId) return

    let active = true
    const lessonRequests = lessonId
      ? Promise.all([
          backend.getCourseModules(courseId),
          backend.getModuleLessons(courseId, moduleId),
          backend.getLessonContentBlocks(courseId, moduleId, lessonId),
          backend.getLessonQuizzes(courseId, moduleId, lessonId),
          backend.getLessonProgress(courseId, moduleId, lessonId),
        ])
      : Promise.all([
          backend.getCourseModules(courseId),
          backend.getLessonContent(courseId, moduleId),
          backend.getModuleQuizzes(courseId, moduleId),
        ])

    // The request shape differs for lesson detail versus legacy module-level content.
    lessonRequests
      .then((response) => {
        if (!active) return
        setError('')
        const [courseModules, lessonData, lessonBlocks, lessonQuizzes, progressData] = lessonId
          ? response
          : [response[0], null, response[1], response[2], null]
        setModules(courseModules)
        setModule(courseModules.find((item) => item.id === moduleId) ?? null)
        if (lessonId) {
          const currentLesson = lessonData.find((item) => item.id === lessonId)
          if (!currentLesson) {
            throw new Error('This lesson is unavailable. It may be unpublished or belong to another module.')
          }
          setLesson(currentLesson)
          setLessons(lessonData)
        }
        if (!lessonId) {
          setLesson(null)
          setLessons([])
        }
        setBlocks(lessonBlocks)
        setQuizzes(lessonQuizzes)
        setLessonProgress(progressData)
      })
      .catch((cause) => {
        if (active) {
          setLesson(null)
          setLessonProgress(null)
          setLessons([])
          setError(cause instanceof Error ? cause.message : 'We couldn’t load this lesson.')
        }
      })
      .finally(() => {
        if (active) setLoadedRequestKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [courseId, moduleId, lessonId, requestKey])

  function chooseAnswer(quizId, questionIndex, optionIndex) {
    setAnswersByQuiz((current) => {
      const currentAnswers = current[quizId] ?? []
      const answers = [...currentAnswers]
      answers[questionIndex] = optionIndex
      return { ...current, [quizId]: answers }
    })
    setQuizResults((current) => {
      const next = { ...current }
      // An edited answer invalidates that quiz's prior server result.
      delete next[quizId]
      return next
    })
  }

  async function checkAnswers(quiz) {
    const questions = parseQuickCheckQuestions(quiz.questionsJson) ?? []
    const answers = answersByQuiz[quiz.id] ?? []
    if (questions.length === 0 || questions.some((_, index) => !Number.isInteger(answers[index]))) {
      setError('Choose an answer for each question before checking your work.')
      return
    }

    setError('')
    setSubmittingQuizId(quiz.id)
    try {
      const result = await backend.submitQuiz(quiz.id, answers)
      setQuizResults((current) => ({ ...current, [quiz.id]: result }))
      if (result.passed && lessonId) await refreshLessonProgress()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t submit your answers.')
    } finally {
      setSubmittingQuizId(null)
    }
  }

  async function markComplete() {
    setError('')
    setSavingProgress(true)

    try {
      await backend.updateModuleProgress(courseId, moduleId, 'COMPLETED')
      setCompleted(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t save your progress.')
    } finally {
      setSavingProgress(false)
    }
  }

  async function refreshLessonProgress() {
    try {
      const progress = await backend.getLessonProgress(courseId, moduleId, lessonId)
      setLessonProgress(progress)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t refresh lesson progress.')
    }
  }

  async function completeBlock(block) {
    setError('')
    try {
      const progress = await backend.completeLessonBlock(courseId, moduleId, lessonId, block.id)
      setLessonProgress(progress)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t save activity progress.')
    }
  }

  function isActivityCompleted(activityKind, activityId) {
    return lessonProgress?.activities?.some(
      (activity) =>
        activity.activityType === activityKind &&
        activity.activityId === activityId &&
        activity.completed,
    ) ?? false
  }

  const currentLessonIndex = lessons.findIndex((item) => item.id === lessonId)
  const nextLesson = currentLessonIndex >= 0 ? lessons[currentLessonIndex + 1] : null
  const continuationUrl = nextLesson
    ? `/courses/lessons?courseId=${courseId}&moduleId=${moduleId}&lessonId=${nextLesson.id}`
    : `/courses/modules?courseId=${courseId}`

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses/lessons" />

      <section className="bg-aktif-navy px-6 pb-[36px] pt-[22px] lg:px-[72px]">
        <div className="flex flex-col gap-[9px]">
          <p className="font-display text-[12px] font-bold tracking-wide text-aktif-gold whitespace-nowrap">
            STUDENT WORKSPACE
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-[12px] lg:gap-0 w-full">
            <div className="flex items-center gap-2">
              <Link
                to="/courses"
                className="flex items-center gap-1.5 font-display text-[13px] font-bold text-aktif-gold hover:text-aktif-gold/80 transition-colors"
              >
                ← Courses
              </Link>
              <span className="text-aktif-gold/50">/</span>
              <Link
                to={`/courses/modules?courseId=${courseId}`}
                className="font-display text-[13px] font-bold text-text-inverse hover:text-aktif-gold transition-colors"
              >
                {module?.courseCode || 'Course'}
              </Link>
              <span className="text-aktif-gold/50">/</span>
              <span className="font-display text-[13px] font-bold text-text-inverse">{module?.moduleTitle || 'Lesson'}</span>
            </div>
            <h1 className="font-['Castoro_Titling'] whitespace-normal text-[34px] leading-tight text-text-inverse sm:text-[40px]">
              {lesson?.title || module?.moduleTitle || 'Interactive lesson'}
            </h1>

            <div className="self-start lg:self-auto">
              {lessonId ? (
                <div
                  role="status"
                  className="flex min-h-12 w-full max-w-[280px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-4 text-center font-display text-[13px] font-bold text-black"
                >
                  {lessonProgress?.completed
                    ? 'LESSON COMPLETED'
                    : lessonProgress
                      ? `${lessonProgress.completedActivities}/${lessonProgress.totalActivities} ACTIVITIES COMPLETE`
                      : 'LOADING PROGRESS…'}
                </div>
              ) : (
                <Button
                  type="button"
                  variant="primary"
                  disabled={!module || completed || savingProgress || !quizzesPassed}
                  onClick={() => void markComplete()}
                  className="min-h-12 w-full max-w-[280px] px-4 font-display text-[13px] font-bold leading-[1.5] text-black whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingProgress ? 'SAVING…' : completed ? 'COMPLETED' : 'MARK COMPLETE'}
                </Button>
              )}
            </div>
          </div>

          <p className="font-display text-[14px] leading-[1.5] text-[#d1d8ee] whitespace-pre-line">
            {module &&
              `${lesson ? `Lesson ${lesson.sequenceOrder} · ` : ''}Module ${module.sequenceOrder} · ${orderedActivities.length} activities`}
          </p>

          {lessonId && lessonProgress && lessonProgress.totalActivities && lessonProgress.totalActivities > 0 && (
            <div className="mt-3 w-full">
              <p className="font-display text-[11px] font-bold text-text-secondary mb-1">
                Lesson progress
              </p>
              <div className="w-full h-2 bg-surface-light rounded-full overflow-hidden">
                <div
                  className="h-full bg-aktif-gold transition-all duration-500"
                  style={{
                    width: lessonProgress.completed
                      ? '100%'
                      : `${Math.round(
                          (lessonProgress.completedActivities / lessonProgress.totalActivities) *
                            100,
                        )}%`,
                  }}
                />
              </div>
              <p className="font-display text-[11px] text-text-secondary mt-1 text-right">
                {lessonProgress.completed
                  ? '100% complete'
                  : `${Math.round(
                      (lessonProgress.completedActivities / lessonProgress.totalActivities) *
                        100,
                    )}% complete`}
              </p>
            </div>
          )}
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-4 pt-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 pb-10 lg:flex-row lg:items-start">
          {error && (
            <p role="alert" className="basis-full font-display text-[14px] text-state-danger">
              {error}
            </p>
          )}
          <aside className="flex w-full shrink-0 flex-col items-start gap-4 rounded-2xl border border-border-light bg-surface-white p-5 lg:w-[288px]">
            <div>
              <p className="font-display text-[12px] font-bold tracking-wide text-aktif-navy whitespace-nowrap">
                MODULES
              </p>
              <h2 className="mt-1 font-display text-[17px] font-bold leading-[1.4] text-text-primary">
                {module ? 'Course modules' : 'Choose a course module'}
              </h2>
            </div>

            <div className="flex w-full flex-col gap-2">
              {modules.map((item) => (
                <div
                  className="flex w-full flex-col gap-2 rounded-xl border border-border-light bg-surface-white p-3"
                  key={item.id}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-surface-light">
                      <p className="font-display text-[12px] font-bold text-text-secondary whitespace-nowrap">
                        {String(item.sequenceOrder).padStart(2, '0')}
                      </p>
                    </div>

                    <h3 className="min-w-0 pt-1 font-display text-[14px] font-bold leading-snug text-text-primary">
                      {item.moduleTitle}
                    </h3>
                  </div>

                  <div className="pl-11">
                    <p className="font-display text-[13px] leading-[1.5] text-text-secondary whitespace-pre-wrap">
                      {item.published ? 'Published' : 'Draft'}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border-light pt-4">
              <p className="font-display text-[12px] font-bold tracking-wide text-text-secondary whitespace-nowrap">
                ACTIVITY CHECKS
              </p>
              <p className="mt-2 font-display text-[14px] leading-relaxed text-text-secondary">
                {lessonId && lessonProgress?.completed
                  ? 'Lesson completed. Your progress is saved.'
                  : lessonId && lessonProgress
                    ? 'Complete each activity to finish this lesson.'
                    : completed
                  ? 'Module completed'
                  : quizzes.length > 0 && !quizzesPassed
                    ? 'Pass each quick check before marking this module complete.'
                    : 'Progress is saved when you mark the module complete.'}
              </p>
            </div>
          </aside>

          <div className="flex w-full min-w-0 flex-col gap-6 lg:flex-1">
            <section className="flex w-full flex-col items-start gap-5 rounded-2xl border border-border-light bg-surface-white p-5 sm:p-7">
              <p className="font-display text-[12px] font-bold tracking-wide text-text-secondary">
                LESSON CONTENT
              </p>
              {loading ? (
              <p className="font-display text-[14px] text-text-secondary">Loading lesson…</p>
              ) : orderedActivities.length > 0 ? (
              <>
                {orderedActivities.map((activity) =>
                  activity.activityKind === 'QUIZ' ? (
                    <QuickCheck
                      key={`quiz-${activity.id}`}
                      quiz={activity}
                      answers={answersByQuiz[activity.id] ?? []}
                      result={quizResults[activity.id]}
                      submitting={submittingQuizId === activity.id}
                      onChooseAnswer={(questionIndex, optionIndex) =>
                        chooseAnswer(activity.id, questionIndex, optionIndex)
                      }
                      onSubmit={() => void checkAnswers(activity)}
                    />
                  ) : activity.blockType === 'CODE' ? (
                    <CodeActivity
                      key={`code-${activity.id}`}
                      courseId={courseId}
                      moduleId={moduleId}
                      lessonId={lessonId}
                      block={activity}
                      onProgressUpdated={refreshLessonProgress}
                    />
                  ) : (
                    <article
                      key={`block-${activity.id}`}
                      className="w-full mb-8"
                    >
                      <h2 className="font-display text-[20px] font-bold text-text-primary">
                        {activity.title || activity.blockType}
                      </h2>
                      {activity.blockType === 'IMAGE' || activity.blockType === 'VIDEO' ? (
                        <LessonMedia block={activity} />
                      ) : (
                        <p className="mt-3 max-w-[72ch] whitespace-pre-wrap font-display text-[16px] leading-relaxed text-text-primary">
                          {activity.content}
                        </p>
                      )}
                      {lessonId &&
                        (activity.blockType === 'IMAGE' || activity.blockType === 'VIDEO') && (
                          <Button
                            type="button"
                            variant="secondary"
                            disabled={isActivityCompleted('BLOCK', activity.id)}
                            onClick={() => void completeBlock(activity)}
                            className="mt-4 min-h-11 px-4 font-display text-[13px] font-bold text-aktif-navy border border-aktif-navy disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isActivityCompleted('BLOCK', activity.id) ? 'COMPLETED' : 'MARK COMPLETE'}
                          </Button>
                        )}
                    </article>
                  ),
                )}
              </>
              ) : (
              <p className="font-display text-[14px] leading-[1.5] text-text-primary">
                No published lesson content or checks are available for this module yet.
              </p>
              )}
            </section>

            {lessonId && lessonProgress?.completed && (
              <Button
                type="button"
                variant="primary"
                onClick={() => navigate(continuationUrl)}
                className="min-h-12 self-start px-5 font-display text-[13px] font-bold text-black"
              >
                {nextLesson ? 'CONTINUE TO NEXT LESSON' : 'RETURN TO ACTIVITIES'}
              </Button>
            )}
          </div>
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}
