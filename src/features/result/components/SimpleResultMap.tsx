import type { OriginLocation } from '@/api/meetings'
import type { Recommendation } from '@/api/recommendations'

export interface ResultMapProps {
  recommendations: Recommendation[]
  selectedIndex: number
  onSelect: (index: number) => void
  /** 내 출발지 (다른 사람 출발지 좌표는 API 에서 주지 않음) */
  myOrigin: OriginLocation | null
}

interface Point {
  lat: number
  lng: number
}

/** 좌표들을 상자 안 퍼센트 위치로 바꿈 (가로 2 : 세로 1 상자) */
function project(points: Point[]) {
  const lats = points.map((p) => p.lat)
  const lngs = points.map((p) => p.lng)
  const minLat = Math.min(...lats)
  const maxLat = Math.max(...lats)
  const minLng = Math.min(...lngs)
  const maxLng = Math.max(...lngs)
  // 점이 한 곳에 몰려도 0 으로 나누지 않게 최소 범위를 둠
  const latSpan = Math.max(maxLat - minLat, 0.01)
  const lngSpan = Math.max(maxLng - minLng, 0.02)
  const PAD = 14
  return (point: Point) => ({
    x: PAD + ((point.lng - minLng) / lngSpan) * (100 - PAD * 2),
    y: PAD + (1 - (point.lat - minLat) / latSpan) * (100 - PAD * 2),
  })
}

/** 카카오맵을 쓸 수 없을 때 대신 보여주는 간단한 지도 (좌표만 배치) */
export default function SimpleResultMap({ recommendations, selectedIndex, onSelect, myOrigin }: ResultMapProps) {
  const toPosition = project([...recommendations, ...(myOrigin ? [myOrigin] : [])])
  const selected = recommendations[selectedIndex]
  const origin = myOrigin ? toPosition(myOrigin) : null
  const target = selected ? toPosition(selected) : null

  // 상자가 가로 2 : 세로 1 이라 세로 차이는 절반으로 계산해야 선 각도가 맞음
  const line =
    origin && target
      ? {
          width: Math.hypot(target.x - origin.x, (target.y - origin.y) / 2),
          angle: (Math.atan2((target.y - origin.y) / 2, target.x - origin.x) * 180) / Math.PI,
        }
      : null

  return (
    <div
      className="relative aspect-[2/1] w-full overflow-hidden rounded-2xl border border-background-200 bg-accent-50"
      style={{
        backgroundImage:
          'linear-gradient(var(--color-accent-100) 1px, transparent 1px), linear-gradient(90deg, var(--color-accent-100) 1px, transparent 1px)',
        backgroundSize: '28px 28px',
      }}
    >
      <span className="pointer-events-none absolute left-2.5 top-2.5 rounded bg-background-50 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.14em] text-foreground-500">
        MAP
      </span>

      {origin && line && (
        <span
          className="pointer-events-none absolute h-0 border-t border-dashed border-foreground-500"
          style={{
            left: `${origin.x}%`,
            top: `${origin.y}%`,
            width: `${line.width}%`,
            transform: `rotate(${line.angle}deg)`,
            transformOrigin: 'left center',
          }}
        />
      )}

      {origin && (
        <span
          className="pointer-events-none absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-foreground-950 font-heading text-[9.5px] font-bold text-background-50 shadow-sm"
          style={{ left: `${origin.x}%`, top: `${origin.y}%` }}
        >
          나
        </span>
      )}

      {recommendations.map((rec, index) => {
        const position = toPosition(rec)
        const isSelected = index === selectedIndex
        return (
          <span
            key={rec.candidate_id}
            className={`absolute -translate-x-1/2 -translate-y-1/2 ${isSelected ? 'z-10' : 'z-0'}`}
            style={{ left: `${position.x}%`, top: `${position.y}%` }}
          >
            <button
              type="button"
              aria-label={`${rec.rank}순위 ${rec.place_name} 보기`}
              onClick={() => onSelect(index)}
              className={`flex cursor-pointer items-center justify-center rounded-full font-heading font-bold transition-all duration-300 ${
                isSelected
                  ? 'h-8 w-8 border-2 border-background-50 bg-primary-500 text-[11.5px] text-background-50 shadow-md'
                  : 'h-6 w-6 border border-background-300 bg-background-50 text-[10px] text-foreground-700'
              }`}
            >
              {rec.rank}
            </button>
          </span>
        )
      })}
    </div>
  )
}
