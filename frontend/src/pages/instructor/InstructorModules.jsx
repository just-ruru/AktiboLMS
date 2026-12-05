import { useEffect, useState } from 'react'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Link, useSearchParams } from 'react-router-dom'
import { BackendRequestError, backend } from '../../lib/backendAdapter'

const CONTENT_BLOCK_TYPES = [
  { value: 'TEXT', label: 'Text lesson' },
  { value: 'IMAGE', label: 'Image' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'CODE', label: 'Code activity' },
]
const CONTROL_CLASS =
  'w-full rounded-[9px] border border-border-light bg-aktif-white px-3 py-2 font-display text-[12px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'

function emptyActivityForm(sequenceOrder = 1) {
  return {
    kind: 'BLOCK',
    published: false,
    blockType: 'TEXT',
    title: '',
    content: '',
    sequenceOrder: String(sequenceOrder),
    question: '',
    options: ['', '', '', ''],
    correctIndex: '0',
    passingScore: '70',
  }
}

function sortActivities(activities) {
  return [...activities].sort((first, second) => {
    if (first.activityKind !== second.activityKind) {
      return first.activityKind === 'BLOCK' ? -1 : 1
    }

    return (first.sequenceOrder ?? 0) - (second.sequenceOrder ?? 0)
  })
}

/** Manage modules and activities within the selected course. */

export function InstructorModules() {
  const [searchParams] = useSearchParams()
  const courseId = Number(searchParams.get('courseId'))
  const [course, setCourse] = useState(null)
  const [modules, setModules] = useState([])
  const [loading, setLoading] = useState(Boolean(courseId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [moduleTitle, setModuleTitle] = useState('')
  const [published, setPublished] = useState(false)
  const [moduleStatusFilter, setModuleStatusFilter] = useState('ALL')
  const [activityStatusFilter, setActivityStatusFilter] = useState('ALL')
  const [expandedModuleId, setExpandedModuleId] = useState(null)
  const [activitiesByModule, setActivitiesByModule] = useState({})
  const [activityLoadErrors, setActivityLoadErrors] = useState({})
  const [activityFormOpen, setActivityFormOpen] = useState(false)
  const [activityForm, setActivityForm] = useState(emptyActivityForm())
  const [savingActivity, setSavingActivity] = useState(false)
  const [updatingModuleId, setUpdatingModuleId] = useState(null)
  const [updatingActivityId, setUpdatingActivityId] = useState(null)
  const activityKey =
    courseId && expandedModuleId !== null ? `${courseId}:${expandedModuleId}` : ''
  const activityError = activityKey ? (activityLoadErrors[activityKey] ?? '') : ''
  const activityLoading =
    Boolean(activityKey) &&
    !Object.prototype.hasOwnProperty.call(activitiesByModule, activityKey) &&
    !activityError

  useEffect(() => {
    if (!courseId) return

    let active = true
    Promise.all([
      backend.getInstructorCourse(courseId),
      backend.getCourseModules(courseId, { includeDrafts: true }),
    ])
      .then(([loadedCourse, loadedModules]) => {
        if (!active) return
        setCourse(loadedCourse)
        setModules(loadedModules)
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : 'We couldn’t load modules.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [courseId])

  useEffect(() => {
    if (!courseId || expandedModuleId === null) return

    const key = `${courseId}:${expandedModuleId}`
    if (Object.prototype.hasOwnProperty.call(activitiesByModule, key)) return

    let active = true
    Promise.all([
      backend.getManageModuleContentBlocks(courseId, expandedModuleId),
      backend.getManageModuleQuizzes(courseId, expandedModuleId),
    ])
      .then(([blocks, quizzes]) => {
        if (!active) return
        setActivitiesByModule((current) => ({
          ...current,
          [key]: sortActivities([
            ...blocks.map((block) => ({ ...block, activityKind: 'BLOCK' })),
            ...quizzes.map((quiz) => ({ ...quiz, activityKind: 'QUIZ' })),
          ]),
        }))
        setActivityLoadErrors((current) => ({ ...current, [key]: '' }))
      })
      .catch((cause) => {
        if (active) {
          setActivityLoadErrors((current) => ({
            ...current,
            [key]: cause instanceof Error ? cause.message : 'We couldn’t load activities.',
          }))
        }
      })

    return () => {
      active = false
    }
  }, [courseId, expandedModuleId, activitiesByModule])

  async function createModule(event) {
    event.preventDefault()
    setError('')
    setSaving(true)

    try {
      const created = await backend.createCourseModule(courseId, {
        moduleTitle: moduleTitle.trim(),
        sequenceOrder: Math.max(0, ...modules.map((module) => module.sequenceOrder)) + 1,
        published,
      })
      setModules((current) => [...current, created].sort((a, b) => a.sequenceOrder - b.sequenceOrder))
      setModuleTitle('')
      setPublished(false)
    } catch (cause) {
      setError(
        cause instanceof BackendRequestError
          ? cause.message
          : 'We couldn’t create that module. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function archiveModule(moduleId) {
    setError('')

    try {
      await backend.deleteCourseModule(courseId, moduleId)
      setModules((current) => current.filter((module) => module.id !== moduleId))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t archive that module.')
    }
  }

  async function updateModulePublication(module) {
    setError('')
    setUpdatingModuleId(module.id)

    try {
      const updated = await backend.updateCourseModule(courseId, module.id, {
        moduleTitle: module.moduleTitle,
        sequenceOrder: module.sequenceOrder,
        published: !module.published,
      })
      setModules((current) => current.map((item) => (item.id === updated.id ? updated : item)))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t update this module.')
    } finally {
      setUpdatingModuleId(null)
    }
  }

  async function updateActivityPublication(moduleId, activity) {
    const key = `${courseId}:${moduleId}`
    setUpdatingActivityId(`${activity.activityKind}-${activity.id}`)
    setActivityLoadErrors((current) => ({ ...current, [key]: '' }))

    try {
      const request =
        activity.activityKind === 'QUIZ'
          ? {
              title: activity.title,
              questionsJson: activity.questionsJson,
              passingScore: activity.passingScore,
              published: !activity.published,
            }
          : {
              blockType: activity.blockType,
              title: activity.title,
              content: activity.content,
              sequenceOrder: activity.sequenceOrder,
              published: !activity.published,
            }
      const updated =
        activity.activityKind === 'QUIZ'
          ? await backend.updateModuleQuiz(courseId, moduleId, activity.id, request)
          : await backend.updateModuleContentBlock(courseId, moduleId, activity.id, request)

      setActivitiesByModule((current) => ({
        ...current,
        [key]: sortActivities(
          (current[key] ?? []).map((item) =>
            item.id === updated.id && item.activityKind === activity.activityKind
              ? { ...updated, activityKind: activity.activityKind }
              : item,
          ),
        ),
      }))
    } catch (cause) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: cause instanceof Error ? cause.message : 'We couldn’t update this activity.',
      }))
    } finally {
      setUpdatingActivityId(null)
    }
  }

  function toggleActivities(moduleId) {
    const opening = expandedModuleId !== moduleId
    if (opening && courseId) {
      setActivityLoadErrors((current) => ({ ...current, [`${courseId}:${moduleId}`]: '' }))
    }
    setExpandedModuleId(opening ? moduleId : null)
    setActivityFormOpen(false)
  }

  function openActivityForm(moduleId) {
    const key = `${courseId}:${moduleId}`
    const existing = activitiesByModule[key] ?? []
    const nextSequence = Math.max(
      0,
      ...existing
        .filter((activity) => activity.activityKind === 'BLOCK')
        .map((activity) => Number(activity.sequenceOrder) || 0),
    ) + 1

    if (expandedModuleId !== moduleId) {
      setExpandedModuleId(moduleId)
      setActivityLoadErrors((current) => ({ ...current, [key]: '' }))
    }
    setActivityForm(emptyActivityForm(nextSequence))
    setActivityFormOpen(true)
  }

  async function createActivity(event, moduleId) {
    event.preventDefault()
    const key = `${courseId}:${moduleId}`
    const title = activityForm.title.trim()
    const sequenceOrder = Number(activityForm.sequenceOrder)
    const passingScore = Number(activityForm.passingScore)
    const options = activityForm.options.map((option) => option.trim())

    if (!title) {
      setActivityLoadErrors((current) => ({ ...current, [key]: 'Enter an activity title.' }))
      return
    }
    if (
      activityForm.kind === 'BLOCK' &&
      (!activityForm.content.trim() || !Number.isInteger(sequenceOrder) || sequenceOrder < 1)
    ) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: 'Enter content and a positive whole-number activity order.',
      }))
      return
    }
    if (
      activityForm.kind === 'QUIZ' &&
      (!activityForm.question.trim() ||
        options.some((option) => !option) ||
        !Number.isInteger(passingScore) ||
        passingScore < 1 ||
        passingScore > 100)
    ) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: 'Enter a question, all four options, and a passing score from 1 to 100.',
      }))
      return
    }

    setSavingActivity(true)
    setActivityLoadErrors((current) => ({ ...current, [key]: '' }))
    try {
      let created
      if (activityForm.kind === 'QUIZ') {
        created = await backend.createModuleQuiz(courseId, moduleId, {
          title,
          questionsJson: JSON.stringify([
            {
              prompt: activityForm.question.trim(),
              options,
              correctIndex: Number(activityForm.correctIndex),
            },
          ]),
          passingScore,
          published: activityForm.published,
        })
        created = { ...created, activityKind: 'QUIZ' }
      } else {
        created = await backend.createModuleContentBlock(courseId, moduleId, {
          blockType: activityForm.blockType,
          title,
          content: activityForm.content.trim(),
          sequenceOrder,
          published: activityForm.published,
        })
        created = { ...created, activityKind: 'BLOCK' }
      }

      setActivitiesByModule((current) => ({
        ...current,
        [key]: sortActivities([...(current[key] ?? []), created]),
      }))
      setActivityFormOpen(false)
    } catch (cause) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: cause instanceof Error ? cause.message : 'We couldn’t create this activity.',
      }))
    } finally {
      setSavingActivity(false)
    }
  }

  const visibleModules = modules.filter(
    (module) =>
      moduleStatusFilter === 'ALL' ||
      (moduleStatusFilter === 'PUBLISHED' ? module.published : !module.published),
  )

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/instructor/courses/modules" navIndicator="full" />

      <section className="flex min-h-[176px] flex-col gap-2 bg-aktif-navy px-6 pb-5 pt-[22px] lg:px-[72px]">
        <p className="font-display text-[10px] font-bold text-aktif-gold">INSTRUCTOR WORKSPACE</p>

        <div className="flex min-h-[60px] items-start justify-between shrink-0 w-full gap-4 flex-wrap sm:flex-nowrap">
          <h1 className="font-['Castoro_Titling'] text-[40px] leading-[1.5] text-text-inverse">
            {course?.courseTitle || 'Course modules'}
          </h1>
        </div>

        <p className="font-display text-[14px] text-[#d1d8ee]">
          {course
            ? `Manage modules for ${course.courseCode}.`
            : 'Choose a course from your courses list to manage its modules.'}
        </p>
      </section>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-6 px-6 pt-[32px] lg:px-[72px]">
        <div className="flex gap-4 w-full items-start flex-wrap sm:flex-nowrap">
          <a
            href="#new-module-title"
            aria-disabled={!course}
            className="flex h-[44px] items-center justify-center rounded-[9px] border border-black border-solid bg-aktif-gold px-[10px] py-[10px] text-center font-display text-[12px] font-bold leading-[1.5] text-black transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            CREATE MODULE
          </a>

          <Link
            to="/instructor/progress"
            className="flex h-[44px] items-center justify-center rounded-[9px] border border-[#dee4ee] border-solid bg-surface-white px-[10px] py-[10px] text-center font-display text-[12px] font-bold leading-[1.5] text-aktif-navy transition-colors hover:border-[#000e53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            ACTIVITY
          </Link>

          <Link
            to="/instructor/courses"
            className="flex h-[44px] items-center justify-center rounded-[9px] border border-[#dee4ee] border-solid bg-surface-white px-[10px] py-[10px] text-center font-display text-[12px] font-bold leading-[1.5] text-aktif-navy transition-colors hover:border-[#000e53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            BACK TO COURSES
          </Link>
        </div>

        {error && <p role="alert" className="font-display text-[12px] text-state-danger">{error}</p>}

        <section className="flex w-full flex-col gap-4 rounded-lg border border-[#dee4ee] border-solid bg-surface-white p-6 lg:p-10">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-[21px] font-bold text-text-primary">
              {course ? `Modules · ${modules.length}` : 'Modules'}
            </h2>
            <label className="flex items-center gap-2 font-display text-[11px] font-bold text-text-secondary">
              STATUS
              <select
                value={moduleStatusFilter}
                onChange={(event) => setModuleStatusFilter(event.target.value)}
                className="h-10 rounded-[9px] border border-border-light bg-aktif-white px-3 text-text-primary"
              >
                <option value="ALL">All modules</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
              </select>
            </label>
            <p className="font-display text-[12px] text-text-secondary">
              {loading ? 'Loading…' : course ? course.status : 'No course selected'}
            </p>
          </div>
          {!course && !loading && (
            <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
              Open a course from your courses list to manage its modules.
            </p>
          )}
          {course && !loading && modules.length === 0 && (
            <p className="font-display text-[12px] text-text-secondary">No modules added yet.</p>
          )}
          {course && !loading && modules.length > 0 && visibleModules.length === 0 && (
            <p className="font-display text-[12px] text-text-secondary">
              No modules match the selected status.
            </p>
          )}
          {visibleModules.map((module) => {
            const expanded = expandedModuleId === module.id
            const key = `${courseId}:${module.id}`
            const activities = activitiesByModule[key] ?? []
            const visibleActivities = activities.filter(
              (activity) =>
                activityStatusFilter === 'ALL' ||
                (activityStatusFilter === 'PUBLISHED' ? activity.published : !activity.published),
            )

            return (
              <article
                key={module.id}
                className="flex flex-col gap-4 border-t border-border-light py-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-[14px] font-bold text-text-primary">
                      {String(module.sequenceOrder).padStart(2, '0')} · {module.moduleTitle}
                    </h3>
                    <p className="font-display text-[11px] text-text-secondary">
                      {module.published ? 'Published' : 'Draft'}
                      {Object.prototype.hasOwnProperty.call(activitiesByModule, key) &&
                        ` · ${activities.length} ${activities.length === 1 ? 'activity' : 'activities'}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() => toggleActivities(module.id)}
                      className="h-10 rounded-[9px] border border-border-light px-3 font-display text-[11px] font-bold text-aktif-navy hover:border-aktif-navy"
                    >
                      {expanded ? 'HIDE ACTIVITIES' : 'MANAGE ACTIVITIES'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openActivityForm(module.id)}
                      className="h-10 rounded-[9px] border border-black bg-aktif-gold px-3 font-display text-[11px] font-bold text-black hover:bg-amber-400"
                    >
                      ADD ACTIVITY
                    </button>
                    <button
                      type="button"
                      disabled={updatingModuleId === module.id}
                      onClick={() => void updateModulePublication(module)}
                      className="h-10 rounded-[9px] border border-black bg-aktif-gold px-3 font-display text-[11px] font-bold text-black hover:bg-amber-400 disabled:opacity-50"
                    >
                      {updatingModuleId === module.id
                        ? 'SAVING…'
                        : module.published
                          ? 'UNPUBLISH'
                          : 'PUBLISH'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void archiveModule(module.id)}
                      className="h-10 px-2 font-display text-[11px] font-bold text-state-danger underline"
                    >
                      ARCHIVE
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="flex flex-col gap-4 border-t border-border-light pt-4">
                    <h4 className="font-display text-[13px] font-bold text-text-primary">
                      Activities
                    </h4>
                    <label className="flex items-center gap-2 font-display text-[11px] font-bold text-text-secondary">
                      STATUS
                      <select
                        value={activityStatusFilter}
                        onChange={(event) => setActivityStatusFilter(event.target.value)}
                        className="h-10 rounded-[9px] border border-border-light bg-aktif-white px-3 text-text-primary"
                      >
                        <option value="ALL">All activities</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="DRAFT">Draft</option>
                      </select>
                    </label>
                    {activityLoading && (
                      <p role="status" className="font-display text-[12px] text-text-secondary">
                        Loading activities…
                      </p>
                    )}
                    {activityError && (
                      <p role="alert" className="font-display text-[12px] text-state-danger">
                        {activityError}
                      </p>
                    )}
                    {Object.prototype.hasOwnProperty.call(activitiesByModule, key) &&
                      visibleActivities.length === 0 && (
                        <p className="font-display text-[12px] text-text-secondary">
                          {activities.length === 0
                            ? 'No activities have been added to this module yet.'
                            : 'No activities match this status filter.'}
                        </p>
                      )}
                    {visibleActivities.length > 0 && (
                      <ul className="flex flex-col gap-2">
                        {visibleActivities.map((activity) => (
                          <li
                            key={`${activity.activityKind}-${activity.id}`}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-[9px] bg-surface-light px-4 py-3"
                          >
                            <div>
                              <p className="font-display text-[12px] font-bold text-text-primary">
                                {activity.title || activity.blockType || 'Untitled activity'}
                              </p>
                              <p className="mt-1 font-display text-[10px] text-text-secondary">
                                {activity.activityKind === 'QUIZ'
                                  ? `Quiz · ${activity.passingScore}% passing score`
                                  : `${activity.blockType} · Activity ${activity.sequenceOrder}`}
                              </p>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-display text-[10px] font-bold text-aktif-navy">
                                {activity.published ? 'PUBLISHED' : 'DRAFT'}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  updatingActivityId === `${activity.activityKind}-${activity.id}`
                                }
                                onClick={() => void updateActivityPublication(module.id, activity)}
                                className="h-9 rounded-[9px] border border-black bg-aktif-gold px-3 font-display text-[10px] font-bold text-black hover:bg-amber-400 disabled:opacity-50"
                              >
                                {activity.published ? 'UNPUBLISH' : 'PUBLISH'}
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}

                    {activityFormOpen && expanded && (
                      <form
                        onSubmit={(event) => void createActivity(event, module.id)}
                        className="flex flex-col gap-4 rounded-[12px] border border-border-light p-4"
                      >
                        <h4 className="font-display text-[13px] font-bold text-text-primary">
                          Add activity to {module.moduleTitle}
                        </h4>
                        <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                          Activity type
                          <select
                            className={CONTROL_CLASS}
                            value={activityForm.kind}
                            onChange={(event) =>
                              setActivityForm((current) => ({
                                ...current,
                                kind: event.target.value,
                              }))
                            }
                          >
                            <option value="BLOCK">Lesson content or code activity</option>
                            <option value="QUIZ">Multiple-choice quiz</option>
                          </select>
                        </label>
                        <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                          Activity title
                          <input
                            className={CONTROL_CLASS}
                            maxLength={200}
                            required
                            value={activityForm.title}
                            onChange={(event) =>
                              setActivityForm((current) => ({
                                ...current,
                                title: event.target.value,
                              }))
                            }
                          />
                        </label>

                        {activityForm.kind === 'BLOCK' ? (
                          <>
                            <div className="grid gap-4 sm:grid-cols-2">
                              <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                                Content type
                                <select
                                  className={CONTROL_CLASS}
                                  value={activityForm.blockType}
                                  onChange={(event) =>
                                    setActivityForm((current) => ({
                                      ...current,
                                      blockType: event.target.value,
                                    }))
                                  }
                                >
                                  {CONTENT_BLOCK_TYPES.map((type) => (
                                    <option key={type.value} value={type.value}>
                                      {type.label}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                                Activity order
                                <input
                                  className={CONTROL_CLASS}
                                  type="number"
                                  min="1"
                                  required
                                  value={activityForm.sequenceOrder}
                                  onChange={(event) =>
                                    setActivityForm((current) => ({
                                      ...current,
                                      sequenceOrder: event.target.value,
                                    }))
                                  }
                                />
                              </label>
                            </div>
                            <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                              {activityForm.blockType === 'IMAGE' ||
                              activityForm.blockType === 'VIDEO'
                                ? 'Content URL'
                                : 'Content'}
                              <textarea
                                className={`${CONTROL_CLASS} min-h-[120px]`}
                                required
                                value={activityForm.content}
                                onChange={(event) =>
                                  setActivityForm((current) => ({
                                    ...current,
                                    content: event.target.value,
                                  }))
                                }
                                placeholder={
                                  activityForm.blockType === 'IMAGE' ||
                                  activityForm.blockType === 'VIDEO'
                                    ? 'Paste a publicly accessible URL'
                                    : 'Write the lesson or code activity content'
                                }
                              />
                            </label>
                          </>
                        ) : (
                          <>
                            <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                              Question
                              <textarea
                                className={`${CONTROL_CLASS} min-h-[88px]`}
                                required
                                value={activityForm.question}
                                onChange={(event) =>
                                  setActivityForm((current) => ({
                                    ...current,
                                    question: event.target.value,
                                  }))
                                }
                              />
                            </label>
                            <fieldset className="flex flex-col gap-3">
                              <legend className="mb-2 font-display text-[11px] font-bold text-text-primary">
                                Answer options
                              </legend>
                              {activityForm.options.map((option, index) => (
                                <label
                                  key={`option-${index}`}
                                  className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary"
                                >
                                  Option {index + 1}
                                  <input
                                    className={CONTROL_CLASS}
                                    required
                                    value={option}
                                    onChange={(event) =>
                                      setActivityForm((current) => ({
                                        ...current,
                                        options: current.options.map((value, optionIndex) =>
                                          optionIndex === index ? event.target.value : value,
                                        ),
                                      }))
                                    }
                                  />
                                </label>
                              ))}
                            </fieldset>
                            <div className="grid gap-4 sm:grid-cols-2">
                              <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                                Correct answer
                                <select
                                  className={CONTROL_CLASS}
                                  value={activityForm.correctIndex}
                                  onChange={(event) =>
                                    setActivityForm((current) => ({
                                      ...current,
                                      correctIndex: event.target.value,
                                    }))
                                  }
                                >
                                  {activityForm.options.map((_, index) => (
                                    <option key={`answer-${index}`} value={index}>
                                      Option {index + 1}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                                Passing score (%)
                                <input
                                  className={CONTROL_CLASS}
                                  type="number"
                                  min="1"
                                  max="100"
                                  required
                                  value={activityForm.passingScore}
                                  onChange={(event) =>
                                    setActivityForm((current) => ({
                                      ...current,
                                      passingScore: event.target.value,
                                    }))
                                  }
                                />
                              </label>
                            </div>
                          </>
                        )}

                        <label className="flex items-center gap-2 font-display text-[11px] text-text-primary">
                          <input
                            type="checkbox"
                            checked={activityForm.published}
                            onChange={(event) =>
                              setActivityForm((current) => ({
                                ...current,
                                published: event.target.checked,
                              }))
                            }
                          />
                          Publish immediately
                        </label>
                        <div className="flex flex-wrap gap-3">
                          <button
                            type="submit"
                            disabled={savingActivity || activityLoading}
                            className="h-10 rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[11px] font-bold text-black disabled:opacity-50"
                          >
                            {savingActivity
                              ? 'SAVING…'
                              : activityLoading
                                ? 'LOADING ACTIVITIES…'
                                : 'SAVE ACTIVITY'}
                          </button>
                          <button
                            type="button"
                            disabled={savingActivity}
                            onClick={() => setActivityFormOpen(false)}
                            className="h-10 rounded-[9px] border border-border-light px-4 font-display text-[11px] font-bold text-aktif-navy disabled:opacity-50"
                          >
                            CANCEL
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </article>
            )
          })}
        </section>

        {course && (
          <form
            id="new-module-title"
            onSubmit={(event) => void createModule(event)}
            className="flex w-full flex-col gap-4 rounded-lg border border-[#dee4ee] bg-surface-white p-6 lg:p-10"
          >
            <h2 className="font-display text-[21px] font-bold text-text-primary">Add a module</h2>
            <label htmlFor="moduleTitle" className="font-display text-[12px] font-bold">
              Module title
              <input
                id="moduleTitle"
                required
                maxLength={150}
                value={moduleTitle}
                onChange={(event) => setModuleTitle(event.target.value)}
                className="mt-2 h-11 w-full rounded border border-border-light px-3 font-normal"
              />
            </label>
            <label className="flex items-center gap-2 font-display text-[12px]">
              <input
                type="checkbox"
                checked={published}
                onChange={(event) => setPublished(event.target.checked)}
              />
              Publish immediately
            </label>
            <button
              type="submit"
              disabled={saving}
              className="h-11 w-full max-w-[264px] rounded bg-aktif-gold font-display text-[12px] font-bold disabled:opacity-60"
            >
              {saving ? 'SAVING…' : 'ADD MODULE'}
            </button>
          </form>
        )}
      </main>

      <div className="pt-8">
        <SiteFooter />
      </div>
    </div>
  )
}
