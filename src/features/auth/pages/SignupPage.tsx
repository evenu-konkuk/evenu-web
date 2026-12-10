import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { checkEmailAvailability, signup, type Agreements } from '@/api/auth'
import { ApiError } from '@/api/client'
import Button from '@/components/Button'
import PageHeader from '@/components/PageHeader'
import TextField from '@/components/TextField'
import AgreementsBox from '../components/AgreementsBox'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// 비밀번호: 최소 8자, 영문 + 숫자 포함
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/

/** 이메일 중복 확인 상태: 확인 전 / 확인 중 / 사용 가능 / 이미 사용 중 / 확인 실패 */
type EmailCheck = 'idle' | 'checking' | 'available' | 'taken' | 'error'

function getSignupErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409 || error.code === 'EMAIL_ALREADY_EXISTS') return '이미 가입된 이메일이에요.'
    if (error.status === 400 || error.status === 422) return error.message || '입력한 내용을 다시 확인해 주세요.'
  }
  return '회원가입에 실패했어요. 잠시 후 다시 시도해 주세요.'
}

export default function SignupPage() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [emailCheck, setEmailCheck] = useState<EmailCheck>('idle')
  const [agreements, setAgreements] = useState<Agreements>({ terms: false, privacy: false, location: false })
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const nicknameLength = nickname.trim().length
  const isNicknameValid = nicknameLength >= 2 && nicknameLength <= 10
  const isEmailValid = EMAIL_PATTERN.test(email.trim())
  const isPasswordValid = PASSWORD_PATTERN.test(password)
  const isPasswordMatch = passwordConfirm.length > 0 && password === passwordConfirm
  const canSubmit =
    isNicknameValid &&
    emailCheck === 'available' &&
    isPasswordValid &&
    isPasswordMatch &&
    agreements.terms &&
    agreements.privacy &&
    !submitting

  const handleCheckEmail = async () => {
    const target = email.trim()
    setEmailCheck('checking')
    try {
      const res = await checkEmailAvailability(target)
      setEmailCheck(res.available ? 'available' : 'taken')
    } catch {
      setEmailCheck('error')
    }
  }

  const handleSubmit = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    setErrorMessage('')
    try {
      await signup({
        nickname: nickname.trim(),
        email: email.trim(),
        password,
        password_confirm: passwordConfirm,
        agreements,
      })
      // 가입 후에는 로그인 화면으로 이동 (가입한 이메일을 미리 채워줌)
      navigate('/login', { replace: true, state: { signedUpEmail: email.trim() } })
    } catch (error) {
      if (error instanceof ApiError && (error.status === 409 || error.code === 'EMAIL_ALREADY_EXISTS')) {
        setEmailCheck('taken')
      }
      setErrorMessage(getSignupErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="회원가입" backTo="/login" />

      <main className="flex-1 px-5 pb-4">
        <div className="flex items-center gap-2 text-[11px] font-semibold text-foreground-400">
          <span className="rounded-full bg-primary-100 px-2 py-0.5 text-primary-700">1 / 2</span>
          약관 동의 · 정보 입력
        </div>
        <h1 className="mt-3 font-heading text-[24px] font-extrabold leading-[1.32] tracking-tight text-foreground-950">
          약속을 만들려면
          <br />
          계정이 필요해요.
        </h1>

        <div className="mt-6 space-y-4">
          <TextField
            id="signup-nickname"
            label="닉네임"
            name="nickname"
            maxLength={10}
            placeholder="약속방에 보일 이름 (2~10자)"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            hint="약속방에서 다른 참여자에게 보이는 이름이에요."
          />

          <TextField
            id="signup-email"
            label="이메일"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="evenu@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setEmailCheck('idle')
            }}
            right={
              <Button
                variant="outline"
                size="md"
                disabled={!isEmailValid || emailCheck === 'checking' || emailCheck === 'available'}
                onClick={handleCheckEmail}
                className="shrink-0 px-3"
              >
                {emailCheck === 'available' ? '확인 완료' : emailCheck === 'checking' ? '확인 중…' : '중복 확인'}
              </Button>
            }
          />
          {emailCheck === 'available' && (
            <p className="-mt-2 text-[11.5px] font-medium text-accent-700">사용할 수 있는 이메일이에요.</p>
          )}
          {emailCheck === 'taken' && (
            <p className="-mt-2 text-[11.5px] text-primary-600">이미 가입된 이메일이에요.</p>
          )}
          {emailCheck === 'error' && (
            <p className="-mt-2 text-[11.5px] text-primary-600">중복 확인에 실패했어요. 다시 시도해 주세요.</p>
          )}

          <TextField
            id="signup-password"
            label="비밀번호"
            type="password"
            name="password"
            autoComplete="new-password"
            placeholder="영문과 숫자 포함 8자 이상"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {password.length > 0 && !isPasswordValid && (
            <p className="-mt-2 text-[11.5px] text-primary-600">영문과 숫자를 포함해 8자 이상 입력해 주세요.</p>
          )}

          <TextField
            id="signup-password-confirm"
            label="비밀번호 확인"
            type="password"
            name="password_confirm"
            autoComplete="new-password"
            placeholder="한 번 더 입력해 주세요"
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
          />
          {passwordConfirm.length > 0 && !isPasswordMatch && (
            <p className="-mt-2 text-[11.5px] text-primary-600">비밀번호가 서로 달라요.</p>
          )}
        </div>

        <AgreementsBox value={agreements} onChange={setAgreements} />

        <p className="mt-4 text-center text-[12px] text-foreground-500">
          이미 계정이 있나요?{' '}
          <Link to="/login" className="font-semibold text-primary-600 underline underline-offset-4">
            로그인
          </Link>
        </p>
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
            {canSubmit ? '모두 입력됐어요. 이제 시작해 볼까요?' : '필수 항목과 이메일 중복 확인을 완료해 주세요.'}
          </p>
        )}
      </div>
    </div>
  )
}
