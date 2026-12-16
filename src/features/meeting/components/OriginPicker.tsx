import { useState } from 'react'
import type { OriginLocation } from '@/api/meetings'
import PlaceSearchField from '@/components/PlaceSearchField'

interface OriginPickerProps {
  value: OriginLocation | null
  /** 기본 출발지에서 불러온 값인지 */
  fromDefault: boolean
  loading: boolean
  /** 출발지가 없을 때 안내 */
  emptyHint?: string
  onChange: (value: OriginLocation) => void
}

export default function OriginPicker({
  value,
  fromDefault,
  loading,
  emptyHint = '저장한 기본 출발지가 없어요. 역이나 장소를 검색해 주세요.',
  onChange,
}: OriginPickerProps) {
  const [searching, setSearching] = useState(false)
  // 불러올 출발지가 없으면 바로 검색창을 보여줌
  const showSearch = searching || (!loading && !value)

  let hint = ''
  if (loading) hint = '기본 출발지를 불러오는 중이에요.'
  else if (value && fromDefault) hint = '마이페이지에 저장한 기본 출발지를 불러왔어요.'
  else if (!value) hint = emptyHint

  return (
    <div>
      <span className="text-[12px] font-semibold text-foreground-700">내 출발지</span>

      {value && (
        <div className="mt-1.5 flex h-11 items-center gap-2 rounded-md border border-background-300 bg-background-50 px-3">
          <i className="ri-map-pin-2-line text-sm text-foreground-400" />
          <span className="min-w-0 flex-1 truncate text-sm text-foreground-900">{value.place_name}</span>
          <button
            type="button"
            onClick={() => setSearching((prev) => !prev)}
            className="cursor-pointer whitespace-nowrap text-[11.5px] font-semibold text-primary-600"
          >
            {searching ? '닫기' : '변경'}
          </button>
        </div>
      )}

      {showSearch && (
        <div className={value ? 'mt-2' : 'mt-1.5'}>
          <PlaceSearchField
            id="meeting-origin"
            autoFocus={searching}
            onSelect={(place) => {
              onChange({
                place_name: place.place_name,
                address: place.road_address || place.address,
                lat: place.lat,
                lng: place.lng,
              })
              setSearching(false)
            }}
          />
        </div>
      )}

      {hint && !searching && <p className="mt-1.5 text-[11.5px] text-foreground-400">{hint}</p>}
    </div>
  )
}
