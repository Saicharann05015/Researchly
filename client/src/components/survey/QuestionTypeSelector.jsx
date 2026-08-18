import { clsx } from 'clsx'

const TYPES = [
  { value: 'single_choice', label: 'Single choice', icon: '◉', desc: 'One answer' },
  { value: 'multiple_choice', label: 'Multiple choice', icon: '☑', desc: 'Many answers' },
  { value: 'yes_no', label: 'Yes / No', icon: '👍', desc: 'Binary' },
  { value: 'rating', label: 'Rating', icon: '⭐', desc: 'Scale 1–5' },
  { value: 'price', label: 'Price / Number', icon: '₹', desc: 'Amount options' },
  { value: 'short_text', label: 'Short text', icon: '✏️', desc: 'Free input' },
]

export default function QuestionTypeSelector({ value, onChange }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {TYPES.map((t) => (
        <button
          key={t.value}
          type="button"
          onClick={() => onChange(t.value)}
          className={clsx(
            'flex flex-col items-start gap-1 p-3 rounded-xl border-2 text-left transition-colors text-sm',
            value === t.value
              ? 'border-indigo-500 bg-indigo-50'
              : 'border-gray-200 dark:border-[#273244] hover:border-indigo-300 hover:bg-gray-50 dark:bg-[#0B0F14]'
          )}
        >
          <span className="text-lg leading-none">{t.icon}</span>
          <span className="font-medium text-gray-900 dark:text-gray-100 leading-tight">{t.label}</span>
          <span className="text-xs text-gray-400">{t.desc}</span>
        </button>
      ))}
    </div>
  )
}
