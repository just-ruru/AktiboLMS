import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { backend } from '../../lib/backendAdapter'

const COURSE_STATUS = {
  PUBLISHED: 'Published',
  DRAFT: 'Draft',
  ARCHIVED: 'Archived',
}

export function InstructorCourses() {
  const [courses, setCourses] = useState([])
  const [moduleCounts, setModuleCounts] = useState({})
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('updated')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [publishingCourseId, setPublishingCourseId] = useState(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    let active = true
    backend
      .getInstructorCourses({ size: 100 })
      .then((loadedCourses) => {
        if (!active) return
        setCourses(loadedCourses)
        setStatus('ready')
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof Error ? cause.message : 'We couldn’t load courses. Please try again.',
        )
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (courses.length === 0) return

    let active = true
    Promise.all(
      courses.map(async (course) => {
        try {
          const modules = await backend.getCourseModules(course.id, { includeDrafts: true })
          return [course.id, modules.length]
        } catch {
          return [course.id, null]
        }
      }),
    ).then((entries) => {
      if (active) setModuleCounts(Object.fromEntries(entries))
    })

    return () => {
      active = false
    }
  }, [courses])

  const visibleCourses = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = courses.filter((course) => {
      if (statusFilter !== 'ALL' && course.status !== statusFilter) return false
      if (!needle) return true

      return (
        (course.courseCode ?? '').toLowerCase().includes(needle) ||
        (course.courseTitle ?? '').toLowerCase().includes(needle) ||
        (course.description ?? '').toLowerCase().includes(needle)
      )
    })

    return [...filtered].sort((a, b) => {
      if (sort === 'title') return (a.courseTitle ?? '').localeCompare(b.courseTitle ?? '')
      if (sort === 'units') return (b.units ?? 0) - (a.units ?? 0)
      return new Date(b.updatedAt ?? 0).getTime() - new Date(a.updatedAt ?? 0).getTime()
    })
  }, [courses, query, sort, statusFilter])

  const publishedCount = courses.filter((course) => course.status === 'PUBLISHED').length

  async function publishCourse(course) {
    setActionError('')
    setPublishingCourseId(course.id)

    try {
      const updatedCourse = await backend.updateCourse(course.id, {
        courseCode: course.courseCode,
        courseTitle: course.courseTitle,
        description: course.description ?? '',
        units: course.units,
        status: 'PUBLISHED',
      })
      setCourses((current) =>
        current.map((item) => (item.id === updatedCourse.id ? updatedCourse : item)),
      )
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : 'We couldn’t publish this course.')
    } finally {
      setPublishingCourseId(null)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/instructor/courses" accountPath="/account/instructor-profile" />

      <section className="shrink-0 bg-aktif-navy">
        <div className="mx-auto flex min-h-[176px] w-full max-w-page flex-col gap-2 px-6 pb-8 pt-[22px]">
          <p className="font-display text-[11px] font-bold leading-[1.5] text-aktif-gold">
            INSTRUCTOR WORKSPACE
          </p>

          <div className="flex min-h-[64px] flex-col items-start gap-4 pt-1 sm:flex-row">
            <h1 className="font-['Castoro_Titling'] text-[34px] leading-[1.5] text-text-inverse lg:text-[40px]">
              Courses
            </h1>

            <Link
              to="/instructor/courses/new"
              className="flex h-12 w-full max-w-[264px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold font-display text-[12px] font-bold leading-[1.5] text-black transition-colors duration-200 hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:ml-auto"
            >
              CREATE COURSE
            </Link>
          </div>

          <p className="font-display text-[14px] leading-[1.5] text-[#d1d8ee]">
            Create courses, organize modules and activities, and help your learners move forward.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-6 pt-8">
        <div className="flex w-full max-w-[1296px] flex-col gap-5 pb-10">
          <div className="flex min-h-11 flex-wrap items-start gap-4">
            <span className="flex h-11 w-[224px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold font-display text-[12px] font-bold leading-[1.5] text-black">
              ALL COURSES&nbsp; {courses.length}
            </span>

            <span
              title="Course assignment filtering is not available yet."
              aria-disabled="true"
              className="flex h-11 w-[224px] items-center justify-center rounded-[9px] border border-border-light bg-aktif-white font-display text-[12px] font-bold leading-[1.5] text-aktif-navy"
            >
              MY TEACHING&nbsp; —
            </span>

            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
              className="ml-auto flex h-11 w-[128px] items-center justify-center rounded-[9px] border border-border-light bg-aktif-white font-display text-[12px] font-bold leading-[1.5] text-aktif-navy transition-colors duration-200 hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              FILTERS
            </button>
          </div>

          {filtersOpen && (
            <div className="flex flex-wrap items-center gap-4 animate-slide-down">
              <label
                htmlFor="instructor-course-status"
                className="font-display text-[12px] font-bold text-text-secondary"
              >
                STATUS
              </label>
              <select
                id="instructor-course-status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-11 w-full max-w-[280px] rounded-[9px] border border-border-light bg-aktif-white px-4 font-display text-[13px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <option value="ALL">All statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
              </select>
              {statusFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className="font-display text-[12px] font-bold text-aktif-navy underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  CLEAR
                </button>
              )}
            </div>
          )}

          <div className="flex flex-col items-start gap-4 xl:flex-row">
            <div className="flex h-[52px] w-full items-center rounded-[9px] border border-border-light bg-aktif-white px-5 xl:max-w-[640px]">
              <label htmlFor="instructor-course-search" className="sr-only">
                Search course title, code, or description
              </label>
              <input
                id="instructor-course-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search course title, code, or description"
                className="w-full bg-transparent font-display text-[13px] leading-[1.5] text-text-primary placeholder:text-text-secondary focus-visible:outline-none"
              />
            </div>

            <div className="flex h-[52px] w-full items-center justify-between rounded-[9px] border border-border-light bg-aktif-white px-4 xl:max-w-[280px]">
              <span className="font-display text-[13px] leading-[1.5] text-text-secondary">
                Categories not available
              </span>
              <span aria-hidden="true" className="text-text-secondary">
                —
              </span>
            </div>

            <div className="flex h-[52px] w-full items-center justify-between rounded-[9px] border border-border-light bg-aktif-white px-4 xl:max-w-[328px]">
              <label htmlFor="instructor-course-sort" className="sr-only">
                Sort courses
              </label>
              <select
                id="instructor-course-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="w-full appearance-none bg-transparent font-display text-[13px] leading-[1.5] text-text-primary focus-visible:outline-none"
              >
                <option value="updated">Sort: Recently updated</option>
                <option value="title">Sort: Title A–Z</option>
                <option value="units">Sort: Most units</option>
              </select>
              <span aria-hidden="true" className="text-text-secondary">
                ▾
              </span>
            </div>
          </div>

          <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
            {courses.length} courses&nbsp; · &nbsp;{publishedCount} published
            {query.trim() || statusFilter !== 'ALL'
              ? `  ·  ${visibleCourses.length} matching`
              : ''}
          </p>

          {actionError && (
            <p role="alert" className="font-display text-[12px] text-state-danger">
              {actionError}
            </p>
          )}

          {status === 'loading' && (
            <p className="font-display text-[13px] leading-[1.5] text-text-secondary">
              Loading courses…
            </p>
          )}

          {status === 'error' && (
            <p role="alert" className="font-display text-[13px] leading-[1.5] text-state-danger">
              {error}
            </p>
          )}

          {status === 'ready' && visibleCourses.length === 0 && (
            <section className="flex min-h-[220px] w-full max-w-[416px] flex-col gap-3 rounded-[16px] border border-border-light bg-aktif-white p-5">
              <p className="font-display text-[10px] font-bold leading-[1.5] text-text-secondary">
                COURSES
              </p>
              <h2 className="font-display text-[18px] font-bold leading-[1.5] text-text-primary">
                {courses.length === 0 ? 'No courses yet' : 'No courses match those filters'}
              </h2>
              <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
                {courses.length === 0
                  ? 'Create a course to start organizing learning materials.'
                  : 'Clear the search or status filter to see all courses.'}
              </p>
              {courses.length === 0 && (
                <Link
                  to="/instructor/courses/new"
                  className="mt-1 flex h-10 w-full max-w-[200px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-3 font-display text-[12px] font-bold text-black hover:bg-amber-400"
                >
                  CREATE COURSE
                </Link>
              )}
            </section>
          )}

          {status === 'ready' && visibleCourses.length > 0 && (
            <ul className="flex w-full flex-wrap gap-6">
              {visibleCourses.map((course) => (
                <li
                  className="flex min-h-[250px] w-full max-w-[416px] flex-col gap-[9px] rounded-[16px] border border-border-light bg-aktif-white p-5 transition-shadow duration-200 hover:shadow-[0_10px_30px_rgba(0,14,83,0.08)]"
                  key={course.id}
                >
                  <div className="flex h-[26px] items-start justify-between gap-2">
                    <span className="flex h-[26px] w-[94px] items-center justify-center rounded-[6px] bg-surface-light font-display text-[10px] leading-[1.5] text-aktif-navy">
                      {course.courseCode}
                    </span>
                    <span className="flex h-[26px] w-[126px] items-center justify-center rounded-[6px] bg-surface-light font-display text-[10px] leading-[1.5] text-text-secondary">
                      {COURSE_STATUS[course.status] ?? course.status}
                    </span>
                  </div>

                  <h2 className="min-h-[54px] pt-1 font-display text-[18px] font-bold leading-[1.5] text-text-primary">
                    {course.courseTitle}
                  </h2>

                  <p className="line-clamp-2 min-h-[36px] font-display text-[12px] leading-[1.5] text-text-secondary">
                    {course.description || 'No course description added.'}
                  </p>

                  <p className="font-display text-[11px] leading-[1.5] text-text-secondary">
                    {course.units} units
                    {moduleCounts[course.id] === null
                      ? ' · module count unavailable'
                      : ` · ${moduleCounts[course.id] ?? '…'} modules`}
                  </p>

                  <div className="mt-auto flex flex-wrap gap-3 pt-2">
                    {course.status === 'DRAFT' && (
                      <button
                        type="button"
                        disabled={publishingCourseId === course.id}
                        onClick={() => void publishCourse(course)}
                        className="flex h-10 min-w-[120px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-3 text-center font-display text-[12px] font-bold text-black hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {publishingCourseId === course.id ? 'PUBLISHING…' : 'PUBLISH'}
                      </button>
                    )}
                    <Link
                      to={`/instructor/courses/modules?courseId=${course.id}`}
                      className="flex h-10 min-w-[160px] flex-1 items-center justify-center rounded-[9px] border border-border-light bg-aktif-white px-3 text-center font-display text-[12px] font-bold leading-[1.5] text-aktif-navy transition-colors duration-200 hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    >
                      MANAGE COURSE
                    </Link>
                    <Link
                      to={`/instructor/analytics?courseId=${course.id}`}
                      className="flex h-10 min-w-[120px] items-center justify-center rounded-[9px] border border-border-light bg-aktif-white px-3 text-center font-display text-[12px] font-bold leading-[1.5] text-aktif-navy transition-colors duration-200 hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    >
                      ANALYTICS
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account/instructor-profile" />
      </div>
    </div>
  )
}
