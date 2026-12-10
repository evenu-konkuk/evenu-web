import { useEffect, type ReactNode } from 'react'

interface BottomSheetProps {
  id: string
  title: string
  description?: ReactNode
  onClose: () => void
  children: ReactNode
}

/** 화면 아래에서 올라오는 시트 (바깥을 누르거나 Esc 로 닫힘) */
export default function BottomSheet({ id, title, description, onClose, children }: BottomSheetProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-foreground-950/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        onClick={(e) => e.stopPropagation()}
        className="mt-auto max-h-[85dvh] w-full max-w-[430px] overflow-y-auto rounded-t-2xl bg-background-50 px-5 pb-5 pt-4"
      >
        <div className="flex items-center justify-between">
          <h2 id={`${id}-title`} className="font-heading text-[16.5px] font-bold text-foreground-950">
            {title}
          </h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground-700 hover:bg-background-100"
          >
            <i className="ri-close-line text-xl" />
          </button>
        </div>
        {description && <p className="mt-1 text-[12px] text-foreground-500">{description}</p>}
        {children}
      </div>
    </div>
  )
}
