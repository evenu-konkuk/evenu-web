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

export interface KakaoSignupProfile {
  /** 카카오에서 받은 기본 닉네임 */
  nickname: string
  /** 가입 POST 때 보낼 CSRF 헤더 이름과 값 */
  csrf_header: string
  csrf_token: string
}

export interface KakaoSignupRequest {
  /** 생략하면 기본 닉네임 사용 */
  nickname?: string
  agreements: Agreements
}

/**
 * 카카오 최초 가입 준비 (GET /api/v1/auth/kakao/signup)
 * 카카오 인증을 마친 같은 브라우저 세션에서만 동작. 세션이 없으면 401 KAKAO_SIGNUP_SESSION_REQUIRED
 */
export function getKakaoSignupProfile() {
  return apiFetch<KakaoSignupProfile>('/api/v1/auth/kakao/signup')
}

/** 카카오 최초 가입 완료 (POST /api/v1/auth/kakao/signup) — 준비 단계에서 받은 CSRF 헤더 필요 */
export function completeKakaoSignup(body: KakaoSignupRequest, csrf: Pick<KakaoSignupProfile, 'csrf_header' | 'csrf_token'>) {
  return apiFetch<LoginResponse>('/api/v1/auth/kakao/signup', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { [csrf.csrf_header]: csrf.csrf_token },
  })
}

/** 카카오 로그인 시작 주소: 백엔드가 카카오 인증 페이지로 Redirect 한다 */
export const KAKAO_LOGIN_URL = `${BASE_URL}/oauth2/authorization/kakao`
