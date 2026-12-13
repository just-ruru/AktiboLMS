/** Surface container (`default`, `surface`, or `outlined`) with forwarded div props. */
export function Card({ children, variant = 'default', className = '', ...props }) {
  const variants = {
    default:
      'bg-surface-white rounded-[16px] border border-border-light border-solid p-8 shadow-sm',
    surface: 'bg-surface-light rounded-[12px] p-6',
    outlined: 'bg-surface-white rounded-[16px] border border-border-light border-solid p-8',
  }

  return (
    <div className={[variants[variant], className].filter(Boolean).join(' ')} {...props}>
      {children}
    </div>
  )
}
