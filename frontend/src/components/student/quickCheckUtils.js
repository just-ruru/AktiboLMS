export function parseQuickCheckQuestions(questionsJson) {
  try {
    const questions = JSON.parse(questionsJson)
    return Array.isArray(questions) ? questions : null
  } catch {
    return null
  }
}
