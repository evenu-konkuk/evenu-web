import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { getCurrentUser } from '@/api/auth'
import { ApiError } from '@/api/client'
import { getInvitation, joinAsGuest, joinAsMember, type InvitationDetail } from '@/api/invitations'
import Button from '@/components/Button'
import PageHeader from '@/components/PageHeader'
import { saveMeetingSession } from '@/features/room/meetingSession'
import InvitationCard from '../components/InvitationCard'
import InvitationParticipantList from '../components/InvitationParticipantList'

/** 참여할 수 없을 때 보여줄 이유 */
function closedReason(invitation: InvitationDetail) {
  if (invitation.status === 'CONFIRMED') return '이미 장소가 확정된 약속이라 새로 참여할 수 없어요.'
  if (invitation.status === 'PAST' || invitation.status === 'EXPIRED') return '이미 지난 약속이에요.'
  if (invitation.participant_count >= invitation.capacity) return '정원이 다 차서 참여할 수 없어요.'
  return '지금은 이 약속에 참여할 수 없어요.'
}

function joinErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 409) return error.message || '정원이 찼거나 같은 닉네임이 이미 있어요.'
    if (error.status === 410) return '기간이 지나 만료된 약속방이에요.'
    if (error.status === 422) return '닉네임은 2~10자로 입력해 주세요.'
    if (error.status === 404) return '유효하지 않은 초대 링크예요.'
  }
  return '참여하지 못했어요. 잠시 후 다시 시도해 주세요.'
}

export default function InvitePage() {
  const navigate = useNavigate()
  const inviteCode = useParams().inviteCode ?? ''
  const [invitation, setInvitation] = useState<InvitationDetail | null>(null)
  const [loadError, setLoadError] = useState('')
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [showNickname, setShowNickname] = useState(false)
  const [nickname, setNickname] = useState('')
  const [joining, setJoining] = useState(false)
  const [joinError, setJoinError] = useState('')

  useEffect(() => {
    getInvitation(inviteCode)
      .then(setInvitation)
      .catch((error) =>
        setLoadError(
          error instanceof ApiError && error.status === 404
            ? '유효하지 않은 초대 링크이거나 삭제된 약속방이에요.'
            : '초대 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
        ),
      )
    getCurrentUser()
      .then((res) => setIsLoggedIn(res.authenticated))
      .catch(() => setIsLoggedIn(false))
  }, [inviteCode])

  const goToRoom = (meetingId: number, participantId?: number) => {
    // 대기실에서 초대 링크를 보여주고 "나"를 찾을 수 있게 저장
    saveMeetingSession(meetingId, { inviteCode, ...(participantId ? { participantId } : {}) })
    navigate(`/meetings/${meetingId}`, { replace: true })
  }

  const join = async (asGuest: boolean) => {
    setJoining(true)
    setJoinError('')
    try {
      const res = asGuest ? await joinAsGuest(inviteCode, nickname.trim()) : await joinAsMember(inviteCode)
      goToRoom(res.meeting_id, res.participant_id)
    } catch (error) {
      setJoinError(joinErrorMessage(error))
    } finally {
      setJoining(false)
    }
  }

  if (!invitation) {
    return (
      <div className="flex flex-1 flex-col">
        <PageHeader title="초대" backTo="/home" />
        <p className="flex flex-1 items-center justify-center px-5 text-center text-[13px] text-foreground-500">
          {loadError || '초대 정보를 불러오는 중이에요…'}
        </p>
      </div>
    )
  }

  const nicknameValid = nickname.trim().length >= 2 && nickname.trim().length <= 10
  const canJoin = invitation.can_join && !invitation.already_joined

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="초대" backTo="/home" />

      <main className="flex-1 px-5 pb-4">
        <InvitationCard invitation={invitation} />

        <div className="mt-6 flex items-center justify-between rounded-lg bg-background-100 px-3 py-2.5">
          <span className="text-[11.5px] text-foreground-500">참여 인원</span>
          <span className="font-heading text-[13px] font-bold text-foreground-900">
            {invitation.participant_count} / {invitation.capacity}
          </span>
        </div>
        {invitation.participants.length > 0 && <InvitationParticipantList participants={invitation.participants} />}

        {canJoin && showNickname && !isLoggedIn && (
          <div className="mt-5 rounded-xl border border-background-200 bg-background-50 p-4">
            <label htmlFor="join-nickname" className="text-[12px] font-semibold text-foreground-700">
              약속방에서 보일 닉네임
            </label>
            <input
              id="join-nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={10}
              autoFocus
              placeholder="2~10자로 입력해 주세요"
              className="mt-1.5 h-11 w-full box-border rounded-md border border-background-300 bg-background-50 px-3 text-sm text-foreground-900 outline-none placeholder:text-foreground-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-200"
            />
            <Button
              size="md"
              className="mt-2.5 w-full"
              disabled={!nicknameValid || joining}
              onClick={() => join(true)}
            >
              {joining ? '참여하는 중…' : '참여하고 출발지 입력하기'}
            </Button>
          </div>
        )}

        {joinError && (
          <p role="alert" className="mt-3 text-center text-[11.5px] text-primary-600">
            {joinError}
          </p>
        )}

        <p className="mt-5 rounded-xl bg-secondary-50 px-4 py-3 text-[11.5px] leading-relaxed text-secondary-900">
          {canJoin
            ? '로그인 없이 닉네임만 입력하면 바로 참여할 수 있어요. 각자 출발지만 알려주면 돼요.'
            : invitation.already_joined
              ? '이미 참여한 약속이에요. 약속방에서 출발지를 확인해 주세요.'
              : closedReason(invitation)}
        </p>
        <p className="mt-3 text-center text-[11px] text-foreground-400">초대 코드 {inviteCode.toUpperCase()}</p>
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50/95 px-5 pb-5 pt-3 backdrop-blur">
        {invitation.already_joined ? (
          <Button size="lg" onClick={() => goToRoom(invitation.meeting_id)}>
            약속방으로 가기
          </Button>
        ) : !canJoin ? (
          <Button size="lg" disabled>
            참여할 수 없는 약속이에요
          </Button>
        ) : isLoggedIn ? (
          <Button size="lg" disabled={joining} onClick={() => join(false)}>
            {joining ? '참여하는 중…' : '참여하기'}
          </Button>
        ) : (
          <>
            <Button size="lg" onClick={() => setShowNickname(true)}>
              닉네임 입력하고 참여하기
            </Button>
            <button
              type="button"
              onClick={() => navigate('/login', { state: { redirectTo: `/r/${inviteCode}` } })}
              className="mt-2.5 w-full cursor-pointer text-center text-[12.5px] text-foreground-500 underline underline-offset-4"
            >
              로그인하고 참여하기
            </button>
          </>
        )}
      </div>
    </div>
  )
}
