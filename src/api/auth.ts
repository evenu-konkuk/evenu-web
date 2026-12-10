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

/** 이메일 로그인 (POST /api/v1/auth/login) */
export function login(body: LoginRequest) {
  return apiFetch<LoginResponse>('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

/** 카카오 로그인 시작 주소: 백엔드가 카카오 인증 페이지로 Redirect 한다 */
export const KAKAO_LOGIN_URL = `${BASE_URL}/oauth2/authorization/kakao`
