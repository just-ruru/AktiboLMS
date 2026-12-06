import { useState } from 'react'
import { backend } from '../../lib/backendAdapter'

const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
]

export function CodeActivity({ courseId, moduleId, lessonId, block, onProgressUpdated }) {
  const [language, setLanguage] = useState(block.language || 'javascript')
  const [sourceCode, setSourceCode] = useState(block.content)
  const [stdin, setStdin] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)

  async function runCode() {
    setError('')
    setRunning(true)
    try {
      const response = await backend.submitCode(
        courseId,
        moduleId,
        language,
        sourceCode,
        stdin,
        block.id,
      )
      setResult(response)
      if (response.status === 'COMPLETED' && lessonId) void onProgressUpdated?.()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We couldn’t run this code.')
    } finally {
      setRunning(false)
    }
  }

  return (
    <article className="w-full border-t border-border-light pt-4">
      <h2 className="font-display text-[20px] font-bold text-text-primary">
        {block.title || 'Code activity'}
      </h2>
      <label className="mt-4 flex max-w-[240px] flex-col gap-2 font-display text-[14px] font-semibold text-text-primary">
        Programming language
        <select
          value={language}
          onChange={(event) => setLanguage(event.target.value)}
          className="min-h-12 rounded-[9px] border border-border-light bg-aktif-white px-3 font-display text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        >
          {LANGUAGES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-4 flex flex-col gap-2 font-display text-[14px] font-semibold text-text-primary">
        Your code
        <textarea
          value={sourceCode}
          onChange={(event) => setSourceCode(event.target.value)}
          spellCheck="false"
          className="min-h-[220px] w-full rounded-[9px] border border-border-light bg-[#101820] p-4 font-mono text-[14px] leading-6 text-text-inverse focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        />
      </label>
      <label className="mt-4 flex max-w-[480px] flex-col gap-2 font-display text-[14px] font-semibold text-text-primary">
        Program input <span className="font-normal text-text-secondary">(optional)</span>
        <textarea
          value={stdin}
          onChange={(event) => setStdin(event.target.value)}
          rows={2}
          className="w-full rounded-[9px] border border-border-light bg-aktif-white px-3 py-2 font-mono text-[14px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
        />
      </label>
      <button
        type="button"
        disabled={running || !sourceCode.trim()}
        onClick={() => void runCode()}
        className="mt-4 min-h-11 rounded-[9px] border border-aktif-navy bg-aktif-navy px-4 font-display text-[13px] font-bold text-text-inverse hover:bg-aktif-navy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60"
      >
        {running ? 'RUNNING…' : 'RUN CODE'}
      </button>
      {error && (
        <p role="alert" className="mt-3 font-display text-[14px] text-state-danger">
          {error}
        </p>
      )}
      {result && (
        <section
          aria-live="polite"
          className="mt-4 rounded-[9px] border border-border-light bg-surface-light p-4"
        >
          <h3 className="font-display text-[14px] font-bold text-text-primary">
            {result.status === 'COMPLETED' ? 'Run complete' : 'Run failed'}
            {result.exitCode !== null && result.exitCode !== undefined && ` · exit ${result.exitCode}`}
          </h3>
          <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[13px] text-text-primary">
            {result.stdout || '(No standard output)'}
          </pre>
          {result.stderr && (
            <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[13px] text-state-danger">
              {result.stderr}
            </pre>
          )}
        </section>
      )}
    </article>
  )
}
