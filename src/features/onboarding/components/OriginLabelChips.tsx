import type { OriginLabel } from '@/api/origins'

const LABELS: { value: OriginLabel; text: string }[] = [
  { value: 'HOME', text: '집' },
  { value: 'WORK', text: '회사' },
  { value: 'SCHOOL', text: '학교' },
]

interface OriginLabelChipsProps {
  value: OriginLabel
  onChange: (value: OriginLabel) => void
}

export default function OriginLabelChips({ value, onChange }: OriginLabelChipsProps) {
  return (
    <div role="radiogroup" aria-label="출발지 종류" className="mt-6 flex gap-2">
      {LABELS.map((label) => {
        const selected = label.value === value
        return (
          <button
            key={label.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(label.value)}
            className={`h-11 cursor-pointer rounded-full px-5 text-[15px] font-medium transition-colors ${
              selected
                ? 'bg-accent-500 text-background-50'
                : 'border border-background-300 bg-background-50 text-foreground-700 hover:bg-background-100'
            }`}
          >
            {label.text}
          </button>
        )
      })}
    </div>
  )
}
