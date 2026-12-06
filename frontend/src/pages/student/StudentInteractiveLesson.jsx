import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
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
 *
 * Layout notes: the desktop frame uses fixed pixel widths, but the page must stay
 * within the viewport at narrow widths, so containers use max-width and side-by-side
 * regions stack below the lg breakpoint.
 */

export function StudentInteractiveLesson() {
  const [searchParams] = useSearchParams()
  const courseId = Number(searchParams.get('courseId'))
  const moduleId = Number(searchParams.get('moduleId'))
  const lessonId = Number(searchParams.get('lessonId'))
  const [modules, setModules] = useState([])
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
  const quizzesPassed = quizzes.every((quiz) => quizResults[quiz.id]?.passed === true)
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
          if (currentLesson.locked) {
            setLesson(currentLesson)
            throw new Error('This lesson is locked by your instructor.')
          }
          setLesson(currentLesson)
        }
        if (!lessonId) setLesson(null)
        setBlocks(lessonBlocks)
        setQuizzes(lessonQuizzes)
        setLessonProgress(progressData)
      })
      .catch((cause) => {
        if (active) {
          setLesson(null)
          setLessonProgress(null)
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

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses/lessons" />

      <section className="bg-aktif-navy px-6 pb-[36px] pt-[22px] lg:px-[72px]">
        <div className="flex flex-col gap-[9px]">
          <p className="font-display text-[11px] font-bold text-aktif-gold whitespace-nowrap">
            STUDENT WORKSPACE
          </p>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-[12px] lg:gap-0 w-full">
            <h1 className="font-['Castoro_Titling'] text-[32px] leading-[1.5] text-text-inverse sm:text-[36px] whitespace-normal">
              {lesson?.title || module?.moduleTitle || 'Interactive lesson'}
            </h1>

            <div className="self-start lg:self-auto">
              {lessonId ? (
                <div
                  role="status"
                  className="flex min-h-[48px] w-full max-w-[264px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-4 text-center font-display text-[12px] font-bold text-black"
                >
                  {lessonProgress?.completed
                    ? 'LESSON COMPLETED'
                    : lessonProgress
                      ? `${lessonProgress.completedActivities}/${lessonProgress.totalActivities} ACTIVITIES COMPLETE`
                      : 'LOADING PROGRESS…'}
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!module || completed || savingProgress || !quizzesPassed}
                  onClick={() => void markComplete()}
                  className="bg-aktif-gold border border-black border-solid flex h-[48px] w-full max-w-[264px] items-center justify-center overflow-clip relative rounded-[9px] px-4 font-display text-[12px] font-bold leading-[1.5] text-black whitespace-nowrap hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingProgress ? 'SAVING…' : completed ? 'COMPLETED' : 'MARK COMPLETE'}
                </button>
              )}
            </div>
          </div>

          <p className="font-display text-[13px] leading-[1.5] text-[#d1d8ee] whitespace-pre-line">
            {module &&
              `${lesson ? `Lesson ${lesson.sequenceOrder} · ` : ''}Module ${module.sequenceOrder} · ${orderedActivities.length} activities`}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-6 pt-[32px] lg:px-[72px]">
        <div className="mx-auto flex w-full max-w-[1296px] flex-col gap-[32px] pb-[40px] lg:flex-row">
          {error && (
            <p role="alert" className="basis-full font-display text-[12px] text-state-danger">
              {error}
            </p>
          )}
          <aside className="bg-surface-white border border-border-light border-solid flex flex-col gap-[12px] items-start overflow-clip relative rounded-[16px] shrink-0 w-full lg:w-[312px] px-[16px] pb-[68px] pt-[22px]">
            <div className="flex flex-col h-[18px] items-start pl-[8px] w-[80px]">
              <p className="font-display text-[12px] font-bold text-aktif-navy whitespace-nowrap">
                MODULES
              </p>
            </div>

            <div className="flex flex-col min-h-[50px] items-start pl-[8px] pt-[4px] w-full max-w-[143px]">
              <h2 className="font-display text-[15px] font-bold leading-[1.5] text-text-primary w-full max-w-[220px]">
                {module ? 'Course modules' : 'Choose a course module'}
              </h2>
            </div>

            <div className="flex flex-col h-[112px] items-start pt-[12px] w-full">
              {modules.map((item) => (
                <div
                  className="bg-surface-white flex flex-col gap-[24px] h-[100px] items-start overflow-clip pb-[13px] pt-[12px] px-[12px] relative rounded-[9px] shrink-0 w-full"
                  key={item.id}
                >
                  <div className="flex gap-[20px] h-[36px] items-start w-full">
                    <div className="flex h-[20px] items-start pt-[3px] w-[16px]">
                      <p className="font-display text-[11px] font-bold text-text-secondary whitespace-nowrap">
                        {String(item.sequenceOrder).padStart(2, '0')}
                      </p>
                    </div>

                    <h3 className="font-display text-[12px] font-bold leading-[1.5] text-text-primary w-full max-w-[220px]">
                      {item.moduleTitle}
                    </h3>
                  </div>

                  <div className="flex flex-col min-h-[15px] items-start pl-[36px] w-full max-w-[102px]">
                    <p className="font-display text-[10px] leading-[1.5] text-text-secondary whitespace-pre-wrap">
                      {item.published ? 'Published' : 'Draft'}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col h-[55px] items-start pl-[8px] pt-[40px] w-[123px]">
              <p className="font-display text-[10px] font-bold text-text-secondary whitespace-nowrap">
                ACTIVITY CHECKS
              </p>
            </div>

            <div className="flex flex-col h-[39px] items-start pl-[8px] pt-[5px] w-full max-w-[272px]">
              <p className="font-display text-[11px] leading-[1.5] text-text-secondary w-full max-w-[264px] whitespace-pre-wrap">
                {lessonId && lessonProgress?.completed
                  ? 'Lesson completed. Your progress is saved.'
                  : lessonId && lessonProgress
                    ? 'Complete each activity to unlock the next lesson.'
                    : completed
                  ? 'Module completed'
                  : quizzes.length > 0 && !quizzesPassed
                    ? 'Pass each quick check before marking this module complete.'
                    : 'Progress is saved when you mark the module complete.'}
              </p>
            </div>
          </aside>

          <div className="flex w-full min-w-0 flex-col gap-[24px] lg:flex-1">
            <section className="bg-surface-white border border-border-light border-solid flex min-h-[176px] flex-col gap-[13px] items-start pb-[43px] pt-[18px] px-[24px] relative rounded-[16px] w-full">
              <p className="font-display text-[10px] font-bold text-text-secondary">LESSON CONTENT</p>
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
                      className="w-full border-t border-border-light pt-4"
                    >
                      <h2 className="font-display text-[20px] font-bold text-text-primary">
                        {activity.title || activity.blockType}
                      </h2>
                      {activity.blockType === 'IMAGE' || activity.blockType === 'VIDEO' ? (
                        <LessonMedia block={activity} />
                      ) : (
                        <p className="mt-2 whitespace-pre-wrap font-display text-[14px] leading-[1.5] text-text-primary">
                          {activity.content}
                        </p>
                      )}
                      {lessonId && (
                        <button
                          type="button"
                          disabled={isActivityCompleted('BLOCK', activity.id)}
                          onClick={() => void completeBlock(activity)}
                          className="mt-3 min-h-[40px] rounded-[9px] border border-aktif-navy px-4 font-display text-[11px] font-bold text-aktif-navy hover:bg-surface-light focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isActivityCompleted('BLOCK', activity.id) ? 'COMPLETED' : 'MARK COMPLETE'}
                        </button>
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

          </div>
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}
