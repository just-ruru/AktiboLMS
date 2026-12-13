const QUESTION_TYPES = ['multiple-choice', 'true-false']

/** Parse quiz JSON and normalize unsupported question types; malformed input returns null. */
export function parseQuickCheckQuestions(questionsJson) {
  try {
    const questions = JSON.parse(questionsJson)
    if (!Array.isArray(questions)) return null
    return questions.map((question) => ({
      ...question,
      type: QUESTION_TYPES.includes(question.type) ? question.type : 'multiple-choice',
    }))
  } catch {
    return null
  }
}

/** Create a blank authoring question with options appropriate to its type. */
export function emptyQuestion(type = 'multiple-choice') {
  return {
    type,
    prompt: '',
    options: type === 'true-false' ? ['True', 'False'] : ['', '', '', ''],
    correctIndex: '0',
  }
}

/** Return the display label for a known type, defaulting to multiple choice. */
export function questionTypeLabel(type) {
  const labels = {
    'multiple-choice': 'Multiple choice',
    'true-false': 'True / false',
  }
  return labels[type] || labels['multiple-choice']
}
