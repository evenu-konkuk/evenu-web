import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { KAKAO_LOGIN_URL, login } from '@/api/auth'
import { ApiError } from '@/api/client'
import Button from '@/components/Button'
import Logo from '@/components/Logo'
import PageHeader from '@/components/PageHeader'
import TextField from '@/components/TextField'

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401 || error.code === 'INVALID_CREDENTIALS') {
      return '이메일 또는 비밀번호가 올바르지 않아요.'
    }
    if (error.status === 429 || error.code === 'ACCOUNT_LOCKED') {
      return '로그인 시도가 많아 잠시 잠겼어요. 10분 뒤에 다시 시도해 주세요.'
    }
  }
  return '로그인에 실패했어요. 잠시 후 다시 시도해 주세요.'
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state as { signedUpEmail?: string; redirectTo?: string } | null
  // 회원가입 직후 넘어온 경우 가입한 이메일
  const signedUpEmail = state?.signedUpEmail
  // 초대 화면 등에서 넘어온 경우 로그인 후 돌아갈 곳 (앱 내부 경로만 허용)
  const redirectTo =
    state?.redirectTo?.startsWith('/') && !state.redirectTo.startsWith('//') ? state.redirectTo : undefined
  const [email, setEmail] = useState(signedUpEmail ?? '')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState(signedUpEmail ? '회원가입이 완료됐어요. 로그인해 주세요.' : '')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!email.trim() || !password.trim()) {
      setMessage('이메일과 비밀번호를 입력해 주세요.')
      return
    }

    setSubmitting(true)
    setMessage('')
    try {
      const res = await login({ email: email.trim(), password })
      navigate(redirectTo ?? (res.onboarding_required ? '/onboarding' : '/home'), { replace: true })
    } catch (error) {
      setMessage(getErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader backTo="/home" />

      <main className="flex-1 px-5 pb-4">
        <Logo size="text-xl" />
        <h1 className="mt-8 font-heading text-[26px] font-extrabold leading-[1.3] tracking-tight text-foreground-950">
          다시 만나서
          <br />
          반가워요.
        </h1>
        <p className="mt-2 text-[13px] text-foreground-500">약속을 만들려면 로그인이 필요해요.</p>

        <form id="login-form" onSubmit={handleSubmit} noValidate className="mt-7">
          <TextField
            id="login-email"
            label="이메일"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="evenu@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <div className="mt-4">
            <TextField
              id="login-password"
              label="비밀번호"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="영문과 숫자 포함 8자 이상"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {/* TODO: 비밀번호 재설정 화면이 정해지면 연결 (POST /api/v1/auth/password-reset/request) */}
          <button
            type="button"
            className="mt-3 cursor-pointer text-[12px] text-foreground-500 underline decoration-background-300 underline-offset-4"
          >
            비밀번호를 잊으셨나요?
          </button>
          {message && (
            <p role="alert" className="mt-3 rounded-md bg-accent-100 px-3 py-2 text-[11.5px] text-accent-900">
              {message}
            </p>
          )}
        </form>

        <div className="mt-7">
          <Button variant="kakao" size="lg" onClick={() => window.location.assign(KAKAO_LOGIN_URL)}>
            <i className="ri-kakao-talk-fill text-lg" />
            카카오로 시작하기
          </Button>
          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-background-200" />
            <span className="text-[11px] text-foreground-400">또는</span>
            <span className="h-px flex-1 bg-background-200" />
          </div>
          <Button type="submit" form="login-form" size="lg" disabled={submitting}>
            {submitting ? '로그인 중…' : '이메일로 로그인'}
          </Button>
        </div>
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50/95 px-5 pb-5 pt-3 backdrop-blur">
        <p className="text-center text-[12.5px] text-foreground-500">
          아직 계정이 없나요?{' '}
          <Link to="/signup" className="font-semibold text-primary-600 underline underline-offset-4">
            회원가입
          </Link>
        </p>
      </div>
    </div>
  )
}
