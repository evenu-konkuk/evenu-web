import { apiFetch } from './client'

export type Purpose = 'MEAL' | 'CAFE' | 'DRINK' | 'STUDY' | 'ACTIVITY' | 'ANY'

export const PURPOSE_LABELS: Record<Purpose, string> = {
  MEAL: '식사',
  CAFE: '카페',
  DRINK: '술자리',
  STUDY: '스터디',
  ACTIVITY: '놀거리',
  ANY: '상관없음',
}

export interface CreateMeetingRequest {
  /** 최대 20자, 비어 있으면 서버가 날짜로 기본 이름 생성 */
  name?: string
  /** 2~10명 */
  capacity: number
  /** 오프셋이 포함된 미래 도착 시각 (예: 2026-12-12T19:00:00+09:00) */
  meeting_at: string
  /** 1개 이상, ANY는 단독으로만 */
  purposes: Purpose[]
}

export interface CreateMeetingResponse {
  meeting_id: number
  name: string
  status: 'WAITING'
  invite_code: string
  /** 초대 경로 (/r/{invite_code}) */
  invite_url: string
}

export interface OriginLocation {
  place_name: string
  address: string
  lat: number
  lng: number
}

/** 약속방 생성 (POST /api/v1/meetings) — 로그인한 회원이 방장 + 첫 참여자가 됨 */
export function createMeeting(body: CreateMeetingRequest) {
  return apiFetch<CreateMeetingResponse>('/api/v1/meetings', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** 약속방 내 본인 출발지 저장 (PUT /api/v1/meetings/{meetingId}/participants/me/origin) */
export function saveMyMeetingOrigin(meetingId: number, body: OriginLocation) {
  return apiFetch<unknown>(`/api/v1/meetings/${meetingId}/participants/me/origin`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}
