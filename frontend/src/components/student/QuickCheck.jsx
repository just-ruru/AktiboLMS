import { parseQuickCheckQuestions, questionTypeLabel } from './quickCheckUtils'

/**
 * Renders quiz questions and feedback. Answers/results remain parent-owned;
 * callbacks receive question/option indices and handle submission state.
 */
export function QuickCheck({ quiz, answers, result, submitting, onChooseAnswer, onSubmit }) {
  const questions = parseQuickCheckQuestions(quiz.questionsJson)

  return (
    <article className="w-full border-t border-border-light pt-4">
      <h2 className="font-display text-[20px] font-bold text-text-primary">{quiz.title}</h2>
      {!questions || questions.length === 0 ? (
        <p role="status" className="mt-2 font-display text-[14px] text-state-danger">
          This quick check could not be displayed.
        </p>
      ) : (
        <div className="mt-3 space-y-5">
          {questions.map((question, questionIndex) => {
            const correct = result?.questionResults?.[questionIndex]
            const hasResult = typeof correct === 'boolean'
            const options = question.options ?? []
            const typeLabel = questionTypeLabel(question.type)

            return (
              <fieldset
                key={`${quiz.id}-${questionIndex}`}
                className="space-y-2"
              >
                <div className="flex items-center gap-2">
                  <legend className="font-display text-[15px] font-semibold text-text-primary">
                    {question.prompt}
                  </legend>
                  <span className="flex shrink-0 items-center rounded-md border border-border-light bg-surface-light px-2 py-0.5 font-display text-[11px] font-bold text-text-secondary uppercase">
                    {typeLabel}
                  </span>
                </div>
                {options.map((option, optionIndex) => (
                  <label
                    key={`${quiz.id}-${questionIndex}-${optionIndex}`}
                    className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[9px] border border-border-light px-3 py-2 font-display text-[14px] text-text-primary focus-within:ring-2 focus-within:ring-border-focus"
                  >
                    <input
                      type="radio"
                      name={`quiz-${quiz.id}-question-${questionIndex}`}
                      value={optionIndex}
                      checked={answers[questionIndex] === optionIndex}
                      onChange={() => onChooseAnswer(questionIndex, optionIndex)}
                    />
                    <span>{option}</span>
                  </label>
                ))}
                {hasResult && (
                  <p
                    role="status"
                    className={`font-display text-[13px] font-semibold ${
                      correct ? 'text-state-success' : 'text-state-danger'
                    }`}
                  >
                    {correct ? 'Correct' : 'Not quite — review this question and try again.'}
                  </p>
                )}
              </fieldset>
            )
          })}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              disabled={submitting}
              onClick={onSubmit}
              className="min-h-[44px] rounded-[9px] border border-aktif-navy bg-aktif-navy px-4 font-display text-[13px] font-bold text-text-inverse hover:bg-aktif-navy/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? 'CHECKING…' : 'CHECK ANSWERS'}
            </button>
            {result && (
              <p role="status" className="font-display text-[13px] text-text-secondary">
                {result.score}/{result.totalQuestions} correct ·{' '}
                {result.passed ? 'Passing score reached' : 'Keep practicing'}
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  )
}
