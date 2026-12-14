import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import {
  completeKakaoSignup,
  getKakaoSignupProfile,
  KAKAO_LOGIN_URL,
  type Agreements,
  type KakaoSignupProfile,
} from '@/api/auth'
import { ApiError } from '@/api/client'
import Button from '@/components/Button'
import PageHeader from '@/components/PageHeader'
import TextField from '@/components/TextField'
import AgreementsBox from '../components/AgreementsBox'

/** 카카오 인증 세션이 없거나 만료됨 → 카카오 로그인부터 다시 */
function isSessionMissing(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.code === 'KAKAO_SIGNUP_SESSION_REQUIRED')
}

function getSubmitErrorMessage(error: unknown) {
  if (error instanceof ApiError && (error.status === 400 || error.status === 422)) {
    return error.message || '입력한 내용을 다시 확인해 주세요.'
  }
  return '가입하지 못했어요. 잠시 후 다시 시도해 주세요.'
}

export default function KakaoSignupPage() {
  const navigate = useNavigate()
  const [profile, setProfile] = useState<KakaoSignupProfile | null>(null)
  const [loadFailed, setLoadFailed] = useState<'session' | 'error' | null>(null)
  const [nickname, setNickname] = useState('')
  const [agreements, setAgreements] = useState<Agreements>({ terms: false, privacy: false, location: false })
  const [submitting, setSubmitting] = useState(false)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let ignore = false
    getKakaoSignupProfile()
      .then((res) => {
        if (ignore) return
        setProfile(res)
        setNickname(res.nickname ?? '')
      })
      .catch((error) => !ignore && setLoadFailed(isSessionMissing(error) ? 'session' : 'error'))
    return () => {
      ignore = true
    }
  }, [])

  const nicknameLength = nickname.trim().length
  const isNicknameValid = nicknameLength >= 2 && nicknameLength <= 10
  const canSubmit = !!profile && isNicknameValid && agreements.terms && agreements.privacy && !submitting

  const handleSubmit = async () => {
    if (!profile || !canSubmit) return
    setSubmitting(true)
    setErrorMessage('')
    try {
      const res = await completeKakaoSignup({ nickname: nickname.trim(), agreements }, profile)
      navigate(res.onboarding_required ? '/onboarding' : '/home', { replace: true })
    } catch (error) {
      if (isSessionMissing(error)) setSessionExpired(true)
      else setErrorMessage(getSubmitErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  const restartKakao = () => window.location.assign(KAKAO_LOGIN_URL)

  if (!profile || sessionExpired) {
    const message =
      sessionExpired || loadFailed === 'session'
        ? '카카오 인증이 만료됐어요.\n카카오 로그인을 다시 시작해 주세요.'
        : loadFailed === 'error'
          ? '가입 정보를 불러오지 못했어요.\n잠시 후 다시 시도해 주세요.'
          : '가입 정보를 불러오는 중이에요…'

    return (
      <div className="flex flex-1 flex-col">
        <PageHeader title="카카오로 가입" backTo="/login" />
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <p className="whitespace-pre-line text-[13px] leading-relaxed text-foreground-600">{message}</p>
          {(loadFailed || sessionExpired) && (
            <div className="mt-6 w-full max-w-[280px]">
              <Button variant="kakao" size="lg" onClick={restartKakao}>
                <i className="ri-kakao-talk-fill text-lg" />
                카카오로 다시 시작하기
              </Button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="카카오로 가입" backTo="/login" />

      <main className="flex-1 px-5 pb-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground-400">
          <span className="rounded-full bg-[#FEE500] px-2 py-0.5 text-[#191600]">카카오</span>
          약관 동의 · 닉네임 확인
        </div>
        <h1 className="mt-3 font-heading text-[24px] font-extrabold leading-[1.32] tracking-tight text-foreground-950">
          거의 다 됐어요.
          <br />
          약관에 동의해 주세요.
        </h1>

        <div className="mt-6">
          <TextField
            id="kakao-signup-nickname"
            label="닉네임"
            name="nickname"
            maxLength={10}
            placeholder="약속방에 보일 이름 (2~10자)"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            hint="카카오 닉네임을 가져왔어요. 약속방에서 다른 참여자에게 보이는 이름이에요."
          />
          {nickname.length > 0 && !isNicknameValid && (
            <p className="mt-2 text-[11.5px] text-primary-600">닉네임은 2~10자로 입력해 주세요.</p>
          )}
        </div>

        <AgreementsBox value={agreements} onChange={setAgreements} />
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50/95 px-5 pb-5 pt-3 backdrop-blur">
        <Button size="lg" disabled={!canSubmit} onClick={handleSubmit}>
          {submitting ? '가입하는 중…' : '가입하고 시작하기'}
        </Button>
        {errorMessage ? (
          <p role="alert" className="mt-2 text-center text-[11.5px] text-primary-600">
            {errorMessage}
          </p>
        ) : (
          <p className="mt-2 text-center text-[11.5px] text-foreground-400">
            {canSubmit ? '모두 입력됐어요. 이제 시작해 볼까요?' : '닉네임과 필수 약관 동의를 확인해 주세요.'}
          </p>
        )}
      </div>
    </div>
  )
}
