import { useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router'

export const KAKAO_SIGNUP_PATH = '/signup/kakao'

/**
 * 카카오 인증을 마친 신규 회원은 백엔드가 `?kakao_signup=required` 를 붙여 프론트로 보냄.
 * 어느 경로로 돌아오든 약관 동의·가입 화면으로 보냄
 */
export function useKakaoSignupRedirect() {
  const { pathname, search } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    if (pathname === KAKAO_SIGNUP_PATH) return
    if (new URLSearchParams(search).get('kakao_signup') === 'required') {
      navigate(KAKAO_SIGNUP_PATH, { replace: true })
    }
  }, [pathname, search, navigate])
}
