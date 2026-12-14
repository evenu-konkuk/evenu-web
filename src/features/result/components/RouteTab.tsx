import { useEffect, useState } from 'react'
import type { ParticipantView } from '@/api/meetings'
import { getRoutes, type ParticipantRoute, type RouteDetail, type RouteSegment } from '@/api/recommendations'

const SEGMENT_STYLE: Record<'walk' | 'ride' | 'other', { icon: string; color: string }> = {
  walk: { icon: 'ri-walk-line', color: 'bg-secondary-200 text-secondary-900' },
  ride: { icon: 'ri-subway-line', color: 'bg-accent-200 text-accent-900' },
  other: { icon: 'ri-route-line', color: 'bg-background-200 text-foreground-600' },
}

function describeSegment(segment: RouteSegment) {
  const type = segment.type.toUpperCase()
  if (type === 'WALK') return { kind: 'walk' as const, title: '도보', sub: '' }
  if (type === 'SUBWAY' || type === 'BUS') {
    const icon = type === 'BUS' ? 'ri-bus-line' : 'ri-subway-line'
    return {
      kind: 'ride' as const,
      icon,
      title: `${segment.line ?? (type === 'BUS' ? '버스' : '지하철')} 승차`,
      sub: segment.from && segment.to ? `${segment.from} → ${segment.to}` : '',
    }
  }
  // 확인되지 않은 대기시간은 표현하지 않음
  return { kind: 'other' as const, title: '이동', sub: '' }
}

/**
 * 총 시간을 승차 / 도보 / 기타(분류 안 된 시간)로 나눔
 * - 도보는 walking_time_min 이 있을 때만 (null = 모름, 0분 아님)
 * - 분류 안 된 시간은 걷기·환승·대기가 섞여 있어 도보로 칠하지 않음
 */
function splitTime(route: ParticipantRoute) {
  const total = route.total_time_min
  const walk = route.walking_time_min ?? 0
  const rideSegments = (route.segments ?? []).filter((s) => ['SUBWAY', 'BUS'].includes(s.type.toUpperCase()))
  const ride =
    route.moving_time_min ??
    (rideSegments.length > 0
      ? rideSegments.reduce((sum, s) => sum + s.duration_min, 0)
      : route.walking_time_min != null
        ? Math.max(total - walk, 0)
        : 0)
  const other = route.unclassified_time_min ?? Math.max(total - ride - walk, 0)
  return { ride, walk, other }
}

const BAR_COLOR = { walk: 'bg-secondary-400', ride: 'bg-accent-500', other: 'bg-background-400' } as const

/**
 * 막대에 그릴 조각: 분류 안 된 시간을 맨 앞에 두고, 그 뒤로 서버가 준 구간 순서 그대로
 * 구간이 없으면 기타 → 승차 → 도보 합계로 그림
 *
 * TODO(최종 런칭): 프로토타입이라 분류 안 된 시간을 도보 색으로 칠함.
 *   백엔드 요청은 "도보로 보여 주지 말 것"(걷기·환승·대기가 섞인 시간) → 런칭 전 kind 를 'other' 로 되돌리기
 */
const UNCLASSIFIED_KIND = 'walk' as const

function barPieces(route: ParticipantRoute) {
  const segments = route.segments ?? []
  const { ride, walk, other } = splitTime(route)
  if (segments.length === 0) {
    return [
      { kind: UNCLASSIFIED_KIND, min: other },
      { kind: 'ride' as const, min: ride },
      { kind: 'walk' as const, min: walk },
    ].filter((piece) => piece.min > 0)
  }
  const pieces = segments.map((segment) => ({ kind: describeSegment(segment).kind, min: segment.duration_min }))
  const rest =
    route.unclassified_time_min ?? Math.max(route.total_time_min - segments.reduce((sum, s) => sum + s.duration_min, 0), 0)
  return [{ kind: UNCLASSIFIED_KIND, min: rest }, ...pieces].filter((piece) => piece.min > 0)
}

/**
 * 펼친 구간 목록: 막대와 맞춰 분류 안 된 시간을 맨 앞에 도보 단계로 넣음
 * TODO(최종 런칭): 위 UNCLASSIFIED_KIND 와 함께 되돌리기 (가짜 도보 단계 제거)
 */
function timelineSegments(route: ParticipantRoute): RouteSegment[] {
  const segments = route.segments ?? []
  if (segments.length === 0) return []
  const rest = route.unclassified_time_min ?? 0
  return rest > 0 ? [{ type: 'WALK', duration_min: rest }, ...segments] : segments
}

interface RouteTabProps {
  meetingId: number
  candidateId: string
  placeName: string
  participants: ParticipantView[]
}

interface LoadResult {
  candidateId: string
  detail: RouteDetail | null
  error: boolean
}

export default function RouteTab({ meetingId, candidateId, placeName, participants }: RouteTabProps) {
  const [result, setResult] = useState<LoadResult | null>(null)
  const [openId, setOpenId] = useState<number | null>(null)

  useEffect(() => {
    let ignore = false
    getRoutes(meetingId, candidateId)
      .then((detail) => !ignore && setResult({ candidateId, detail, error: false }))
      .catch(() => !ignore && setResult({ candidateId, detail: null, error: true }))
    return () => {
      ignore = true
    }
  }, [meetingId, candidateId])

  const current = result?.candidateId === candidateId ? result : null
  const routes = current?.detail?.routes ?? []
  // 처음엔 첫 번째 사람 경로를 펼쳐 둠
  const expandedId = openId ?? routes[0]?.participant_id ?? null
  const nicknameOf = (id: number) => participants.find((p) => p.participant_id === id)?.nickname ?? ''

  return (
    <section className="animate-fade-up">
      <div className="flex items-end justify-between gap-3">
        <h2 className="truncate font-heading text-[19px] font-extrabold tracking-tight text-foreground-950">
          {placeName}까지 경로
        </h2>
        <span className="whitespace-nowrap text-[11.5px] text-foreground-400">
          시각 미지정 경로 기준
        </span>
      </div>

      <div className="mt-3 flex items-center gap-3 rounded-xl bg-background-100 px-3.5 py-2.5">
        {[
          { label: '승차', color: 'bg-accent-500' },
          { label: '도보', color: 'bg-secondary-400' },
          { label: '기타 이동·대기', color: 'bg-background-400' },
        ].map((legend) => (
          <span key={legend.label} className="flex items-center gap-1.5 text-[11px] text-foreground-600">
            <span className={`h-2 w-2 rounded-full ${legend.color}`} />
            {legend.label}
          </span>
        ))}
      </div>

      {!current || current.error || routes.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-background-300 px-4 py-8 text-center text-[12px] text-foreground-400">
          {!current ? '경로를 불러오는 중이에요…' : current.error ? '경로를 불러오지 못했어요.' : '경로 정보가 없어요.'}
        </p>
      ) : (
        <div className="mt-3 overflow-hidden rounded-2xl border border-background-200 bg-background-50">
          {routes.map((route, index) => {
            const isOpen = expandedId === route.participant_id
            const { ride, other } = splitTime(route)
            const steps = timelineSegments(route)
            const pct = (min: number) => (route.total_time_min > 0 ? (min / route.total_time_min) * 100 : 0)
            const breakdown = [
              ride > 0 ? `승차 ${Math.round(ride)}분` : null,
              route.walking_time_min != null ? `도보 ${Math.round(route.walking_time_min)}분` : null,
              other > 0 ? `기타 이동·대기 ${Math.round(other)}분` : null,
            ]
              .filter(Boolean)
              .join(' · ')
            const summary = [
              route.transfer_count != null ? `환승 ${route.transfer_count}회` : null,
              route.fare ? `${route.fare.toLocaleString('ko-KR')}원` : null,
            ]
              .filter(Boolean)
              .join(' · ')

            return (
              <div key={route.participant_id} className={index === 0 ? '' : 'border-t border-background-200'}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenId(isOpen ? -1 : route.participant_id)}
                  className="w-full cursor-pointer px-4 pb-3 pt-3.5 text-left transition-colors hover:bg-background-100"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-100 font-heading text-[12px] font-bold text-accent-900">
                      {route.label}
                    </span>
                    <span className="flex-1 truncate font-heading text-[14.5px] font-bold tracking-tight text-foreground-950">
                      {nicknameOf(route.participant_id)}
                    </span>
                    <span className="font-heading text-[19px] font-extrabold leading-none tracking-tight text-foreground-950">
                      {Math.round(route.total_time_min)}
                      <span className="ml-0.5 text-[10px] font-medium text-foreground-500">분</span>
                    </span>
                    <i
                      className={`ml-1 text-foreground-400 ${isOpen ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'}`}
                    />
                  </div>
                  <div className="mt-2.5 flex h-2 gap-px overflow-hidden rounded-full bg-background-200">
                    {barPieces(route).map((piece, i) => (
                      <span key={i} className={`h-full ${BAR_COLOR[piece.kind]}`} style={{ width: `${pct(piece.min)}%` }} />
                    ))}
                  </div>
                  {breakdown && <p className="mt-2 text-[11.5px] text-foreground-600">{breakdown}</p>}
                  {summary && <p className="mt-0.5 text-[11.5px] text-foreground-500">{summary}</p>}
                </button>

                {isOpen && (
                  <div className="animate-fade-up border-t border-background-200 bg-background-100 px-4 pb-4 pt-3.5">
                    {steps.length > 0 ? (
                      <ul>
                        {steps.map((segment, i) => {
                          const info = describeSegment(segment)
                          const style = SEGMENT_STYLE[info.kind]
                          const isLast = i === steps.length - 1
                          return (
                            <li key={i} className="flex gap-3">
                              <div className="relative flex w-6 shrink-0 flex-col items-center">
                                <span className={`flex h-6 w-6 items-center justify-center rounded-full ${style.color}`}>
                                  <i className={`${'icon' in info ? info.icon : style.icon} text-[12px]`} />
                                </span>
                                {!isLast && <span className="w-px flex-1 bg-background-300" />}
                              </div>
                              <div className={`min-w-0 flex-1 ${isLast ? '' : 'pb-3.5'}`}>
                                <div className="flex items-baseline justify-between gap-2">
                                  <p className="truncate text-[12.5px] font-semibold text-foreground-900">{info.title}</p>
                                  <span className="shrink-0 text-[11.5px] text-foreground-500">
                                    {Math.round(segment.duration_min)}분
                                  </span>
                                </div>
                                {info.sub && <p className="mt-0.5 truncate text-[11.5px] text-foreground-500">{info.sub}</p>}
                              </div>
                            </li>
                          )
                        })}
                      </ul>
                    ) : (
                      <p className="text-[11.5px] text-foreground-500">구간 정보가 없어요.</p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <p className="mt-3 text-center text-[10.5px] leading-relaxed text-foreground-400">
        실제 경로는 탭을 열 때 다시 조회해요. 요금과 구간 정보는 저장하지 않아요.
      </p>
    </section>
  )
}
