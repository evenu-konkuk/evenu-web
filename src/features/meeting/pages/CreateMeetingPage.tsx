import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import { createMeeting, saveMyMeetingOrigin, type OriginLocation, type Purpose } from '@/api/meetings'
import { getMyOrigins } from '@/api/origins'
import Button from '@/components/Button'
import { saveMeetingSession } from '@/features/room/meetingSession'
import PageHeader from '@/components/PageHeader'
import CapacityStepper from '../components/CapacityStepper'
import OriginPicker from '../components/OriginPicker'
import PurposeChips from '../components/PurposeChips'

const MIN_CAPACITY = 2
const MAX_CAPACITY = 10
const NAME_MAX_LENGTH = 20

const INPUT_CLASS =
  'mt-1.5 h-11 w-full box-border rounded-md border border-background-300 bg-background-50 px-3 text-sm text-foreground-900 outline-none placeholder:text-foreground-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-200'

/** Date → "YYYY-MM-DD" (기기 로컬 날짜 기준) */
function toDateInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 날짜 + 시간 → 한국 시간 오프셋이 붙은 ISO 문자열 */
function toMeetingAt(date: string, time: string) {
  return `${date}T${time}:00+09:00`
}

export default function CreateMeetingPage() {
  const navigate = useNavigate()
  const [today] = useState(() => toDateInput(new Date()))
  const [name, setName] = useState('')
  const [date, setDate] = useState(() => toDateInput(new Date(Date.now() + 24 * 60 * 60 * 1000)))
  const [time, setTime] = useState('19:00')
  const [origin, setOrigin] = useState<OriginLocation | null>(null)
  const [originFromDefault, setOriginFromDefault] = useState(false)
  const [originLoading, setOriginLoading] = useState(true)
  const [capacity, setCapacity] = useState(4)
  const [purposes, setPurposes] = useState<Purpose[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  // 저장해 둔 기본 출발지 불러오기 (비로그인이면 로그인 화면으로)
  useEffect(() => {
    let ignore = false
    getMyOrigins()
      .then(({ origins }) => {
        if (ignore) return
        const saved = origins.find((o) => o.is_default) ?? origins[0]
        if (saved) {
          setOrigin({ place_name: saved.place_name, address: saved.address, lat: saved.lat, lng: saved.lng })
          setOriginFromDefault(true)
        }
      })
      .catch((error) => {
        if (ignore) return
        if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
        else console.error(error)
      })
      .finally(() => {
        if (!ignore) setOriginLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [navigate])

  let missing = ''
  if (!date || !time) missing = '날짜와 도착 시간을 정해 주세요.'
  else if (!origin) missing = '내 출발지를 정해 주세요.'
  else if (purposes.length === 0) missing = '약속 성격을 하나 이상 골라 주세요.'
  const canSubmit = !missing && !submitting

  const handleSubmit = async () => {
    if (!canSubmit || !origin) return
    if (new Date(toMeetingAt(date, time)).getTime() <= Date.now()) {
      setErrorMessage('도착 시간은 지금 이후로 정해 주세요.')
      return
    }
    setSubmitting(true)
    setErrorMessage('')
    try {
      const meeting = await createMeeting({
        name: name.trim() || undefined,
        capacity,
        meeting_at: toMeetingAt(date, time),
        purposes,
      })
      saveMeetingSession(meeting.meeting_id, { inviteCode: meeting.invite_code })
      try {
        await saveMyMeetingOrigin(meeting.meeting_id, origin)
      } catch (error) {
        // 약속방은 만들어졌으니 대기실에서 출발지를 다시 입력할 수 있음
        console.error(error)
      }
      navigate(`/meetings/${meeting.meeting_id}`, { replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      setErrorMessage(
        error instanceof ApiError && error.status === 422 && error.message
          ? error.message
          : '약속방을 만들지 못했어요. 잠시 후 다시 시도해 주세요.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="약속방 만들기" backTo="/home" />

      <main className="flex-1 px-5 pb-4">
        <h1 className="mt-1 font-heading text-[24px] font-extrabold leading-[1.32] tracking-tight text-foreground-950">
          어떤 약속인가요?
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-foreground-500">
          이름과 시간만 정하면 링크가 만들어져요. 장소는 모두의 출발지가 모이면 계산해 드려요.
        </p>

        <div className="mt-6 space-y-4">
          <div>
            <label htmlFor="meeting-title" className="text-[12px] font-semibold text-foreground-700">
              약속 이름
            </label>
            <input
              id="meeting-title"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={NAME_MAX_LENGTH}
              placeholder="예) 금요일 저녁 약속"
              className={INPUT_CLASS}
            />
            <p className="mt-1.5 text-[11.5px] text-foreground-400">비워 두면 날짜로 이름을 만들어 드려요.</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="meeting-date" className="text-[12px] font-semibold text-foreground-700">
                날짜
              </label>
              <input
                id="meeting-date"
                type="date"
                min={today}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value)
                  setErrorMessage('')
                }}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="meeting-time" className="text-[12px] font-semibold text-foreground-700">
                도착 시간
              </label>
              <input
                id="meeting-time"
                type="time"
                value={time}
                onChange={(e) => {
                  setTime(e.target.value)
                  setErrorMessage('')
                }}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <OriginPicker
            value={origin}
            fromDefault={originFromDefault}
            loading={originLoading}
            onChange={(next) => {
              setOrigin(next)
              setOriginFromDefault(false)
            }}
          />

          <CapacityStepper value={capacity} min={MIN_CAPACITY} max={MAX_CAPACITY} onChange={setCapacity} />

          <div>
            <span className="text-[12px] font-semibold text-foreground-700">약속 성격</span>
            <PurposeChips value={purposes} onChange={setPurposes} />
            <p className="mt-2 text-[11.5px] text-foreground-400">고른 성격에 맞춰 주변 장소를 추천해 드려요.</p>
          </div>
        </div>
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50/95 px-5 pb-5 pt-3 backdrop-blur">
        <Button size="lg" disabled={!canSubmit} onClick={handleSubmit}>
          {submitting ? '만드는 중…' : '약속방 만들고 초대하기'}
        </Button>
        <p
          role={errorMessage ? 'alert' : undefined}
          className={`mt-2 text-center text-[11.5px] ${errorMessage ? 'text-primary-600' : 'text-foreground-400'}`}
        >
          {errorMessage || missing || '만들면 초대 링크가 바로 생겨요.'}
        </p>
      </div>
    </div>
  )
}
