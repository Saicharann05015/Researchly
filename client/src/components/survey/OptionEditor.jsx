import { v4 as uuidv4 } from 'uuid'
import { Trash2, GripVertical } from 'lucide-react'
import Button from '../ui/Button'

export default function OptionEditor({ options = [], onChange }) {
  const update = (id, label) =>
    onChange(options.map((o) => (o.id === id ? { ...o, label } : o)))

  const add = () =>
    onChange([...options, { id: uuidv4(), label: '' }])

  const remove = (id) =>
    onChange(options.filter((o) => o.id !== id))

  return (
    <div className="flex flex-col gap-2">
      {options.map((opt, idx) => (
        <div key={opt.id} className="flex items-center gap-2">
          <span className="text-gray-300 cursor-grab select-none">
            <GripVertical size={16} />
          </span>
          <input
            type="text"
            value={opt.label}
            onChange={(e) => update(opt.id, e.target.value)}
            placeholder={`Option ${idx + 1}`}
            className="flex-1 rounded-lg border border-gray-300 dark:border-[#273244] px-3 py-2 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            aria-label={`Option ${idx + 1}`}
          />
          <button
            type="button"
            onClick={() => remove(opt.id)}
            className="p-1.5 text-gray-400 hover:text-red-500 transition-colors rounded"
            aria-label={`Remove option ${idx + 1}`}
          >
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={add}
        className="self-start text-indigo-600 hover:text-indigo-700 mt-1"
      >
        + Add option
      </Button>
    </div>
  )
}
