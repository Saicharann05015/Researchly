export default function ProgressBar({ current, total, estimatedSeconds }) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0

  const formatTime = (secs) => {
    if (!secs) return null
    if (secs < 60) return `~${secs}s`
    return `~${Math.ceil(secs / 60)} min`
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-500 dark:text-gray-400">
          {current} / {total}
        </span>
        {estimatedSeconds && (
          <span className="text-xs text-gray-400">
            {formatTime(estimatedSeconds)}
          </span>
        )}
      </div>
      <div
        className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Question ${current} of ${total}`}
      >
        <div
          className="h-full bg-indigo-500 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
