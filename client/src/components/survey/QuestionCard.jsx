import { useState } from 'react'
import { clsx } from 'clsx'
import { ChevronUp, ChevronDown, Trash2, ChevronRight, ChevronDown as Expand } from 'lucide-react'
import QuestionTypeSelector from './QuestionTypeSelector'
import OptionEditor from './OptionEditor'
import LogicBuilder from './LogicBuilder'

const NEEDS_OPTIONS = ['single_choice', 'multiple_choice', 'price']

export default function QuestionCard({
  question,
  index,
  total,
  allQuestions,
  onChange,
  onDelete,
  onMoveUp,
  onMoveDown,
  onAddQuestion,
}) {
  const [expanded, setExpanded] = useState(true)
  const [tab, setTab] = useState('content') // 'content' | 'logic'

  const update = (field, value) => onChange({ ...question, [field]: value })

  const typeName = {
    single_choice: 'Single choice',
    multiple_choice: 'Multiple choice',
    yes_no: 'Yes / No',
    rating: 'Rating',
    price: 'Price / Number',
    short_text: 'Short text',
  }[question.type] || question.type

  return (
    <div
      id={`question-${question._id}`}
      className={clsx(
      'bg-white dark:bg-[#111827] rounded-2xl border transition-shadow',
      expanded ? 'border-indigo-200 shadow-sm' : 'border-gray-200 dark:border-[#273244]'
    )}>
      {/* Card header */}
      <div className="flex items-center gap-3 px-4 py-3">
        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">
            {question.text || <span className="text-gray-400 italic">Untitled question</span>}
          </p>
          <p className="text-xs text-gray-400">{typeName}</p>
        </div>

        {/* Reorder */}
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Move up"
          >
            <ChevronUp size={16} />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            className="p-1 rounded text-gray-400 hover:text-gray-700 dark:text-gray-300 disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Move down"
          >
            <ChevronDown size={16} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onDelete(question._id)}
          className="p-1.5 text-gray-400 hover:text-red-500 transition-colors rounded"
          aria-label="Delete question"
        >
          <Trash2 size={15} />
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="p-1 text-gray-400 hover:text-gray-700 dark:text-gray-300 rounded"
          aria-label={expanded ? 'Collapse' : 'Expand'}
        >
          {expanded ? <ChevronUp size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>

      {/* Expanded editor */}
      {expanded && (
        <div className="border-t border-gray-100 dark:border-[#273244] px-4 pb-4 pt-3">
          {/* Tabs */}
          <div className="flex gap-1 mb-4 bg-gray-100 rounded-lg p-1 w-fit">
            {['content', 'logic'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={clsx(
                  'px-3 py-1 text-xs font-medium rounded-md transition-colors capitalize',
                  tab === t
                    ? 'bg-white dark:bg-[#111827] text-gray-900 dark:text-gray-100 shadow-sm'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:text-gray-300'
                )}
              >
                {t === 'logic' ? `Logic ${question.logic?.length ? `(${question.logic.length})` : ''}` : t}
              </button>
            ))}
          </div>

          {tab === 'content' && (
            <div className="flex flex-col gap-4">
              {/* Question text */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Question
                </label>
                <textarea
                  className="w-full rounded-xl border border-gray-300 dark:border-[#273244] px-3 py-2.5 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
                  rows={2}
                  placeholder="Type your question here..."
                  value={question.text}
                  onChange={(e) => update('text', e.target.value)}
                />
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                  Description <span className="font-normal text-gray-400">(optional)</span>
                </label>
                <input
                  type="text"
                  className="w-full rounded-xl border border-gray-300 dark:border-[#273244] px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Add a hint or extra context..."
                  value={question.description || ''}
                  onChange={(e) => update('description', e.target.value)}
                />
              </div>

              {/* Question type */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Type</label>
                <QuestionTypeSelector
                  value={question.type}
                  onChange={(t) => update('type', t)}
                />
              </div>

              {/* Options — only for choice / price types */}
              {NEEDS_OPTIONS.includes(question.type) && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Options</label>
                  <OptionEditor
                    options={question.options || []}
                    onChange={(opts) => update('options', opts)}
                  />
                </div>
              )}

              {/* Rating scale */}
              {question.type === 'rating' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Scale</label>
                  <select
                    className="w-fit rounded-lg border border-gray-300 dark:border-[#273244] px-3 py-2 text-sm bg-white dark:bg-[#111827] focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={question.ratingScale || 5}
                    onChange={(e) => update('ratingScale', Number(e.target.value))}
                  >
                    <option value={3}>1 – 3</option>
                    <option value={5}>1 – 5</option>
                    <option value={10}>1 – 10</option>
                  </select>
                </div>
              )}

              {/* Short text char limit */}
              {question.type === 'short_text' && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">
                    Max characters
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={2000}
                    className="w-32 rounded-lg border border-gray-300 dark:border-[#273244] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    value={question.maxLength || 500}
                    onChange={(e) => update('maxLength', Number(e.target.value))}
                  />
                </div>
              )}

              {/* Required toggle */}
              <label className="flex items-center gap-2 cursor-pointer select-none w-fit">
                <div className="relative">
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={question.required || false}
                    onChange={(e) => update('required', e.target.checked)}
                  />
                  <div className={clsx(
                    'w-9 h-5 rounded-full transition-colors',
                    question.required ? 'bg-indigo-600' : 'bg-gray-300'
                  )} />
                  <div className={clsx(
                    'absolute top-0.5 w-4 h-4 bg-white dark:bg-[#111827] rounded-full shadow transition-transform',
                    question.required ? 'translate-x-4' : 'translate-x-0.5'
                  )} />
                </div>
                <span className="text-sm text-gray-700 dark:text-gray-300">Required</span>
              </label>
            </div>
          )}

          {tab === 'logic' && (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                Show, skip, or end the survey based on answers to other questions.
              </p>
              <LogicBuilder
                logic={question.logic || []}
                onChange={(l) => update('logic', l)}
                questions={allQuestions}
                currentQId={question._id}
                onAddQuestion={(text) => onAddQuestion && onAddQuestion(text, index)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
