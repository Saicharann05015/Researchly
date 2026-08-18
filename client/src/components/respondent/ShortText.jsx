export default function ShortText({ value = '', onChange, maxLength = 500, placeholder = 'Type your answer here...' }) {
  return (
    <div className="w-full">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        placeholder={placeholder}
        rows={4}
        className="w-full rounded-2xl border border-gray-300 dark:border-[#273244] p-4 text-base text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent hover:border-gray-400 transition-colors resize-none shadow-sm"
      />
      <div className="text-right text-xs text-gray-400 mt-1.5">
        {value.length} / {maxLength}
      </div>
    </div>
  )
}
