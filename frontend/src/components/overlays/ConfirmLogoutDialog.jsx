import { useCallback, useEffect, useRef } from 'react'
/**
 * Confirm logout dialog.
 *
 * A self-contained, fixed-position dialog rendered above a page backdrop.
 * Keyboard accessible: Escape closes, focus moves into the dialog on open,
 * and it carries role="dialog" + aria-modal="true" + an accessible name.
 *
 * The owning account page clears the active session after confirmation.
 * Props: `open` controls visibility; `onClose` dismisses; `onLogout` confirms.
 */

export function ConfirmLogoutDialog({ open, onClose, onLogout }) {
  const dialogRef = useRef(null)
  const previousFocusRef = useRef(null)
  const onCloseRef = useRef(onClose)

  // Keep the latest callback in a ref so the focus trap never has to
  // re-subscribe when a parent re-renders with a new callback identity.
  useEffect(() => {
    onCloseRef.current = onClose
  })

  const handleKeyDown = useCallback(
    (event) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab') return

      const focusableElements = dialogRef.current?.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      const first = focusableElements?.[0]
      const last = focusableElements?.[focusableElements.length - 1]

      if (!first || !last) {
        event.preventDefault()
        dialogRef.current?.focus()
      } else if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialogRef.current)
      ) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    },
    [],
  )

  useEffect(() => {
    if (!open) return

    // Capture the element that had focus when the dialog opened, exactly once.
    // Never overwrite it while the dialog stays open, so a parent re-render
    // cannot move focus out of the trap or corrupt the restoration target.
    if (previousFocusRef.current === null) {
      previousFocusRef.current = document.activeElement
    }

    document.addEventListener('keydown', handleKeyDown)
    dialogRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocusRef.current?.isConnected) previousFocusRef.current.focus()
      previousFocusRef.current = null
    }
  }, [open, handleKeyDown])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#000e53]/70 p-6"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-logout-title"
        className="bg-surface-white rounded-[16px] p-[32px] flex flex-col gap-[20px] w-[620px] max-w-full outline-none"
        tabIndex={-1}
      >
        <p className="font-display text-[10px] font-bold text-aktif-navy">YOUR ACCOUNT</p>

        <h2
          id="confirm-logout-title"
          className="font-display text-[24px] font-bold text-aktif-navy"
        >
          Log out of AktiboLMS?
        </h2>

        <p className="font-display text-[13px] text-text-secondary">
          You will return to sign-in. Your saved course progress and account details remain
          available the next time you sign in.
        </p>

        <div className="flex w-full gap-[16px]">
          <button
            type="button"
            onClick={onClose}
            className="h-11 flex-1 rounded-[9px] border border-[#dfe5f0] bg-surface-white px-[12px] py-[12px] font-display text-[11px] font-bold text-aktif-navy flex items-center justify-center"
          >
            STAY SIGNED IN
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="h-11 flex-1 rounded-[9px] border border-[#000e53] bg-aktif-gold px-[12px] py-[12px] font-display text-[11px] font-bold text-aktif-navy flex items-center justify-center"
          >
            LOG OUT
          </button>
        </div>

      </div>
    </div>
  )
}
