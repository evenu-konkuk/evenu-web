import { PURPOSE_LABELS, type MeetingDetail, type MeetingStatus } from '@/api/meetings'

const STATUS_TEXT: Record<MeetingStatus, string> = {
  WAITING: '입력 대기',
  CALCULATING: '계산 중',
  RESULT: '추천 완료',
  CONFIRMED: '장소 확정',
  PAST: '지난 약속',
  EXPIRED: '만료된 약속',
}

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})
const timeFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' })

/** "2026-12-05T19:00:00+09:00" → "12월 5일 (금) · 오후 7:00 도착" */
function formatMeetingAt(meetingAt: string) {
  const date = new Date(meetingAt)
  return `${dateFormat.format(date)} · ${timeFormat.format(date)} 도착`
}

interface MeetingSummaryCardProps {
  meeting: MeetingDetail
  isHost: boolean
}

export default function MeetingSummaryCard({ meeting, isHost }: MeetingSummaryCardProps) {
  const tags = [...meeting.purposes.map((p) => PURPOSE_LABELS[p]), `${meeting.capacity}명`]

  return (
    <div className="mt-1 rounded-2xl border border-accent-300 bg-accent-100 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-background-50 px-2 py-0.5 text-[10.5px] font-semibold text-accent-800">
            <i className="ri-time-line" />
            {STATUS_TEXT[meeting.status]}
          </span>
          <h1 className="mt-2 truncate font-heading text-[19px] font-extrabold tracking-tight text-accent-950">
            {meeting.name}
          </h1>
          <p className="mt-1 text-[12px] text-accent-800">{formatMeetingAt(meeting.meeting_at)}</p>
        </div>
        {isHost && (
          // TODO: 약속 정보 수정 화면이 정해지면 연결 (PATCH /api/v1/meetings/{meetingId})
          <button
            type="button"
            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-accent-300 bg-background-50 px-2.5 py-1.5 text-[11.5px] font-medium text-accent-800 hover:bg-accent-50"
          >
            <i className="ri-edit-line" />
            수정
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-accent-300 pt-3">
        {tags.map((tag) => (
          <span key={tag} className="rounded-full bg-background-50 px-2.5 py-1 text-[11.5px] font-medium text-accent-900">
            {tag}
          </span>
        ))}
      </div>
    </div>
  )
}
