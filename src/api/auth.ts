import { apiFetch, BASE_URL } from './client'

export type LoginType = 'EMAIL' | 'KAKAO'

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  user_id: number
  nickname: string
  login_type: LoginType
  onboarding_required: boolean
}

export interface Agreements {
  terms: boolean
  privacy: boolean
  location: boolean
}

export interface SignupRequest {
  nickname: string
  email: string
  password: string
  password_confirm: string
  agreements: Agreements
}

export interface SignupResponse {
  user_id: number
  nickname: string
  email: string
  onboarding_required: boolean
}

export interface EmailAvailability {
  email: string
  available: boolean
}

export interface CurrentUser {
  user_id: number
  nickname: string
  email: string
  login_type: LoginType
}

export interface CurrentUserResponse {
  authenticated: boolean
  user: CurrentUser | null
}

/** 현재 로그인 사용자 조회 (GET /api/v1/auth/me) — 비로그인이면 authenticated: false */
export function getCurrentUser() {
  return apiFetch<CurrentUserResponse>('/api/v1/auth/me')
}

/** 로그아웃 (POST /api/v1/auth/logout) */
export function logout() {
  return apiFetch<void>('/api/v1/auth/logout', { method: 'POST' })
}

/** 이메일 로그인 (POST /api/v1/auth/login) */
export function login(body: LoginRequest) {
  return apiFetch<LoginResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** 이메일 회원가입 (POST /api/v1/auth/signup) */
export function signup(body: SignupRequest) {
  return apiFetch<SignupResponse>('/api/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** 이메일 중복 확인 (GET /api/v1/auth/email-availability) */
export function checkEmailAvailability(email: string) {
  const query = new URLSearchParams({ email })
  return apiFetch<EmailAvailability>(`/api/v1/auth/email-availability?${query}`)
}

/** 카카오 로그인 시작 주소: 백엔드가 카카오 인증 페이지로 Redirect 한다 */
export const KAKAO_LOGIN_URL = `${BASE_URL}/oauth2/authorization/kakao`
