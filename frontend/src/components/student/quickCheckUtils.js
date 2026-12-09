const QUESTION_TYPES = ['multiple-choice', 'true-false']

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

export function emptyQuestion(type = 'multiple-choice') {
  return {
    type,
    prompt: '',
    options: type === 'true-false' ? ['True', 'False'] : ['', '', '', ''],
    correctIndex: '0',
  }
}

export function questionTypeLabel(type) {
  const labels = {
    'multiple-choice': 'Multiple choice',
    'true-false': 'True / false',
  }
  return labels[type] || labels['multiple-choice']
}
