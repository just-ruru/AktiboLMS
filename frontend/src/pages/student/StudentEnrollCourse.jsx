import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Label } from '../../components/ui/Label'
import { Input } from '../../components/ui/Input'
import { backend } from '../../lib/backendAdapter'
/**
 * Figma frame 109:813 — "Student · Enroll course".
 *
 * Reproduces the course-catalog frame panel for panel: page introduction band,
 * actions row (ALL COURSES / MY LEARNING / FILTERS), course search, category and
 * sort filters, the "N courses" summary, and the course grid.
 *
 * Course listing and enrollment use the live backend; metadata not provided by
 * the API remains explicitly neutral.
 *
 * Layout notes: containers use max-width and side-by-side regions stack below the
 * lg breakpoint so the page stays within the viewport at narrow widths.
 */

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

  const coursesById = useMemo(
    () => new Map(courses.map((course) => [course.id, course])),
    [courses],
  )

  const visibleAssignments = useMemo(() => {
    const needle = query.trim().toLowerCase()

    return assignments.filter((assignment) => {
      const course = coursesById.get(assignment.courseId)
      if (!course) return false
      if (!needle) return true

      return [
        course.courseCode,
        course.courseTitle,
        course.description,
        assignment.instructorName,
        assignment.instructorCode,
        assignment.semester,
        assignment.academicYear,
        assignment.role,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(needle))
    })
  }, [assignments, coursesById, query])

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
            <p className="font-display text-[11px] font-bold text-aktif-gold">STUDENT WORKSPACE</p>

            <div className="flex w-full flex-col gap-[12px] lg:flex-row lg:items-end lg:justify-between lg:gap-0">
              <h1 className="font-['Castoro_Titling'] whitespace-normal text-[32px] leading-[1.5] text-text-inverse sm:text-[36px]">
                Courses
              </h1>

              <div className="self-start lg:self-auto">
                <button
                  type="button"
                  onClick={() => document.getElementById('enroll-course-search')?.focus()}
                  className="flex h-[48px] w-[264px] shrink-0 items-center justify-center whitespace-nowrap rounded-[9px] border border-black bg-aktif-gold font-display text-[12px] font-bold leading-[1.5] text-black hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  ENROLL COURSE
                </button>
              </div>
            </div>

            <p className="font-display text-[14px] leading-[1.5] text-[#d1d8ee]">
              Find a course, explore its modules and activities, and keep learning actively.
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto flex-1 w-full max-w-page px-6 pt-[32px]">
        <div className="flex w-full max-w-[1296px] flex-col gap-[20px] pb-[40px]">
          {selectedCourse && (
            <p
              role={message.startsWith('You are enrolled') ? 'status' : 'alert'}
              className="font-display text-[12px] leading-[1.5] text-text-secondary"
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
              className="flex max-w-[560px] flex-col gap-3 rounded-[12px] border border-border-light bg-surface-white p-5"
            >
              <h2 className="font-display text-[16px] font-bold text-text-primary">
                Enter the course enrollment code
              </h2>
              <p className="font-display text-[12px] text-text-secondary">
                {pendingEnrollmentCourse.courseCode} · {pendingEnrollmentCourse.courseTitle}
              </p>
              <label htmlFor="course-enrollment-code" className="font-display text-[12px] font-bold">
                Enrollment code
              </label>
              <input
                id="course-enrollment-code"
                type="password"
                autoComplete="off"
                value={enrollmentCode}
                onChange={(event) => setEnrollmentCode(event.target.value)}
                className="h-11 rounded-[9px] border border-border-light px-3 font-display text-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                required
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={enrolling}
                  className="h-10 rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[11px] font-bold text-black disabled:opacity-50"
                >
                  {enrolling ? 'ENROLLING…' : 'SUBMIT CODE'}
                </button>
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={() => setPendingEnrollmentCourse(null)}
                  className="h-10 rounded-[9px] border border-border-light px-4 font-display text-[11px] font-bold text-aktif-navy disabled:opacity-50"
                >
                  CANCEL
                </button>
              </div>
            </form>
          )}

          <div className="flex min-h-[44px] w-full flex-col items-start gap-[12px] lg:flex-row lg:gap-[16px]">
            <Link
              to="/courses"
              className="flex h-[44px] w-[224px] shrink-0 items-center justify-center whitespace-nowrap rounded-[9px] border border-black bg-aktif-gold font-display text-[12px] font-bold leading-[1.5] text-black hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              ALL COURSES {courses.length}
            </Link>

            <Link
              to="/courses"
              className="flex h-[44px] w-[224px] shrink-0 items-center justify-center whitespace-nowrap rounded-[9px] border border-border-light bg-surface-white font-display text-[12px] font-bold leading-[1.5] text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
            >
              MY LEARNING
            </Link>

            <div className="self-start lg:self-auto">
              <button className="bg-surface-white border border-border-light border-solid flex h-[44px] items-center justify-center overflow-clip relative rounded-[9px] shrink-0 w-[128px] font-display text-[12px] font-bold leading-[1.5] text-aktif-navy whitespace-nowrap hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus">
                FILTERS
              </button>
            </div>
          </div>

          <div className="flex min-h-[52px] w-full flex-col items-start gap-[24px] lg:flex-row lg:flex-wrap">
            <div className="flex min-h-[100px] w-full shrink-0 flex-col items-start rounded-[9px] border border-border-light bg-surface-white px-[20px] py-[12px] lg:w-[640px]">
              <Label htmlFor="enroll-course-search">Search course title, code, or instructor</Label>

              <Input
                id="enroll-course-search"
                placeholder="Search course title, code, or instructor"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="w-full"
              />
            </div>

            <div className="flex h-[52px] w-full shrink-0 items-start justify-between rounded-[9px] border border-border-light bg-surface-white pb-[15px] pl-[16px] pr-[26px] pt-[13px] lg:w-[280px]">
              <div className="flex h-[22px] items-start pt-[2px] w-[110px]">
                <p className="font-display text-[13px] leading-[1.5] text-text-primary whitespace-nowrap">
                  All categories
                </p>
              </div>

              <p className="font-display text-[16px] leading-[1.5] text-text-secondary w-[6px]">
                ▾
              </p>
            </div>

            <div className="flex h-[52px] w-full shrink-0 items-start justify-between rounded-[9px] border border-border-light bg-surface-white pb-[15px] pl-[16px] pr-[26px] pt-[13px] lg:w-[328px]">
              <div className="flex h-[22px] items-start pt-[2px] w-[183px]">
                <p className="font-display text-[13px] leading-[1.5] text-text-primary whitespace-nowrap">
                  Sort: Recently updated
                </p>
              </div>

              <p className="font-display text-[16px] leading-[1.5] text-text-secondary w-[6px]">
                ▾
              </p>
            </div>
          </div>

          {status === 'ready' && (
            <p className="font-display text-[12px] leading-[1.5] text-text-secondary whitespace-pre">
              {visibleAssignments.length} course assignments
            </p>
          )}

          <div className="flex min-h-[260px] flex-col items-start pt-[10px] w-full">
            <div className="flex flex-wrap gap-[24px] lg:gap-[24px] items-start w-full">
              {status === 'loading' && (
                <p className="font-display text-[13px] text-text-secondary">Loading courses…</p>
              )}

              {status === 'error' && (
                <p role="alert" className="font-display text-[13px] text-state-danger">
                  {message}
                </p>
              )}

              {status === 'ready' && courses.length === 0 && (
                <section className="flex h-[250px] w-full max-w-[416px] flex-col gap-[10px] rounded-[16px] border border-border-light bg-surface-white px-6 pb-6 pt-5">
                  <p className="font-display text-[10px] font-bold leading-[1.5] text-text-secondary">
                    COURSES
                  </p>

                  <h3 className="font-display text-[18px] font-bold leading-[1.5] text-text-primary">
                    No courses available
                  </h3>

                  <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
                    The course catalogue is empty, so there are no courses to enrol in.
                  </p>
                </section>
              )}

              {status === 'ready' && visibleAssignments.length === 0 && courses.length > 0 && (
                <p className="font-display text-[13px] text-text-secondary">
                  {query.trim()
                    ? 'No course assignments match your search.'
                    : 'No active instructor assignments are available to enrol in.'}
                </p>
              )}

              {status === 'ready' &&
                visibleAssignments.map((assignment) => {
                  const course = coursesById.get(assignment.courseId)
                  if (!course) return null

                  return (
                  <div
                    className={`bg-surface-white border border-solid flex flex-col gap-[9px] min-h-[250px] items-start p-[20px] relative rounded-[16px] shrink-0 w-full lg:w-[416px] ${selectedCourse === course.courseTitle ? 'border-aktif-navy' : 'border-border-light'}`}
                    key={assignment.id}
                  >
                    <div className="flex flex-col lg:flex-row gap-[12px] lg:gap-[156px] h-[26px] items-start w-full">
                      <div className="bg-[#f4f6fa] flex h-full items-center justify-center overflow-clip relative rounded-[6px] shrink-0 w-[94px]">
                        <p className="font-display text-[10px] leading-[1.5] text-aktif-navy whitespace-nowrap">
                          {course.courseCode}
                        </p>
                      </div>

                      <div
                        className={`flex h-full items-center justify-center overflow-clip relative rounded-[6px] shrink-0 w-[126px] font-display text-[10px] leading-[1.5] whitespace-nowrap ${course.status === 'PUBLISHED' ? 'bg-[#e9f5ef] text-[#236543]' : 'bg-[#f4f6fa] text-aktif-navy'}`}
                      >
                        {course.status === 'PUBLISHED' ? 'Open to enrol' : course.status}
                      </div>
                    </div>

                    <div className="flex flex-col min-h-[59px] items-start pt-[5px] w-full">
                      <h3 className="font-display text-[18px] font-bold leading-[1.35] text-text-primary whitespace-pre-wrap">
                        {course.courseTitle}
                      </h3>
                    </div>

                    <p className="font-display text-[12px] font-bold text-text-primary">
                      {assignment.instructorName || assignment.instructorCode}
                    </p>
                    <p className="font-display text-[11px] text-text-secondary">
                      {assignment.semester} · {assignment.academicYear} · {assignment.role}
                    </p>

                    <div className="mt-auto flex flex-wrap gap-3 pt-3">
                      <button
                        type="button"
                        disabled={enrolling && selectedCourse === course.courseTitle}
                        onClick={() => beginEnrollment(course)}
                        className="flex h-[40px] min-w-[160px] items-center justify-center rounded-[9px] border border-black bg-aktif-gold px-4 font-display text-[12px] font-bold text-black hover:bg-amber-400 disabled:opacity-60"
                      >
                        {enrolling && selectedCourse === course.courseTitle
                          ? 'ENROLLING…'
                          : 'ENROLL IN COURSE'}
                      </button>
                      <Link
                        to={`/courses/modules?courseId=${course.id}`}
                        className="flex h-[40px] items-center justify-center rounded-[9px] border border-border-light px-4 font-display text-[12px] font-bold text-aktif-navy hover:border-aktif-navy"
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
