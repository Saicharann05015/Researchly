import Button from '../ui/Button'

export default function SingleChoice({ options = [], value, onChange, onNext }) {
  const handleSelect = (optionLabel) => {
    onChange(optionLabel)
    // Small timeout for nice UX before advancing automatically
    setTimeout(() => {
      if (onNext) onNext()
    }, 300)
  }

  return (
    <div className="flex flex-col gap-3 w-full">
      {options.map((opt) => {
        const isSelected = value === opt.label
        return (
          <Button
            key={opt.id}
            variant={isSelected ? 'choice-selected' : 'choice'}
            onClick={() => handleSelect(opt.label)}
            className="w-full text-base font-medium py-4 px-5 rounded-xl border-2"
          >
            {opt.label}
          </Button>
        )
      })}
    </div>
  )
}
