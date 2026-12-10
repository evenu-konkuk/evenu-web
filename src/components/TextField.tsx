import type { InputHTMLAttributes, ReactNode } from 'react'

const INPUT_CLASS =
  'h-11 w-full box-border rounded-md border border-background-300 bg-background-50 px-3 text-sm text-foreground-900 outline-none transition-colors placeholder:text-foreground-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-200'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  /** 입력창 아래 안내 문구 */
  hint?: ReactNode
  /** 입력창 오른쪽에 붙일 요소 (예: 중복 확인 버튼) */
  right?: ReactNode
}

export default function TextField({ id, label, hint, right, className = '', ...rest }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="text-[12px] font-semibold text-foreground-700">
        {label}
      </label>
      {right ? (
        <div className="mt-1.5 flex gap-2">
          <input id={id} className={`min-w-0 flex-1 ${INPUT_CLASS} ${className}`} {...rest} />
          {right}
        </div>
      ) : (
        <input id={id} className={`mt-1.5 ${INPUT_CLASS} ${className}`} {...rest} />
      )}
      {hint && <p className="mt-1.5 text-[11.5px] text-foreground-400">{hint}</p>}
    </div>
  )
}
