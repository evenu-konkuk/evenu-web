import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import type { MeetingStatus } from '@/api/meetings'
import { getMyMeetings, type MeetingItem, type MeetingListType } from '@/api/members'
import SectionTitle from './SectionTitle'

const TABS: { type: MeetingListType; text: string }[] = [
  { type: 'UPCOMING', text: '예정된 약속' },
  { type: 'PAST', text: '지난 약속' },
]

const TONE = {
  green: 'bg-accent-100 text-accent-800',
  peach: 'bg-secondary-100 text-secondary-800',
  gray: 'bg-background-200 text-foreground-600',
}

const STATUS: Record<MeetingStatus, { text: string; tone: keyof typeof TONE }> = {
  WAITING: { text: '입력 대기', tone: 'peach' },
  CALCULATING: { text: '계산 중', tone: 'peach' },
  RESULT: { text: '장소 고르는 중', tone: 'peach' },
  CONFIRMED: { text: '예정', tone: 'green' },
  PAST: { text: '지난 약속', tone: 'gray' },
  EXPIRED: { text: '만료', tone: 'gray' },
}

const seoul = { timeZone: 'Asia/Seoul' } as const
const monthFormat = new Intl.DateTimeFormat('ko-KR', { ...seoul, month: 'long' })
const dayFormat = new Intl.DateTimeFormat('ko-KR', { ...seoul, day: 'numeric' })
const weekdayFormat = new Intl.DateTimeFormat('ko-KR', { ...seoul, weekday: 'short' })
const timeFormat = new Intl.DateTimeFormat('ko-KR', { ...seoul, hour: 'numeric', minute: '2-digit' })

interface ListResult {
  type: MeetingListType
  meetings: MeetingItem[]
  error: boolean
}

export default function MyMeetingsSection() {
  const navigate = useNavigate()
  const [type, setType] = useState<MeetingListType>('UPCOMING')
  const [result, setResult] = useState<ListResult | null>(null)

  useEffect(() => {
    let ignore = false
    getMyMeetings(type)
      .then((res) => !ignore && setResult({ type, meetings: res.meetings, error: false }))
      .catch(() => !ignore && setResult({ type, meetings: [], error: true }))
    return () => {
      ignore = true
    }
  }, [type])

  const isCurrent = result?.type === type
  const meetings = isCurrent ? result.meetings : []

  let emptyMessage = ''
  if (!isCurrent) emptyMessage = '불러오는 중이에요…'
  else if (result.error) emptyMessage = '약속을 불러오지 못했어요.'
  else if (meetings.length === 0) emptyMessage = '아직 약속이 없어요.'

  return (
    <section className="mt-7">
      <SectionTitle barClass="bg-primary-600">내 약속</SectionTitle>

      <div role="tablist" className="mt-3 flex rounded-full bg-background-100 p-1">
        {TABS.map((tab) => (
          <button
            key={tab.type}
            type="button"
            role="tab"
            aria-selected={type === tab.type}
            onClick={() => setType(tab.type)}
            className={`h-10 flex-1 cursor-pointer whitespace-nowrap rounded-full text-[13px] font-semibold transition-colors ${
              type === tab.type ? 'bg-primary-600 text-background-50' : 'text-foreground-500 hover:text-foreground-800'
            }`}
          >
            {tab.text}
          </button>
        ))}
      </div>

      <ul className="mt-3 space-y-2">
        {meetings.map((meeting, index) => {
          const date = new Date(meeting.meeting_at)
          const status = STATUS[meeting.status]
          const meta = [
            `(${weekdayFormat.format(date)}) ${timeFormat.format(date)}`,
            meeting.participant_count !== undefined ? `${meeting.participant_count}명` : null,
          ]
            .filter(Boolean)
            .join(' · ')
          const clickable = meeting.meeting_id !== undefined

          return (
            <li key={meeting.meeting_id ?? `expired-${index}`}>
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && navigate(`/meetings/${meeting.meeting_id}`)}
                className="flex w-full cursor-pointer items-center gap-3.5 rounded-xl border border-background-200 bg-background-50 px-3.5 py-4 text-left transition-colors hover:bg-background-100 disabled:cursor-default disabled:hover:bg-background-50"
              >
                <div className="flex h-[68px] w-[58px] shrink-0 flex-col items-center justify-center rounded-xl bg-accent-100">
                  <span className="text-[9.5px] font-medium text-accent-800">{monthFormat.format(date)}</span>
                  <span className="font-heading text-[22px] font-extrabold leading-none text-accent-950">
                    {dayFormat.format(date).replace('일', '')}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-heading text-[15px] font-extrabold tracking-tight text-foreground-950">
                    {meeting.name}
                  </p>
                  <p className="mt-1 truncate text-[11.5px] text-foreground-500">{meta}</p>
                  <p className="mt-1 flex items-center gap-1 text-[11.5px] text-foreground-400">
                    <i className="ri-map-pin-2-line text-[12px]" />
                    {meeting.confirmed_place_name || '장소 미정'}
                  </p>
                </div>
                <span
                  className={`shrink-0 self-start rounded-full px-2.5 py-1 text-[10.5px] font-semibold ${TONE[status.tone]}`}
                >
                  {status.text}
                </span>
              </button>
            </li>
          )
        })}
        {emptyMessage && (
          <li className="rounded-xl border border-dashed border-background-300 px-4 py-8 text-center text-[12px] text-foreground-400">
            {emptyMessage}
          </li>
        )}
      </ul>
    </section>
  )
}
