import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'primary' | 'outline' | 'kakao' | 'dark' | 'soft'
type ButtonSize = 'lg' | 'md' | 'sm'

const BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap font-label font-semibold transition-colors duration-150 disabled:cursor-not-allowed cursor-pointer'

const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary-500 text-background-50 hover:bg-primary-600 active:bg-primary-700 disabled:bg-background-300 disabled:text-foreground-400',
  outline:
    'border border-background-300 bg-background-50 text-foreground-900 hover:bg-background-100 disabled:text-foreground-400',
  kakao: 'bg-[#FEE500] text-[#191600] hover:brightness-95 active:brightness-90',
  dark: 'bg-foreground-950 text-background-50 hover:opacity-90',
  soft: 'border border-accent-300 bg-accent-50 text-accent-900 hover:bg-accent-100',
}

const SIZES: Record<ButtonSize, string> = {
  lg: 'h-[52px] px-5 text-[15px] rounded-lg w-full',
  md: 'h-11 px-4 text-sm rounded-md',
  sm: 'h-9 px-3 text-[11.5px] rounded-md',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
}

export default function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[BASE, VARIANTS[variant], SIZES[size], className].filter(Boolean).join(' ')}
      {...rest}
    />
  )
}
