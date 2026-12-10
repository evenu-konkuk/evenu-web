import { useState } from 'react'
import { ApiError } from '@/api/client'
import { changePassword, updateNickname, type Profile } from '@/api/members'
import BottomSheet from '@/components/BottomSheet'
import Button from '@/components/Button'
import TextField from '@/components/TextField'

const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/

interface ProfileEditSheetProps {
  profile: Profile
  onClose: () => void
  onNicknameChanged: (nickname: string) => void
  /** 비밀번호를 바꾸면 모든 세션이 끊겨서 다시 로그인해야 함 */
  onPasswordChanged: () => void
}

export default function ProfileEditSheet({ profile, onClose, onNicknameChanged, onPasswordChanged }: ProfileEditSheetProps) {
  const [nickname, setNickname] = useState(profile.nickname)
  const [nicknameError, setNicknameError] = useState('')
  const [savingNickname, setSavingNickname] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)

  const trimmed = nickname.trim()
  const nicknameValid = trimmed.length >= 2 && trimmed.length <= 10 && trimmed !== profile.nickname
  const passwordValid =
    currentPassword.length > 0 && PASSWORD_PATTERN.test(newPassword) && newPassword === newPasswordConfirm

  const saveNickname = async () => {
    setSavingNickname(true)
    setNicknameError('')
    try {
      const res = await updateNickname(trimmed)
      onNicknameChanged(res.nickname)
    } catch {
      setNicknameError('닉네임을 바꾸지 못했어요. 2~10자로 입력해 주세요.')
    } finally {
      setSavingNickname(false)
    }
  }

  const savePassword = async () => {
    setSavingPassword(true)
    setPasswordError('')
    try {
      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
        new_password_confirm: newPasswordConfirm,
      })
      onPasswordChanged()
    } catch (error) {
      setPasswordError(
        error instanceof ApiError && (error.status === 400 || error.status === 401 || error.status === 422)
          ? '현재 비밀번호를 다시 확인해 주세요.'
          : '비밀번호를 바꾸지 못했어요. 잠시 후 다시 시도해 주세요.',
      )
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <BottomSheet id="profile-edit" title="내 정보 수정" onClose={onClose}>
      <div className="mt-4">
        <TextField
          id="edit-nickname"
          label="닉네임"
          maxLength={10}
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          hint="이미 참여한 약속방에는 참여할 때의 닉네임이 그대로 보여요."
          right={
            <Button
              variant="outline"
              size="md"
              className="shrink-0 px-3"
              disabled={!nicknameValid || savingNickname}
              onClick={saveNickname}
            >
              {savingNickname ? '저장 중…' : '저장'}
            </Button>
          }
        />
        {nicknameError && <p className="mt-1.5 text-[11.5px] text-primary-600">{nicknameError}</p>}
      </div>

      {profile.login_type === 'EMAIL' && (
        <div className="mt-6 border-t border-background-200 pt-5">
          <p className="text-[13px] font-bold text-foreground-950">비밀번호 변경</p>
          <div className="mt-3 space-y-3">
            <TextField
              id="current-password"
              label="현재 비밀번호"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <TextField
              id="new-password"
              label="새 비밀번호"
              type="password"
              autoComplete="new-password"
              placeholder="영문과 숫자 포함 8자 이상"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <TextField
              id="new-password-confirm"
              label="새 비밀번호 확인"
              type="password"
              autoComplete="new-password"
              value={newPasswordConfirm}
              onChange={(e) => setNewPasswordConfirm(e.target.value)}
            />
          </div>
          {newPasswordConfirm.length > 0 && newPassword !== newPasswordConfirm && (
            <p className="mt-1.5 text-[11.5px] text-primary-600">새 비밀번호가 서로 달라요.</p>
          )}
          {passwordError && <p className="mt-1.5 text-[11.5px] text-primary-600">{passwordError}</p>}
          <Button size="lg" className="mt-4" disabled={!passwordValid || savingPassword} onClick={savePassword}>
            {savingPassword ? '변경하는 중…' : '비밀번호 변경하기'}
          </Button>
          <p className="mt-2 text-center text-[11.5px] text-foreground-400">
            비밀번호를 바꾸면 모든 기기에서 로그아웃돼요.
          </p>
        </div>
      )}
    </BottomSheet>
  )
}
