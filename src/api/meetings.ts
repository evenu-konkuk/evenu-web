import { apiFetch, BASE_URL } from './client'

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

export type MeetingStatus = 'WAITING' | 'CALCULATING' | 'RESULT' | 'CONFIRMED' | 'PAST' | 'EXPIRED'

export interface ParticipantView {
  participant_id: number
  /** A, B, C … */
  label: string
  nickname: string
  is_host: boolean
  /** COMPLETED | PENDING */
  origin_status: string
  /** 입력한 출발지 이름 (미입력이면 없음) */
  origin_place_name?: string | null
}

export interface MeetingDetail {
  meeting_id: number
  /** 초대 코드 (/r/{invite_code}) */
  invite_code?: string
  name: string
  meeting_at: string
  purposes: Purpose[]
  capacity: number
  status: MeetingStatus
  host_participant_id: number
  participant_count: number
  origin_completed_count: number
  needs_recalculation: boolean
  participants: ParticipantView[]
  /** 확정된 약속에만 있음 */
  confirmed_candidate?: { candidate_id: string; place_name: string; rank: number } | null
}

export interface OriginUpdated {
  participant_id: number
  origin_status: string
  needs_recalculation: boolean
}

export interface CalculationStarted {
  calculation_id: string
  meeting_id: number
  status: string
  stage: string
}

export type CalculationStage =
  | 'CHECKING_ORIGINS'
  | 'SELECTING_CANDIDATES'
  | 'CALCULATING_ROUTES'
  | 'RANKING'
  | 'COMPLETED'
  | 'FAILED'

export interface CalculationProgress {
  calculation_id: string
  meeting_id: number
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED'
  stage: CalculationStage
  message?: string
  error_code?: string
}

/** 추천 계산 상태 조회 (GET /api/v1/meetings/{meetingId}/calculations/{calculationId}) — SSE 가 끊겼을 때 확인용 */
export function getCalculation(meetingId: number, calculationId: string) {
  return apiFetch<CalculationProgress>(`/api/v1/meetings/${meetingId}/calculations/${calculationId}`)
}

/** 약속방 상세 조회 (GET /api/v1/meetings/{meetingId}) — 참여자만 가능 */
export function getMeeting(meetingId: number) {
  return apiFetch<MeetingDetail>(`/api/v1/meetings/${meetingId}`)
}

/** 바꿀 항목만 보냄. name 이 빈 문자열이면 서버가 날짜로 이름을 만듦 */
export type UpdateMeetingRequest = Partial<CreateMeetingRequest>

/** 약속방 수정 (PATCH /api/v1/meetings/{meetingId}) — 방장만, 확정 상태에서는 이름만 */
export function updateMeeting(meetingId: number, body: UpdateMeetingRequest) {
  return apiFetch<void>(`/api/v1/meetings/${meetingId}`, { method: 'PATCH', body: JSON.stringify(body) })
}

/** 본인 출발지 조회 (GET /api/v1/meetings/{meetingId}/participants/me/origin) — 없으면 404 */
export function getMyMeetingOrigin(meetingId: number) {
  return apiFetch<OriginLocation>(`/api/v1/meetings/${meetingId}/participants/me/origin`)
}

/** 약속방 내 본인 출발지 저장 (PUT /api/v1/meetings/{meetingId}/participants/me/origin) */
export function saveMyMeetingOrigin(meetingId: number, body: OriginLocation) {
  return apiFetch<OriginUpdated>(`/api/v1/meetings/${meetingId}/participants/me/origin`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

/** 참여자 내보내기 (DELETE /api/v1/meetings/{meetingId}/participants/{participantId}) — 방장만 */
export function removeParticipant(meetingId: number, participantId: number) {
  return apiFetch<void>(`/api/v1/meetings/${meetingId}/participants/${participantId}`, { method: 'DELETE' })
}

/** 추천 계산 시작 (POST /api/v1/meetings/{meetingId}/calculations) — 방장만 */
export function startCalculation(meetingId: number, excludeIncompleteParticipants: boolean) {
  return apiFetch<CalculationStarted>(`/api/v1/meetings/${meetingId}/calculations`, {
    method: 'POST',
    body: JSON.stringify({ exclude_incomplete_participants: excludeIncompleteParticipants }),
  })
}

/** 참여자 이벤트 스트림 주소 (SSE) */
export function meetingEventsUrl(meetingId: number) {
  return `${BASE_URL}/api/v1/meetings/${meetingId}/events`
}

/** 서버가 보내는 SSE 이벤트 종류 */
export const MEETING_EVENTS = [
  'PARTICIPANT_JOINED',
  'PARTICIPANT_REMOVED',
  'ORIGIN_UPDATED',
  'MEETING_UPDATED',
  'CALCULATION_STARTED',
  'CALCULATION_PROGRESS',
  'CALCULATION_COMPLETED',
  'CALCULATION_FAILED',
  'MEETING_CONFIRMED',
  'CONFIRMATION_CANCELLED',
  'MEETING_DELETED',
] as const
