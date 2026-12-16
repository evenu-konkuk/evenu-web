import { apiFetch } from './client'
import type { MeetingStatus, Purpose } from './meetings'

export interface InvitationParticipant {
  /** A, B, C … */
  label: string
  nickname: string
  /** COMPLETED | PENDING */
  origin_status: string
}

export interface InvitationDetail {
  meeting_id: number
  meeting_name: string
  host_nickname: string
  meeting_at: string
  purposes: Purpose[]
  participant_count: number
  capacity: number
  status: MeetingStatus
  /** 지금 로그인 세션 또는 비회원 쿠키로 이미 참여한 상태인지 */
  already_joined: boolean
  /** 지금 새로 참여할 수 있는지 (정원, 약속 상태 기준) */
  can_join: boolean
  /** 현재 참여자 목록 (만료된 약속이면 빈 배열) */
  participants: InvitationParticipant[]
}

export interface MemberJoinResponse {
  meeting_id: number
  participant_id: number
  nickname: string
  /** 회원 기본 출발지가 자동으로 적용됐는지 */
  default_origin_applied: boolean
}

export interface JoinedParticipant {
  meeting_id: number
  participant_id: number
  nickname: string
}

const path = (inviteCode: string) => `/api/v1/invitations/${encodeURIComponent(inviteCode)}`

/** 초대 정보 조회 (GET /api/v1/invitations/{inviteCode}) — 로그인 없이 가능 */
export function getInvitation(inviteCode: string) {
  return apiFetch<InvitationDetail>(path(inviteCode))
}

/** 로그인 회원 참여 (POST /api/v1/invitations/{inviteCode}/participants/user) */
export function joinAsMember(inviteCode: string) {
  return apiFetch<MemberJoinResponse>(`${path(inviteCode)}/participants/user`, { method: 'POST' })
}

/** 비회원 참여 (POST /api/v1/invitations/{inviteCode}/participants/guest) — 닉네임 2~10자 */
export function joinAsGuest(inviteCode: string, nickname: string) {
  return apiFetch<JoinedParticipant>(`${path(inviteCode)}/participants/guest`, {
    method: 'POST',
    body: JSON.stringify({ nickname }),
  })
}
