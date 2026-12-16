import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { getCurrentUser } from '@/api/auth'
import { ApiError } from '@/api/client'
import {
  getMeeting,
  MEETING_EVENTS,
  meetingEventsUrl,
  PURPOSE_LABELS,
  type MeetingDetail,
} from '@/api/meetings'
import { cancelConfirmation, getRecommendations, type Recommendation } from '@/api/recommendations'
import Button from '@/components/Button'
import ConfirmDialog from '@/components/ConfirmDialog'
import PageHeader from '@/components/PageHeader'
import { findMe } from '@/features/room/findMe'
import { formatMeetingTime } from '@/features/room/formatMeetingAt'
import { getMeetingSession } from '@/features/room/meetingSession'
import { useKakaoShare } from '@/features/share/useKakaoShare'

const round = (value: number) => Math.round(value * 10) / 10

export default function ConfirmedPage() {
  const { meetingId: meetingIdParam } = useParams()
  const meetingId = Number(meetingIdParam)
  const navigate = useNavigate()

  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [candidate, setCandidate] = useState<Recommendation | null>(null)
  const [loadError, setLoadError] = useState('')
  const [myNickname, setMyNickname] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [cancelling, setCancelling] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const shareToKakao = useKakaoShare()

  const load = useCallback(
    () =>
      getMeeting(meetingId)
        .then((detail) => {
          // 확정이 취소됐거나 아직 확정 전이면 알맞은 화면으로
          if (detail.status === 'RESULT') return navigate(`/meetings/${meetingId}/result`, { replace: true })
          if (detail.status === 'WAITING' || detail.status === 'CALCULATING')
            return navigate(`/meetings/${meetingId}`, { replace: true })
          setMeeting(detail)
          const confirmedId = detail.confirmed_candidate?.candidate_id
          // 참여자별 예상 이동시간은 추천 결과에 있음 (없으면 장소만 보여줌)
          return getRecommendations(meetingId)
            .then((res) => setCandidate(res.recommendations.find((r) => r.candidate_id === confirmedId) ?? null))
            .catch(() => setCandidate(null))
        })
        .catch((error) => {
          if (error instanceof ApiError && error.status === 401) {
            navigate('/login', { replace: true, state: { redirectTo: `/meetings/${meetingId}/confirmed` } })
            return
          }
          setLoadError(
            error instanceof ApiError && error.status === 404
              ? '삭제된 약속방이에요.'
              : '약속 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
          )
        }),
    [meetingId, navigate],
  )

  useEffect(() => {
    void load()
    getCurrentUser()
      .then((res) => setMyNickname(res.user?.nickname ?? null))
      .catch(() => setMyNickname(null))
  }, [load])

  // 실시간 이벤트: 방장이 확정을 취소하면 추천 결과로
  useEffect(() => {
    const source = new EventSource(meetingEventsUrl(meetingId), { withCredentials: true })
    const onEvent = (event: MessageEvent) => {
      if (event.type === 'CONFIRMATION_CANCELLED') navigate(`/meetings/${meetingId}/result`, { replace: true })
      else if (event.type === 'MEETING_DELETED') navigate('/home', { replace: true })
    }
    MEETING_EVENTS.forEach((type) => source.addEventListener(type, onEvent))
    return () => source.close()
  }, [meetingId, navigate])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const session = getMeetingSession(meetingId)
  const shareUrl = session.shareUrl
  const me = findMe(meeting?.participants, myNickname, session.participantId)
  const isHost = me?.is_host ?? false
  const placeName = meeting?.confirmed_candidate?.place_name ?? candidate?.place_name ?? ''

  const copyLink = async () => {
    if (!shareUrl) {
      setToast('공유 링크는 확정한 기기에서만 볼 수 있어요.')
      return
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      setToast('확정 결과 링크를 복사했어요.')
    } catch {
      setToast('복사하지 못했어요.')
    }
  }

  // 공개 결과 화면이 아직 없고 shareUrl 은 확정한 기기에만 있어서, 참여자가 약속방으로 들어올 수 있는 초대 링크를 보냄
  const share = async () => {
    if (!meeting) return
    const inviteCode = meeting.invite_code ?? session.inviteCode
    const shared = await shareToKakao({
      title: `${placeName}에서 만나요`,
      description: `${meeting.name}\n약속 ${formatMeetingTime(meeting.meeting_at)}`,
      url: inviteCode ? `${window.location.origin}/r/${inviteCode}` : window.location.origin,
      buttonTitle: '약속 확인하기',
    })
    if (!shared) await copyLink()
  }

  const handleCancel = async () => {
    setCancelling(true)
    try {
      await cancelConfirmation(meetingId)
      navigate(`/meetings/${meetingId}/result`, { replace: true })
    } catch (error) {
      setCancelOpen(false)
      setToast(error instanceof ApiError && error.message ? error.message : '확정을 취소하지 못했어요.')
    } finally {
      setCancelling(false)
    }
  }

  const header = (
    <PageHeader
      title="약속 확정"
      backTo="/home"
      right={
        meeting && (
          <button
            type="button"
            aria-label="확정 결과 공유"
            onClick={copyLink}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-foreground-800 hover:bg-background-100"
          >
            <i className="ri-share-forward-line text-lg" />
          </button>
        )
      }
    />
  )

  if (!meeting) {
    return (
      <div className="flex flex-1 flex-col">
        {header}
        <p className="flex flex-1 items-center justify-center px-5 text-center text-[13px] text-foreground-500">
          {loadError || '약속 정보를 불러오는 중이에요…'}
        </p>
      </div>
    )
  }

  const tags = [candidate?.hub_type, ...meeting.purposes.map((p) => PURPOSE_LABELS[p])].filter(Boolean).join(' · ')
  const nicknameOf = (id: number) => meeting.participants.find((p) => p.participant_id === id)?.nickname ?? ''

  return (
    <div className="flex flex-1 flex-col">
      {header}

      <div className="flex-1 px-5 pb-5">
        {toast && (
          <div
            role="status"
            className="mb-2 rounded-lg bg-foreground-950 px-3.5 py-2.5 text-[11.5px] font-medium text-background-50"
          >
            {toast}
          </div>
        )}

        <div className="animate-fade-up rounded-2xl bg-accent-200 px-5 py-5">
          <div className="flex items-center justify-between gap-2">
            {/* 약속 시각만 표시 (경로 도착을 보장하는 표현은 쓰지 않음) */}
            <p className="font-heading text-[12.5px] font-bold tracking-tight text-accent-950">
              약속 {formatMeetingTime(meeting.meeting_at)}
            </p>
            <span className="inline-flex items-center gap-1 rounded-full bg-background-50 px-2.5 py-1 text-[10.5px] font-bold text-accent-950">
              <i className="ri-check-line" />
              확정 완료
            </span>
          </div>
          <h1 className="mt-2.5 font-heading text-[30px] font-extrabold leading-[1.2] tracking-[-0.035em] text-accent-950">
            {placeName}에서
            <br />
            만나요
          </h1>
          <p className="mt-3 text-[12.5px] font-medium leading-relaxed text-accent-900">
            {tags}
            {candidate && (
              <>
                <br />
                평균 {round(candidate.metrics.avg_total_time_min)}분 · 최대 차이 {round(candidate.metrics.max_gap_min)}분
              </>
            )}
          </p>
        </div>

        {candidate && candidate.participant_times.length > 0 && (
          <section className="mt-6">
            <div className="flex items-baseline justify-between">
              <h2 className="font-heading text-[17px] font-extrabold tracking-tight text-foreground-950">
                참여자별 예상 이동시간
              </h2>
              <span className="text-[11px] text-foreground-400">시각 미지정 경로 기준</span>
            </div>
            {/* 출발 시각은 숨김: 약속 시각에서 이동시간을 뺀 값은 실제 출발 권장 시각이 아님 */}
            <ul className="mt-3 divide-y divide-background-200 border-y border-background-200">
              {candidate.participant_times.map((time) => {
                const isMe = time.participant_id === me?.participant_id
                return (
                  <li key={time.participant_id} className="flex items-center gap-3 py-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-heading text-[12.5px] font-bold ${
                        isMe ? 'bg-foreground-950 text-background-50' : 'bg-background-200 text-foreground-800'
                      }`}
                    >
                      {time.label}
                    </span>
                    <p className="min-w-0 flex-1 truncate text-[14px] font-bold text-foreground-950">
                      {nicknameOf(time.participant_id)}
                      {isMe && <span className="ml-1.5 text-[11px] font-medium text-foreground-500">나</span>}
                    </p>
                    <span className="shrink-0 font-heading text-[19px] font-extrabold tracking-tight text-foreground-950">
                      {Math.round(time.total_time_min)}
                      <span className="ml-0.5 text-[11px] font-medium text-foreground-500">분</span>
                    </span>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <div className="mt-4 rounded-xl bg-background-100 px-4 py-3">
          <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-foreground-500">
            <i className="ri-information-line mt-0.5 text-foreground-400" />
            {meeting.name} · 참여 {meeting.participant_count}명. 이동시간은 예상값이라 실제와 다를 수 있어요.
          </p>
        </div>

        {/* 약속 시각이 지나면 서버가 거절하고 그 이유를 안내로 보여줌 */}
        {isHost && (
          <button
            type="button"
            disabled={cancelling}
            onClick={() => setCancelOpen(true)}
            className="mt-4 w-full cursor-pointer py-1 text-center text-[12px] font-medium text-foreground-400 underline decoration-background-300 underline-offset-4 hover:text-foreground-700 disabled:opacity-60"
          >
            {cancelling ? '취소하는 중…' : '확정 취소하기'}
          </button>
        )}
      </div>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50 px-5 pb-5 pt-3">
        <Button size="lg" onClick={share}>
          <i className="ri-kakao-talk-fill text-lg" />
          카카오톡으로 공유하기
        </Button>
        <button
          type="button"
          onClick={() => navigate('/home')}
          className="mt-2.5 w-full cursor-pointer py-1 text-center text-[13px] font-medium text-foreground-600 underline decoration-background-300 underline-offset-4 hover:text-foreground-900"
        >
          홈으로
        </button>
      </div>

      {cancelOpen && (
        <ConfirmDialog
          title="확정을 취소할까요?"
          confirmLabel={cancelling ? '취소하는 중…' : '확정 취소'}
          cancelLabel="닫기"
          destructive
          busy={cancelling}
          onConfirm={handleCancel}
          onCancel={() => setCancelOpen(false)}
        >
          추천 결과 화면으로 돌아가고,
          <br />
          공유한 결과 링크는 더 이상 열리지 않아요.
        </ConfirmDialog>
      )}
    </div>
  )
}
