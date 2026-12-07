import { useMemo } from 'react'

const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
]

/**
 * Reusable built-in code editor component.
 *
 * Used both when authoring CODE lessons (instructor) and when learners
 * interact with code activities (student). Keeps the editor UI in one
 * place so authoring and learning share the same look and feel.
 *
 * Props:
 *   value            current source code
 *   onChange         called with the new code string on every edit
 *   language         active programming language value
 *   onLanguageChange called when the user picks a different language
 *   placeholder      hint text when the editor is empty
 *   minHeight        minimum editor height (css value)
 *   className        extra classes forwarded to the textarea
 *   disabled         whether the editor is read-only
 */
export function CodeEditor({
  value = '',
  onChange,
  language = 'javascript',
  onLanguageChange,
  placeholder = 'Write your code here…',
  minHeight = '320px',
  className = '',
  disabled = false,
}) {
  const lines = useMemo(() => value.split('\n'), [value])

  return (
    <div className="flex w-full flex-col gap-2">
      <label
        className="flex max-w-[240px] flex-col gap-2 font-display text-[14px] font-semibold text-text-primary"
      >
        Programming language
        <select
          value={language}
          onChange={(event) => onLanguageChange?.(event.target.value)}
          disabled={disabled}
          className="min-h-12 rounded-[9px] border border-border-light bg-aktif-white px-3 font-display text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-50"
        >
          {LANGUAGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-2 font-display text-[14px] font-semibold text-text-primary">
        Your code
        <div className="relative w-full">
          {lines.map((line, index) => (
            <div
              key={index}
              className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none select-none text-text-muted font-mono text-[13px] leading-6"
            >
              <div className="min-w-[1.5rem] text-center">{index + 1}</div>
            </div>
          ))}
          <textarea
            value={value}
            onChange={(event) => onChange?.(event.target.value)}
            spellCheck="false"
            placeholder={placeholder}
            disabled={disabled}
            className={`min-h-[${minHeight}] w-full pl-10 rounded-[9px] border border-border-light bg-[#0f172a] p-4 font-mono text-[13px] leading-6 text-text-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:bg-[#0b1121] disabled:text-text-muted disabled:cursor-not-allowed ${className}`}
          />
        </div>
      </label>
    </div>
  )
}
