import { useEffect, useState } from 'react'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { LessonMedia } from '../../components/student/LessonMedia'
import { Link, useSearchParams } from 'react-router-dom'
import { BackendRequestError, backend } from '../../lib/backendAdapter'

const CONTENT_BLOCK_TYPES = [
  { value: 'TEXT', label: 'Text lesson' },
  { value: 'IMAGE', label: 'Image' },
  { value: 'VIDEO', label: 'Video' },
  { value: 'CODE', label: 'Code activity' },
]
const ACTIVITY_PALETTE = [
  { value: 'TEXT', label: 'Text block', kind: 'BLOCK', blockType: 'TEXT' },
  { value: 'IMAGE', label: 'Image block', kind: 'BLOCK', blockType: 'IMAGE' },
  { value: 'VIDEO', label: 'Video block', kind: 'BLOCK', blockType: 'VIDEO' },
  { value: 'CODE', label: 'Code block', kind: 'BLOCK', blockType: 'CODE' },
  { value: 'QUIZ', label: 'Quick check', kind: 'QUIZ' },
]
const CONTROL_CLASS =
  'w-full rounded-[9px] border border-border-light bg-aktif-white px-3 py-2 font-display text-[12px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus'

function emptyActivityForm(sequenceOrder = 1) {
  return {
    kind: 'BLOCK',
    published: false,
    blockType: 'TEXT',
    language: 'javascript',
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
    const firstOrder = Number.isInteger(first.sequenceOrder)
      ? first.sequenceOrder
      : Number.MAX_SAFE_INTEGER
    const secondOrder = Number.isInteger(second.sequenceOrder)
      ? second.sequenceOrder
      : Number.MAX_SAFE_INTEGER
    return firstOrder - secondOrder
  })
}

function getActivityKey(activity) {
  return `${activity.activityKind}:${activity.id}`
}

function getQuizQuestions(questionsJson) {
  try {
    const questions = JSON.parse(questionsJson)
    return Array.isArray(questions) ? questions : null
  } catch {
    return null
  }
}

function activityUpdateRequest(activity, sequenceOrder) {
  return activity.activityKind === 'QUIZ'
    ? {
        title: activity.title,
        questionsJson: activity.questionsJson,
        passingScore: activity.passingScore,
        lessonId: activity.lessonId,
        sequenceOrder,
        published: activity.published,
      }
    : {
        blockType: activity.blockType,
        title: activity.title,
        content: activity.content,
        language: activity.language,
        lessonId: activity.lessonId,
        sequenceOrder,
        published: activity.published,
      }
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
  const [lessonsSequential, setLessonsSequential] = useState(false)
  const [moduleStatusFilter, setModuleStatusFilter] = useState('ALL')
  const [activityStatusFilter, setActivityStatusFilter] = useState('ALL')
  const [expandedModuleId, setExpandedModuleId] = useState(null)
  const [activitiesByModule, setActivitiesByModule] = useState({})
  const [lessonsByModule, setLessonsByModule] = useState({})
  const [selectedLessonByModule, setSelectedLessonByModule] = useState({})
  const [lessonTitle, setLessonTitle] = useState('')
  const [lessonDescription, setLessonDescription] = useState('')
  const [previewLessonId, setPreviewLessonId] = useState(null)
  const [lessonSaving, setLessonSaving] = useState(false)
  const [lessonUpdatingId, setLessonUpdatingId] = useState(null)
  const [activityLoadErrors, setActivityLoadErrors] = useState({})
  const [activityFormOpen, setActivityFormOpen] = useState(false)
  const [activityForm, setActivityForm] = useState(emptyActivityForm())
  const [draggedPaletteValue, setDraggedPaletteValue] = useState('')
  const [savingActivity, setSavingActivity] = useState(false)
  const [updatingModuleId, setUpdatingModuleId] = useState(null)
  const [updatingActivityId, setUpdatingActivityId] = useState(null)
  const [reorderingModuleId, setReorderingModuleId] = useState(null)
  const [draggedActivityKey, setDraggedActivityKey] = useState('')
  const activityKey =
    courseId && expandedModuleId !== null ? `${courseId}:${expandedModuleId}` : ''
  const activityError = activityKey ? (activityLoadErrors[activityKey] ?? '') : ''
  const activityLoading =
    Boolean(activityKey) &&
    !Object.prototype.hasOwnProperty.call(activitiesByModule, activityKey) &&
    !activityError
  const lessonLoading =
    Boolean(activityKey) &&
    !Object.prototype.hasOwnProperty.call(lessonsByModule, activityKey) &&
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
      backend.getModuleLessons(courseId, expandedModuleId, { includeDrafts: true }),
    ])
      .then(([blocks, quizzes, lessons]) => {
        if (!active) return
        setActivitiesByModule((current) => ({
          ...current,
          [key]: sortActivities([
            ...blocks.map((block) => ({ ...block, activityKind: 'BLOCK' })),
            ...quizzes.map((quiz) => ({ ...quiz, activityKind: 'QUIZ' })),
          ]),
        }))
        setLessonsByModule((current) => ({ ...current, [key]: lessons }))
        setSelectedLessonByModule((current) =>
          Object.prototype.hasOwnProperty.call(current, key)
            ? current
            : { ...current, [key]: lessons[0]?.id ?? '' },
        )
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
        lessonsSequential,
      })
      setModules((current) => [...current, created].sort((a, b) => a.sequenceOrder - b.sequenceOrder))
      setModuleTitle('')
      setPublished(false)
      setLessonsSequential(false)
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
        lessonsSequential: module.lessonsSequential,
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
              sequenceOrder: activity.sequenceOrder,
              published: !activity.published,
            }
          : {
              blockType: activity.blockType,
              title: activity.title,
              content: activity.content,
              language: activity.language,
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

  async function createLesson(moduleId) {
    const key = `${courseId}:${moduleId}`
    if (!lessonTitle.trim()) {
      setActivityLoadErrors((current) => ({ ...current, [key]: 'Enter a lesson title.' }))
      return
    }

    setLessonSaving(true)
    setActivityLoadErrors((current) => ({ ...current, [key]: '' }))
    try {
      const currentLessons = lessonsByModule[key] ?? []
      const created = await backend.createModuleLesson(courseId, moduleId, {
        title: lessonTitle.trim(),
        description: lessonDescription.trim(),
        sequenceOrder:
          Math.max(0, ...currentLessons.map((lesson) => Number(lesson.sequenceOrder) || 0)) + 1,
        accessOverride: 'AUTOMATIC',
        published: false,
      })
      setLessonsByModule((current) => ({
        ...current,
        [key]: [...(current[key] ?? []), created].sort(
          (first, second) => first.sequenceOrder - second.sequenceOrder,
        ),
      }))
      setSelectedLessonByModule((current) => ({ ...current, [key]: created.id }))
      setLessonTitle('')
      setLessonDescription('')
    } catch (cause) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: cause instanceof Error ? cause.message : 'We couldn’t create this lesson.',
      }))
    } finally {
      setLessonSaving(false)
    }
  }

  async function updateLesson(moduleId, lesson, changes) {
    const key = `${courseId}:${moduleId}`
    setLessonUpdatingId(lesson.id)
    setActivityLoadErrors((current) => ({ ...current, [key]: '' }))
    try {
      const updated = await backend.updateModuleLesson(courseId, moduleId, lesson.id, {
        title: lesson.title,
        description: lesson.description,
        sequenceOrder: lesson.sequenceOrder,
        accessOverride: lesson.accessOverride,
        published: lesson.published,
        ...changes,
      })
      setLessonsByModule((current) => ({
        ...current,
        [key]: (current[key] ?? []).map((item) => (item.id === updated.id ? updated : item)),
      }))
    } catch (cause) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: cause instanceof Error ? cause.message : 'We couldn’t update this lesson.',
      }))
    } finally {
      setLessonUpdatingId(null)
    }
  }

  async function saveActivityOrder(moduleId, reorderedActivities) {
    const key = `${courseId}:${moduleId}`
    const currentActivities = activitiesByModule[key] ?? []
    const maximumOrder = Math.max(
      0,
      ...currentActivities.map((activity) => Number(activity.sequenceOrder) || 0),
    )
    const finalOrders = sortActivities(reorderedActivities).map((activity) => activity.sequenceOrder)
    setReorderingModuleId(moduleId)
    setActivityLoadErrors((current) => ({ ...current, [key]: '' }))

    try {
      for (let index = 0; index < reorderedActivities.length; index += 1) {
        const activity = reorderedActivities[index]
        const sequenceOrder = maximumOrder + index + 1
        const request = activityUpdateRequest(activity, sequenceOrder)
        const updated =
          activity.activityKind === 'QUIZ'
            ? await backend.updateModuleQuiz(courseId, moduleId, activity.id, request)
            : await backend.updateModuleContentBlock(courseId, moduleId, activity.id, request)
        reorderedActivities[index] = { ...updated, activityKind: activity.activityKind }
      }

      for (let index = 0; index < reorderedActivities.length; index += 1) {
        const activity = reorderedActivities[index]
        const request = activityUpdateRequest(activity, finalOrders[index])
        const updated =
          activity.activityKind === 'QUIZ'
            ? await backend.updateModuleQuiz(courseId, moduleId, activity.id, request)
            : await backend.updateModuleContentBlock(courseId, moduleId, activity.id, request)
        reorderedActivities[index] = { ...updated, activityKind: activity.activityKind }
      }

      setActivitiesByModule((current) => ({
        ...current,
        [key]: sortActivities([
          ...(current[key] ?? []).filter(
            (item) => !reorderedActivities.some(
              (updated) => getActivityKey(updated) === getActivityKey(item),
            ),
          ),
          ...reorderedActivities,
        ]),
      }))
    } catch (cause) {
      try {
        const [blocks, quizzes] = await Promise.all([
          backend.getManageModuleContentBlocks(courseId, moduleId),
          backend.getManageModuleQuizzes(courseId, moduleId),
        ])
        setActivitiesByModule((current) => ({
          ...current,
          [key]: sortActivities([
            ...blocks.map((block) => ({ ...block, activityKind: 'BLOCK' })),
            ...quizzes.map((quiz) => ({ ...quiz, activityKind: 'QUIZ' })),
          ]),
        }))
        setActivityLoadErrors((current) => ({
          ...current,
          [key]: `The order could not be saved. The displayed order was refreshed. ${
            cause instanceof Error ? cause.message : ''
          }`.trim(),
        }))
      } catch (reloadCause) {
        setActivityLoadErrors((current) => ({
          ...current,
          [key]: `The order could not be saved or refreshed. ${
            cause instanceof Error ? cause.message : 'Save failed.'
          } ${reloadCause instanceof Error ? reloadCause.message : 'Refresh failed.'}`,
        }))
      }
    } finally {
      setReorderingModuleId(null)
      setDraggedActivityKey('')
    }
  }

  function reorderActivity(moduleId, activity, targetIndex, scopedActivities) {
    if (reorderingModuleId !== null || updatingActivityId !== null) return
    const currentActivities = sortActivities(scopedActivities)
    const currentIndex = currentActivities.findIndex(
      (item) => getActivityKey(item) === getActivityKey(activity),
    )
    if (currentIndex < 0 || targetIndex < 0 || targetIndex >= currentActivities.length) return
    const reordered = [...currentActivities]
    const [moved] = reordered.splice(currentIndex, 1)
    reordered.splice(targetIndex, 0, moved)
    if (currentIndex !== targetIndex) void saveActivityOrder(moduleId, reordered)
  }

  function toggleActivities(moduleId) {
    const opening = expandedModuleId !== moduleId
    if (opening && courseId) {
      setActivityLoadErrors((current) => ({ ...current, [`${courseId}:${moduleId}`]: '' }))
    }
    setExpandedModuleId(opening ? moduleId : null)
    setActivityFormOpen(false)
  }

  function openActivityForm(moduleId, paletteItem = null) {
    const key = `${courseId}:${moduleId}`
    if (!selectedLessonByModule[key]) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: 'Create or select a lesson before adding activities.',
      }))
      return
    }
    const existing = activitiesByModule[key] ?? []
    const nextSequence = Math.max(
      0,
      ...existing.map((activity) => Number(activity.sequenceOrder) || 0),
    ) + 1

    if (expandedModuleId !== moduleId) {
      setExpandedModuleId(moduleId)
      setActivityLoadErrors((current) => ({ ...current, [key]: '' }))
    }
    setActivityForm({
      ...emptyActivityForm(nextSequence),
      ...(paletteItem
        ? { kind: paletteItem.kind, blockType: paletteItem.blockType ?? 'TEXT' }
        : {}),
    })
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
      !activityForm.content.trim()
    ) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: 'Enter activity content.',
      }))
      return
    }
    if (!Number.isInteger(sequenceOrder) || sequenceOrder < 1) {
      setActivityLoadErrors((current) => ({
        ...current,
        [key]: 'Enter a positive whole-number activity order.',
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
          lessonId: Number(selectedLessonByModule[key]),
          sequenceOrder,
          published: activityForm.published,
        })
        created = { ...created, activityKind: 'QUIZ' }
      } else {
        created = await backend.createModuleContentBlock(courseId, moduleId, {
          blockType: activityForm.blockType,
          title,
          content: activityForm.content.trim(),
          language: activityForm.language,
          lessonId: Number(selectedLessonByModule[key]),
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
            const lessons = lessonsByModule[key] ?? []
            const selectedLessonId = selectedLessonByModule[key] ?? ''
            const scopedActivities = activities.filter((activity) =>
              selectedLessonId
                ? Number(activity.lessonId) === Number(selectedLessonId)
                : activity.lessonId == null,
            )
            const visibleActivities = scopedActivities.filter(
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
                      {expanded ? 'HIDE LESSONS' : 'MANAGE LESSONS'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openActivityForm(module.id)}
                      disabled={!selectedLessonId || activityLoading || lessonLoading}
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
                    <section className="flex flex-col gap-3 rounded-[12px] border border-border-light p-4">
                      <div>
                        <h4 className="font-display text-[13px] font-bold text-text-primary">
                          Lessons
                        </h4>
                        <p className="mt-1 font-display text-[11px] text-text-secondary">
                          Create lesson sections, then add activities to the selected lesson.
                        </p>
                      </div>
                      {lessonLoading && (
                        <p role="status" className="font-display text-[12px] text-text-secondary">
                          Loading lessons…
                        </p>
                      )}
                      {!lessonLoading && lessons.length === 0 && (
                        <p className="font-display text-[12px] text-text-secondary">
                          No lessons yet. Add a lesson to start building an interactive lesson.
                        </p>
                      )}
                      {lessons.length > 0 && (
                        <>
                          <label className="flex max-w-[480px] flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                            Lesson to edit
                            <select
                              value={selectedLessonId}
                              onChange={(event) =>
                                setSelectedLessonByModule((current) => ({
                                  ...current,
                                  [key]: event.target.value,
                                }))
                              }
                              className={CONTROL_CLASS}
                            >
                              <option value="">Unassigned module activities</option>
                              {lessons.map((lesson) => (
                                <option key={lesson.id} value={lesson.id}>
                                  {lesson.sequenceOrder}. {lesson.title}
                                </option>
                              ))}
                            </select>
                          </label>
                          <ul className="flex flex-col gap-2">
                            {lessons.map((lesson) => (
                              <li
                                key={lesson.id}
                                className="flex flex-wrap items-center justify-between gap-3 rounded-[9px] bg-surface-light px-3 py-3"
                              >
                                <div>
                                  <p className="font-display text-[12px] font-bold text-text-primary">
                                    {lesson.sequenceOrder}. {lesson.title}
                                  </p>
                                  <p className="font-display text-[10px] text-text-secondary">
                                    {lesson.published ? 'Published' : 'Draft'} ·{' '}
                                    {lesson.accessOverride === 'LOCKED'
                                      ? 'Manually locked'
                                      : lesson.accessOverride === 'UNLOCKED'
                                        ? 'Manually unlocked'
                                        : 'Automatic access'}
                                  </p>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedLessonByModule((current) => ({
                                        ...current,
                                        [key]: lesson.id,
                                      }))
                                      setPreviewLessonId((current) =>
                                        current === lesson.id ? null : lesson.id,
                                      )
                                    }}
                                    aria-expanded={previewLessonId === lesson.id}
                                    className="min-h-[36px] rounded-[9px] border border-aktif-navy px-3 font-display text-[10px] font-bold text-aktif-navy hover:bg-surface-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                                  >
                                    {previewLessonId === lesson.id ? 'CLOSE PREVIEW' : 'PREVIEW'}
                                  </button>
                                  <label className="font-display text-[10px] font-bold text-text-secondary">
                                    ACCESS
                                    <select
                                      value={lesson.accessOverride}
                                      disabled={lessonUpdatingId === lesson.id}
                                      onChange={(event) =>
                                        void updateLesson(module.id, lesson, {
                                          accessOverride: event.target.value,
                                        })
                                      }
                                      className="ml-2 min-h-[36px] rounded-[9px] border border-border-light bg-aktif-white px-2 text-text-primary"
                                    >
                                      <option value="AUTOMATIC">Automatic</option>
                                      <option value="LOCKED">Lock</option>
                                      <option value="UNLOCKED">Unlock</option>
                                    </select>
                                  </label>
                                  <button
                                    type="button"
                                    disabled={lessonUpdatingId === lesson.id}
                                    onClick={() =>
                                      void updateLesson(module.id, lesson, {
                                        published: !lesson.published,
                                      })
                                    }
                                    className="min-h-[36px] rounded-[9px] border border-black bg-aktif-gold px-3 font-display text-[10px] font-bold text-black disabled:opacity-50"
                                  >
                                    {lesson.published ? 'UNPUBLISH' : 'PUBLISH'}
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                          {previewLessonId === Number(selectedLessonId) && (
                            <section
                              aria-label={`Learner preview: ${lessons.find((item) => item.id === previewLessonId)?.title ?? 'lesson'}`}
                              className="flex flex-col gap-4 rounded-[12px] border border-aktif-navy bg-surface-light p-4"
                            >
                              <div>
                                <h5 className="font-display text-[14px] font-bold text-text-primary">
                                  Learner preview
                                </h5>
                                <p className="mt-1 font-display text-[11px] text-text-secondary">
                                  Draft and published activities are shown in saved order. This preview is visible only to instructors.
                                </p>
                              </div>
                              {scopedActivities.length === 0 ? (
                                <p className="font-display text-[12px] text-text-secondary">
                                  Add an activity to preview this lesson.
                                </p>
                              ) : (
                                scopedActivities.map((activity) => (
                                  <article
                                    key={getActivityKey(activity)}
                                    className="rounded-[9px] border border-border-light bg-aktif-white p-4"
                                  >
                                    <p className="font-display text-[10px] font-bold text-text-secondary">
                                      {activity.activityKind === 'QUIZ'
                                        ? 'QUICK CHECK'
                                        : activity.blockType}
                                      {' · '}
                                      {activity.published ? 'PUBLISHED' : 'DRAFT'}
                                    </p>
                                    <h6 className="mt-1 font-display text-[13px] font-bold text-text-primary">
                                      {activity.title || 'Untitled activity'}
                                    </h6>
                                    {activity.activityKind === 'QUIZ' ? (
                                      (getQuizQuestions(activity.questionsJson) ?? []).map(
                                        (question, index) => (
                                          <div key={`${activity.id}-${index}`} className="mt-3">
                                            <p className="font-display text-[12px] text-text-primary">
                                              {question.prompt}
                                            </p>
                                            <ul className="mt-2 flex flex-col gap-1">
                                              {(Array.isArray(question.options) ? question.options : []).map(
                                                (option, optionIndex) => (
                                                  <li
                                                    key={`${activity.id}-${index}-${optionIndex}`}
                                                    className="font-display text-[11px] text-text-secondary"
                                                  >
                                                    {String.fromCharCode(65 + optionIndex)}. {option}
                                                  </li>
                                                ),
                                              )}
                                            </ul>
                                          </div>
                                        ),
                                      )
                                    ) : activity.blockType === 'IMAGE' ||
                                      activity.blockType === 'VIDEO' ? (
                                      <LessonMedia block={activity} />
                                    ) : (
                                      <pre className="mt-3 whitespace-pre-wrap break-words font-mono text-[12px] text-text-primary">
                                        {activity.content}
                                      </pre>
                                    )}
                                  </article>
                                ))
                              )}
                            </section>
                          )}
                        </>
                      )}
                      <form
                        onSubmit={(event) => {
                          event.preventDefault()
                          void createLesson(module.id)
                        }}
                        className="grid gap-3 sm:grid-cols-2"
                      >
                        <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                          New lesson title
                          <input
                            value={lessonTitle}
                            onChange={(event) => setLessonTitle(event.target.value)}
                            className={CONTROL_CLASS}
                            maxLength={200}
                            required
                          />
                        </label>
                        <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                          Description
                          <input
                            value={lessonDescription}
                            onChange={(event) => setLessonDescription(event.target.value)}
                            className={CONTROL_CLASS}
                            maxLength={2000}
                          />
                        </label>
                        <button
                          type="submit"
                          disabled={lessonSaving}
                          className="min-h-[40px] w-fit rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[11px] font-bold text-black disabled:opacity-50"
                        >
                          {lessonSaving ? 'SAVING…' : 'ADD LESSON'}
                        </button>
                      </form>
                    </section>
                    <h4 className="font-display text-[13px] font-bold text-text-primary">
                      Activities
                    </h4>
                    <p className="font-display text-[11px] text-text-secondary">
                      Drag activities to reorder, or use the move buttons.
                    </p>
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
                    <div className="flex flex-col gap-2 rounded-[12px] border border-border-light p-4">
                      <div>
                        <h5 className="font-display text-[12px] font-bold text-text-primary">
                          Activity palette
                        </h5>
                        <p className="mt-1 font-display text-[10px] text-text-secondary">
                          Drag a block to the lesson canvas, or select it to add by keyboard.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {ACTIVITY_PALETTE.map((item) => (
                          <button
                            key={item.value}
                            type="button"
                            draggable
                            disabled={!selectedLessonId || activityLoading || lessonLoading}
                            onDragStart={(event) => {
                              setDraggedPaletteValue(item.value)
                              event.dataTransfer.effectAllowed = 'copy'
                              event.dataTransfer.setData('application/x-aktibo-activity', item.value)
                              event.dataTransfer.setData('text/plain', `palette:${item.value}`)
                            }}
                            onDragEnd={() => setDraggedPaletteValue('')}
                            onClick={() => openActivityForm(module.id, item)}
                            className="min-h-[40px] rounded-[9px] border border-border-light bg-aktif-white px-3 font-display text-[11px] font-bold text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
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
                          {scopedActivities.length === 0
                            ? 'No activities have been added to this module yet.'
                            : 'No activities match this status filter.'}
                        </p>
                      )}
                    {visibleActivities.length > 0 && (
                      <ul className="flex flex-col gap-2">
                        {visibleActivities.map((activity, index) => (
                          <li
                            key={`${activity.activityKind}-${activity.id}`}
                            draggable={
                              activityStatusFilter === 'ALL' &&
                              reorderingModuleId === null &&
                              updatingActivityId === null
                            }
                            onDragStart={(event) => {
                              const activityKey = getActivityKey(activity)
                              setDraggedActivityKey(activityKey)
                              event.dataTransfer.effectAllowed = 'move'
                              event.dataTransfer.setData('text/plain', activityKey)
                            }}
                            onDragOver={(event) => {
                              if (activityStatusFilter === 'ALL') event.preventDefault()
                            }}
                            onDrop={(event) => {
                              event.preventDefault()
                              const paletteValue =
                                event.dataTransfer.getData('application/x-aktibo-activity') ||
                                event.dataTransfer.getData('text/plain').replace(/^palette:/, '') ||
                                draggedPaletteValue
                              const paletteItem = ACTIVITY_PALETTE.find(
                                (item) => item.value === paletteValue,
                              )
                              if (paletteItem) {
                                openActivityForm(module.id, paletteItem)
                                return
                              }

                              const sourceKey =
                                event.dataTransfer.getData('text/plain') || draggedActivityKey
                              const source = scopedActivities.find(
                                (item) => getActivityKey(item) === sourceKey,
                              )
                              const targetIndex = scopedActivities.findIndex(
                                (item) => getActivityKey(item) === getActivityKey(activity),
                              )
                              if (source) {
                                reorderActivity(module.id, source, targetIndex, scopedActivities)
                              }
                            }}
                            onDragEnd={() => setDraggedActivityKey('')}
                            className={`flex flex-wrap items-center justify-between gap-2 rounded-[9px] bg-surface-light px-4 py-3 ${
                              draggedActivityKey === getActivityKey(activity) ? 'opacity-50' : ''
                            }`}
                          >
                            <div>
                              <p className="font-display text-[12px] font-bold text-text-primary">
                                {activity.title || activity.blockType || 'Untitled activity'}
                              </p>
                              <p className="mt-1 font-display text-[10px] text-text-secondary">
                                {activity.activityKind === 'QUIZ'
                                  ? `Quiz · ${activity.passingScore}% passing score`
                                  : `${activity.blockType} · Activity ${activity.sequenceOrder}`}
                                {activity.activityKind === 'QUIZ' &&
                                  ` · Activity ${activity.sequenceOrder ?? '—'}`}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={
                                  activityStatusFilter !== 'ALL' ||
                                  index === 0 ||
                                  reorderingModuleId !== null ||
                                  updatingActivityId !== null
                                }
                                onClick={() =>
                                  reorderActivity(module.id, activity, index - 1, scopedActivities)
                                }
                                aria-label={`Move ${activity.title || 'activity'} up`}
                                className="min-h-[36px] rounded-[9px] border border-border-light px-2 font-display text-[10px] font-bold text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                MOVE UP
                              </button>
                              <button
                                type="button"
                                disabled={
                                  activityStatusFilter !== 'ALL' ||
                                  index === activities.length - 1 ||
                                  reorderingModuleId !== null ||
                                  updatingActivityId !== null
                                }
                                onClick={() =>
                                  reorderActivity(module.id, activity, index + 1, scopedActivities)
                                }
                                aria-label={`Move ${activity.title || 'activity'} down`}
                                className="min-h-[36px] rounded-[9px] border border-border-light px-2 font-display text-[10px] font-bold text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                MOVE DOWN
                              </button>
                              <span className="font-display text-[10px] font-bold text-aktif-navy">
                                {activity.published ? 'PUBLISHED' : 'DRAFT'}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  updatingActivityId === `${activity.activityKind}-${activity.id}` ||
                                  updatingActivityId !== null ||
                                  reorderingModuleId !== null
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
                    <div
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => {
                        event.preventDefault()
                        const paletteValue = event.dataTransfer.getData(
                          'application/x-aktibo-activity',
                        ) ||
                          event.dataTransfer.getData('text/plain').replace(/^palette:/, '') ||
                          draggedPaletteValue
                        const paletteItem = ACTIVITY_PALETTE.find(
                          (item) => item.value === paletteValue,
                        )
                        if (paletteItem) {
                          openActivityForm(module.id, paletteItem)
                          return
                        }

                        const sourceKey = event.dataTransfer.getData('text/plain')
                        const source = scopedActivities.find(
                          (item) => getActivityKey(item) === sourceKey,
                        )
                        if (source) {
                          reorderActivity(
                            module.id,
                            source,
                            scopedActivities.length - 1,
                            scopedActivities,
                          )
                        }
                      }}
                      className="flex min-h-[64px] items-center justify-center rounded-[9px] border border-dashed border-aktif-navy px-4 text-center font-display text-[11px] text-text-secondary"
                    >
                      Drop a palette block here to configure it for this lesson.
                    </div>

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
                            </div>
                            {activityForm.blockType === 'CODE' && (
                              <label className="flex flex-col gap-2 font-display text-[11px] font-bold text-text-primary">
                                Programming language
                                <select
                                  className={CONTROL_CLASS}
                                  value={activityForm.language}
                                  onChange={(event) =>
                                    setActivityForm((current) => ({
                                      ...current,
                                      language: event.target.value,
                                    }))
                                  }
                                >
                                  <option value="javascript">JavaScript</option>
                                  <option value="python">Python</option>
                                  <option value="java">Java</option>
                                  <option value="cpp">C++</option>
                                </select>
                              </label>
                            )}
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
            <label className="flex items-center gap-2 font-display text-[12px]">
              <input
                type="checkbox"
                checked={lessonsSequential}
                onChange={(event) => setLessonsSequential(event.target.checked)}
              />
              Require lessons in this module to be completed in order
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
