import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Label } from '../../components/ui/Label'
import { Input } from '../../components/ui/Input'
import { backend } from '../../lib/backendAdapter'
/** Published course catalogue and enrollment flow for students. */

export function StudentEnrollCourse() {
  const [courses, setCourses] = useState([])

  const [assignments, setAssignments] = useState([])

  const [status, setStatus] = useState('loading')

  const [message, setMessage] = useState('')

  const [selectedCourse, setSelectedCourse] = useState(null)
  const [pendingEnrollmentCourse, setPendingEnrollmentCourse] = useState(null)
  const [enrollmentCode, setEnrollmentCode] = useState('')

  const [enrolling, setEnrolling] = useState(false)

  const [query, setQuery] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([backend.getCourses({ size: 100 }), backend.getCourseAssignments()])
      .then(([data, loadedAssignments]) => {
        if (!active) return

        setCourses(data)
        setAssignments(loadedAssignments)
        setStatus('ready')
      })
      .catch(() => {
        if (!active) return

        setStatus('error')
        setMessage("We couldn't load the course catalogue. Please try again.")
      })

    return () => {
      active = false
    }
  }, [])

  const assignmentsByCourseId = useMemo(() => {
    const grouped = new Map()
    assignments.forEach((assignment) => {
      const current = grouped.get(assignment.courseId) ?? []
      current.push(assignment)
      grouped.set(assignment.courseId, current)
    })
    return grouped
  }, [assignments])

  const visibleCourses = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return courses.filter((course) => {
      if (!needle) return true

      const courseAssignments = assignmentsByCourseId.get(course.id) ?? []
      return [
        course.courseCode,
        course.courseTitle,
        course.description,
        ...courseAssignments.flatMap((assignment) => [
          assignment.instructorName,
          assignment.instructorCode,
          assignment.semester,
          assignment.academicYear,
          assignment.role,
        ]),
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(needle))
    })
  }, [assignmentsByCourseId, courses, query])

  function beginEnrollment(course) {
    if (course.requireEnrollmentCode) {
      setPendingEnrollmentCourse(course)
      setEnrollmentCode('')
      setSelectedCourse(course.courseTitle)
      setMessage('')
      return
    }

    void enrollInCourse(course)
  }

  async function enrollInCourse(course, code = '') {
    if (!course) return

    setSelectedCourse(course.courseTitle)
    setMessage('')
    setEnrolling(true)

    try {
      await backend.createEnrollment(course.id, code)
      setMessage(`You are enrolled in “${course.courseTitle}”.`)
      setPendingEnrollmentCourse(null)
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'We couldn’t enrol you in that course.',
      )
    } finally {
      setEnrolling(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/courses/enroll" />

      <section className="bg-aktif-navy">
        <div className="mx-auto max-w-page px-6 pb-[36px] pt-[22px]">
          <div className="flex flex-col gap-[9px]">
            <p className="font-display text-[12px] font-bold tracking-wide text-aktif-gold">
              STUDENT WORKSPACE
            </p>

            <div className="flex w-full flex-col gap-[12px] lg:flex-row lg:items-end lg:justify-between lg:gap-0">
              <h1 className="font-['Castoro_Titling'] whitespace-normal text-[34px] leading-tight text-text-inverse sm:text-[40px]">
                Courses
              </h1>

              <div className="self-start lg:self-auto">
                <button
                  type="button"
                  onClick={() => document.getElementById('enroll-course-search')?.focus()}
                  className="flex h-12 w-full max-w-[264px] shrink-0 items-center justify-center whitespace-nowrap rounded-[9px] border border-black bg-aktif-gold font-display text-[13px] font-bold leading-[1.5] text-black hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  ENROLL COURSE
                </button>
              </div>
            </div>

            <p className="font-display text-[15px] leading-relaxed text-[#d1d8ee]">
              Find a course, explore its modules and activities, and keep learning actively.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-page flex-1 px-4 pt-8 sm:px-6 lg:px-10">
        <div className="flex w-full max-w-7xl flex-col gap-6 pb-10">
          {selectedCourse && (
            <p
              role={message.startsWith('You are enrolled') ? 'status' : 'alert'}
              className="font-display text-[14px] leading-[1.5] text-text-secondary"
            >
              {enrolling ? `Enrolling in “${selectedCourse}”…` : message}
            </p>
          )}

          {pendingEnrollmentCourse && (
            <form
              onSubmit={(event) => {
                event.preventDefault()
                void enrollInCourse(pendingEnrollmentCourse, enrollmentCode)
              }}
              className="flex max-w-xl flex-col gap-4 rounded-2xl border border-border-light bg-surface-white p-5 sm:p-6"
            >
              <h2 className="font-display text-[20px] font-bold text-text-primary">
                Enter the course enrollment code
              </h2>
              <p className="font-display text-[14px] text-text-secondary">
                {pendingEnrollmentCourse.courseCode} · {pendingEnrollmentCourse.courseTitle}
              </p>
              <label htmlFor="course-enrollment-code" className="font-display text-[14px] font-bold text-text-primary">
                Enrollment code
              </label>
              <input
                id="course-enrollment-code"
                type="password"
                autoComplete="off"
                value={enrollmentCode}
                onChange={(event) => setEnrollmentCode(event.target.value)}
                className="h-12 rounded-[9px] border border-border-light px-4 font-display text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                required
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={enrolling}
                  className="min-h-11 rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[13px] font-bold text-black disabled:opacity-50"
                >
                  {enrolling ? 'ENROLLING…' : 'SUBMIT CODE'}
                </button>
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={() => setPendingEnrollmentCourse(null)}
                  className="min-h-11 rounded-[9px] border border-border-light px-4 font-display text-[13px] font-bold text-aktif-navy disabled:opacity-50"
                >
                  CANCEL
                </button>
              </div>
            </form>
          )}

          <div className="flex min-h-11 flex-wrap items-start gap-3">
            <Link
              to="/courses"
              className="flex h-11 items-center justify-center whitespace-nowrap rounded-[9px] border border-black bg-aktif-gold px-5 font-display text-[13px] font-bold leading-[1.5] text-black hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              ALL COURSES {courses.length}
            </Link>

            <Link
              to="/courses"
              className="flex h-11 items-center justify-center whitespace-nowrap rounded-[9px] border border-border-light bg-surface-white px-5 font-display text-[13px] font-bold leading-[1.5] text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              MY LEARNING
            </Link>

          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="flex min-h-[76px] w-full min-w-0 flex-col items-start rounded-xl border border-border-light bg-surface-white px-5 py-3">
              <Label htmlFor="enroll-course-search">Search course title, code, or instructor</Label>

              <Input
                id="enroll-course-search"
                placeholder="Search course title, code, or instructor"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full text-[15px]"
              />
            </div>
            <p className="font-display text-[14px] text-text-secondary">
              Search course titles, codes, descriptions, or instructors.
            </p>
          </div>

          {status === 'ready' && (
            <p className="font-display text-[14px] leading-[1.5] text-text-secondary">
              {visibleCourses.length} published {visibleCourses.length === 1 ? 'course' : 'courses'}
            </p>
          )}

          <div className="w-full pt-2">
            <div className="grid w-full grid-cols-1 items-start gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {status === 'loading' && (
                <p className="font-display text-[14px] text-text-secondary">Loading courses…</p>
              )}

              {status === 'error' && (
                <p role="alert" className="font-display text-[14px] text-state-danger">
                  {message}
                </p>
              )}

              {status === 'ready' && courses.length === 0 && (
                <section className="flex min-h-[220px] w-full max-w-xl flex-col gap-3 rounded-2xl border border-border-light bg-surface-white p-6">
                  <p className="font-display text-[12px] font-bold leading-[1.5] text-text-secondary">
                    COURSES
                  </p>

                  <h3 className="font-display text-[21px] font-bold leading-snug text-text-primary">
                    No courses available
                  </h3>

                  <p className="font-display text-[14px] leading-relaxed text-text-secondary">
                    The course catalogue is empty, so there are no courses to enrol in.
                  </p>
                </section>
              )}

              {status === 'ready' && visibleCourses.length === 0 && courses.length > 0 && (
                <p className="font-display text-[14px] text-text-secondary">
                  {query.trim()
                    ? 'No courses match your search.'
                    : 'No published courses are available to enrol in.'}
                </p>
              )}

              {status === 'ready' &&
                visibleCourses.map((course) => {
                  const courseAssignments = assignmentsByCourseId.get(course.id) ?? []
                  const instructors = [
                    ...new Set(
                      courseAssignments
                        .map((assignment) => assignment.instructorName || assignment.instructorCode)
                        .filter(Boolean),
                    ),
                  ]
                  const assignmentDetails = courseAssignments
                    .map((assignment) =>
                      [
                        assignment.semester,
                        assignment.academicYear,
                        assignment.role,
                      ]
                        .filter(Boolean)
                        .join(' · '),
                    )
                    .filter(Boolean)

                  return (
                  <div
                    className={`flex min-h-[300px] w-full min-w-0 flex-col items-start gap-4 rounded-2xl border bg-surface-white p-5 sm:p-6 ${selectedCourse === course.courseTitle ? 'border-aktif-navy ring-1 ring-aktif-navy/20' : 'border-border-light'}`}
                    key={course.id}
                  >
                    <div className="flex w-full items-start justify-between gap-2">
                      <div className="flex min-h-8 items-center justify-center rounded-md bg-surface-light px-3">
                        <p className="font-display text-[12px] font-bold leading-[1.5] text-aktif-navy whitespace-nowrap">
                          {course.courseCode}
                        </p>
                      </div>

                      <div
                        className={`flex min-h-8 items-center justify-center rounded-md px-3 font-display text-[12px] leading-[1.5] whitespace-nowrap ${course.status === 'PUBLISHED' ? 'bg-[#e9f5ef] text-[#236543]' : 'bg-surface-light text-aktif-navy'}`}
                      >
                        {course.status === 'PUBLISHED' ? 'Open to enrol' : course.status}
                      </div>
                    </div>

                    <div className="w-full">
                      <h3 className="font-display text-[20px] font-bold leading-snug text-text-primary">
                        {course.courseTitle}
                      </h3>
                    </div>

                    <p className="font-display text-[14px] font-bold text-text-primary">
                      {instructors.length > 0 ? instructors.join(', ') : 'No instructor assigned'}
                    </p>
                    <p className="font-display text-[13px] leading-relaxed text-text-secondary">
                      {assignmentDetails.length > 0
                        ? assignmentDetails.join(' | ')
                        : 'Published course'}
                    </p>

                    <div className="mt-auto flex w-full flex-wrap gap-3 border-t border-border-light pt-4">
                      <button
                        type="button"
                        disabled={enrolling && selectedCourse === course.courseTitle}
                        onClick={() => beginEnrollment(course)}
                        className="flex min-h-11 min-w-[160px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[13px] font-bold text-black hover:bg-amber-400 disabled:opacity-60"
                      >
                        {enrolling && selectedCourse === course.courseTitle
                          ? 'ENROLLING…'
                          : 'ENROLL IN COURSE'}
                      </button>
                      <Link
                        to={`/courses/modules?courseId=${course.id}`}
                        className="flex min-h-11 items-center justify-center rounded-[9px] border border-border-light px-4 font-display text-[13px] font-bold text-aktif-navy hover:border-aktif-navy"
                      >
                        VIEW COURSE
                      </Link>
                    </div>
                  </div>
                  )
                })}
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
