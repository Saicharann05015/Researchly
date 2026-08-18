import { clsx } from 'clsx'

const EMOJIS = {
  3: ['😕', '😐', '🙂'],
  5: ['😣', '😕', '😐', '🙂', '😍'],
  10: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
}

export default function Rating({ scale = 5, value, onChange, onNext }) {
  const items = EMOJIS[scale] || EMOJIS[5]

  const handleSelect = (idx) => {
    const ratingValue = idx + 1
    onChange(ratingValue)
    setTimeout(() => {
      if (onNext) onNext()
    }, 300)
  }

  return (
    <div className="flex justify-center items-center gap-2 sm:gap-4 w-full py-4">
      {items.map((item, idx) => {
        const ratingVal = idx + 1
        const isSelected = value === ratingVal
        const isNumeric = scale === 10

        return (
          <button
            key={idx}
            type="button"
            onClick={() => handleSelect(idx)}
            className={clsx(
              'touch-target rounded-full flex items-center justify-center transition-all',
              isNumeric
                ? 'w-10 h-10 border text-sm font-medium'
                : 'text-4xl hover:scale-115 active:scale-95',
              isSelected
                ? isNumeric
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                  : 'scale-120 filter drop-shadow'
                : isNumeric
                  ? 'border-gray-300 dark:border-[#273244] bg-white dark:bg-[#111827] hover:border-gray-400 text-gray-700 dark:text-gray-300'
                  : 'opacity-70 grayscale-30 hover:opacity-100 hover:grayscale-0'
            )}
          >
            {item}
          </button>
        )
      })}
    </div>
  )
}
