import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Navbar } from '../../components/ui/Navbar'
import { SiteFooter } from '../../components/ui/SiteFooter'
import { Button } from '../../components/ui/Button'
import { Input } from '../../components/ui/Input'
import { backend, BackendRequestError } from '../../lib/backendAdapter'

const SECTIONS = ['A', 'B', 'C', 'D', 'E', 'F']
const CURRENT_YEAR = new Date().getFullYear()

/** Assigns an existing catalog course to an instructor-owned section. */
export function InstructorCreateCourse() {
  const navigate = useNavigate()
  const [courses, setCourses] = useState([])
  const [catalogStatus, setCatalogStatus] = useState('loading')
  const [form, setForm] = useState({
    courseId: '',
    section: 'A',
    semester: 'First',
    academicYear: `${CURRENT_YEAR}-${CURRENT_YEAR + 1}`,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    backend.getCourses({ size: 100 })
      .then((catalog) => {
        if (!active) return
        setCourses(catalog)
        setCatalogStatus('ready')
      })
      .catch((cause) => {
        if (!active) return
        setError(
          cause instanceof Error
            ? cause.message
            : "We couldn't load the course catalog. Please try again.",
        )
        setCatalogStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  function updateField(field, value) {
    setError('')
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      // The form creates an assignment/section, not a new catalog course.
      await backend.assignCourse({
        courseId: Number(form.courseId),
        section: form.section,
        semester: form.semester.trim(),
        academicYear: form.academicYear.trim(),
      })
      navigate('/instructor/courses')
    } catch (cause) {
      setError(
        cause instanceof BackendRequestError || cause instanceof Error
          ? cause.message
          : "We couldn't create that course assignment. Please try again.",
      )
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/instructor/courses/new" navIndicator="full" />

      <section className="flex min-h-[176px] flex-col gap-2 bg-aktif-navy px-5 pb-6 pt-6 sm:px-8 lg:px-16">
        <p className="font-display text-[12px] font-bold tracking-wide text-aktif-gold">
          INSTRUCTOR WORKSPACE
        </p>
        <h1 className="font-['Castoro_Titling'] text-[34px] leading-tight text-text-inverse sm:text-[40px]">
          Add a course
        </h1>
        <p className="font-display text-[15px] leading-relaxed text-[#d1d8ee]">
          Choose a course from the catalog and create the section you teach. The assignment is
          automatically linked to your instructor account.
        </p>
      </section>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-start gap-6 px-4 py-8 sm:px-6 lg:px-10">
        {error && (
          <p role="alert" className="font-display text-[14px] leading-[1.5] text-state-danger">
            {error}
          </p>
        )}

        {catalogStatus === 'loading' && (
          <p className="font-display text-[14px] text-text-secondary">Loading course catalog…</p>
        )}

        {catalogStatus === 'ready' && courses.length === 0 && (
          <section className="flex w-full max-w-3xl flex-col gap-3 rounded-2xl border border-border-light bg-surface-white p-6">
            <h2 className="font-display text-[20px] font-bold text-text-primary">
              No courses are available
            </h2>
            <p className="font-display text-[14px] leading-relaxed text-text-secondary">
              The sample course catalog is empty. Start the backend with sample data enabled, then
              return here to choose a course.
            </p>
          </section>
        )}

        {catalogStatus === 'ready' && courses.length > 0 && (
          <form
            onSubmit={(event) => void handleSubmit(event)}
            className="flex w-full max-w-3xl flex-col gap-6 rounded-2xl border border-border-light bg-surface-white p-5 sm:p-7"
          >
            <label
              htmlFor="courseId"
              className="block font-display text-[14px] font-bold text-text-primary"
            >
              Course
              <select
                id="courseId"
                name="courseId"
                value={form.courseId}
                onChange={(event) => updateField('courseId', event.target.value)}
                required
                className="mt-2 h-12 w-full rounded-[9px] border border-border-light bg-surface-white px-4 font-display text-[14px] font-normal text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                <option value="">Select a course</option>
                {courses.map((course) => (
                  <option value={course.id} key={course.id}>
                    {course.courseCode} · {course.courseTitle}
                  </option>
                ))}
              </select>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label
                htmlFor="section"
                className="block font-display text-[14px] font-bold text-text-primary"
              >
                Section
                <select
                  id="section"
                  name="section"
                  value={form.section}
                  onChange={(event) => updateField('section', event.target.value)}
                  required
                  className="mt-2 h-12 w-full rounded-[9px] border border-border-light bg-surface-white px-4 font-display text-[14px] font-normal text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
                >
                  {SECTIONS.map((section) => (
                    <option value={section} key={section}>
                      Section {section}
                    </option>
                  ))}
                </select>
              </label>
              <Input
                label="Semester"
                id="semester"
                name="semester"
                value={form.semester}
                onChange={(event) => updateField('semester', event.target.value)}
                maxLength={50}
                required
              />
              <Input
                label="Academic year"
                id="academicYear"
                name="academicYear"
                value={form.academicYear}
                onChange={(event) => updateField('academicYear', event.target.value)}
                maxLength={20}
                required
              />
            </div>

            <div className="flex flex-col gap-3 border-t border-border-light pt-5 sm:flex-row">
              <Button
                type="submit"
                variant="primary"
                disabled={loading || !form.courseId}
                className="w-full max-w-[264px] text-center"
              >
                {loading ? 'ADDING…' : 'ADD COURSE'}
              </Button>
              <Link
                to="/instructor/courses"
                className="flex min-h-12 w-full max-w-[264px] items-center justify-center rounded-[9px] border border-border-light bg-surface-white px-4 text-center font-display text-[13px] font-bold leading-[1.5] text-aktif-navy transition-colors hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
              >
                CANCEL
              </Link>
            </div>
          </form>
        )}
      </main>

      <div className="pt-8">
        <SiteFooter />
      </div>
    </div>
  )
}
