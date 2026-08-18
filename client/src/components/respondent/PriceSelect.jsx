import Button from '../ui/Button'

export default function PriceSelect({ options = [], value, onChange, onNext }) {
  const handleSelect = (optionLabel) => {
    onChange(optionLabel)
    setTimeout(() => {
      if (onNext) onNext()
    }, 300)
  }

  return (
    <div className="grid grid-cols-2 gap-3 w-full">
      {options.map((opt) => {
        const isSelected = value === opt.label
        return (
          <Button
            key={opt.id}
            variant={isSelected ? 'choice-selected' : 'choice'}
            onClick={() => handleSelect(opt.label)}
            className="w-full py-5 px-4 text-center font-bold text-lg rounded-xl border-2 flex flex-col justify-center items-center"
          >
            {opt.label}
          </Button>
        )
      })}
    </div>
  )
}
