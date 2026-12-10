import type { ReactNode } from 'react'

interface SectionTitleProps {
  /** 제목 왼쪽 막대 색 (Tailwind 배경 클래스) */
  barClass: string
  children: ReactNode
}

export default function SectionTitle({ barClass, children }: SectionTitleProps) {
  return (
    <h2 className="flex items-center gap-2 font-heading text-[15px] font-extrabold tracking-tight text-foreground-950">
      <span className={`h-3.5 w-1 rounded-full ${barClass}`} />
      {children}
    </h2>
  )
}
