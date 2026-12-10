export const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

export class ApiError extends Error {
  status: number
  /** 백엔드 공통 오류 응답의 error_code (예: INVALID_CREDENTIALS) */
  code?: string

  constructor(status: number, message: string, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    // 세션 쿠키(SESSION) 기반 인증이라 쿠키를 함께 보냄
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })

  if (!res.ok) {
    const text = await res.text()
    let code: string | undefined
    let message = text
    try {
      const body = JSON.parse(text) as { error_code?: string; message?: string }
      code = body.error_code
      message = body.message ?? text
    } catch {
      // JSON이 아닌 오류 응답은 원문 그대로 사용
    }
    throw new ApiError(res.status, message, code)
  }

  return res.status === 204 ? (undefined as T) : res.json()
}
