import { useState } from 'react'
import { useKakaoShare } from '@/features/share/useKakaoShare'
import { formatMeetingTime } from '../formatMeetingAt'

interface InviteBoxProps {
  inviteUrl: string
  meetingName: string
  meetingAt: string
  onMessage: (message: string) => void
}

export default function InviteBox({ inviteUrl, meetingName, meetingAt, onMessage }: InviteBoxProps) {
  const [copied, setCopied] = useState(false)
  const shareToKakao = useKakaoShare()

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      onMessage('초대 링크를 복사했어요.')
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      onMessage('복사하지 못했어요. 링크를 길게 눌러 직접 복사해 주세요.')
    }
  }

  const share = async () => {
    const shared = await shareToKakao({
      title: `${meetingName}에 초대합니다`,
      description: `약속 ${formatMeetingTime(meetingAt)}\n출발지만 입력하면 모두에게 공평한 장소를 찾아드려요.`,
      url: inviteUrl,
      buttonTitle: '약속 참여하기',
    })
    if (!shared) await copy()
  }

  return (
    <div className="mt-4 rounded-xl bg-background-100 p-4">
      <p className="text-[11px] font-semibold text-foreground-500">친구 초대</p>
      <div className="mt-2 flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate rounded-md border border-background-300 bg-background-50 px-3 py-2 font-heading text-[11.5px] text-foreground-600">
          {inviteUrl}
        </span>
        <button
          type="button"
          onClick={copy}
          className="flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-md bg-foreground-950 px-3 text-[11.5px] font-medium text-background-50 hover:opacity-90"
        >
          <i className={copied ? 'ri-check-line' : 'ri-file-copy-line'} />
          {copied ? '완료' : '복사'}
        </button>
      </div>
      <button
        type="button"
        onClick={share}
        className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#FEE500] py-2.5 text-[12px] font-semibold text-[#191600] hover:brightness-95"
      >
        <i className="ri-kakao-talk-fill text-base" />
        카카오톡으로 초대하기
      </button>
    </div>
  )
}
