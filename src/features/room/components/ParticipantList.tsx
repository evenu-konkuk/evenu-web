import type { MeetingDetail, ParticipantView } from '@/api/meetings'

interface ParticipantListProps {
  meeting: MeetingDetail
  myParticipantId?: number
  /** 내 출발지 이름 (응답에 origin_place_name이 없을 때 대신 표시) */
  myOriginName?: string
  /** 방장일 때만 넘김: 넘기면 내보내기 버튼이 보임 */
  onRemove?: (participant: ParticipantView) => void
}

export default function ParticipantList({ meeting, myParticipantId, myOriginName, onRemove }: ParticipantListProps) {
  const { participants } = meeting

  return (
    <section className="mt-5">
      <div className="flex items-baseline justify-between">
        <h2 className="font-heading text-[14px] font-bold text-foreground-950">참여 현황</h2>
        <span className="text-[11.5px] text-foreground-500">
          출발지 {meeting.origin_completed_count} / {meeting.participant_count} 입력
        </span>
      </div>

      <ul className="mt-3 space-y-1.5">
        {participants.map((p) => {
          const entered = p.origin_status === 'COMPLETED'
          const isMe = p.participant_id === myParticipantId
          let originText = '출발지 입력중...'
          if (entered) originText = p.origin_place_name || (isMe && myOriginName) || '출발지 입력 완료'

          return (
            <li
              key={p.participant_id}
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
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[13px] font-medium text-foreground-900">{p.nickname}</span>
                  {p.is_host && (
                    <span className="shrink-0 rounded-full bg-primary-100 px-1.5 py-0.5 text-[10px] font-semibold text-primary-700">
                      방장
                    </span>
                  )}
                  {isMe && !p.is_host && (
                    <span className="shrink-0 rounded-full bg-background-100 px-1.5 py-0.5 text-[10px] font-semibold text-foreground-500">
                      나
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[11.5px] text-foreground-500">{originText}</p>
              </div>
              {entered ? (
                <i className="ri-checkbox-circle-fill shrink-0 text-accent-500" />
              ) : (
                <i className="ri-time-line shrink-0 text-foreground-300" />
              )}
              {onRemove && !p.is_host && (
                <button
                  type="button"
                  aria-label={`${p.nickname} 내보내기`}
                  onClick={() => onRemove(p)}
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-300 hover:bg-background-100 hover:text-primary-600"
                >
                  <i className="ri-user-unfollow-line text-sm" />
                </button>
              )}
            </li>
          )
        })}

        {meeting.participant_count < meeting.capacity && (
          <li className="flex items-center gap-3 rounded-lg border border-dashed border-background-300 px-3 py-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-background-100 text-foreground-300">
              <i className="ri-user-add-line" />
            </span>
            <span className="text-[12.5px] text-foreground-400">초대 대기 중</span>
          </li>
        )}
      </ul>
    </section>
  )
}
