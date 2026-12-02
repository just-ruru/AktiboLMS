import { useEffect, useState } from 'react'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Link, useSearchParams } from 'react-router-dom'
import { BackendRequestError, backend } from '../../lib/backendAdapter'
/**
 * Figma frame 109:714 — "Instructor · Subject modules".
 *
 * Modules are loaded in the selected course context and can be created or
 * archived through the backend.
 */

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

  useEffect(() => {
    if (!courseId) return

    let active = true
    Promise.all([backend.getCourse(courseId), backend.getCourseModules(courseId)])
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

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/instructor/courses/modules" navIndicator="full" />

      <section className="flex min-h-[176px] flex-col gap-2 bg-aktif-navy px-6 pb-5 pt-[22px] lg:px-[72px]">
        <p className="font-display text-[10px] font-bold text-aktif-gold">INSTRUCTOR WORKSPACE</p>

        <div className="flex min-h-[60px] items-start justify-between shrink-0 w-full gap-4 flex-wrap sm:flex-nowrap">
          <h1 className="font-['Castoro_Titling'] text-[40px] leading-[1.5] text-text-inverse">
            {course?.courseTitle || 'Subject modules'}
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
            to="/instructor/courses/subjects"
            className="flex h-[44px] items-center justify-center rounded-[9px] border border-[#dee4ee] border-solid bg-surface-white px-[10px] py-[10px] text-center font-display text-[12px] font-bold leading-[1.5] text-aktif-navy transition-colors hover:border-[#000e53] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            SUBJECTS
          </Link>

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
          {modules.map((module) => (
            <article key={module.id} className="flex items-center justify-between gap-4 border-t border-border-light py-4">
              <div>
                <h3 className="font-display text-[14px] font-bold text-text-primary">
                  {String(module.sequenceOrder).padStart(2, '0')} · {module.moduleTitle}
                </h3>
                <p className="font-display text-[11px] text-text-secondary">
                  {module.published ? 'Published' : 'Draft'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void archiveModule(module.id)}
                className="font-display text-[11px] font-bold text-state-danger underline"
              >
                ARCHIVE
              </button>
            </article>
          ))}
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
