import type { Place } from '@/api/places'

interface PlaceSearchListProps {
  query: string
  places: Place[]
  loading: boolean
  error: boolean
  selectedId?: string
  onSelect: (place: Place) => void
}

/** "교통,수송 > 지하철,전철 > 수도권2호선" → "수도권2호선" */
function lastCategory(place: Place) {
  const parts = place.category_name.split('>')
  return parts[parts.length - 1]?.trim() ?? ''
}

export default function PlaceSearchList({ query, places, loading, error, selectedId, onSelect }: PlaceSearchListProps) {
  if (!query.trim()) return null

  let emptyMessage = ''
  if (error) emptyMessage = '검색에 실패했어요. 잠시 후 다시 시도해 주세요.'
  else if (loading && places.length === 0) emptyMessage = '찾는 중…'
  else if (places.length === 0) emptyMessage = '검색 결과가 없어요. 다른 이름으로 찾아보세요.'

  return (
    <ul className="mt-2.5 max-h-[300px] space-y-2 overflow-y-auto pr-0.5">
      {places.map((place) => {
        const selected = place.place_id === selectedId
        const sub = [lastCategory(place), place.road_address || place.address].filter(Boolean).join(' · ')
        return (
          <li key={place.place_id}>
            <button
              type="button"
              onClick={() => onSelect(place)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 text-left transition-colors ${
                selected ? 'border-accent-400 bg-accent-50' : 'border-background-200 hover:bg-background-100'
              }`}
            >
              <span
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-lg ${
                  selected ? 'bg-accent-500 text-background-50' : 'bg-background-100 text-foreground-600'
                }`}
              >
                <i className="ri-map-pin-line" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium text-foreground-900">{place.place_name}</span>
                <span className="mt-0.5 block truncate text-[12.5px] text-foreground-500">{sub}</span>
              </span>
              {selected && <i className="ri-check-line text-lg text-accent-700" />}
            </button>
          </li>
        )
      })}
      {emptyMessage && (
        <li className="rounded-xl border border-dashed border-background-300 px-3 py-6 text-center text-[12px] text-foreground-400">
          {emptyMessage}
        </li>
      )}
    </ul>
  )
}
