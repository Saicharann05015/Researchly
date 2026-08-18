import Button from '../ui/Button'

export default function YesNo({ value, onChange, onNext }) {
  const handleSelect = (val) => {
    onChange(val)
    setTimeout(() => {
      if (onNext) onNext()
    }, 300)
  }

  return (
    <div className="grid grid-cols-2 gap-4 w-full">
      <Button
        variant={value === 'Yes' ? 'choice-selected' : 'choice'}
        onClick={() => handleSelect('Yes')}
        className="py-8 px-6 text-lg font-bold rounded-2xl flex flex-col items-center justify-center gap-2"
      >
        <span className="text-3xl">👍</span>
        <span>YES</span>
      </Button>
      <Button
        variant={value === 'No' ? 'choice-selected' : 'choice'}
        onClick={() => handleSelect('No')}
        className="py-8 px-6 text-lg font-bold rounded-2xl flex flex-col items-center justify-center gap-2"
      >
        <span className="text-3xl">👎</span>
        <span>NO</span>
      </Button>
    </div>
  )
}
