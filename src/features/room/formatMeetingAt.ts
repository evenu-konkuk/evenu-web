const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  month: 'long',
  day: 'numeric',
  weekday: 'short',
})
const timeFormat = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: 'numeric', minute: '2-digit' })

/** "2026-12-05T19:00:00+09:00" → "12월 5일 (금) 오후 7:00" (도착을 보장하는 표현 없이 약속 시각만) */
export function formatMeetingTime(meetingAt: string) {
  const date = new Date(meetingAt)
  return `${dateFormat.format(date)} ${timeFormat.format(date)}`
}

/** "2026-12-05T19:00:00+09:00" → "12월 5일 (금) · 오후 7:00 도착" */
export function formatMeetingAt(meetingAt: string) {
  const date = new Date(meetingAt)
  return `${dateFormat.format(date)} · ${timeFormat.format(date)} 도착`
}
