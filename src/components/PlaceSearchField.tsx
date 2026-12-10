import { useEffect, useState } from 'react'
import { searchPlaces, type Place } from '@/api/places'
import PlaceSearchList from './PlaceSearchList'

const SEARCH_DELAY_MS = 300

interface SearchResult {
  keyword: string
  places: Place[]
  error: boolean
}

interface PlaceSearchFieldProps {
  id: string
  label?: string
  selectedId?: string
  onSelect: (place: Place) => void
  autoFocus?: boolean
}

/** 역·장소 검색창 + 검색 결과 목록 (입력이 멈추면 카카오 장소 검색 API 호출) */
export default function PlaceSearchField({ id, label, selectedId, onSelect, autoFocus }: PlaceSearchFieldProps) {
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)

  const keyword = query.trim()
  // 현재 검색어에 대한 결과가 아직 없으면 검색 중
  const isCurrent = result?.keyword === keyword
  const loading = keyword !== '' && !isCurrent
  const places = keyword && isCurrent ? result.places : []
  const error = keyword !== '' && isCurrent && result.error

  useEffect(() => {
    if (!keyword) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchPlaces(keyword, { signal: controller.signal })
        setResult({ keyword, places: res.places, error: false })
      } catch (err) {
        if (controller.signal.aborted) return
        console.error(err)
        setResult({ keyword, places: [], error: true })
      }
    }, SEARCH_DELAY_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [keyword])

  return (
    <div>
      {label && (
        <label htmlFor={id} className="block text-[12px] font-semibold text-foreground-700">
          {label}
        </label>
      )}
      <div className={`relative ${label ? 'mt-1.5' : ''}`}>
        <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-foreground-400" />
        <input
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="역 이름이나 장소를 검색해 주세요"
          autoFocus={autoFocus}
          className="h-11 w-full box-border rounded-md border border-background-300 bg-background-50 pl-9 pr-3 text-sm text-foreground-900 outline-none placeholder:text-foreground-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-200"
        />
      </div>
      <PlaceSearchList
        query={query}
        places={places}
        loading={loading}
        error={error}
        selectedId={selectedId}
        onSelect={onSelect}
      />
    </div>
  )
}
