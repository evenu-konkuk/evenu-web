import type { InvitationDetail } from '@/api/invitations'
import { PURPOSE_LABELS } from '@/api/meetings'
import { formatMeetingAt } from '@/features/room/formatMeetingAt'

interface InvitationCardProps {
  invitation: InvitationDetail
}

export default function InvitationCard({ invitation }: InvitationCardProps) {
  const tags = [...invitation.purposes.map((p) => PURPOSE_LABELS[p]), `${invitation.capacity}명`]

  return (
    <div className="mt-1 rounded-2xl bg-accent-100 px-5 py-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-background-50 font-heading text-[15px] font-bold text-accent-800">
          {invitation.host_nickname.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <p className="text-[11.5px] text-accent-800">{invitation.host_nickname}님이 초대했어요</p>
          <h1 className="mt-0.5 truncate font-heading text-[19px] font-extrabold leading-tight tracking-tight text-accent-950">
            {invitation.meeting_name}
          </h1>
        </div>
      </div>
      <div className="mt-4 space-y-1.5 border-t border-accent-300 pt-3.5">
        <div className="flex items-center gap-2 text-[12.5px] text-accent-900">
          <i className="ri-calendar-line text-sm" />
          {formatMeetingAt(invitation.meeting_at)}
        </div>
        <div className="flex items-start gap-2 text-[12.5px] text-accent-900">
          <i className="ri-restaurant-line mt-0.5 text-sm" />
          <span className="flex flex-wrap gap-1">
            {tags.map((tag) => (
              <span key={tag} className="rounded-full bg-background-50 px-2 py-0.5 text-[11px] font-medium">
                {tag}
              </span>
            ))}
          </span>
        </div>
      </div>
    </div>
  )
}
