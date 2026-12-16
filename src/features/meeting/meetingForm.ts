import type { OriginLocation, Purpose } from '@/api/meetings'

export const MIN_CAPACITY = 2
export const MAX_CAPACITY = 10
export const NAME_MAX_LENGTH = 20

/** 약속방 만들기·수정에서 같이 쓰는 입력값 */
export interface MeetingFormValues {
  name: string
  /** YYYY-MM-DD */
  date: string
  /** HH:mm */
  time: string
  origin: OriginLocation | null
  capacity: number
  purposes: Purpose[]
}

/** Date → "YYYY-MM-DD" (기기 로컬 날짜 기준) */
export function toDateInput(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** 날짜 + 시간 → 한국 시간 오프셋이 붙은 ISO 문자열 */
export function toMeetingAt(date: string, time: string) {
  return `${date}T${time}:00+09:00`
}

/** 서버의 약속 시각 → 한국 시간 기준 날짜·시간 입력값 */
export function fromMeetingAt(meetingAt: string) {
  const kst = new Date(new Date(meetingAt).getTime() + 9 * 60 * 60 * 1000).toISOString()
  return { date: kst.slice(0, 10), time: kst.slice(11, 16) }
}
