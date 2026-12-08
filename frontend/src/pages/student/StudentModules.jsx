import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { backend } from '../../lib/backendAdapter'
/** Student course modules and their published content. */

export function StudentModules() {
  const [searchParams] = useSearchParams()
  const requestedCourseId = Number(searchParams.get('courseId'))
  const [courses, setCourses] = useState([])
  const [assignments, setAssignments] = useState([])

  const [selected, setSelected] = useState(null)

  const [fetchedModules, setModules] = useState([])
  const [lessonsByModule, setLessonsByModule] = useState({})
  const [lessonStatus, setLessonStatus] = useState('loading')

  const [completionByModule, setCompletionByModule] = useState({})

  const [status, setStatus] = useState('loading')

  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([backend.getCourses(), backend.getCourseAssignments()])
      .then(([data, loadedAssignments]) => {
        if (!active) return
        setCourses(data)
        setAssignments(loadedAssignments)
        setSelected(
          data.find((course) => course.id === requestedCourseId) ?? data[0] ?? null,
        )
        setStatus('ready')
      })
      .catch(() => {
        if (!active) return
        setStatus('error')
        setMessage("We couldn't load the course catalogue. Please try again.")
      })
    return () => { active = false }
  }, [requestedCourseId])

  useEffect(() => {
    if (!selected) return

    let active = true
    backend.getCourseModules(selected.id)
      .then(async (data) => {
        if (!active) return
        setModules(data)
        const publishedModules = data.filter((module) => module.published)
        const lessons = await Promise.all(
          publishedModules.map(async (module) => [
            module.id,
            await backend.getModuleLessons(selected.id, module.id),
          ]),
        )
        if (active) {
          setLessonsByModule(Object.fromEntries(lessons))
          setLessonStatus('ready')
        }
      })
      .catch(() => {
        if (!active) return
        setModules([])
        setLessonsByModule({})
        setLessonStatus('error')
      })

    backend
      .getMyProgress()
      .then((records) => {
        if (!active) return
        const byModule = {}
        records.forEach((record) => {
          if (record.courseId === selected.id && record.moduleId) {
            byModule[String(record.moduleId)] = record.status
          }
        })
        setCompletionByModule(byModule)
      })
      .catch(() => {
        // Completion tracking is non-critical; fail silently.
      })

    return () => {
      active = false
    }
  }, [selected])

  const modules = selected ? fetchedModules : []
  const publishedModules = modules.filter((module) => module.published)
  const firstLesson = publishedModules
    .flatMap((module) =>
      (lessonsByModule[module.id] ?? [])
        .filter((lesson) => !lesson.locked)
        .map((lesson) => ({ module, lesson })),
    )[0]
  const resumeHref = firstLesson
    ? `/courses/lessons?courseId=${selected?.id}&moduleId=${firstLesson.module.id}&lessonId=${firstLesson.lesson.id}`
    : publishedModules[0]
      ? `/courses/lessons?courseId=${selected?.id}&moduleId=${publishedModules[0].id}`
      : '/courses/lessons'

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses" />

      <section className="flex min-h-[176px] shrink-0 flex-col gap-2 bg-aktif-navy px-5 pb-8 pt-6 sm:px-8 lg:px-16">
        <p className="font-display text-[12px] font-bold leading-[1.5] tracking-wide text-aktif-gold">
          {selected ? `COURSES  /  ${selected.courseCode}` : 'COURSES'}
        </p>

        <div className="flex min-h-[62px] flex-col items-start gap-4 pt-[6px] sm:flex-row">
          <div className="flex items-center gap-2">
            <Link
              to="/courses"
              className="flex items-center gap-1.5 font-display text-[13px] font-bold text-aktif-gold hover:text-aktif-gold/80 transition-colors"
            >
              ← Courses
            </Link>
            {selected && (
              <>
                <span className="text-aktif-gold/50">/</span>
                <span className="font-display text-[13px] font-bold text-text-inverse">{selected.courseCode}</span>
              </>
            )}
          </div>
          <h1 className="font-['Castoro_Titling'] text-[32px] leading-tight text-text-inverse sm:text-[38px]">
            {selected?.courseTitle ?? 'Course modules'}
          </h1>

          <Link
            to={
              resumeHref
            }
            className="flex h-12 w-full max-w-[264px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold font-display text-[13px] font-bold leading-[1.5] text-black transition-colors duration-200 hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:ml-auto"
          >
            RESUME LEARNING
          </Link>
        </div>

        <p className="font-display text-[15px] leading-relaxed text-[#d1d8ee]">
          {selected
            ? `${selected.units} units  ·  ${publishedModules.length} published modules`
            : 'No course is available to show modules for.'}
        </p>

        {selected && (() => {
          const courseAssignments = assignments.filter((a) => a.courseId === selected.id)
          const instructors = [...new Set(courseAssignments.map((a) => a.instructorName || a.instructorCode).filter(Boolean))]
          const semesters = [...new Set(courseAssignments.map((a) => a.semester).filter(Boolean))]
          const years = [...new Set(courseAssignments.map((a) => a.academicYear).filter(Boolean))]
          return (
            <div className="mx-auto max-w-page px-5 sm:px-8 lg:px-16">
              <section className="flex flex-col gap-3 rounded-2xl border border-border-light bg-aktif-white p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 mt-4">
                <div className="flex flex-col gap-1.5">
                  <p className="font-display text-[11px] font-bold text-text-secondary">COURSE DETAILS</p>
                  <div className="flex flex-wrap items-center gap-4 text-sm">
                    {instructors.length > 0 && (
                      <span className="flex items-center gap-1.5 font-display text-[13px] text-text-primary">
                        <svg className="w-4 h-4 text-aktif-navy" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                        Instructor: {instructors.join(', ')}
                      </span>
                    )}
                    {(semesters.length > 0 || years.length > 0) && (
                      <span className="flex items-center gap-1.5 font-display text-[13px] text-text-secondary">
                        <svg className="w-4 h-4 text-aktif-navy" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/></svg>
                        {semesters.join(', ')} {years.join(', ')}
                      </span>
                    )}
                    {instructors.length === 0 && semesters.length === 0 && years.length === 0 && (
                      <span className="font-display text-[13px] text-text-secondary">No assignment details available</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-text-secondary">
                  <svg className="w-4 h-4 text-aktif-navy" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
                  Classmates list requires additional backend endpoint
                </div>
              </section>
            </div>
          )
        })()}
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-4 pt-8 sm:px-6 lg:px-10">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 pb-10">
          <div className="flex min-h-11 flex-wrap items-center gap-3">
            <span className="flex h-11 items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-5 font-display text-[13px] font-bold leading-[1.5] text-black">
              MODULES  {modules.length}
            </span>

            <Link
              to="/courses/progress"
              className="flex h-11 items-center justify-center rounded-[9px] border border-border-light bg-aktif-white px-5 font-display text-[13px] font-bold leading-[1.5] text-aktif-navy transition-colors duration-200 hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              ACTIVITY
            </Link>

            {courses.length > 1 && (
              <label
                htmlFor="course-switcher"
                className="ml-auto flex h-11 w-full items-center gap-3 lg:w-auto"
              >
                <span className="font-display text-[12px] font-bold leading-[1.5] text-text-secondary">
                  COURSE
                </span>
                <select
                  id="course-switcher"
                  value={selected?.id ?? ''}
                  onChange={(event) => {
                    const next = courses.find((course) => course.id === Number(event.target.value))

                    if (next) {
                      setLessonStatus('loading')
                      setModules([])
                      setLessonsByModule({})
                      setSelected(next)
                    }
                  }}
                  className="h-11 w-full rounded-[9px] border border-border-light bg-aktif-white px-4 font-display text-[14px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus lg:w-[240px]"
                >
                  {courses.map((course) => (
                    <option value={course.id} key={course.id}>
                      {course.courseCode}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="flex flex-col items-start gap-8">
            <div className="flex w-full min-w-0 flex-col gap-[16px]">
              <section
                aria-label="Course module summary"
                className="flex min-h-[112px] w-full flex-col gap-3 rounded-2xl border border-border-light bg-aktif-white p-5 sm:p-6"
              >
                <div className="flex items-start justify-between gap-4">
                  <p className="font-display text-[21px] font-bold leading-snug text-text-primary">
                    {selected?.courseTitle ?? 'Course modules'}
                  </p>

                  <p className="font-display text-[26px] font-bold leading-[1.5] text-aktif-navy">
                    —
                  </p>
                </div>

                <p className="font-display text-[14px] leading-[1.5] text-text-secondary">
                  {modules.length} modules  ·  {publishedModules.length} published  ·  {Object.values(completionByModule).filter((status) => status === 'COMPLETED').length} completed
                </p>
              </section>

              {status === 'loading' && (
                <p className="font-display text-[14px] leading-[1.5] text-text-secondary">
                  Loading modules…
                </p>
              )}

              {status === 'error' && (
                <p
                  role="alert"
                  className="font-display text-[14px] leading-[1.5] text-state-danger"
                >
                  {message}
                </p>
              )}

              {status === 'ready' && modules.length === 0 && (
                <section className="flex min-h-[160px] w-full flex-col gap-3 rounded-2xl border border-border-light bg-aktif-white p-5">
                  <p className="font-display text-[12px] font-bold leading-[1.5] text-text-secondary">
                    MODULE
                  </p>

                  <p className="font-display text-[20px] font-bold leading-snug text-text-primary">
                    No modules published yet
                  </p>

                  <p className="font-display text-[14px] leading-relaxed text-text-secondary">
                    {selected
                      ? 'This course has no modules available.'
                      : 'There is no course to load modules from.'}
                  </p>
                </section>
              )}

              {status === 'ready' &&
                modules.map((module) => (
                  <article
                    className="flex w-full flex-col items-start gap-5 rounded-2xl border border-border-light bg-aktif-white p-5 sm:flex-row sm:items-start sm:p-6"
                    key={module.id}
                  >
                    <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-surface-light">
                      <p className="font-display text-[15px] font-bold leading-[1.5] text-aktif-navy">
                        {String(module.sequenceOrder).padStart(2, '0')}
                      </p>
                    </div>

                    <div className="flex w-full min-w-0 flex-1 flex-col gap-3">
                      <p className="font-display text-[20px] font-bold leading-snug text-text-primary">
                        {module.moduleTitle}
                      </p>

                      {module.description && (
                        <p className="font-display text-[14px] leading-relaxed text-text-secondary">
                          {module.description}
                        </p>
                      )}
                    </div>

                    <div className="flex w-full shrink-0 flex-col gap-3 sm:w-[260px]">
                      <p className="font-display text-[13px] leading-[1.5] text-text-secondary">
                        {module.published ? 'Published' : 'Not published'}
                      </p>
                      {completionByModule[module.id] && (
                        <p
                          className={`font-display text-[12px] font-bold leading-[1.5] whitespace-nowrap ${
                            completionByModule[module.id] === 'COMPLETED'
                              ? 'text-aktif-gold'
                              : completionByModule[module.id] === 'IN_PROGRESS'
                                ? 'text-aktif-navy'
                                : 'text-text-secondary'
                          }`}
                        >
                          {completionByModule[module.id] === 'COMPLETED'
                            ? 'COMPLETED'
                            : completionByModule[module.id] === 'IN_PROGRESS'
                              ? 'IN PROGRESS'
                              : 'NOT STARTED'}
                        </p>
                      )}
                      {(lessonsByModule[module.id] ?? []).length > 0 ? (
                        (lessonsByModule[module.id] ?? []).map((lesson) => {
                          const moduleCompleted =
                            completionByModule[module.id] === 'COMPLETED'
                          return (
                            <Link
                              key={lesson.id}
                              to={`/courses/lessons?courseId=${selected?.id}&moduleId=${module.id}&lessonId=${lesson.id}`}
                              aria-disabled={lesson.locked}
                              onClick={(event) => {
                                if (lesson.locked) event.preventDefault()
                              }}
                              className={`flex min-h-12 w-full items-center justify-center rounded-[9px] border px-3 text-center font-display text-[13px] font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                                lesson.locked
                                  ? 'cursor-not-allowed border-border-light bg-surface-light text-text-secondary'
                                  : moduleCompleted
                                    ? 'border-aktif-gold bg-[#fdf3e3] text-aktif-gold'
                                    : 'border-black bg-aktif-gold text-black hover:bg-amber-400'
                              }`}
                            >
                              {moduleCompleted
                                ? `COMPLETED · ${lesson.title}`
                                : lesson.locked
                                  ? `LOCKED · ${lesson.title}`
                                  : `START · ${lesson.title}`}
                            </Link>
                          )
                        })
                      ) : (
                        <Link
                          to={`/courses/lessons?courseId=${selected?.id}&moduleId=${module.id}`}
                          aria-disabled={!module.published || lessonStatus !== 'ready'}
                          className={`flex min-h-12 w-full items-center justify-center rounded-[9px] font-display text-[13px] font-bold leading-[1.5] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${
                            module.published && lessonStatus === 'ready'
                              ? 'border border-black bg-aktif-gold text-black hover:bg-amber-400'
                              : 'pointer-events-none border border-border-light bg-aktif-white text-aktif-navy opacity-60'
                          }`}
                        >
                          START MODULE
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
            </div>
          </div>
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}
