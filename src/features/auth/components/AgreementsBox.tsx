import type { Agreements } from '@/api/auth'

const ITEMS: { key: keyof Agreements; label: string }[] = [
  { key: 'terms', label: '서비스 이용약관 (필수)' },
  { key: 'privacy', label: '개인정보 수집·이용 (필수)' },
  { key: 'location', label: '위치정보 이용 (선택)' },
]

interface AgreementsBoxProps {
  value: Agreements
  onChange: (value: Agreements) => void
}

export default function AgreementsBox({ value, onChange }: AgreementsBoxProps) {
  const allChecked = value.terms && value.privacy && value.location

  return (
    <div className="mt-6 rounded-xl border border-background-200 bg-background-100 p-4">
      <label className="flex cursor-pointer items-center gap-2.5">
        <input
          type="checkbox"
          className="h-4 w-4 cursor-pointer accent-primary-500"
          checked={allChecked}
          onChange={() => {
            const next = !allChecked
            onChange({ terms: next, privacy: next, location: next })
          }}
        />
        <span className="text-[13px] font-semibold text-foreground-900">전체 동의</span>
      </label>

      <div className="mt-3 space-y-2 border-t border-background-200 pl-6 pt-3">
        {ITEMS.map(({ key, label }) => (
          <label key={key} className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="h-3.5 w-3.5 cursor-pointer accent-primary-500"
              checked={value[key]}
              onChange={() => onChange({ ...value, [key]: !value[key] })}
            />
            <span className="text-[12.5px] text-foreground-600">{label}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
