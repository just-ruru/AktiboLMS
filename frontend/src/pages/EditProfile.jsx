import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AccountSidebar } from '../components/account/AccountSidebar'
import { Navbar } from '../components/ui/Navbar'
import { SiteFooter } from '../components/ui/SiteFooter'
import { backend, BackendRequestError } from '../lib/backendAdapter'

const EMPTY_VALUES = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
}
const GUIDANCE = {
  title: 'YOUR CHANGES, YOUR CHOICE',
  body: 'Changes are applied only when you save. Cancel returns to your profile without changing saved information.',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values) {
  const errors = {}

  if (!values.firstName.trim()) errors.firstName = 'First name is required.'
  else if (values.firstName.trim().length > 100)
    errors.firstName = 'First name must not exceed 100 characters.'

  if (!values.lastName.trim()) errors.lastName = 'Last name is required.'
  else if (values.lastName.trim().length > 100)
    errors.lastName = 'Last name must not exceed 100 characters.'

  if (!values.email.trim()) errors.email = 'Email address is required.'
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Email address should be valid.'
  else if (values.email.trim().length > 255)
    errors.email = 'Email address must not exceed 255 characters.'

  if (!values.password) errors.password = 'Password is required.'
  else if (values.password.length < 6 || values.password.length > 255) {
    errors.password = 'Password must be between 6 and 255 characters.'
  }

  return errors
}

/** Loads an account profile, validates editable fields, and saves through the backend adapter. */
export function EditProfile() {
  const navigate = useNavigate()

  const [profile, setProfile] = useState(null)

  const [values, setValues] = useState(EMPTY_VALUES)

  const [errors, setErrors] = useState({})

  const [loading, setLoading] = useState(true)

  const [saving, setSaving] = useState(false)

  const [failure, setFailure] = useState(null)

  const [success, setSuccess] = useState(null)

  const loadProfile = useCallback(() => {
    return backend.getProfile().then(
      (nextProfile) => {
        setProfile(nextProfile)

        if (nextProfile) {
          setValues({
            firstName: nextProfile.firstName,
            lastName: nextProfile.lastName,
            email: nextProfile.email,
            password: '',
          })
        }

        setFailure(null)
        setLoading(false)
      },
      () => {
        setFailure('We couldn’t load your account details. Please try again.')
        setLoading(false)
      },
    )
  }, [])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile])

  const disconnected = !loading && profile === null
  const displayName = `${values.firstName} ${values.lastName}`.trim()

  const update = (field, value) => {
    setValues((current) => ({
      ...current,
      [field]: value,
    }))
    setErrors((current) => ({
      ...current,
      [field]: undefined,
    }))
    setSuccess(null)
    setFailure(null)
  }

  const saveChanges = async () => {
    setSuccess(null)
    setFailure(null)

    if (!profile) {
      setFailure('Sign in to edit your profile.')

      return
    }

    const nextErrors = validate(values)
    setErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = Object.keys(nextErrors)[0]
      setFailure(`We couldn’t save your changes. ${nextErrors[firstInvalid]}`)
      document.getElementById(`edit-profile-${firstInvalid}`)?.focus()

      return
    }

    setSaving(true)

    try {
      const saved = await backend.updateProfile(profile, {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        password: values.password,
      })
      setProfile(saved)
      setValues((current) => ({
        ...current,
        password: '',
      }))
      setSuccess('Your changes have been saved.')
    } catch (error) {
      if (error instanceof BackendRequestError) {
        setErrors({
          firstName: error.fieldErrors.firstName,
          lastName: error.fieldErrors.lastName,
          email: error.fieldErrors.email,
          password: error.fieldErrors.password,
        })
      }

      setFailure(
        error instanceof Error ? error.message : 'We couldn’t save your changes. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  const fieldProps = (field) => ({
    id: `edit-profile-${field}`,
    name: field,
    value: values[field],
    disabled: disconnected || loading,
    'aria-invalid': errors[field] ? true : undefined,
    'aria-describedby': errors[field] ? `edit-profile-${field}-error` : undefined,
    onChange: (event) => update(field, event.target.value),
  })

  const fieldClass =
    'h-12 w-full rounded-lg border border-[#dfe5f0] bg-surface-white px-3 py-3 font-display text-[12px] leading-[1.5] text-text-secondary placeholder:text-text-secondary focus:border-aktif-navy disabled:cursor-not-allowed disabled:bg-surface-light disabled:text-text-muted'

  return (
    <div className="flex min-h-screen flex-col bg-surface-light animate-page-fade">
      <Navbar activePath="/account-profile" />

      <section className="bg-aktif-navy">
        <div className="mx-auto flex min-h-[176px] w-full max-w-page flex-col gap-2 px-6 pb-5 pt-[22px]">
          <p className="font-display text-[10px] font-bold text-aktif-gold">
            MY ACCOUNT / EDIT PROFILE
          </p>

          <h1 className="font-['Castoro_Titling'] text-[36px] leading-[1.2] text-text-inverse">
            Edit your profile
          </h1>

          <p className="font-display text-[13px] text-[#d1d8ee]">
            Keep your personal and contact information up to date.
          </p>

        </div>
      </section>

      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-start gap-6 px-6 pt-8 lg:flex-row lg:items-stretch lg:px-[72px]">
        <AccountSidebar active="edit" guidance={GUIDANCE} />

        <section className="flex w-full min-w-0 flex-col gap-4 rounded-lg border border-[#dfe5f0] bg-surface-white p-6 lg:min-h-[748px] lg:w-[984px]">
          <h2 className="font-display text-[20px] font-bold leading-[1.5] text-aktif-navy">
            Personal and contact information
          </h2>

          <p className="font-display text-[12px] leading-[1.5] text-text-secondary">
            Your profile details stay separate from your student or instructor role.
          </p>

          <div className="grid grid-cols-1 gap-x-6 gap-y-3 md:grid-cols-2">
            <div className="flex flex-col gap-2 md:col-span-2">
              <label
                htmlFor="edit-profile-display"
                className="font-display text-[12px] font-bold leading-[1.5] text-text-primary"
              >
                Display name
              </label>

              <input
                id="edit-profile-display"
                name="displayName"
                type="text"
                readOnly
                value={displayName}
                disabled={disconnected || loading}
                aria-readonly="true"
                className={`${fieldClass} bg-surface-light`}
              />
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="edit-profile-firstName"
                className="font-display text-[12px] font-bold leading-[1.5] text-text-primary"
              >
                First name *
              </label>

              <input {...fieldProps('firstName')} type="text" className={fieldClass} />

              {errors.firstName && (
                <p
                  id="edit-profile-firstName-error"
                  className="font-display text-[11px] text-state-danger"
                >
                  {errors.firstName}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="edit-profile-lastName"
                className="font-display text-[12px] font-bold leading-[1.5] text-text-primary"
              >
                Last name *
              </label>

              <input {...fieldProps('lastName')} type="text" className={fieldClass} />

              {errors.lastName && (
                <p
                  id="edit-profile-lastName-error"
                  className="font-display text-[11px] text-state-danger"
                >
                  {errors.lastName}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label
                htmlFor="edit-profile-email"
                className="font-display text-[12px] font-bold leading-[1.5] text-text-primary"
              >
                Email address *
              </label>

              <input {...fieldProps('email')} type="email" className={fieldClass} />

              {errors.email && (
                <p
                  id="edit-profile-email-error"
                  className="font-display text-[11px] text-state-danger"
                >
                  {errors.email}
                </p>
              )}
            </div>

            <div className="flex flex-col gap-2 md:col-span-2">
              <label
                htmlFor="edit-profile-password"
                className="font-display text-[12px] font-bold leading-[1.5] text-text-primary"
              >
                Password *
              </label>

              <input {...fieldProps('password')} type="password" className={fieldClass} />

              <p className="font-display text-[11px] leading-[1.5] text-text-secondary">
                Confirm your current password to save profile changes.
              </p>

              {errors.password && (
                <p
                  id="edit-profile-password-error"
                  className="font-display text-[11px] text-state-danger"
                >
                  {errors.password}
                </p>
              )}
            </div>
          </div>

          {success && (
            <p role="status" className="font-display text-[12px] leading-[1.5] text-aktif-navy">
              {success}
            </p>
          )}

          {failure && (
            <p role="alert" className="font-display text-[12px] leading-[1.5] text-state-danger">
              {failure}
            </p>
          )}

          <div className="flex flex-col gap-4 sm:flex-row">
            <button
              type="button"
              onClick={() => navigate('/account-profile')}
              className="h-11 w-full rounded-[9px] border border-[#dfe5f0] bg-surface-white px-[10px] py-[10px] font-display text-[11px] font-bold leading-[1.5] text-aktif-navy transition-colors hover:border-[#000e53] sm:w-[200px]"
            >
              CANCEL
            </button>

            <button
              type="button"
              onClick={() => void saveChanges()}
              disabled={saving}
              className="h-11 w-full rounded-[9px] border border-[#000e53] bg-aktif-gold px-[10px] py-[10px] font-display text-[11px] font-bold leading-[1.5] text-aktif-navy transition-colors hover:bg-amber-400 disabled:cursor-not-allowed disabled:bg-surface-light disabled:text-text-muted sm:w-[300px]"
            >
              {saving ? 'SAVING…' : 'SAVE CHANGES'}
            </button>
          </div>
        </section>
      </main>

      <div className="pt-8">
        <SiteFooter accountLabel="My account" accountPath="/account-profile" />
      </div>
    </div>
  )
}
