import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { Card } from '../../components/ui/Card'
import { backend } from '../../lib/backendAdapter'

const COURSE_STATUS = {
  PUBLISHED: 'Published',
  DRAFT: 'Draft',
  ARCHIVED: 'Archived',
}

/** Instructor course dashboard with publishing, filters, section counts, and module summaries. */
export function InstructorCourses() {
  const [courses, setCourses] = useState([])
  const [assignments, setAssignments] = useState([])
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
    Promise.all([
      backend.getInstructorCourses({ size: 100 }),
      backend.getMyCourseAssignments(),
    ])
      .then(([loadedCourses, loadedAssignments]) => {
        if (!active) return
        setCourses(loadedCourses)
        setAssignments(loadedAssignments)
        setStatus('ready')
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof Error ? cause.message : "We couldn't load courses. Please try again.",
        )
        setStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  const sectionsByCourseId = useMemo(() => {
    const grouped = new Map()
    assignments.forEach((assignment) => {
      const current = grouped.get(assignment.courseId) ?? []
      current.push(assignment)
      grouped.set(assignment.courseId, current)
    })
    return grouped
  }, [assignments])

  useEffect(() => {
    if (courses.length === 0) return

    let active = true
    // Load module counts independently so a single course's inaccessible modules do not fail the list.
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
      setActionError(cause instanceof Error ? cause.message : "We couldn't publish this course.")
    } finally {
      setPublishingCourseId(null)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/instructor/courses" accountPath="/account/instructor-profile" />

      <section className="shrink-0 bg-aktif-navy">
        <div className="mx-auto flex min-h-[176px] w-full max-w-page flex-col gap-2 px-5 pb-8 pt-6 sm:px-8 lg:px-16">
          <p className="font-display text-[12px] font-bold leading-[1.5] tracking-wide text-aktif-gold">
            INSTRUCTOR WORKSPACE
          </p>

          <div className="flex min-h-[64px] flex-col items-start gap-4 pt-1 sm:flex-row">
            <h1 className="font-['Castoro_Titling'] text-[34px] leading-tight text-text-inverse lg:text-[40px]">
              Courses
            </h1>

            <Link
              to="/instructor/courses/new"
              className="flex h-12 w-full max-w-[264px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold font-display text-[13px] font-bold leading-[1.5] text-black transition-colors duration-200 hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:ml-auto"
            >
              ADD COURSE
            </Link>
          </div>

          <p className="font-display text-[15px] leading-relaxed text-[#d1d8ee]">
            Choose the courses and sections you teach, then build activities for your learners.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-4 pt-8 sm:px-6 lg:px-10">
        <div className="flex w-full max-w-7xl flex-col gap-6 pb-10">
          <div className="flex min-h-11 flex-wrap items-start gap-4">
            <span className="flex h-11 items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-5 font-display text-[13px] font-bold leading-[1.5] text-black">
              ALL COURSES&nbsp; {courses.length}
            </span>

            <Button
              type="button"
              variant="secondary"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((open) => !open)}
            >
              {filtersOpen ? 'HIDE FILTERS' : 'FILTERS'}
            </Button>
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
                className="h-11 w-full max-w-[280px] rounded-[9px] border border-border-light bg-aktif-white px-4 font-display text-[14px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <option value="ALL">All statuses</option>
                <option value="PUBLISHED">Published</option>
                <option value="DRAFT">Draft</option>
              </select>
              {statusFilter !== 'ALL' && (
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setStatusFilter('ALL')}
                >
                  CLEAR
                </Button>
              )}
            </div>
          )}

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Card variant="outlined" className="p-0">
              <div className="flex min-h-12 w-full items-center rounded-[9px] border-b border-border-light bg-aktif-white px-5">
                <Input
                  id="instructor-course-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search course title, code, or description"
                  className="w-full bg-transparent border-none px-0 font-display text-[15px] leading-[1.5] text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-0"
                />
              </div>
            </Card>

            <Card variant="outlined" className="p-0">
              <div className="flex min-h-12 w-full items-center justify-between rounded-[9px] border-b border-border-light bg-aktif-white px-4">
                <select
                  id="instructor-course-sort"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                  className="w-full appearance-none bg-transparent font-display text-[14px] leading-[1.5] text-text-primary focus-visible:outline-none"
                >
                  <option value="updated">Sort: Recently updated</option>
                  <option value="title">Sort: Title A–Z</option>
                  <option value="units">Sort: Most units</option>
                </select>
                <span aria-hidden="true" className="text-text-secondary">
                  ▾
                </span>
              </div>
            </Card>
          </div>

          <p className="font-display text-[14px] leading-[1.5] text-text-secondary">
            {courses.length} courses&nbsp; · &nbsp;{publishedCount} published
            {query.trim() || statusFilter !== 'ALL'
              ? `  ·  ${visibleCourses.length} matching`
              : ''}
          </p>

          {actionError && (
            <p role="alert" className="font-display text-[14px] text-state-danger">
              {actionError}
            </p>
          )}

          {status === 'loading' && (
            <p className="font-display text-[14px] leading-[1.5] text-text-secondary">
              Loading courses…
            </p>
          )}

          {status === 'error' && (
            <p role="alert" className="font-display text-[14px] leading-[1.5] text-state-danger">
              {error}
            </p>
          )}

          {status === 'ready' && visibleCourses.length === 0 && (
            <Card variant="surface" className="min-h-[220px] w-full max-w-xl p-6">
              <p className="font-display text-[12px] font-bold leading-[1.5] text-text-secondary">
                COURSES
              </p>
              <h2 className="font-display text-[21px] font-bold leading-[1.35] text-text-primary">
                {courses.length === 0 ? 'No course assignments yet' : 'No courses match those filters'}
              </h2>
              <p className="font-display text-[14px] leading-relaxed text-text-secondary">
                {courses.length === 0
                  ? 'Choose a course from the catalog and create the section you teach.'
                  : 'Clear the search or status filter to see all courses.'}
              </p>
              {courses.length === 0 && (
                <Link
                  to="/instructor/courses/new"
                  className="mt-1 flex min-h-11 w-full max-w-[200px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[13px] font-bold text-black hover:bg-amber-400"
                >
                  ADD COURSE
                </Link>
              )}
            </Card>
          )}

          {status === 'ready' && visibleCourses.length > 0 && (
            <ul className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {visibleCourses.map((course) => (
                <li
                  className="flex min-h-[280px] w-full min-w-0 flex-col gap-4 rounded-[16px] border border-border-light bg-aktif-white p-5 transition-shadow duration-200 hover:shadow-[0_10px_30px_rgba(0,14,83,0.08)] sm:p-6"
                  key={course.id}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex min-h-8 items-center justify-center rounded-md bg-surface-light px-3 font-display text-[12px] font-bold leading-[1.5] text-aktif-navy">
                      {course.courseCode}
                    </span>
                    <span className="flex min-h-8 items-center justify-center rounded-md bg-surface-light px-3 font-display text-[12px] leading-[1.5] text-text-secondary">
                      {COURSE_STATUS[course.status] ?? course.status}
                    </span>
                  </div>

                  <h2 className="font-display text-[20px] font-bold leading-snug text-text-primary">
                    {course.courseTitle}
                  </h2>

                  <p className="line-clamp-3 font-display text-[14px] leading-relaxed text-text-secondary">
                    {course.description || 'No course description added.'}
                  </p>

                  <p className="font-display text-[13px] leading-[1.5] text-text-secondary">
                    {course.units} units
                    {moduleCounts[course.id] === null
                      ? ' · module count unavailable'
                      : ` · ${moduleCounts[course.id] ?? '…'} modules`}
                  </p>
                  <div className="flex flex-col gap-1">
                    {(sectionsByCourseId.get(course.id) ?? []).map((assignment) => (
                      <p
                        key={assignment.id}
                        className="font-display text-[12px] leading-relaxed text-text-secondary"
                      >
                        Section {assignment.section} · {assignment.semester} {assignment.academicYear}
                      </p>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap gap-3 pt-2">
                    {course.status === 'DRAFT' && (
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={publishingCourseId === course.id}
                        onClick={() => void publishCourse(course)}
                        className="min-w-[120px] text-[13px]"
                      >
                        {publishingCourseId === course.id ? 'PUBLISHING…' : 'PUBLISH'}
                      </Button>
                    )}
                    <Link
                      to={`/instructor/courses/modules?courseId=${course.id}`}
                      className="flex min-h-11 min-w-[160px] flex-1 items-center justify-center rounded-[9px] border border-border-light bg-aktif-white px-4 text-center font-display text-[13px] font-bold leading-[1.5] text-aktif-navy transition-colors duration-200 hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                    >
                      MANAGE COURSE
                    </Link>
                    <Link
                      to={`/instructor/analytics?courseId=${course.id}`}
                      className="flex min-h-11 min-w-[120px] items-center justify-center rounded-[9px] border border-border-light bg-aktif-white px-4 text-center font-display text-[13px] font-bold leading-[1.5] text-aktif-navy transition-colors duration-200 hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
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
