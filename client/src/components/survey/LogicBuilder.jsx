import { useState } from 'react'
import { Trash2, Plus, X } from 'lucide-react'
import Button from '../ui/Button'
import QuestionTypeSelector from './QuestionTypeSelector'

const OPERATORS = [
  { value: 'equals', label: 'equals' },
  { value: 'not_equals', label: 'does not equal' },
  { value: 'contains', label: 'contains' },
  { value: 'does_not_contain', label: 'does not contain' },
]

const ACTIONS = [
  { value: 'show', label: 'Show question' },
  { value: 'skip', label: 'Skip question' },
  { value: 'end', label: 'End survey' },
]

/**
 * LogicBuilder — lets creator attach conditional rules to a question.
 *
 * Props:
 *   logic        — array of logic rule objects
 *   onChange     — (newLogic) => void
 *   questions    — all survey questions (to build questionId dropdowns)
 *   currentQId   — this question's _id (exclude from target list)
 *   onAddQuestion - creates a new question and returns its ID
 */
export default function LogicBuilder({ logic = [], onChange, questions = [], currentQId, onAddQuestion }) {
  const [showModal, setShowModal] = useState(false)
  const [newQText, setNewQText] = useState('')
  const [newQType, setNewQType] = useState('single_choice')
  const [activeRuleIdx, setActiveRuleIdx] = useState(null)

  // Target questions should exclude the current question
  const otherQuestions = questions.filter((q) => q._id !== currentQId)

  const getQNumber = (qId) => questions.findIndex(q => q._id === qId) + 1

  const addRule = () =>
    onChange([
      ...logic,
      {
        condition: {
          questionId: currentQId || questions[0]?._id || '',
          operator: 'equals',
          value: '',
        },
        action: 'show',
        targetQuestionId: otherQuestions[0]?._id || '',
      },
    ])

  const updateRule = (idx, patch) =>
    onChange(logic.map((r, i) => (i === idx ? { ...r, ...patch } : r)))

  const updateCondition = (idx, patch) =>
    onChange(
      logic.map((r, i) =>
        i === idx ? { ...r, condition: { ...r.condition, ...patch } } : r
      )
    )

  const removeRule = (idx) => onChange(logic.filter((_, i) => i !== idx))

  const handleTargetChange = (idx, value) => {
    if (value === 'add_new_question' && onAddQuestion) {
      setNewQText('')
      setNewQType('single_choice')
      setActiveRuleIdx(idx)
      setShowModal(true)
    } else {
      updateRule(idx, { targetQuestionId: value })
    }
  }

  const handleCreateQuestion = () => {
    if (newQText.trim() && onAddQuestion && activeRuleIdx !== null) {
      const newId = onAddQuestion({ text: newQText, type: newQType })
      updateRule(activeRuleIdx, { targetQuestionId: newId })
      setShowModal(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {logic.length === 0 && (
        <p className="text-xs text-gray-400 italic">No conditional logic. This question always shows.</p>
      )}

      {logic.map((rule, idx) => (
        <div key={idx} className="bg-gray-50 dark:bg-[#0B0F14] rounded-xl p-3 border border-gray-200 dark:border-[#273244] flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">IF</span>
            <button
              type="button"
              onClick={() => removeRule(idx)}
              className="text-gray-400 hover:text-red-500 transition-colors"
              aria-label="Remove rule"
            >
              <Trash2 size={14} />
            </button>
          </div>

          {/* Condition row */}
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <select
              className="rounded-lg border border-gray-300 dark:border-[#273244] px-2 py-1.5 text-sm bg-white dark:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[120px]"
              value={rule.condition.questionId}
              onChange={(e) => updateCondition(idx, { questionId: e.target.value })}
            >
              <option value="" disabled>Select question...</option>
              {questions.map((q) => (
                <option key={q._id} value={q._id}>
                  Q{getQNumber(q._id)}: {q.text?.slice(0, 40) || '(no text)'}
                </option>
              ))}
            </select>
            <select
              className="rounded-lg border border-gray-300 dark:border-[#273244] px-2 py-1.5 text-sm bg-white dark:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={rule.condition.operator}
              onChange={(e) => updateCondition(idx, { operator: e.target.value })}
            >
              {OPERATORS.map((op) => (
                <option key={op.value} value={op.value}>{op.label}</option>
              ))}
            </select>
            <input
              type="text"
              className="rounded-lg border border-gray-300 dark:border-[#273244] px-2 py-1.5 text-sm w-28 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              placeholder="value"
              value={rule.condition.value}
              onChange={(e) => updateCondition(idx, { value: e.target.value })}
            />
          </div>

          {/* Action row */}
          <div className="flex flex-wrap gap-2 items-center text-sm">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">THEN</span>
            <select
              className="rounded-lg border border-gray-300 dark:border-[#273244] px-2 py-1.5 text-sm bg-white dark:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={rule.action}
              onChange={(e) => updateRule(idx, { action: e.target.value })}
            >
              {ACTIONS.map((a) => (
                <option key={a.value} value={a.value}>{a.label}</option>
              ))}
            </select>
            {rule.action !== 'end' && (
              <select
                className="rounded-lg border border-gray-300 dark:border-[#273244] px-2 py-1.5 text-sm bg-white dark:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-indigo-500 min-w-[120px]"
                value={rule.targetQuestionId || ''}
                onChange={(e) => handleTargetChange(idx, e.target.value)}
              >
                <option value="" disabled>Select target...</option>
                {otherQuestions.map((q) => (
                  <option key={q._id} value={q._id}>
                    Q{getQNumber(q._id)}: {q.text?.slice(0, 40) || '(no text)'}
                  </option>
                ))}
                {onAddQuestion && (
                  <option value="add_new_question" className="text-indigo-600 font-medium">+ Add new question</option>
                )}
              </select>
            )}
          </div>
        </div>
      ))}

      <Button type="button" variant="ghost" size="sm" onClick={addRule} className="self-start text-indigo-600 gap-1">
        <Plus size={14} /> Add rule
      </Button>

      {/* Add Question Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-[#111827] rounded-2xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col border border-gray-200 dark:border-[#273244]">
            <div className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-[#273244]">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Add branch question</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors rounded"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-4 flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Question
                </label>
                <textarea
                  autoFocus
                  className="w-full rounded-xl border border-gray-300 dark:border-[#273244] px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                  rows={2}
                  placeholder="Type your question here..."
                  value={newQText}
                  onChange={(e) => setNewQText(e.target.value)}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Type
                </label>
                <QuestionTypeSelector value={newQType} onChange={setNewQType} />
              </div>
            </div>

            <div className="p-4 bg-gray-50 dark:bg-[#0B0F14] border-t border-gray-100 dark:border-[#273244] flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setShowModal(false)}>
                Cancel
              </Button>
              <Button type="button" onClick={handleCreateQuestion} disabled={!newQText.trim()}>
                Create & Select
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

