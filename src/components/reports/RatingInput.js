import React from 'react'

const RatingInput = ({ value = 0, max = 5, onChange, onMaxChange }) => {
    const stars = Array.from({ length: max }, (_, i) => i + 1);

  return (
    <div className="space-y-3">
    <div className="flex items-center gap-2">
      <label className="text-sm font-medium text-[#212121]">Max rating</label>
      <input
        type="number"
        min={1}
        max={10}
        value={max}
        onChange={(e) => onMaxChange?.(Math.min(10, Math.max(1, Number(e.target.value) || 1)))}
        className="w-20 px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-0 focus:border-blue-300 text-sm text-black"
      />
    </div>
    <div className="flex items-center gap-1">
      {stars.map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange?.(star)}
          className="p-1"
          aria-label={`Rate ${star}`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill={star <= value ? "#f59e0b" : "none"}
            stroke={star <= value ? "#f59e0b" : "#d1d5db"}
            className="w-6 h-6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.2 3.6a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.986 20.537a.562.562 0 01-.84-.61l1.285-5.386a.563.563 0 00-.182-.557l-4.2-3.6a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z"
            />
          </svg>
        </button>
      ))}
      <span className="ml-2 text-sm text-gray-600">{value}/{max}</span>
    </div>
  </div>
  )
}

export default RatingInput