import { useState } from 'react'
import { backend } from '../../lib/backendAdapter'
import { MonacoCodeEditor } from './MonacoCodeEditor'

/** Identify transport/auth failures that should offer a local static preview. */
function isRunnerUnavailableError(cause) {
  const message = cause instanceof Error ? cause.message : String(cause)
  return (
    /code runner/i.test(message) ||
    /runner unavailable/i.test(message) ||
    /HTTP 401/.test(message) ||
    /HTTP 403/.test(message)
  )
}

/**
 * Extract simple declarations and console.log arguments for display only.
 * This intentionally scans source lines; it does not parse or execute code.
 */
function analyzeJavaScript(code) {
  const lines = code.split('\n')
  const variables = new Set()
  const functions = new Set()
  const logs = []

  for (const line of lines) {
    const trimmed = line.trim()

    const varMatch = trimmed.match(/(?:const|let|var)\s+([A-Za-z_$][A-Za-z0-9_]*)/)
    if (varMatch) variables.add(varMatch[1])

    const fnMatch = trimmed.match(/function\s+([A-Za-z_$][A-Za-z0-9_]*)/)
    if (fnMatch) functions.add(fnMatch[1])

    const logMatch = trimmed.match(/console\.log\((.*)\)/)
    if (logMatch) logs.push(logMatch[1].trim())
  }

  return { variables: Array.from(variables), functions: Array.from(functions), logs }
}

/**
 * Code exercise bound to a course/module/block. Submits source and stdin to
 * the backend; `onProgressUpdated` is optionally called after a passing run.
 */
export function CodeActivity({ courseId, moduleId, lessonId, block, onProgressUpdated }) {
  const [language, setLanguage] = useState(block.language || 'javascript')
  const [sourceCode, setSourceCode] = useState(block.content)
  const [stdin, setStdin] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [running, setRunning] = useState(false)
  const [runnerUnavailable, setRunnerUnavailable] = useState(false)
  const [simulationMode, setSimulationMode] = useState(false)

  async function runCode() {
    setError('')
    setRunning(true)
    setRunnerUnavailable(false)
    try {
      // The service owns execution and grading; the local preview is never a runner substitute.
      const response = await backend.submitCode(
        courseId,
        moduleId,
        language,
        sourceCode,
        stdin,
        block.id,
      )
      setResult(response)
      if (response.passed && lessonId) void onProgressUpdated?.()
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'We couldn’t run this code.'
      setError(message)
      if (isRunnerUnavailableError(cause)) {
        setRunnerUnavailable(true)
      }
    } finally {
      setRunning(false)
    }
  }

  function retryCode() {
    setError('')
    setRunnerUnavailable(false)
    setSimulationMode(false)
    void runCode()
  }

  function toggleSimulation() {
    setSimulationMode((prev) => !prev)
    if (!prev) setError('')
  }

  return (
    <article className="w-full border-t border-border-light pt-4">
      <h2 className="font-display text-[20px] font-bold text-text-primary">
        {block.title || 'Code activity'}
      </h2>
      <MonacoCodeEditor
        value={sourceCode}
        onChange={setSourceCode}
        language={language}
        onLanguageChange={setLanguage}
        minHeight="320px"
      />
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
      {runnerUnavailable && (
        <section className="mt-4 rounded-[9px] border border-border-light bg-surface-light p-4">
          <p className="font-display text-[14px] font-bold text-text-primary">
            Code runner temporarily unavailable
          </p>
          <p className="mt-1 font-display text-[13px] leading-relaxed text-text-secondary">
            The external code runner cannot be reached right now. Your code is saved locally in this
            session — you can keep editing it, or use local preview below to review its structure.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <input
              type="checkbox"
              checked={simulationMode}
              onChange={() => toggleSimulation()}
              className="size-4 accent-aktif-navy"
            />
            <label className="font-display text-[13px] text-text-primary cursor-pointer select-none">
              {simulationMode ? 'Hide local preview' : 'Show local preview (JavaScript only)'}
            </label>
          </div>
          <button
            type="button"
            onClick={() => void retryCode()}
            className="mt-3 min-h-10 rounded-[9px] border border-border-light bg-aktif-white px-3 font-display text-[12px] font-bold text-aktif-navy hover:border-aktif-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus"
          >
            TRY AGAIN
          </button>
        </section>
      )}
      {error && !runnerUnavailable && (
        <p role="alert" className="mt-3 font-display text-[14px] text-state-danger">
          {error}
        </p>
      )}
      {simulationMode && language === 'javascript' && sourceCode.trim() && (
        <section className="mt-4 rounded-[9px] border border-aktif-navy bg-[#eef2fa] p-4">
          <h3 className="font-display text-[14px] font-bold text-aktif-navy">
            Local preview — code structure
          </h3>
          <p className="mt-1 font-display text-[12px] text-text-secondary">
            Static analysis only — no code is executed.
          </p>
          {(() => {
            const { variables, functions, logs } = analyzeJavaScript(sourceCode)
            return (
              <ul className="mt-2 flex flex-col gap-1 font-mono text-[12px] text-text-primary">
                {variables.length > 0 && (
                  <>
                    <li>
                      <span className="font-bold text-aktif-navy">Variables:</span>{' '}
                      {variables.join(', ')}
                    </li>
                  </>
                )}
                {functions.length > 0 && (
                  <>
                    <li>
                      <span className="font-bold text-aktif-navy">Functions:</span>{' '}
                      {functions.join(', ')}
                    </li>
                  </>
                )}
                {logs.length > 0 && (
                  <>
                    <li>
                      <span className="font-bold text-aktif-navy">console.log:</span>{' '}
                      {logs.join(', ')}
                    </li>
                  </>
                )}
                {variables.length === 0 && functions.length === 0 && logs.length === 0 && (
                  <li>No declarations or log statements detected.</li>
                )}
              </ul>
            )
          })()}
        </section>
      )}
      {result && (
        <section
          aria-live="polite"
          className="mt-4 rounded-[9px] border border-border-light bg-surface-light p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-[14px] font-bold text-text-primary">
              {result.passed ? 'Passed ✓' : 'Failed ✗'}
              {result.exitCode !== null && result.exitCode !== undefined && ` · exit ${result.exitCode}`}
            </h3>
            <span
              className={`min-w-fit rounded-[6px] px-2 py-0.5 font-display text-[11px] font-bold text-text-inverse ${
                result.passed ? 'bg-state-success' : 'bg-state-danger'
              }`}
            >
              {result.passed ? 'PASSED' : 'FAILED'}
            </span>
          </div>
          <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[13px] text-text-primary">
            {result.stdout || '(No standard output)'}
          </pre>
          {result.stderr && (
            <pre className="mt-2 whitespace-pre-wrap break-words font-mono text-[13px] text-state-danger">
              {result.stderr}
            </pre>
          )}
          {!result.passed && block.expectedOutput && (
            <section className="mt-3 rounded-[9px] border border-state-danger bg-[#fbf3f3] p-3">
              <p className="font-display text-[13px] font-bold text-state-danger">
                Expected output did not match.
              </p>
              <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[12px] text-text-primary">
                Expected: {block.expectedOutput}
              </pre>
              <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[12px] text-text-primary">
                Actual:   {result.stdout || '(No standard output)'}
              </pre>
            </section>
          )}
        </section>
      )}
    </article>
  )
}
