import type { Recommendation } from '@/api/recommendations'

const RANK_BADGE: Record<number, string> = {
  1: 'bg-accent-200 text-accent-950',
  2: 'bg-secondary-200 text-secondary-950',
  3: 'bg-background-200 text-foreground-900',
}

/** 35.5 → "35.5", 1.0 → "1" */
function formatNumber(value: number | undefined) {
  if (value === undefined || value === null) return '-'
  return String(Math.round(value * 10) / 10)
}

interface RecommendationCarouselProps {
  recommendations: Recommendation[]
  selectedIndex: number
  onSelect: (index: number) => void
  onGoRoute: () => void
  onGoNearby: () => void
}

export default function RecommendationCarousel({
  recommendations,
  selectedIndex,
  onSelect,
  onGoRoute,
  onGoNearby,
}: RecommendationCarouselProps) {
  // 막대 길이는 전체 후보 중 가장 오래 걸리는 시간을 기준으로
  const longest = Math.max(
    1,
    ...recommendations.flatMap((rec) => rec.participant_times.map((time) => time.total_time_min)),
  )
  const last = recommendations.length - 1

  return (
    <>
      <div className="relative mt-3">
        <div className="overflow-hidden">
          <div
            className="flex transition-transform duration-300 ease-out"
            // 음수 margin 은 트랙 폭을 늘려 카드가 같이 커지므로 transform 으로 이동
            style={{ transform: `translateX(calc(${selectedIndex} * (-86% - 12px)))` }}
          >
            {recommendations.map((rec) => (
              <article
                key={rec.candidate_id}
                className="mr-3 w-[86%] shrink-0 overflow-hidden rounded-xl border border-background-200 bg-background-50"
              >
                <div className={`flex items-center gap-1.5 px-3.5 py-2 ${RANK_BADGE[rec.rank] ?? RANK_BADGE[3]}`}>
                  <i className="ri-megaphone-line text-[12px]" />
                  <span className="truncate text-[10.5px] font-semibold">{rec.label}</span>
                </div>
                <div className="px-3.5 pb-3.5 pt-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-9 items-center justify-center rounded-md bg-primary-500 font-heading text-[12.5px] font-extrabold text-background-50">
                      {String(rec.rank).padStart(2, '0')}
                    </span>
                    <p className="min-w-0 truncate font-heading text-[17px] font-extrabold tracking-tight text-foreground-950">
                      {rec.place_name}
                    </p>
                    <span className="shrink-0 text-[10.5px] text-foreground-400">{rec.hub_type}</span>
                  </div>

                  <div className="mt-3 grid grid-cols-3 divide-x divide-background-200 border-y border-background-200 py-2.5">
                    {[
                      { label: '평균 이동', value: rec.metrics.avg_total_time_min, unit: '분' },
                      { label: '최대 차이', value: rec.metrics.max_gap_min, unit: '분' },
                      { label: '평균 환승', value: rec.metrics.avg_transfer_count, unit: '회' },
                    ].map((metric) => (
                      <div key={metric.label} className="px-2 text-center">
                        <p className="text-[10.5px] text-foreground-500">{metric.label}</p>
                        <p className="mt-0.5 font-heading text-[16px] font-extrabold tracking-tight text-foreground-950">
                          {formatNumber(metric.value)}
                          <span className="ml-0.5 text-[9.5px] font-medium text-foreground-500">{metric.unit}</span>
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {rec.participant_times.map((time) => (
                      <div key={time.participant_id} className="flex items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-foreground-950 font-heading text-[9.5px] font-bold text-background-50">
                          {time.label}
                        </span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-background-200">
                          <span
                            className="block h-full rounded-full bg-primary-400"
                            style={{ width: `${(time.total_time_min / longest) * 100}%` }}
                          />
                        </span>
                        <span className="w-9 shrink-0 text-right font-heading text-[11px] font-semibold text-foreground-800">
                          {Math.round(time.total_time_min)}분
                        </span>
                      </div>
                    ))}
                  </div>

                  {rec.reason && <p className="mt-3 text-[11.5px] leading-relaxed text-foreground-500">{rec.reason}</p>}

                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={onGoRoute}
                      className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md bg-foreground-950 text-[12px] font-semibold text-background-50 hover:opacity-90"
                    >
                      경로 상세
                    </button>
                    <button
                      type="button"
                      onClick={onGoNearby}
                      className="flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md bg-secondary-200 text-[12px] font-semibold text-secondary-950 hover:bg-secondary-300"
                    >
                      주변 둘러보기
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        {[
          { label: '이전 추천 장소', icon: 'ri-arrow-left-s-line', side: 'left-1', disabled: selectedIndex === 0, to: selectedIndex - 1 },
          { label: '다음 추천 장소', icon: 'ri-arrow-right-s-line', side: 'right-1', disabled: selectedIndex === last, to: selectedIndex + 1 },
        ].map((arrow) => (
          <button
            key={arrow.label}
            type="button"
            aria-label={arrow.label}
            disabled={arrow.disabled}
            onClick={() => onSelect(arrow.to)}
            className={`absolute top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-background-300 bg-background-50 shadow-sm transition-opacity ${arrow.side} ${
              arrow.disabled ? 'cursor-not-allowed opacity-35' : 'cursor-pointer hover:bg-background-100'
            }`}
          >
            <i className={`${arrow.icon} text-lg text-foreground-800`} />
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-center gap-1.5">
        {recommendations.map((rec, index) => (
          <button
            key={rec.candidate_id}
            type="button"
            aria-label={`${rec.rank}순위 ${rec.place_name} 보기`}
            onClick={() => onSelect(index)}
            className={`h-1.5 cursor-pointer rounded-full transition-all ${
              index === selectedIndex ? 'w-4 bg-primary-500' : 'w-1.5 bg-background-300'
            }`}
          />
        ))}
      </div>
    </>
  )
}
