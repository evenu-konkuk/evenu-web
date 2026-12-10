import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import { createMyOrigin, type OriginLabel } from '@/api/origins'
import { searchPlaces, type Place } from '@/api/places'
import Button from '@/components/Button'
import PageHeader from '@/components/PageHeader'
import OriginLabelChips from '../components/OriginLabelChips'
import PlaceSearchList from '../components/PlaceSearchList'

const SEARCH_DELAY_MS = 300

interface SearchResult {
  keyword: string
  places: Place[]
  error: boolean
}

/** 받침 유무에 따라 '으로' / '로' 를 붙임 (ㄹ 받침은 '로') */
function withRo(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (code < 0 || code > 11171) return `${word}(으)로`
  const final = code % 28
  return final === 0 || final === 8 ? `${word}로` : `${word}으로`
}

export default function OnboardingPage() {
  const navigate = useNavigate()
  const [label, setLabel] = useState<OriginLabel>('HOME')
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [selected, setSelected] = useState<Place | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  const keyword = query.trim()
  // 현재 검색어에 대한 결과가 아직 없으면 검색 중
  const isCurrent = result?.keyword === keyword
  const loading = keyword !== '' && !isCurrent
  const places = keyword && isCurrent ? result.places : []
  const searchError = keyword !== '' && isCurrent && result.error

  // 입력이 멈추면 검색 (이전 요청은 취소)
  useEffect(() => {
    if (!keyword) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      try {
        const res = await searchPlaces(keyword, { signal: controller.signal })
        setResult({ keyword, places: res.places, error: false })
      } catch (error) {
        if (controller.signal.aborted) return
        console.error(error)
        setResult({ keyword, places: [], error: true })
      }
    }, SEARCH_DELAY_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [keyword])

  const handleStart = async () => {
    if (!selected) return
    setSaving(true)
    setSaveError('')
    try {
      await createMyOrigin({
        label,
        place_name: selected.place_name,
        address: selected.road_address || selected.address,
        lat: selected.lat,
        lng: selected.lng,
        is_default: true,
      })
      navigate('/home', { replace: true })
    } catch (error) {
      setSaveError(
        error instanceof ApiError && error.status === 401
          ? '로그인이 필요해요. 다시 로그인해 주세요.'
          : '출발지를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.',
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="기본 출발지" backTo="/login" />

      <main className="flex-1 px-5 pb-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground-400">
          <span className="rounded-full bg-primary-100 px-2 py-0.5 text-primary-700">1 / 2</span>
          처음 한 번만 설정하면 돼요
        </div>
        <h1 className="mt-3 font-heading text-[26px] font-extrabold leading-[1.3] tracking-tight text-foreground-950">
          자주 출발하는 곳이
          <br />
          어디인가요?
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-foreground-500">
          라벨을 고르고 역이나 장소를 검색해 주세요. 약속방에 들어가면 자동으로 채워져요.
        </p>

        <OriginLabelChips value={label} onChange={setLabel} />

        <label htmlFor="origin-search" className="mt-6 block text-[12px] font-semibold text-foreground-700">
          역 · 장소 검색
        </label>
        <div className="relative mt-1.5">
          <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-foreground-400" />
          <input
            id="origin-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="역 이름이나 장소를 검색해 주세요"
            className="h-11 w-full box-border rounded-md border border-background-300 bg-background-50 pl-9 pr-3 text-sm text-foreground-900 outline-none placeholder:text-foreground-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-200"
          />
        </div>

        <PlaceSearchList
          query={query}
          places={places}
          loading={loading}
          error={searchError}
          selectedId={selected?.place_id}
          onSelect={setSelected}
        />

        <div className="mt-5 rounded-xl bg-secondary-50 px-4 py-3 text-[11.5px] leading-relaxed text-secondary-900">
          출발지는 약속방마다 한 번 더 확인해요. 집·회사처럼 두 곳을 저장해 두면 더 빨라요.
        </div>
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50/95 px-5 pb-5 pt-3 backdrop-blur">
        {saveError && (
          <p role="alert" className="mb-2 text-center text-[11.5px] text-primary-600">
            {saveError}
          </p>
        )}
        <Button size="lg" disabled={!selected || saving} onClick={handleStart}>
          {saving ? '저장하는 중…' : selected ? `${withRo(selected.place_name)} 시작하기` : '출발지를 선택해 주세요'}
        </Button>
        <Button variant="outline" size="lg" className="mt-2" onClick={() => navigate('/home', { replace: true })}>
          나중에 설정할게요
        </Button>
      </div>
    </div>
  )
}
