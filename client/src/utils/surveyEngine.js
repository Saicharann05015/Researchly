/**
 * Evaluates a single logic condition against current answers.
 */
function evaluateCondition(condition, answers) {
  const { questionId, operator, value } = condition
  const answer = answers[questionId]

  // If the target question hasn't been answered, condition fails (except for negative operators)
  if (answer === undefined || answer === null || answer === '') {
    return operator === 'not_equals' || operator === 'does_not_contain'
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
    case 'does_not_contain':
      if (Array.isArray(answer)) {
        return !answer.map((a) => String(a).toLowerCase()).includes(strValue)
      }
      return !strAnswer.includes(strValue)
    default:
      return false
  }
}

/**
 * Given the full question list and current answers, computes the linear path of visible questions.
 * This implements a Pre-Question Visibility Evaluation engine.
 *
 * @returns {Question[]} Array of questions that should be visible.
 */
export function getVisibleQuestions(questions = [], answers = {}) {
  const visible = []

  for (let i = 0; i < questions.length; i++) {
    const q = questions[i]
    
    let shouldSkip = false
    let hasShowRules = false
    let hasTrueShowRule = false

    // 1. Gather all logic rules targeting this question across the entire survey
    for (const sourceQ of questions) {
      if (!sourceQ.logic) continue
      for (const rule of sourceQ.logic) {
        if (rule.targetQuestionId === q._id && rule.action !== 'end') {
          const isTrue = evaluateCondition(rule.condition, answers)
          if (rule.action === 'skip') {
            if (isTrue) shouldSkip = true
          } else if (rule.action === 'show') {
            hasShowRules = true
            if (isTrue) hasTrueShowRule = true
          }
        }
      }
    }

    // 2. Determine visibility based on targeting rules
    // If ANY skip rule is true, it is hidden.
    if (shouldSkip) {
      continue
    }
    
    // If it has show rules, it is hidden UNLESS at least one show rule is true.
    if (hasShowRules && !hasTrueShowRule) {
      continue
    }

    // 3. Question is visible!
    visible.push(q)

    // 4. Check if the survey should END after this question.
    // 'end' rules trigger based on the question they are attached to.
    if (q.logic) {
      let shouldEnd = false
      for (const rule of q.logic) {
        if (rule.action === 'end') {
          if (evaluateCondition(rule.condition, answers)) {
            shouldEnd = true
            break
          }
        }
      }
      if (shouldEnd) {
        break // Stop building visible path
      }
    }
  }

  return visible
}
