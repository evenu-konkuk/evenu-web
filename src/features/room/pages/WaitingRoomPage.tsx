import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { getCurrentUser } from '@/api/auth'
import { ApiError } from '@/api/client'
import {
  getMeeting,
  getMyMeetingOrigin,
  MEETING_EVENTS,
  meetingEventsUrl,
  removeParticipant,
  saveMyMeetingOrigin,
  startCalculation,
  updateMeeting,
  type MeetingDetail,
  type OriginLocation,
  type ParticipantView,
  type UpdateMeetingRequest,
} from '@/api/meetings'
import type { Place } from '@/api/places'
import Button from '@/components/Button'
import ConfirmDialog from '@/components/ConfirmDialog'
import PageHeader from '@/components/PageHeader'
import EditMeetingSheet from '../components/EditMeetingSheet'
import InviteBox from '../components/InviteBox'
import MeetingSummaryCard from '../components/MeetingSummaryCard'
import OriginSheet from '../components/OriginSheet'
import ParticipantList from '../components/ParticipantList'
import { findMe } from '../findMe'
import { getMeetingSession, saveMeetingSession } from '../meetingSession'

const MIN_ORIGINS_TO_CALCULATE = 2

function loadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 403) return '이 약속방의 참여자만 볼 수 있어요.'
    if (error.status === 404) return '없거나 삭제된 약속방이에요.'
    if (error.status === 410) return '기간이 지나 만료된 약속방이에요.'
  }
  return '약속방을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'
}

export default function WaitingRoomPage() {
  const navigate = useNavigate()
  const meetingId = Number(useParams().meetingId)
  const [session, setSession] = useState(() => getMeetingSession(meetingId))
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [loadError, setLoadError] = useState('')
  const [myOrigin, setMyOrigin] = useState<OriginLocation | null>(null)
  const [myNickname, setMyNickname] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [savingOrigin, setSavingOrigin] = useState(false)
  const [starting, setStarting] = useState(false)
  // 확인 모달: 내보낼 참여자 / 미입력자 제외 계산 확인
  const [removeTarget, setRemoveTarget] = useState<ParticipantView | null>(null)
  const [removing, setRemoving] = useState(false)
  const [excludeConfirmOpen, setExcludeConfirmOpen] = useState(false)

  const refresh = useCallback(
    () =>
      getMeeting(meetingId)
        .then((detail) => {
          setMeeting(detail)
          setLoadError('')
        })
        .catch((error) => {
          if (error instanceof ApiError && error.status === 401) {
            navigate('/login', { replace: true })
            return
          }
          setLoadError(loadErrorMessage(error))
        }),
    [meetingId, navigate],
  )

  // 처음 들어왔을 때: 약속방 정보 + 내 출발지 + 로그인한 내 닉네임
  useEffect(() => {
    void refresh()
    getMyMeetingOrigin(meetingId)
      .then(setMyOrigin)
      .catch(() => setMyOrigin(null)) // 404: 아직 입력 안 함
    getCurrentUser()
      .then((res) => setMyNickname(res.user?.nickname ?? null))
      .catch(() => setMyNickname(null))
  }, [meetingId, refresh])

  // 실시간 이벤트: 참여/출발지 입력/계산 시작 등이 오면 다시 조회
  useEffect(() => {
    const source = new EventSource(meetingEventsUrl(meetingId), { withCredentials: true })
    const onEvent = (event: MessageEvent) => {
      if (event.type === 'MEETING_DELETED') {
        navigate('/home', { replace: true })
        return
      }
      refresh()
    }
    MEETING_EVENTS.forEach((type) => source.addEventListener(type, onEvent))
    // 재연결되면 놓친 변경이 있을 수 있어 다시 조회
    source.addEventListener('open', () => refresh())
    return () => source.close()
  }, [meetingId, navigate, refresh])

  // 방장이 계산을 시작하면 참여자도 계산 중 화면으로, 확정된 약속이면 확정 화면으로 이동
  const meetingStatus = meeting?.status
  useEffect(() => {
    if (meetingStatus === 'CALCULATING') navigate(`/meetings/${meetingId}/calculating`, { replace: true })
    if (meetingStatus === 'CONFIRMED') navigate(`/meetings/${meetingId}/confirmed`, { replace: true })
  }, [meetingStatus, meetingId, navigate])

  // 안내 문구는 잠깐 보여주고 사라짐
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const me = findMe(meeting?.participants, myNickname, session.participantId)
  const isHost = me?.is_host ?? false

  const handleRemove = async () => {
    if (!removeTarget) return
    setRemoving(true)
    try {
      await removeParticipant(meetingId, removeTarget.participant_id)
      setToast(`${removeTarget.nickname}님을 내보냈어요.`)
      refresh()
    } catch {
      setToast('내보내지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setRemoving(false)
      setRemoveTarget(null)
    }
  }

  const saveOrigin = async (origin: OriginLocation) => {
    const saved = await saveMyMeetingOrigin(meetingId, origin)
    saveMeetingSession(meetingId, { participantId: saved.participant_id })
    setSession(getMeetingSession(meetingId))
    setMyOrigin(origin)
  }

  // 실패하면 수정 시트가 열린 채로 이유를 보여줌
  const handleEdit = async (changes: UpdateMeetingRequest | null, origin: OriginLocation | null) => {
    try {
      if (changes) await updateMeeting(meetingId, changes)
      if (origin) await saveOrigin(origin)
      setEditOpen(false)
      setToast('약속 정보를 수정했어요.')
    } finally {
      // 일부만 저장됐어도 화면을 서버와 맞춤
      void refresh()
    }
  }

  const handleSaveOrigin = async (place: Place) => {
    const origin = {
      place_name: place.place_name,
      address: place.road_address || place.address,
      lat: place.lat,
      lng: place.lng,
    }
    setSavingOrigin(true)
    try {
      await saveOrigin(origin)
      setSheetOpen(false)
      setToast('출발지를 저장했어요.')
      refresh()
    } catch {
      setToast('출발지를 저장하지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setSavingOrigin(false)
    }
  }

  const startCalculating = async () => {
    if (!meeting) return
    const incomplete = meeting.participant_count - meeting.origin_completed_count
    setStarting(true)
    try {
      const started = await startCalculation(meetingId, incomplete > 0)
      navigate(`/meetings/${meetingId}/calculating`, { state: { calculationId: started.calculation_id } })
    } catch (error) {
      setExcludeConfirmOpen(false)
      setToast(error instanceof ApiError && error.message ? error.message : '계산을 시작하지 못했어요.')
    } finally {
      setStarting(false)
    }
  }

  // 출발지를 안 넣은 사람이 있으면 먼저 확인 모달
  const handleStart = () => {
    if (!meeting) return
    if (meeting.participant_count > meeting.origin_completed_count) setExcludeConfirmOpen(true)
    else void startCalculating()
  }

  if (!meeting) {
    return (
      <div className="flex flex-1 flex-col">
        <PageHeader title="약속방" backTo="/home" />
        <p className="flex flex-1 items-center justify-center px-5 text-center text-[13px] text-foreground-500">
          {loadError || '약속방을 불러오는 중이에요…'}
        </p>
      </div>
    )
  }

  const completed = meeting.origin_completed_count
  // 한 번 계산해서 결과가 있으면 "다시 찾기"
  const calculatedBefore = meeting.status === 'RESULT'
  const incomplete = meeting.participant_count - completed
  // 상세 응답의 초대 코드를 우선 사용 (다른 기기·주소에서도 초대 가능), 없으면 이 브라우저에 저장된 코드
  const inviteCode = meeting.invite_code ?? session.inviteCode
  const inviteUrl = inviteCode ? `${window.location.origin}/r/${inviteCode}` : ''

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader
        title="약속방"
        backTo="/home"
        right={
          meeting.status === 'RESULT' && (
            <button
              type="button"
              onClick={() => navigate(`/meetings/${meetingId}/result`)}
              className="cursor-pointer whitespace-nowrap rounded-full bg-primary-500 px-3 py-1.5 text-[12px] font-semibold text-background-50 hover:bg-primary-600"
            >
              추천 결과 보기
            </button>
          )
        }
      />
      {toast && (
        <div
          role="status"
          className="mx-5 mb-1 rounded-lg bg-foreground-950 px-3.5 py-2.5 text-[11.5px] font-medium text-background-50"
        >
          {toast}
        </div>
      )}

      <main className="flex-1 px-5 pb-5">
        <MeetingSummaryCard meeting={meeting} onEdit={isHost ? () => setEditOpen(true) : undefined} />

        <ParticipantList
          meeting={meeting}
          myParticipantId={me?.participant_id}
          myOriginName={myOrigin?.place_name}
          onRemove={isHost ? setRemoveTarget : undefined}
        />

        {inviteUrl && (
          <InviteBox
            inviteUrl={inviteUrl}
            meetingName={meeting.name}
            meetingAt={meeting.meeting_at}
            onMessage={setToast}
          />
        )}

        {isHost && (
          <div className="mt-3 rounded-xl border border-background-200 px-4 py-3">
            <p className="flex items-start gap-2 text-[11.5px] leading-relaxed text-foreground-500">
              <i className="ri-information-line mt-0.5 text-foreground-400" />
              출발지를 입력한 사람이 {completed}명이에요. {MIN_ORIGINS_TO_CALCULATE}명 이상이면 계산을 시작할 수
              있어요.
            </p>
            {incomplete > 0 && (
              <p className="mt-1.5 pl-5 text-[11.5px] text-primary-600">
                {incomplete}명이 아직 출발지를 입력하지 않았어요.
              </p>
            )}
          </div>
        )}
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50 px-5 pb-5 pt-3">
        {isHost ? (
          <>
            <Button
              size="lg"
              disabled={completed < MIN_ORIGINS_TO_CALCULATE || starting}
              onClick={handleStart}
            >
              <i className="ri-route-line" />
              {starting ? '계산을 시작하는 중…' : calculatedBefore ? '중간지점 다시 찾기' : '중간지점 찾기'}
            </Button>
            <p className="mt-2 text-center text-[11.5px] text-foreground-400">
              {completed < MIN_ORIGINS_TO_CALCULATE
                ? `출발지를 입력한 사람이 ${MIN_ORIGINS_TO_CALCULATE}명 이상이어야 계산할 수 있어요.`
                : calculatedBefore
                  ? '지금 참여자와 출발지 기준으로 새로 계산해요.'
                  : '계산에는 10초 안팎이 걸려요.'}
            </p>
          </>
        ) : (
          <>
            <Button size="lg" onClick={() => setSheetOpen(true)}>
              내 출발지 입력 · 수정
            </Button>
            <p className="mt-2 text-center text-[11.5px] text-foreground-400">방장이 장소를 고르는 중이에요.</p>
          </>
        )}
      </div>

      {removeTarget && (
        <ConfirmDialog
          title={`${removeTarget.nickname}님을 내보낼까요?`}
          confirmLabel={removing ? '내보내는 중…' : '내보내기'}
          destructive
          busy={removing}
          onConfirm={handleRemove}
          onCancel={() => setRemoveTarget(null)}
        >
          입력한 출발지도 함께 지워져요.
        </ConfirmDialog>
      )}

      {excludeConfirmOpen && (
        <ConfirmDialog
          title={`${incomplete}명은 빼고 계산할까요?`}
          confirmLabel={starting ? '시작하는 중…' : '빼고 계산하기'}
          busy={starting}
          onConfirm={startCalculating}
          onCancel={() => setExcludeConfirmOpen(false)}
        >
          아직 출발지를 입력하지 않은 사람은 이번 계산에서 빠져요.
          <br />
          나중에 입력하면 다시 계산할 수 있어요.
        </ConfirmDialog>
      )}

      {editOpen && (
        <EditMeetingSheet
          meeting={meeting}
          myOrigin={myOrigin}
          onClose={() => setEditOpen(false)}
          onSave={handleEdit}
        />
      )}

      {sheetOpen && (
        <OriginSheet
          currentName={myOrigin?.place_name}
          saving={savingOrigin}
          onClose={() => setSheetOpen(false)}
          onSave={handleSaveOrigin}
        />
      )}
    </div>
  )
}
