/** Shared form label; native label attributes (including `htmlFor`) are forwarded. */
export function Label({ children, className = '', ...props }) {
  return (
    <label
      className={[
        'block mb-2 text-[12px] font-semibold font-["Inter"] text-text-secondary uppercase tracking-wide',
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
