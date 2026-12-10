import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { getCurrentUser } from '@/api/auth'
import { ApiError } from '@/api/client'
import {
  getMeeting,
  getMyMeetingOrigin,
  MEETING_EVENTS,
  meetingEventsUrl,
  startCalculation,
  type MeetingDetail,
  type OriginLocation,
} from '@/api/meetings'
import { confirmMeeting, getRecommendations, type RecommendationResult } from '@/api/recommendations'
import Button from '@/components/Button'
import ConfirmDialog from '@/components/ConfirmDialog'
import PageHeader from '@/components/PageHeader'
import { findMe } from '@/features/room/findMe'
import { formatMeetingTime } from '@/features/room/formatMeetingAt'
import { getMeetingSession, saveMeetingSession } from '@/features/room/meetingSession'
import NearbyTab from '../components/NearbyTab'
import RecommendationCarousel from '../components/RecommendationCarousel'
import ResultMap from '../components/ResultMap'
import RouteTab from '../components/RouteTab'

type Tab = 'place' | 'route' | 'nearby'

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'place', label: '추천 장소', icon: 'ri-map-pin-line' },
  { key: 'route', label: '경로', icon: 'ri-route-line' },
  { key: 'nearby', label: '주변', icon: 'ri-store-2-line' },
]

/** 결과를 못 불러온 이유 */
type Problem = 'STALE' | 'NOT_FOUND' | 'ERROR' | null

/** 받침이 있으면 "이", 없으면 "가" */
function subjectParticle(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (code < 0 || code > 11171) return '이'
  return code % 28 === 0 ? '가' : '이'
}

/** 받침이 없거나 ㄹ 받침이면 "로", 그 밖에는 "으로" */
function directionParticle(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (code < 0 || code > 11171) return '로'
  const final = code % 28
  return final === 0 || final === 8 ? '로' : '으로'
}

export default function ResultPage() {
  const { meetingId: meetingIdParam } = useParams()
  const meetingId = Number(meetingIdParam)
  const navigate = useNavigate()

  const [result, setResult] = useState<RecommendationResult | null>(null)
  const [problem, setProblem] = useState<Problem>(null)
  const [meeting, setMeeting] = useState<MeetingDetail | null>(null)
  const [myOrigin, setMyOrigin] = useState<OriginLocation | null>(null)
  const [myNickname, setMyNickname] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('place')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const loadResult = useCallback(
    () =>
      getRecommendations(meetingId)
        .then((res) => {
          setResult(res)
          setProblem(null)
        })
        .catch((error) => {
          if (error instanceof ApiError) {
            if (error.status === 401) {
              navigate('/login', { replace: true, state: { redirectTo: `/meetings/${meetingId}/result` } })
              return
            }
            if (error.code === 'CALCULATION_IN_PROGRESS') {
              navigate(`/meetings/${meetingId}/calculating`, { replace: true })
              return
            }
            if (error.code === 'RECOMMENDATIONS_STALE') return setProblem('STALE')
            if (error.status === 404) return setProblem('NOT_FOUND')
          }
          setProblem('ERROR')
        }),
    [meetingId, navigate],
  )

  const loadMeeting = useCallback(
    () =>
      getMeeting(meetingId)
        .then(setMeeting)
        .catch(() => {}),
    [meetingId],
  )

  useEffect(() => {
    void loadResult()
    void loadMeeting()
    getMyMeetingOrigin(meetingId)
      .then(setMyOrigin)
      .catch(() => setMyOrigin(null))
    getCurrentUser()
      .then((res) => setMyNickname(res.user?.nickname ?? null))
      .catch(() => setMyNickname(null))
  }, [meetingId, loadResult, loadMeeting])

  // 실시간 이벤트: 재계산 시작 / 확정 / 입력 변경
  useEffect(() => {
    const source = new EventSource(meetingEventsUrl(meetingId), { withCredentials: true })
    const onEvent = (event: MessageEvent) => {
      switch (event.type) {
        case 'CALCULATION_STARTED':
          navigate(`/meetings/${meetingId}/calculating`, { replace: true })
          return
        case 'MEETING_CONFIRMED':
          navigate(`/meetings/${meetingId}/confirmed`, { replace: true })
          return
        case 'MEETING_DELETED':
          navigate('/home', { replace: true })
          return
        default:
          void loadMeeting()
          void loadResult()
      }
    }
    MEETING_EVENTS.forEach((type) => source.addEventListener(type, onEvent))
    return () => source.close()
  }, [meetingId, navigate, loadMeeting, loadResult])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2500)
    return () => window.clearTimeout(timer)
  }, [toast])

  const me = findMe(meeting?.participants, myNickname, getMeetingSession(meetingId).participantId)
  const isHost = me?.is_host ?? false
  const recommendations = result?.recommendations ?? []
  const selected = recommendations[selectedIndex]
  const needsRecalculation = problem === 'STALE' || (meeting?.needs_recalculation ?? false)

  const handleRecalculate = async () => {
    setBusy(true)
    try {
      const started = await startCalculation(meetingId, false)
      navigate(`/meetings/${meetingId}/calculating`, { replace: true, state: { calculationId: started.calculation_id } })
    } catch (error) {
      setToast(error instanceof ApiError && error.message ? error.message : '계산을 시작하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  const handleConfirm = async () => {
    if (!selected) return
    setBusy(true)
    try {
      const confirmed = await confirmMeeting(meetingId, selected.candidate_id)
      if (confirmed.share_url) saveMeetingSession(meetingId, { shareUrl: confirmed.share_url })
      navigate(`/meetings/${meetingId}/confirmed`, {
        replace: true,
        state: { shareUrl: confirmed.share_url, placeName: confirmed.confirmed_candidate.place_name },
      })
    } catch (error) {
      setConfirmOpen(false)
      setToast(error instanceof ApiError && error.message ? error.message : '확정하지 못했어요.')
    } finally {
      setBusy(false)
    }
  }

  const header = <PageHeader title="추천 결과" backTo={`/meetings/${meetingId}`} />

  // 결과가 없거나 오래된 경우
  if (!result || recommendations.length === 0) {
    const message =
      problem === 'STALE'
        ? '새 참여자나 출발지 변경이 있어 다시 계산해야 해요.'
        : problem === 'NOT_FOUND' || result
          ? '아직 추천 결과가 없어요.'
          : problem === 'ERROR'
            ? '추천 결과를 불러오지 못했어요.'
            : '추천 결과를 불러오는 중이에요…'
    return (
      <div className="flex flex-1 flex-col">
        {header}
        <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
          <p className="text-[13px] leading-relaxed text-foreground-600">{message}</p>
          {(problem || result) && (
            <div className="mt-6 w-full max-w-[280px] space-y-2">
              {problem === 'STALE' && isHost && (
                <Button size="lg" disabled={busy} onClick={handleRecalculate}>
                  {busy ? '시작하는 중…' : '다시 계산하기'}
                </Button>
              )}
              <Button variant="outline" size="lg" onClick={() => navigate(`/meetings/${meetingId}`)}>
                대기실로 가기
              </Button>
            </div>
          )}
          {toast && <p className="mt-3 text-[11.5px] text-primary-600">{toast}</p>}
        </div>
      </div>
    )
  }

  const top = recommendations[0]
  const peopleCount = top.participant_times.length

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

        {needsRecalculation && (
          <div className="mb-3 flex items-center gap-3 rounded-xl border border-secondary-200 bg-secondary-50 px-4 py-3">
            <i className="ri-refresh-line text-lg text-secondary-800" />
            <p className="flex-1 text-[11.5px] leading-relaxed text-secondary-900">
              새 참여자나 출발지 변경이 있어요.
              {isHost ? ' 다시 계산하면 모두를 반영해요.' : ' 방장이 다시 계산하면 반영돼요.'}
            </p>
            {isHost && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRecalculate}
                className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg bg-foreground-950 px-3 py-2 text-[11.5px] font-semibold text-background-50 hover:opacity-90 disabled:opacity-60"
              >
                다시 계산
              </button>
            )}
          </div>
        )}

        <div className="flex gap-1 rounded-full bg-background-100 p-1">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`flex h-9 flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-full text-[12px] font-semibold transition-colors ${
                tab === item.key
                  ? 'bg-background-50 text-foreground-950 shadow-[0_2px_8px_-4px_rgba(0,0,0,0.28)]'
                  : 'text-foreground-500 hover:text-foreground-800'
              }`}
            >
              <i className={`${item.icon} text-[13px]`} />
              {item.label}
            </button>
          ))}
        </div>

        <div className="mt-4">
          {tab === 'place' && (
            <section className="animate-fade-up">
              <ResultMap
                recommendations={recommendations}
                selectedIndex={selectedIndex}
                onSelect={setSelectedIndex}
                myOrigin={myOrigin}
              />
              <p className="mt-3.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-foreground-400">
                TOP {recommendations.length} · {peopleCount}명
                {meeting && ` · 약속 ${formatMeetingTime(meeting.meeting_at)}`}
              </p>
              <h2 className="mt-1 font-heading text-[22px] font-extrabold leading-[1.28] tracking-[-0.035em] text-foreground-950">
                {top.place_name}
                {subjectParticle(top.place_name)}
                <br />
                가장 공평해요
              </h2>
              {/* 카카오맵 대중교통 API 는 출발·도착 시각 없이 조회하므로 도착 보장처럼 표현하지 않음 */}
              <p className="mt-1.5 text-[11px] text-foreground-400">
                예상 이동시간은 시각 미지정 경로 기준이에요.
              </p>
              <RecommendationCarousel
                recommendations={recommendations}
                selectedIndex={selectedIndex}
                onSelect={setSelectedIndex}
                onGoRoute={() => setTab('route')}
                onGoNearby={() => setTab('nearby')}
              />
            </section>
          )}
          {tab === 'route' && selected && (
            <RouteTab
              meetingId={meetingId}
              candidateId={selected.candidate_id}
              placeName={selected.place_name}
              participants={meeting?.participants ?? []}
            />
          )}
          {tab === 'nearby' && selected && (
            <NearbyTab
              meetingId={meetingId}
              candidateId={selected.candidate_id}
              placeName={selected.place_name}
            />
          )}
        </div>
      </div>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50 px-5 pb-5 pt-3">
        {isHost ? (
          <>
            <Button size="lg" disabled={busy || needsRecalculation || !selected} onClick={() => setConfirmOpen(true)}>
              {selected ? `${selected.place_name}${directionParticle(selected.place_name)} 확정하고 공유하기` : '확정하고 공유하기'}
            </Button>
            <p className="mt-2 text-center text-[11.5px] text-foreground-400">
              {needsRecalculation ? '다시 계산한 뒤에 확정할 수 있어요.' : '확정하면 출발지 수정과 재계산이 잠겨요.'}
            </p>
          </>
        ) : (
          <>
            <Button variant="outline" size="lg" onClick={() => navigate(`/meetings/${meetingId}`)}>
              대기실로 가기
            </Button>
            <p className="mt-2 text-center text-[11.5px] text-foreground-400">방장이 장소를 고르는 중이에요.</p>
          </>
        )}
      </div>

      {confirmOpen && selected && (
        <ConfirmDialog
          title={`${selected.place_name}${directionParticle(selected.place_name)} 확정할까요?`}
          confirmLabel={busy ? '확정하는 중…' : '확정하기'}
          busy={busy}
          onConfirm={handleConfirm}
          onCancel={() => setConfirmOpen(false)}
        >
          확정하면 출발지 수정과 재계산이 잠겨요.
          <br />
          확정 후에도 방장은 약속 시각 전까지 취소할 수 있어요.
        </ConfirmDialog>
      )}
    </div>
  )
}
