import Button from '../ui/Button'

export default function MultipleChoice({ options = [], value = [], onChange }) {
  const handleToggle = (optionLabel) => {
    if (value.includes(optionLabel)) {
      onChange(value.filter((val) => val !== optionLabel))
    } else {
      onChange([...value, optionLabel])
    }
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      {options.map((opt) => {
        const isSelected = value.includes(opt.label)
        return (
          <Button
            key={opt.id}
            variant={isSelected ? 'choice-selected' : 'choice'}
            onClick={() => handleToggle(opt.label)}
            className="w-full text-base font-medium py-4 px-5 rounded-xl border-2 flex items-center justify-between"
          >
            <span>{opt.label}</span>
            <span className={`w-5 h-5 rounded border-2 flex items-center justify-center text-xs ${
              isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 dark:border-[#273244]'
            }`}>
              {isSelected && '✓'}
            </span>
          </Button>
        )
      })}
    </div>
  )
}
