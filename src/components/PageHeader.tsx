import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'

interface PageHeaderProps {
  title?: string
  /** 오른쪽 영역에 넣을 요소 */
  right?: ReactNode
  /** 뒤로 가기 시 이동할 경로. 없으면 브라우저 뒤로 가기 */
  backTo?: string
}

export default function PageHeader({ title, right, backTo }: PageHeaderProps) {
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 bg-background-50/92 px-3 backdrop-blur">
      <button
        type="button"
        aria-label="뒤로 가기"
        onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-foreground-800 transition-colors hover:bg-background-100"
      >
        <i className="ri-arrow-left-line text-xl" />
      </button>
      {title && (
        <h1 className="truncate font-heading text-[16.5px] font-bold tracking-tight text-foreground-950">
          {title}
        </h1>
      )}
      <div className="ml-auto flex items-center gap-1">{right}</div>
    </header>
  )
}
