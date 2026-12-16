import type { InvitationParticipant } from '@/api/invitations'

interface InvitationParticipantListProps {
  participants: InvitationParticipant[]
}

/** 초대 화면의 참여자 목록 (참여 전에도 보이는 화면이라 출발지는 입력 여부만 표시) */
export default function InvitationParticipantList({ participants }: InvitationParticipantListProps) {
  return (
    <ul aria-label="참여자 목록" className="mt-2 space-y-1.5">
      {participants.map((p) => {
        const entered = p.origin_status === 'COMPLETED'

        return (
          <li
            key={p.label}
            className="flex items-center gap-3 rounded-lg border border-background-200 bg-background-50 px-3 py-2.5"
          >
            <span
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-heading text-[11.5px] font-bold ${
                entered ? 'bg-accent-100 text-accent-900' : 'bg-background-100 text-foreground-400'
              }`}
            >
              {p.label}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-foreground-900">{p.nickname}</p>
              <p className="mt-0.5 text-[11.5px] text-foreground-500">
                {entered ? '출발지 입력 완료' : '출발지 입력중...'}
              </p>
            </div>
            <i
              className={`shrink-0 ${entered ? 'ri-checkbox-circle-fill text-accent-500' : 'ri-time-line text-foreground-300'}`}
            />
          </li>
        )
      })}
    </ul>
  )
}
