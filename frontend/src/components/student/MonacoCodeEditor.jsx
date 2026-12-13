import { useEffect, useRef, useState } from 'react'
import { Editor } from '@monaco-editor/react'
import { LANGUAGES } from '../../lib/codeLanguages'

const MONACO_LANGUAGE_MAP = {
  javascript: 'javascript',
  python: 'python',
  java: 'java',
  cpp: 'cpp',
}

/**
 * Monaco-editor powered code editor component.
 *
 * Same props interface as CodeEditor so it is a drop-in replacement.
 * Used both when authoring CODE lessons (instructor) and when learners
 * interact with code activities (student).
 *
 * Props:
 *   value            current source code
 *   onChange         called with the new code string on every edit
 *   language         active programming language value
 *   onLanguageChange called when the user picks a different language
 *   placeholder      hint text when the editor is empty (shown via options)
 *   minHeight        minimum editor height (css value)
 *   className        extra classes forwarded to the editor container
 *   disabled         whether the editor is read-only
 * The selected language value must be one of `LANGUAGES`; unknown values use JavaScript.
 */
export function MonacoCodeEditor({
  value = '',
  onChange,
  language = 'javascript',
  onLanguageChange,
  placeholder = 'Write your code here…',
  minHeight = '320px',
  className = '',
  disabled = false,
}) {
  const [editor, setEditor] = useState(null)
  const editorRef = useRef(null)
  const isMounted = useRef(false)

  const handleEditorDidMount = (editorInstance, _monaco) => {
    setEditor(editorInstance)
    editorRef.current = editorInstance
    isMounted.current = true
    editorInstance.focus()
    // Expose editor instance for E2E testing (contenteditable div can't be
    // driven by Playwright's fill()/click() due to Monaco's event interception).
    if (typeof window !== 'undefined') {
      window.__monacoEditor = editorInstance
    }
  }

  // Monaco owns its model after mount, so controlled prop updates are applied explicitly.
  useEffect(() => {
    if (!editor || !isMounted.current) return
    const model = editor.getModel()
    if (model && model.getValue() !== value) {
      editor.executeEdits('', [
        {
          range: model.getFullModelRange(),
          text: value,
          forceMoveMarkers: true,
        },
      ])
      editor.setPosition({ lineNumber: 1, column: 1 })
    }
  }, [value, editor])

  const handleLanguageChange = (event) => {
    const next = event.target.value
    onLanguageChange?.(next)
    if (editor) {
      monacoEditorSetLanguage(editor, next)
    }
  }

  return (
    <div className={`flex w-full flex-col gap-2 ${className}`}>
      <label
        className="flex max-w-[240px] flex-col gap-2 font-display text-[14px] font-semibold text-text-primary"
      >
        Programming language
        <select
          value={language}
          onChange={handleLanguageChange}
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
        <Editor
          height={minHeight}
          defaultLanguage={MONACO_LANGUAGE_MAP[language] || 'javascript'}
          defaultValue={value}
          onChange={onChange ? (newValue) => onChange(newValue) : undefined}
          onMount={handleEditorDidMount}
          theme="vs-dark"
          options={{
            lineNumbers: true,
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily:
              'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            readOnly: disabled,
            wordWrap: 'on',
            placeholder,
          }}
        />
      </label>
    </div>
  )
}

function monacoEditorSetLanguage(editorInstance, languageValue) {
  const monacoLang = MONACO_LANGUAGE_MAP[languageValue] || 'javascript'
  try {
    editorInstance.getModel().setLanguage(monacoLang)
  } catch {
    // best-effort language switch
  }
}
