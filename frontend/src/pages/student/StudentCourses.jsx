import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { backend, getSession } from '../../lib/backendAdapter'

const CARD_STATUS = {
  PUBLISHED: 'Open to enroll',
  DRAFT: 'Draft',
  ARCHIVED: 'Archived',
}

/** Student course list filtered to active enrollments, with search, status, and module summaries. */
export function StudentCourses() {
  const [courses, setCourses] = useState([])

  const [assignments, setAssignments] = useState([])

  const [moduleCounts, setModuleCounts] = useState({})

  const [status, setStatus] = useState('loading')

  const [message, setMessage] = useState('')

  const [query, setQuery] = useState('')

  const [sort, setSort] = useState('updated')

  const [statusFilter, setStatusFilter] = useState('ALL')

  const [filtersOpen, setFiltersOpen] = useState(false)

  const [myEnrollments, setMyEnrollments] = useState([])
  const isStudent = getSession()?.role === 'STUDENT'

  useEffect(() => {
    let active = true
    Promise.all([
      backend.getCourses({ size: 100 }),
      backend.getCourseAssignments(),
      isStudent ? backend.getMyEnrollments() : Promise.resolve([]),
    ])
      .then(([data, loadedAssignments, enrollments]) => {
        if (!active) return

        // A course is part of the student's workspace only when an active section enrollment exists.
        const activeEnrollments = enrollments.filter(
          (enrollment) => enrollment.status !== 'CANCELLED' && enrollment.assignmentId != null,
        )
        const enrolledCourseIds = new Set(activeEnrollments.map((enrollment) => enrollment.courseId))

        setCourses(isStudent ? data.filter((course) => enrolledCourseIds.has(course.id)) : data)
        setAssignments(loadedAssignments)
        setMyEnrollments(activeEnrollments)
        setStatus('ready')
      })
      .catch((cause) => {
        if (!active) return

        setStatus('error')
        setMessage(
          cause instanceof Error
            ? cause.message
            : "We couldn't load your courses. Please try again.",
        )
      })

    return () => {
      active = false
    }
  }, [isStudent])

  const enrolledCourseIds = useMemo(
    () => new Set(myEnrollments.map((enrollment) => enrollment.courseId)),
    [myEnrollments],
  )

  useEffect(() => {
    if (courses.length === 0) return

    let active = true
    Promise.all(
      courses.map(async (course) => {
        try {
          const modules = await backend.getCourseModules(course.id)

          return [course.id, modules.length]
        } catch {
          return [course.id, 0]
        }
      }),
    ).then((entries) => {
      if (!active) return

      setModuleCounts(Object.fromEntries(entries))
    })

    return () => {
      active = false
    }
  }, [courses])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = courses.flatMap((course) => {
      if (isStudent && !enrolledCourseIds.has(course.id)) return []
      if (statusFilter !== 'ALL' && course.status !== statusFilter) return []

      const courseMatches =
        !needle ||
        (course.courseCode ?? '').toLowerCase().includes(needle) ||
        (course.courseTitle ?? '').toLowerCase().includes(needle) ||
        (course.description ?? '').toLowerCase().includes(needle)
      const courseAssignments = assignments.filter((assignment) => assignment.courseId === course.id)
      const matchingAssignments = courseAssignments.filter((assignment) =>
        [
          assignment.instructorName,
          assignment.instructorCode,
          assignment.semester,
          assignment.academicYear,
        ]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(needle)),
      )

      if (!courseMatches && matchingAssignments.length === 0) return []

      return [
        {
          ...course,
          assignments: courseMatches || !needle ? courseAssignments : matchingAssignments,
        },
      ]
    })

    return [...filtered].sort((a, b) => {
      if (sort === 'title') return a.courseTitle.localeCompare(b.courseTitle)

      if (sort === 'units') return b.units - a.units

      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
  }, [assignments, courses, enrolledCourseIds, isStudent, query, sort, statusFilter])
  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses" />

      <section className="shrink-0 bg-aktif-navy">
        <div className="mx-auto flex min-h-[176px] w-full max-w-page flex-col gap-2 px-5 pb-8 pt-6 sm:px-8 lg:px-16">
          <p className="font-display text-[12px] font-bold leading-[1.5] tracking-wide text-aktif-gold">
            STUDENT WORKSPACE
          </p>

          <div className="flex min-h-[64px] flex-col items-start gap-4 pt-[4px] sm:flex-row">
            <h1 className="font-['Castoro_Titling'] text-[34px] leading-tight text-text-inverse lg:text-[40px]">
              Courses
            </h1>

            <Link
              to="/courses/enroll"
              className="flex h-12 w-full max-w-[264px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold font-display text-[13px] font-bold leading-[1.5] text-black transition-colors duration-200 hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus sm:ml-auto"
            >
              ENROLL COURSE
            </Link>
          </div>

          <p className="font-display text-[15px] leading-relaxed text-[#d1d8ee]">
            Continue learning in the course sections you are enrolled in.
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-4 pt-8 sm:px-6 lg:px-10">
        <div className="flex w-full max-w-7xl flex-col gap-6 pb-10">
          {status === 'ready' && message && (
            <p role="alert" className="font-display text-[14px] text-state-danger">
              {message}
            </p>
          )}

          <div className="flex min-h-11 flex-wrap items-start gap-3">
            <span className="flex h-11 items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-5 font-display text-[13px] font-bold leading-[1.5] text-black">
              MY COURSES&nbsp; {enrolledCourseIds.size}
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
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border-light bg-aktif-white p-4 animate-slide-down">
              <label
                htmlFor="course-status-filter"
                className="font-display text-[13px] font-bold text-text-secondary"
              >
                STATUS
              </label>

              <select
                id="course-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="h-11 w-full max-w-[280px] rounded-[9px] border border-border-light bg-aktif-white px-4 font-display text-[14px] text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <option value="ALL">All statuses</option>

                <option value="PUBLISHED">Published</option>

              </select>

              {statusFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setStatusFilter('ALL')}
                  className="font-display text-[13px] font-bold text-aktif-navy underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  CLEAR
                </button>
              )}
            </div>
          )}

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="flex min-h-12 w-full flex-col items-start">
              <label htmlFor="course-search" className="sr-only">
                Search course title, code, or instructor
              </label>

              <Input
                id="course-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search course title, code, or instructor"
                className="w-full min-h-12 text-[15px] leading-[1.5] text-text-primary placeholder:text-text-secondary"
              />
            </div>

            <div className="flex min-h-12 w-full items-center justify-between rounded-[9px] border border-border-light bg-aktif-white px-4">
              <label htmlFor="course-sort" className="sr-only">
                Sort courses
              </label>

              <select
                id="course-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="w-full appearance-none bg-transparent font-display text-[14px] leading-[1.5] text-text-primary focus-visible:outline-none"
              >
                <option value="updated">Sort: Recently updated</option>

                <option value="title">Sort: Title A–Z</option>

                <option value="units">Sort: Most units</option>
              </select>

              <span
                aria-hidden="true"
                className="font-display text-[18px] leading-[1.5] text-text-secondary"
              >
                ▾
              </span>
            </div>
          </div>

          <p className="font-display text-[14px] leading-[1.5] text-text-secondary">
            {enrolledCourseIds.size} enrolled courses
            {query.trim() ? `  ·  ${visible.length} matching` : ''}
          </p>

          {status === 'loading' && (
            <p className="font-display text-[14px] leading-[1.5] text-text-secondary">
              Loading your courses…
            </p>
          )}

          {status === 'error' && (
            <p role="alert" className="font-display text-[14px] leading-[1.5] text-state-danger">
              {message}
            </p>
          )}

          {status === 'ready' && visible.length === 0 && (
            <section className="flex min-h-[220px] w-full max-w-xl flex-col gap-3 rounded-2xl border border-border-light bg-aktif-white p-6">
              <p className="font-display text-[12px] font-bold leading-[1.5] text-text-secondary">
                COURSE
              </p>

              <h2 className="font-display text-[21px] font-bold leading-snug text-text-primary">
                {courses.length === 0
                  ? 'No enrolled courses yet'
                  : 'No course matches those filters'}
              </h2>

              <p className="font-display text-[14px] leading-relaxed text-text-secondary">
                {courses.length === 0
                  ? 'Enroll in an instructor’s course section to see it here.'
                  : 'Clear the search or status filter to see the full catalogue.'}
              </p>
              {courses.length === 0 && (
                <Link
                  to="/courses/enroll"
                  className="flex min-h-11 w-full max-w-[200px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[13px] font-bold text-black hover:bg-amber-400"
                >
                  ENROLL COURSE
                </Link>
              )}
            </section>
          )}

          {status === 'ready' && visible.length > 0 && (
            <ul className="grid w-full grid-cols-1 gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {visible.map((course) => {
                const enrolledSections = myEnrollments.filter(
                  (enrollment) =>
                    enrollment.courseId === course.id &&
                    enrollment.status !== 'CANCELLED' &&
                    enrollment.assignmentId != null,
                )
                return (
                <li
                  className="flex min-h-[280px] w-full min-w-0 flex-col gap-4 rounded-2xl border border-border-light bg-aktif-white p-5 transition-shadow duration-200 hover:shadow-[0_10px_30px_rgba(0,14,83,0.08)] sm:p-6"
                  key={course.id}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex min-h-8 items-center justify-center rounded-md bg-surface-light px-3 font-display text-[12px] font-bold leading-[1.5] text-aktif-navy">
                      {course.courseCode}
                    </span>

                    <span className="flex min-h-8 items-center justify-center rounded-md bg-surface-light px-3 font-display text-[12px] leading-[1.5] text-text-secondary">
                      {CARD_STATUS[course.status]}
                    </span>
                  </div>

                  <div className="flex h-[59px] items-start pt-[5px]">
                    <h2 className="font-display text-[20px] font-bold leading-snug text-text-primary">
                      {course.courseTitle}
                    </h2>
                  </div>

                  <div className="flex h-5 items-start pt-[3px]">
                    <p className="font-display text-[13px] leading-[1.5] text-text-secondary">
                      {course.units} units  ·  {moduleCounts[course.id] ?? 0} modules
                    </p>
                  </div>

                  <div className="flex min-h-[51px] flex-wrap items-start gap-x-5 gap-y-3 pt-[11px]">
                    <div className="flex w-full max-w-[200px] shrink-0 flex-col gap-2">
                      <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
                        {enrolledCourseIds.has(course.id) ? 'Enrolled' : 'Not enrolled'}
                      </p>
                      {enrolledSections.map((enrollment) => (
                        <p
                          key={enrollment.id}
                          className="font-display text-[11px] leading-relaxed text-text-secondary"
                        >
                          {enrollment.section
                            ? `Section ${enrollment.section}${enrollment.instructorName ? ` · ${enrollment.instructorName}` : ''}`
                            : 'Course enrollment without a section'}
                        </p>
                      ))}

                      <div
                        className="h-2 w-full overflow-hidden rounded-full bg-[#e5eaf4]"
                        aria-hidden="true"
                      />
                    </div>

                    <Link
                      to={`/courses/modules?courseId=${course.id}`}
                      className={`flex min-h-11 w-full max-w-[220px] shrink-0 items-center justify-center rounded-[9px] px-4 font-display text-[13px] font-bold leading-[1.5] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus ${course.status === 'PUBLISHED' ? 'border border-black bg-aktif-gold text-black hover:bg-amber-400' : 'border border-border-light bg-aktif-white text-aktif-navy hover:border-aktif-navy'}`}
                    >
                      {enrolledCourseIds.has(course.id)
                        ? 'CONTINUE LEARNING'
                        : course.status === 'PUBLISHED'
                          ? 'OPEN COURSE'
                          : 'VIEW COURSE'}
                    </Link>
                  </div>
                </li>
                )
              })}
            </ul>
          )}
        </div>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}
