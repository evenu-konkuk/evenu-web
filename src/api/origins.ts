import { apiFetch } from './client'

export type OriginLabel = 'HOME' | 'WORK' | 'SCHOOL'

export interface OriginRequest {
  label: OriginLabel
  place_name: string
  address: string
  lat: number
  lng: number
  is_default: boolean
}

export interface MemberOrigin extends OriginRequest {
  origin_id: number
}

export interface OriginList {
  origins: MemberOrigin[]
}

export interface OriginCreated {
  origin_id: number
}

/** 회원 출발지 목록 (GET /api/v1/members/me/origins) */
export function getMyOrigins() {
  return apiFetch<OriginList>('/api/v1/members/me/origins')
}

/** 회원 출발지 전체 수정 (PUT /api/v1/members/me/origins/{originId}) */
export function updateMyOrigin(originId: number, body: OriginRequest) {
  return apiFetch<void>(`/api/v1/members/me/origins/${originId}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  })
}

/** 회원 출발지 삭제 (DELETE /api/v1/members/me/origins/{originId}) — 기본을 지워도 다른 항목이 자동 지정되지 않음 */
export function deleteMyOrigin(originId: number) {
  return apiFetch<void>(`/api/v1/members/me/origins/${originId}`, { method: 'DELETE' })
}

/** 회원 출발지 등록 (POST /api/v1/members/me/origins) */
export function createMyOrigin(body: OriginRequest) {
  return apiFetch<OriginCreated>('/api/v1/members/me/origins', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}
