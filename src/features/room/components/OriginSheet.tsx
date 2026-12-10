import { useState } from 'react'
import type { Place } from '@/api/places'
import Button from '@/components/Button'
import PlaceSearchField from '@/components/PlaceSearchField'

interface OriginSheetProps {
  currentName?: string
  saving: boolean
  onClose: () => void
  onSave: (place: Place) => void
}

/** 화면 아래에서 올라오는 내 출발지 입력 · 수정 시트 */
export default function OriginSheet({ currentName, saving, onClose, onSave }: OriginSheetProps) {
  const [selected, setSelected] = useState<Place | null>(null)

  return (
    <div className="fixed inset-0 z-40 flex justify-center bg-foreground-950/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="origin-sheet-title"
        onClick={(e) => e.stopPropagation()}
        className="mt-auto max-h-[85dvh] w-full max-w-[430px] overflow-y-auto rounded-t-2xl bg-background-50 px-5 pb-5 pt-4"
      >
        <div className="flex items-center justify-between">
          <h2 id="origin-sheet-title" className="font-heading text-[16.5px] font-bold text-foreground-950">
            내 출발지 입력 · 수정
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
        <p className="mt-1 text-[12px] text-foreground-500">
          {currentName ? `지금은 ${currentName}에서 출발해요.` : '출발할 역이나 장소를 검색해 주세요.'}
        </p>

        <div className="mt-4">
          <PlaceSearchField id="room-origin-search" autoFocus selectedId={selected?.place_id} onSelect={setSelected} />
        </div>

        <Button size="lg" className="mt-4" disabled={!selected || saving} onClick={() => selected && onSave(selected)}>
          {saving ? '저장하는 중…' : '출발지 저장하기'}
        </Button>
      </div>
    </div>
  )
}
