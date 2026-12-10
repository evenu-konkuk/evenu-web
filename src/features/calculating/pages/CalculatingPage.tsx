import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { ApiError } from '@/api/client'
import {
  getCalculation,
  getMeeting,
  MEETING_EVENTS,
  meetingEventsUrl,
  type CalculationStage,
} from '@/api/meetings'
import Button from '@/components/Button'

/** 화면에 보여줄 4단계와 서버 계산 단계 */
const STEPS: { stage: CalculationStage; text: string }[] = [
  { stage: 'CHECKING_ORIGINS', text: '출발지를 확인하고 있어요' },
  { stage: 'SELECTING_CANDIDATES', text: '약속 장소 후보 정리' },
  { stage: 'CALCULATING_ROUTES', text: '이동 시간을 비교하는 중' },
  { stage: 'RANKING', text: '환승·도보 부담 계산' },
]

/** SSE 가 끊겼을 때를 대비해 주기적으로 상태 확인 */
const POLL_INTERVAL = 3000

function stepIndex(stage: CalculationStage) {
  const index = STEPS.findIndex((step) => step.stage === stage)
  return index === -1 ? 0 : index
}

export default function CalculatingPage() {
  const { meetingId: meetingIdParam } = useParams()
  const meetingId = Number(meetingIdParam)
  const navigate = useNavigate()
  const location = useLocation()

  // 방장은 계산 시작 응답에서, 참여자는 SSE 이벤트에서 calculation_id 를 얻음
  const calculationIdRef = useRef<string | undefined>(
    (location.state as { calculationId?: string } | null)?.calculationId,
  )
  const [current, setCurrent] = useState(0)
  const [failure, setFailure] = useState<string | null>(null)

  useEffect(() => {
    let done = false
    const goToResult = () => {
      if (done) return
      done = true
      navigate(`/meetings/${meetingId}/result`, { replace: true })
    }
    const fail = (message?: string) => {
      if (done) return
      done = true
      setFailure(message || '계산 가능한 후보 장소를 찾지 못했어요.')
    }
    const moveTo = (stage: CalculationStage) => setCurrent((prev) => Math.max(prev, stepIndex(stage)))

    // 실시간 이벤트
    const source = new EventSource(meetingEventsUrl(meetingId), { withCredentials: true })
    const onEvent = (event: MessageEvent<string>) => {
      let data: { calculation_id?: string; stage?: CalculationStage; message?: string } = {}
      try {
        data = JSON.parse(event.data)
      } catch {
        // 내용 없는 이벤트
      }
      // 더 최근 계산이 있으면 그것만 따라감
      if (data.calculation_id) calculationIdRef.current = data.calculation_id

      switch (event.type) {
        case 'CALCULATION_STARTED':
        case 'CALCULATION_PROGRESS':
          if (data.stage) moveTo(data.stage)
          break
        case 'CALCULATION_COMPLETED':
          goToResult()
          break
        case 'CALCULATION_FAILED':
          fail(data.message)
          break
        case 'MEETING_DELETED':
          done = true
          navigate('/home', { replace: true })
          break
      }
    }
    MEETING_EVENTS.forEach((type) => source.addEventListener(type, onEvent))

    // 상태 확인 (처음 한 번 + 주기적으로)
    const check = async () => {
      if (done) return
      try {
        const calculationId = calculationIdRef.current
        if (calculationId) {
          const progress = await getCalculation(meetingId, calculationId)
          if (progress.status === 'COMPLETED') goToResult()
          else if (progress.status === 'FAILED') fail(progress.message)
          else moveTo(progress.stage)
          return
        }
        // calculation_id 를 모르면 (새로고침 등) 약속방 상태로 판단
        const meeting = await getMeeting(meetingId)
        if (meeting.status === 'RESULT' || meeting.status === 'CONFIRMED') goToResult()
        else if (meeting.status === 'WAITING') fail('계산이 중단됐어요. 대기실에서 다시 시작해 주세요.')
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          done = true
          navigate('/login', { replace: true, state: { redirectTo: `/meetings/${meetingId}/calculating` } })
        }
        // 그 밖의 오류는 다음 확인 때 다시 시도
      }
    }
    void check()
    const timer = window.setInterval(check, POLL_INTERVAL)

    return () => {
      done = true
      source.close()
      window.clearInterval(timer)
    }
  }, [meetingId, navigate])

  if (failure) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-100 text-primary-600">
          <i className="ri-error-warning-line text-2xl" />
        </span>
        <h1 className="mt-6 font-heading text-[22px] font-extrabold leading-[1.3] tracking-tight text-foreground-950">
          장소를 찾지 못했어요
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-foreground-600">{failure}</p>
        <Button size="lg" className="mt-8" onClick={() => navigate(`/meetings/${meetingId}`, { replace: true })}>
          대기실로 돌아가기
        </Button>
      </div>
    )
  }

  return (
    <div className="relative flex flex-1 flex-col overflow-hidden bg-background-50">
      <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 bottom-10 h-64 w-64 rounded-full bg-primary-100/50 blur-3xl" />

      <div className="relative flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="relative flex h-32 w-32 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-accent-200" />
          <span className="absolute inset-0 animate-spin-slow rounded-full border-2 border-transparent border-r-accent-400 border-t-accent-500" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-full bg-accent-500 text-background-50">
            <i className="ri-route-line text-2xl" />
          </span>
        </div>

        <h1 className="mt-8 font-heading text-[24px] font-extrabold leading-[1.3] tracking-tight text-foreground-950">
          모두에게 공평한 곳을
          <br />
          찾고 있어요.
        </h1>
        <p className="mt-3 text-[13px] leading-relaxed text-foreground-600">
          이동 시간 · 환승 · 도보 부담을 함께 계산해요.
          <br />
          잠시만 기다려 주세요.
        </p>

        <ul aria-live="polite" className="mt-8 w-full max-w-[280px] space-y-2 text-left">
          {STEPS.map((step, index) => {
            const isDone = index < current
            const isCurrent = index === current
            return (
              <li key={step.stage} className="flex items-center gap-2.5">
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${
                    isDone
                      ? 'bg-accent-500 text-background-50'
                      : isCurrent
                        ? 'bg-primary-100 text-primary-700'
                        : 'bg-background-200 text-foreground-400'
                  }`}
                >
                  {isDone ? <i className="ri-check-line" /> : <i className="ri-loader-4-line animate-spin-slow" />}
                </span>
                <span className={`text-[12.5px] ${isDone || isCurrent ? 'text-foreground-800' : 'text-foreground-400'}`}>
                  {step.text}
                </span>
              </li>
            )
          })}
        </ul>
      </div>

      <div className="relative px-8 pb-10">
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-background-200">
          <div
            className="h-full rounded-full bg-accent-500 transition-[width] duration-700 ease-out"
            style={{ width: `${((current + 1) / (STEPS.length + 1)) * 100}%` }}
          />
        </div>
        <p className="mt-4 text-[11.5px] text-foreground-400">보통 10초 안쪽으로 끝나요</p>
      </div>
    </div>
  )
}
