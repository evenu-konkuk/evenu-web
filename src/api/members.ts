import { apiFetch } from './client'
import type { LoginType } from './auth'
import type { MeetingStatus } from './meetings'

export interface Profile {
  member_id: number
  nickname: string
  email: string
  login_type: LoginType
}

export interface MeetingItem {
  /** 만료된 약속은 생략됨 */
  meeting_id?: number
  name: string
  meeting_at: string
  /** 만료된 약속은 생략됨 */
  participant_count?: number
  status: MeetingStatus
  confirmed_place_name?: string | null
}

export type MeetingListType = 'UPCOMING' | 'PAST'

/** 내 정보 조회 (GET /api/v1/members/me) */
export function getMyProfile() {
  return apiFetch<Profile>('/api/v1/members/me')
}

/** 닉네임 수정 (PATCH /api/v1/members/me) — 2~10자, 기존 약속방에는 참여 당시 닉네임이 유지됨 */
export function updateNickname(nickname: string) {
  return apiFetch<{ member_id: number; nickname: string }>('/api/v1/members/me', {
    method: 'PATCH',
    body: JSON.stringify({ nickname }),
  })
}

/** 비밀번호 변경 (PATCH /api/v1/members/me/password) — 이메일 회원만, 성공 시 모든 로그인 세션이 끊김 */
export function changePassword(body: { current_password: string; new_password: string; new_password_confirm: string }) {
  return apiFetch<void>('/api/v1/members/me/password', {
    method: 'PATCH',
    body: JSON.stringify(body),
  })
}

/** 회원 탈퇴 (DELETE /api/v1/members/me) — 이메일 회원은 현재 비밀번호 필요 */
export function withdraw(currentPassword: string) {
  return apiFetch<void>('/api/v1/members/me', {
    method: 'DELETE',
    body: JSON.stringify({ current_password: currentPassword }),
  })
}

/** 내 약속 목록 (GET /api/v1/members/me/meetings?type=UPCOMING|PAST) */
export function getMyMeetings(type: MeetingListType) {
  return apiFetch<{ meetings: MeetingItem[] }>(`/api/v1/members/me/meetings?type=${type}`)
}
