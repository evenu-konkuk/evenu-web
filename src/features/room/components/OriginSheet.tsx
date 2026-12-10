import { useState } from 'react'
import type { Place } from '@/api/places'
import BottomSheet from '@/components/BottomSheet'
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
    <BottomSheet
      id="origin-sheet"
      title="내 출발지 입력 · 수정"
      description={currentName ? `지금은 ${currentName}에서 출발해요.` : '출발할 역이나 장소를 검색해 주세요.'}
      onClose={onClose}
    >
      <div className="mt-4">
        <PlaceSearchField id="room-origin-search" autoFocus selectedId={selected?.place_id} onSelect={setSelected} />
      </div>

      <Button size="lg" className="mt-4" disabled={!selected || saving} onClick={() => selected && onSave(selected)}>
        {saving ? '저장하는 중…' : '출발지 저장하기'}
      </Button>
    </BottomSheet>
  )
}
