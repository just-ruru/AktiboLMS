export function Label({ children, className = '', ...props }) {
  return (
    <label
      className={[
        'block mb-2 text-[12px] font-semibold font-display text-text-secondary uppercase tracking-wide',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </label>
  )
}
