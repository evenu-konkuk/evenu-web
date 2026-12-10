import { useState } from 'react'
import type { OriginLabel } from '@/api/origins'
import type { Place } from '@/api/places'
import BottomSheet from '@/components/BottomSheet'
import Button from '@/components/Button'
import PlaceSearchField from '@/components/PlaceSearchField'
import OriginLabelChips from '@/features/onboarding/components/OriginLabelChips'

interface AddOriginSheetProps {
  saving: boolean
  onClose: () => void
  onSave: (label: OriginLabel, place: Place) => void
}

export default function AddOriginSheet({ saving, onClose, onSave }: AddOriginSheetProps) {
  const [label, setLabel] = useState<OriginLabel>('HOME')
  const [selected, setSelected] = useState<Place | null>(null)

  return (
    <BottomSheet
      id="add-origin"
      title="출발지 추가"
      description="라벨을 고르고 역이나 장소를 검색해 주세요."
      onClose={onClose}
    >
      <OriginLabelChips value={label} onChange={setLabel} />
      <div className="mt-5">
        <PlaceSearchField
          id="add-origin-search"
          label="역 · 장소 검색"
          selectedId={selected?.place_id}
          onSelect={setSelected}
        />
      </div>
      <Button
        size="lg"
        className="mt-4"
        disabled={!selected || saving}
        onClick={() => selected && onSave(label, selected)}
      >
        {saving ? '저장하는 중…' : '출발지 저장하기'}
      </Button>
    </BottomSheet>
  )
}
