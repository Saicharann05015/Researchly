/**
 * Evaluates a single logic condition against current answers.
 */
function evaluateCondition(condition, answers) {
  const { questionId, operator, value } = condition
  const answer = answers[questionId]

  // If the target question hasn't been answered, condition fails
  if (answer === undefined || answer === null || answer === '') {
    return operator === 'not_equals' // not_equals is true if answer is missing and value isn't empty
  }

  const strAnswer = String(answer).toLowerCase()
  const strValue = String(value).toLowerCase()

  switch (operator) {
    case 'equals':
      return strAnswer === strValue
    case 'not_equals':
      return strAnswer !== strValue
    case 'contains':
      if (Array.isArray(answer)) {
        // Multiple choice case
        return answer.map((a) => String(a).toLowerCase()).includes(strValue)
      }
      return strAnswer.includes(strValue)
    default:
      return false
  }
}

/**
 * Evaluates logic rules for a question and returns the action to take.
 * If multiple rules are true, the FIRST true rule wins.
 * Returns { action: 'show' | 'skip' | 'end', targetQuestionId?: string }
 */
export function evaluateRules(logic = [], answers = {}) {
  if (!logic || logic.length === 0) return { action: 'show' } // Default action

  for (const rule of logic) {
    if (evaluateCondition(rule.condition, answers)) {
      return {
        action: rule.action,
        targetQuestionId: rule.targetQuestionId,
      }
    }
  }

  return { action: 'show' } // Fallback if no rules match
}

/**
 * Given the full question list and current answers, computes the linear path of visible questions.
 * This function calculates exactly what questions the user *should* see, in order, based on their answers.
 *
 * It stops traversing if an 'end' action is hit, or if a question hasn't been answered yet (meaning
 * we don't know the future path yet).
 *
 * @returns {Question[]} Array of questions that should be visible.
 */
export function getVisibleQuestions(questions = [], answers = {}) {
  const visible = []
  let currentIndex = 0

  while (currentIndex < questions.length) {
    const currentQ = questions[currentIndex]
    visible.push(currentQ) // Add to visible path

    // Evaluate rules for this question
    const result = evaluateRules(currentQ.logic, answers)

    if (result.action === 'end') {
      break // Path ends here
    }

    if (result.action === 'skip' && result.targetQuestionId) {
      // Find the target question index
      const targetIndex = questions.findIndex((q) => q._id === result.targetQuestionId)
      if (targetIndex !== -1 && targetIndex > currentIndex) {
        currentIndex = targetIndex
        continue
      }
    }

    if (result.action === 'show' && result.targetQuestionId) {
       // 'show' target is basically a jump.
       const targetIndex = questions.findIndex((q) => q._id === result.targetQuestionId)
       if (targetIndex !== -1 && targetIndex > currentIndex) {
         currentIndex = targetIndex
         continue
       }
    }

    // Default: just go to the next question in the array
    currentIndex++
  }

  return visible
}
