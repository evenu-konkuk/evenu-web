import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import { createMeeting, saveMyMeetingOrigin } from '@/api/meetings'
import { getMyOrigins } from '@/api/origins'
import Button from '@/components/Button'
import { saveMeetingSession } from '@/features/room/meetingSession'
import PageHeader from '@/components/PageHeader'
import MeetingFields from '../components/MeetingFields'
import { toDateInput, toMeetingAt, type MeetingFormValues } from '../meetingForm'

export default function CreateMeetingPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState<MeetingFormValues>(() => ({
    name: '',
    date: toDateInput(new Date(Date.now() + 24 * 60 * 60 * 1000)),
    time: '19:00',
    origin: null,
    capacity: 4,
    purposes: [],
  }))
  const { name, date, time, origin, capacity, purposes } = values
  const [originFromDefault, setOriginFromDefault] = useState(false)
  const [originLoading, setOriginLoading] = useState(true)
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
          const { place_name, address, lat, lng } = saved
          setValues((prev) => ({ ...prev, origin: { place_name, address, lat, lng } }))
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

        <div className="mt-6">
          <MeetingFields
            values={values}
            onChange={(changed) => {
              setValues((prev) => ({ ...prev, ...changed }))
              if (changed.origin) setOriginFromDefault(false)
              setErrorMessage('')
            }}
            originFromDefault={originFromDefault}
            originLoading={originLoading}
          />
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
