import { PURPOSE_LABELS, type Purpose } from '@/api/meetings'

const PURPOSES = Object.keys(PURPOSE_LABELS) as Purpose[]

interface PurposeChipsProps {
  value: Purpose[]
  onChange: (value: Purpose[]) => void
}

export default function PurposeChips({ value, onChange }: PurposeChipsProps) {
  const toggle = (purpose: Purpose) => {
    if (value.includes(purpose)) {
      onChange(value.filter((p) => p !== purpose))
    } else if (purpose === 'ANY') {
      // '상관없음'은 다른 성격과 같이 고를 수 없음
      onChange(['ANY'])
    } else {
      onChange([...value.filter((p) => p !== 'ANY'), purpose])
    }
  }

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {PURPOSES.map((purpose) => {
        const selected = value.includes(purpose)
        return (
          <button
            key={purpose}
            type="button"
            aria-pressed={selected}
            onClick={() => toggle(purpose)}
            className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
              selected
                ? 'border-accent-400 bg-accent-100 text-accent-900'
                : 'border-background-300 bg-background-50 text-foreground-600 hover:bg-background-100'
            }`}
          >
            {PURPOSE_LABELS[purpose]}
          </button>
        )
      })}
    </div>
  )
}
