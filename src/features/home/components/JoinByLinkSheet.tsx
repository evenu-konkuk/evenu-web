import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import { getInvitation } from '@/api/invitations'
import BottomSheet from '@/components/BottomSheet'
import Button from '@/components/Button'

/**
 * 붙여넣은 값에서 초대 코드를 꺼냄
 * - "https://.../r/7KD2Q", "/r/7KD2Q", "카톡 메시지 … https://.../r/7KD2Q …" → "7KD2Q"
 * - "7KD2Q" 처럼 코드만 넣어도 됨
 */
function extractInviteCode(value: string) {
  const text = value.trim()
  const fromLink = text.match(/\/r\/([A-Za-z0-9]+)/)
  if (fromLink) return fromLink[1]
  return /^[A-Za-z0-9]{4,20}$/.test(text) ? text : null
}

interface JoinByLinkSheetProps {
  onClose: () => void
}

export default function JoinByLinkSheet({ onClose }: JoinByLinkSheetProps) {
  const navigate = useNavigate()
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText()
      setValue(text)
      setError('')
    } catch {
      setError('붙여넣기 권한이 없어요. 입력칸을 길게 눌러 직접 붙여넣어 주세요.')
    }
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const code = extractInviteCode(value)
    if (!code) {
      setError('초대 링크나 초대 코드를 다시 확인해 주세요.')
      return
    }

    // 초대 화면으로 넘어가기 전에 유효한 코드인지 먼저 확인
    setChecking(true)
    setError('')
    try {
      await getInvitation(code)
      navigate(`/r/${code}`)
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 404
          ? '유효하지 않은 초대 링크이거나 삭제된 약속방이에요.'
          : '초대 정보를 확인하지 못했어요. 잠시 후 다시 시도해 주세요.',
      )
    } finally {
      setChecking(false)
    }
  }

  return (
    <BottomSheet
      id="join-by-link"
      title="초대 링크로 참여하기"
      description="친구에게 받은 초대 링크나 초대 코드를 붙여넣어 주세요."
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="mt-4">
        <label htmlFor="invite-link" className="text-[12px] font-semibold text-foreground-700">
          초대 링크 · 코드
        </label>
        <div className="mt-1.5 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <i className="ri-link pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base text-foreground-400" />
            <input
              id="invite-link"
              value={value}
              onChange={(e) => {
                setValue(e.target.value)
                setError('')
              }}
              autoFocus
              autoComplete="off"
              placeholder="https://…/r/7KD2Q 또는 7KD2Q"
              className="h-11 w-full box-border rounded-md border border-background-300 bg-background-50 pl-9 pr-3 text-sm text-foreground-900 outline-none placeholder:text-foreground-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-200"
            />
          </div>
          <Button variant="outline" size="md" className="shrink-0 px-3" onClick={paste}>
            <i className="ri-clipboard-line" />
            붙여넣기
          </Button>
        </div>

        {error ? (
          <p role="alert" className="mt-2 text-[11.5px] text-primary-600">
            {error}
          </p>
        ) : (
          <p className="mt-2 text-[11.5px] text-foreground-400">카카오톡 메시지를 통째로 붙여넣어도 링크만 찾아서 열어요.</p>
        )}

        <div className="mt-4 rounded-xl bg-secondary-50 px-4 py-3 text-[11.5px] leading-relaxed text-secondary-900">
          초대 참여는 로그인 없이도 할 수 있어요. 닉네임과 출발지만 알려주면 돼요.
        </div>

        <Button type="submit" size="lg" className="mt-4" disabled={!value.trim() || checking}>
          {checking ? '확인하는 중…' : '초대 확인하기'}
        </Button>
      </form>
    </BottomSheet>
  )
}
