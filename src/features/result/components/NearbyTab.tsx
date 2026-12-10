import { useEffect, useState } from 'react'
import { getNearby, type NearbyCategory, type NearbyPlace, type NearbySort } from '@/api/recommendations'

type Filter = 'ALL' | NearbyCategory

const ALL_CATEGORIES: NearbyCategory[] = ['RESTAURANT', 'CAFE', 'ACTIVITY']

const FILTERS: { value: Filter; text: string; active: string }[] = [
  { value: 'ALL', text: '전체', active: 'bg-foreground-950 text-background-50' },
  { value: 'RESTAURANT', text: '맛집', active: 'bg-primary-600 text-background-50' },
  { value: 'CAFE', text: '카페', active: 'bg-foreground-400 text-background-50' },
  { value: 'ACTIVITY', text: '놀거리', active: 'bg-accent-600 text-background-50' },
]

const TONE: Record<NearbyCategory, { card: string; icon: string; chip: string; note: string; divider: string; glyph: string }> = {
  RESTAURANT: {
    card: 'border-secondary-200 bg-secondary-50',
    icon: 'bg-primary-600 text-background-50',
    chip: 'bg-secondary-100 text-secondary-900',
    note: 'text-primary-700',
    divider: 'border-secondary-200',
    glyph: 'ri-restaurant-line',
  },
  CAFE: {
    card: 'border-background-200 bg-background-100',
    icon: 'bg-foreground-400 text-background-50',
    chip: 'bg-background-200 text-foreground-700',
    note: 'text-foreground-600',
    divider: 'border-background-200',
    glyph: 'ri-cup-line',
  },
  ACTIVITY: {
    card: 'border-accent-200 bg-accent-50',
    icon: 'bg-accent-600 text-background-50',
    chip: 'bg-accent-100 text-accent-900',
    note: 'text-accent-800',
    divider: 'border-accent-200',
    glyph: 'ri-gamepad-line',
  },
}

/** 도보 시간이 없으면 거리로 어림 (분당 약 67m) */
function walkingMinutes(place: NearbyPlace) {
  if (place.walking_time_min) return place.walking_time_min
  if (place.distance_m === undefined) return null
  return Math.max(1, Math.round(place.distance_m / 67))
}

interface NearbyTabProps {
  meetingId: number
  candidateId: string
  placeName: string
}

/** 어느 카테고리에서 온 장소인지 함께 들고 있음 (전체 목록에서 카드 색을 구분하려고) */
type TaggedPlace = NearbyPlace & { category: NearbyCategory }

interface ListState {
  key: string
  places: TaggedPlace[]
  total: number
  /** 카테고리별로 더 불러올 게 남았는지 */
  hasMore: boolean
  page: number
  error: boolean
}

const byDistance = (a: TaggedPlace, b: TaggedPlace) => (a.distance_m ?? Infinity) - (b.distance_m ?? Infinity)

export default function NearbyTab({ meetingId, candidateId, placeName }: NearbyTabProps) {
  const [filter, setFilter] = useState<Filter>('ALL')
  const [sort, setSort] = useState<NearbySort>('DISTANCE')
  const [page, setPage] = useState(1)
  const [list, setList] = useState<ListState | null>(null)

  const key = `${candidateId}|${filter}|${sort}`

  useEffect(() => {
    let ignore = false
    // 전체는 세 카테고리를 같은 페이지씩 불러와 합침
    const categories = filter === 'ALL' ? ALL_CATEGORIES : [filter]
    Promise.all(
      categories.map((category) =>
        getNearby(meetingId, candidateId, { category, sort, page }).then((res) => ({ category, res })),
      ),
    )
      .then((results) => {
        if (ignore) return
        const fetched = results.flatMap(({ category, res }) => res.places.map((place) => ({ ...place, category })))
        const total = results.reduce((sum, { res }) => sum + res.total_count, 0)
        const hasMore = results.some(({ res }) => page * 15 < res.total_count)
        setList((prev) => {
          // 더 보기면 이어 붙이고, 조건이 바뀌었으면 새로
          const merged = prev?.key === key && page > 1 ? [...prev.places, ...fetched] : fetched
          // 전체 + 가까운 순이면 카테고리를 섞어 거리순으로
          const places = filter === 'ALL' && sort === 'DISTANCE' ? [...merged].sort(byDistance) : merged
          return { key, places, total, hasMore, page, error: false }
        })
      })
      .catch(() => !ignore && setList({ key, places: [], total: 0, hasMore: false, page, error: true }))
    return () => {
      ignore = true
    }
  }, [meetingId, candidateId, filter, sort, page, key])

  const current = list?.key === key ? list : null
  const places = current?.places ?? []
  const loadingMore = current !== null && current.page < page
  const canLoadMore = current !== null && !current.error && current.hasMore && page < 45

  const changeFilter = (value: Filter) => {
    setFilter(value)
    setPage(1)
  }

  return (
    <section className="animate-fade-up">
      <div className="flex items-end justify-between gap-3">
        <h2 className="truncate font-heading text-[19px] font-extrabold tracking-tight text-foreground-950">
          {placeName} 주변
        </h2>
        <span className="whitespace-nowrap text-[11.5px] text-foreground-400">역 기준 도보 거리</span>
      </div>

      <div role="tablist" className="mt-3 flex gap-1 rounded-full bg-background-100 p-1">
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={filter === item.value}
            onClick={() => changeFilter(item.value)}
            className={`flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full text-[12px] font-semibold transition-colors ${
              filter === item.value
                ? `${item.active} shadow-[0_2px_8px_-4px_rgba(0,0,0,0.35)]`
                : 'text-foreground-600 hover:text-foreground-900'
            }`}
          >
            {item.text}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-[11.5px] text-foreground-500">총 {current?.total ?? 0}곳</span>
        <button
          type="button"
          onClick={() => {
            setSort(sort === 'DISTANCE' ? 'ACCURACY' : 'DISTANCE')
            setPage(1)
          }}
          className="flex cursor-pointer items-center gap-1 whitespace-nowrap text-[11.5px] font-medium text-foreground-600 hover:text-foreground-900"
        >
          <i className={`text-[12px] ${sort === 'DISTANCE' ? 'ri-sort-asc' : 'ri-focus-3-line'}`} />
          {sort === 'DISTANCE' ? '가까운 순' : '정확도 순'}
        </button>
      </div>

      <div className="mt-2.5 space-y-2.5">
        {places.map((place) => {
          const minutes = walkingMinutes(place)
          const tone = TONE[place.category]
          return (
            <article key={`${place.category}-${place.place_id}`} className={`overflow-hidden rounded-2xl border ${tone.card}`}>
              <div className="flex items-start gap-3 px-3.5 pt-3.5">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone.icon}`}>
                  <i className={`${tone.glyph} text-lg`} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate font-heading text-[15px] font-extrabold tracking-tight text-foreground-950">
                      {place.name}
                    </h3>
                    {place.distance_m !== undefined && (
                      <span
                        className={`shrink-0 whitespace-nowrap rounded-full px-2 py-[3px] text-[10.5px] font-semibold ${tone.chip}`}
                      >
                        {place.distance_m}m
                      </span>
                    )}
                  </div>
                  {place.category_name && (
                    <p className="mt-1 truncate text-[11.5px] text-foreground-500">{place.category_name}</p>
                  )}
                  {place.reason && (
                    <p className={`mt-2 flex min-w-0 items-center gap-1 text-[11px] ${tone.note}`}>
                      <i className="ri-sparkling-line shrink-0 text-[11px]" />
                      <span className="truncate">{place.reason}</span>
                    </p>
                  )}
                </div>
              </div>
              <div className={`mt-3 flex items-center justify-between border-t px-3.5 py-2.5 ${tone.divider}`}>
                <span className="flex items-center gap-1.5 text-[11.5px] text-foreground-600">
                  <i className="ri-walk-line text-[12px]" />
                  {minutes !== null ? `약 ${minutes}분 거리` : '거리 정보 없음'}
                </span>
                {place.place_url && (
                  <a
                    href={place.place_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 whitespace-nowrap text-[11.5px] font-semibold text-foreground-900 hover:text-primary-700"
                  >
                    장소 정보
                    <i className="ri-arrow-right-up-line text-[13px]" />
                  </a>
                )}
              </div>
            </article>
          )
        })}

        {(!current || current.error || places.length === 0) && (
          <p className="rounded-2xl border border-dashed border-background-300 px-4 py-8 text-center text-[12px] text-foreground-400">
            {!current ? '주변 장소를 불러오는 중이에요…' : current.error ? '주변 장소를 불러오지 못했어요.' : '주변에 장소가 없어요.'}
          </p>
        )}

        {canLoadMore && (
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => setPage(page + 1)}
            className="h-10 w-full cursor-pointer rounded-xl border border-background-300 bg-background-50 text-[12px] font-semibold text-foreground-700 hover:bg-background-100 disabled:cursor-default disabled:opacity-60"
          >
            {loadingMore ? '불러오는 중…' : '더 보기'}
          </button>
        )}
      </div>
    </section>
  )
}
