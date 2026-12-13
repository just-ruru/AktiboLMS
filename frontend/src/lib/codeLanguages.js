/**
 * Shared list of programming languages available in the code editor.
 *
 * Kept in one place so CodeEditor (textarea-based) and MonacoCodeEditor
 * (Monaco-based) always present identical language options.
 * Each item exposes the editor value and its user-facing label.
 */
export const LANGUAGES = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'python', label: 'Python' },
  { value: 'java', label: 'Java' },
  { value: 'cpp', label: 'C++' },
]
