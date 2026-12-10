import { useEffect, type ReactNode } from 'react'
import Button from './Button'

interface ConfirmDialogProps {
  title: string
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  busy?: boolean
  /** 지우기·내보내기처럼 되돌리기 어려운 동작이면 검정 버튼 */
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** 브라우저 기본 확인 창 대신 쓰는 화면 가운데 확인 모달 (바깥을 누르거나 Esc 로 닫힘) */
export default function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel = '취소',
  busy = false,
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [busy, onCancel])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground-950/40 px-8"
      onClick={() => !busy && onCancel()}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-fade-up w-full max-w-[340px] rounded-2xl bg-background-50 px-5 pb-5 pt-6 text-center"
      >
        <h2 id="confirm-dialog-title" className="font-heading text-[17px] font-extrabold tracking-tight text-foreground-950">
          {title}
        </h2>
        {children && <div className="mt-2 text-[12.5px] leading-relaxed text-foreground-600">{children}</div>}
        <div className="mt-5 flex gap-2">
          <Button variant="outline" size="md" className="flex-1" disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'dark' : 'primary'}
            size="md"
            className="flex-1"
            disabled={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
