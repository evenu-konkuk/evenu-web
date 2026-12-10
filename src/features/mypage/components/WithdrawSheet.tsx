import { useState } from 'react'
import { ApiError } from '@/api/client'
import { withdraw, type Profile } from '@/api/members'
import BottomSheet from '@/components/BottomSheet'
import Button from '@/components/Button'
import TextField from '@/components/TextField'

interface WithdrawSheetProps {
  profile: Profile
  onClose: () => void
  onWithdrawn: () => void
}

export default function WithdrawSheet({ profile, onClose, onWithdrawn }: WithdrawSheetProps) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const isEmail = profile.login_type === 'EMAIL'

  const submit = async () => {
    setSubmitting(true)
    setError('')
    try {
      await withdraw(password)
      onWithdrawn()
    } catch (err) {
      setError(
        err instanceof ApiError && (err.status === 400 || err.status === 401 || err.status === 422)
          ? '비밀번호를 다시 확인해 주세요.'
          : '탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <BottomSheet id="withdraw" title="회원 탈퇴" onClose={onClose}>
      <ul className="mt-3 space-y-1.5 rounded-xl bg-secondary-50 px-4 py-3 text-[11.5px] leading-relaxed text-secondary-900">
        <li>· 내가 방장인 진행 중 약속방은 함께 삭제돼요.</li>
        <li>· 참여한 약속방에는 ‘탈퇴한 사용자’로 표시돼요.</li>
        <li>· 저장한 기본 출발지는 바로 지워지고 되돌릴 수 없어요.</li>
      </ul>

      {isEmail ? (
        <>
          <div className="mt-4">
            <TextField
              id="withdraw-password"
              label="현재 비밀번호"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && <p className="mt-1.5 text-[11.5px] text-primary-600">{error}</p>}
          <Button variant="dark" size="lg" className="mt-4" disabled={!password || submitting} onClick={submit}>
            {submitting ? '탈퇴하는 중…' : '탈퇴하기'}
          </Button>
        </>
      ) : (
        // 스웨거: "카카오 재인증은 후속 기능입니다."
        <p className="mt-4 text-center text-[12px] text-foreground-500">
          카카오 로그인 회원 탈퇴는 아직 준비 중이에요.
        </p>
      )}
    </BottomSheet>
  )
}
