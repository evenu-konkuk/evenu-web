interface CapacityStepperProps {
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

const STEP_BUTTON =
  'flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-background-300 text-foreground-700 hover:bg-background-100 disabled:cursor-not-allowed disabled:opacity-40'

export default function CapacityStepper({ value, min, max, onChange }: CapacityStepperProps) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[12px] font-semibold text-foreground-700">예상 인원</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="인원 줄이기"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          className={STEP_BUTTON}
        >
          <i className="ri-subtract-line text-sm" />
        </button>
        <span className="w-8 text-center font-heading text-[14px] font-bold text-foreground-950">{value}명</span>
        <button
          type="button"
          aria-label="인원 늘리기"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          className={STEP_BUTTON}
        >
          <i className="ri-add-line text-sm" />
        </button>
      </div>
    </div>
  )
}
