/**
 * 더미 데이터 모드 (npm run dev:mock)
 *
 * 실제 서버 대신 브라우저 안에서 API 와 실시간 이벤트(SSE)를 흉내 냄.
 * 화면 흐름을 처음부터 끝까지 확인하기 위한 개발용이며 배포 빌드에는 포함되지 않음.
 *
 * - "나" 는 기본으로 방장 "효진". 참여자 화면을 보려면 주소 뒤에 ?as=지민 을 붙임 (다시 방장: ?as=효진)
 * - 새로고침하면 처음 상태로 돌아감
 */
import type { CalculationStage, MeetingDetail, ParticipantView, Purpose } from '@/api/meetings'
import type { Recommendation } from '@/api/recommendations'

// ---------- 더미 데이터 ----------

const HOST = '효진'
const params = new URLSearchParams(window.location.search)
if (params.get('as')) sessionStorage.setItem('evenu:mock:as', params.get('as')!)
const myNickname = () => sessionStorage.getItem('evenu:mock:as') ?? HOST

let loggedIn = true

const PLACES = [
  { place_id: 'p1', place_name: '건대입구역 2호선', category_name: '교통,수송 > 지하철,전철 > 수도권2호선', road_address: '서울 광진구 아차산로 243', address: '서울 광진구 화양동 7-3', lat: 37.5404, lng: 127.0692 },
  { place_id: 'p2', place_name: '강남역 2호선', category_name: '교통,수송 > 지하철,전철 > 수도권2호선', road_address: '서울 강남구 강남대로 396', address: '서울 강남구 역삼동 858', lat: 37.4979, lng: 127.0276 },
  { place_id: 'p3', place_name: '홍대입구역 2호선', category_name: '교통,수송 > 지하철,전철 > 수도권2호선', road_address: '서울 마포구 양화로 160', address: '서울 마포구 동교동 165', lat: 37.5572, lng: 126.9245 },
  { place_id: 'p4', place_name: '잠실역 2호선', category_name: '교통,수송 > 지하철,전철 > 수도권2호선', road_address: '서울 송파구 올림픽로 265', address: '서울 송파구 잠실동 177', lat: 37.5133, lng: 127.1001 },
]

let origins = [
  { origin_id: 1, label: 'HOME' as const, place_name: '강남역', address: '서울 강남구 강남대로 396', lat: 37.4979, lng: 127.0276, is_default: true },
]
let nextOriginId = 2

interface MockParticipant extends ParticipantView {
  origin: { place_name: string; address: string; lat: number; lng: number } | null
}

interface MockMeeting {
  meeting_id: number
  name: string
  meeting_at: string
  purposes: Purpose[]
  capacity: number
  status: MeetingDetail['status']
  needs_recalculation: boolean
  invite_code: string
  participants: MockParticipant[]
  calculation: { id: string; startedAt: number; failed: boolean } | null
  confirmed: Recommendation | null
}

const person = (id: number, label: string, nickname: string, origin: MockParticipant['origin'], isHost = false): MockParticipant => ({
  participant_id: id,
  label,
  nickname,
  is_host: isHost,
  origin_status: origin ? 'COMPLETED' : 'PENDING',
  origin,
})

const meetings = new Map<number, MockMeeting>()
meetings.set(101, {
  meeting_id: 101,
  name: '금요일 저녁 약속',
  meeting_at: '2026-12-18T19:00:00+09:00',
  purposes: ['MEAL', 'DRINK'],
  capacity: 4,
  status: 'WAITING',
  needs_recalculation: false,
  invite_code: '7KD2Q',
  participants: [
    person(1, 'A', '효진', { place_name: '강남역', address: '서울 강남구 강남대로 396', lat: 37.4979, lng: 127.0276 }, true),
    person(2, 'B', '지민', { place_name: '잠실역', address: '서울 송파구 올림픽로 265', lat: 37.5133, lng: 127.1001 }),
    person(3, 'C', '민수', { place_name: '홍대입구역', address: '서울 마포구 양화로 160', lat: 37.5572, lng: 126.9245 }),
  ],
  calculation: null,
  confirmed: null,
})
let nextMeetingId = 102
let nextParticipantId = 10

const times = (meeting: MockMeeting, base: number[]) =>
  meeting.participants
    .filter((p) => p.origin)
    .map((p, i) => ({
      participant_id: p.participant_id,
      label: p.label,
      total_time_min: base[i % base.length],
      perceived_time_min: base[i % base.length] + 6,
    }))

function recommendationsOf(meeting: MockMeeting): Recommendation[] {
  return [
    { rank: 1, candidate_id: 'hub_kondae', place_name: '건대입구역', hub_type: '대학가형', lat: 37.5404, lng: 127.0692, label_type: 'fairest', label: '이동 부담이 가장 공평한 곳', metrics: { avg_total_time_min: 34, max_gap_min: 6, avg_transfer_count: 0.7 }, participant_times: times(meeting, [32, 37, 33, 35]), reason: '모든 참여자의 이동 시간이 비슷하게 분포한 후보예요.' },
    { rank: 2, candidate_id: 'hub_wangsimni', place_name: '왕십리역', hub_type: '교통 요충지형', lat: 37.5612, lng: 127.0371, label_type: 'least_transfer', label: '환승이 가장 적은 곳', metrics: { avg_total_time_min: 36, max_gap_min: 8, avg_transfer_count: 0.3 }, participant_times: times(meeting, [34, 41, 33, 37]), reason: '환승 횟수가 가장 적은 후보예요.' },
    { rank: 3, candidate_id: 'hub_hongdae', place_name: '홍대입구역', hub_type: '번화가형', lat: 37.5572, lng: 126.9245, label_type: 'rich', label: '주변이 가장 풍부한 곳', metrics: { avg_total_time_min: 38, max_gap_min: 11, avg_transfer_count: 1.3 }, participant_times: times(meeting, [43, 32, 40, 36]), reason: '식당과 술집이 가장 많은 후보예요.' },
  ]
}

// ---------- 실시간 이벤트 흉내 ----------

const STAGES: CalculationStage[] = ['CHECKING_ORIGINS', 'SELECTING_CANDIDATES', 'CALCULATING_ROUTES', 'RANKING']
const STAGE_MS = 1500

const sources = new Set<FakeEventSource>()

class FakeEventSource extends EventTarget {
  url: string
  readyState = 1
  withCredentials = true
  onerror: ((e: Event) => void) | null = null
  onmessage: ((e: MessageEvent) => void) | null = null
  onopen: ((e: Event) => void) | null = null
  constructor(url: string | URL) {
    super()
    this.url = String(url)
    sources.add(this)
  }
  close() {
    this.readyState = 2
    sources.delete(this)
  }
}

function emit(meetingId: number, type: string, data: object = {}) {
  const payload = JSON.stringify({ meeting_id: meetingId, ...data })
  sources.forEach((source) => {
    if (source.url.includes(`/meetings/${meetingId}/events`)) {
      source.dispatchEvent(new MessageEvent(type, { data: payload }))
    }
  })
}

function stageOf(meeting: MockMeeting) {
  const calc = meeting.calculation!
  const step = Math.floor((Date.now() - calc.startedAt) / STAGE_MS)
  if (step >= STAGES.length) return calc.failed ? 'FAILED' : 'COMPLETED'
  return STAGES[step]
}

function runCalculation(meeting: MockMeeting) {
  const calc = meeting.calculation!
  emit(meeting.meeting_id, 'CALCULATION_STARTED', { calculation_id: calc.id, status: 'RUNNING', stage: STAGES[0] })
  STAGES.forEach((stage, i) => {
    if (i === 0) return
    window.setTimeout(() => {
      if (meeting.calculation?.id !== calc.id) return
      emit(meeting.meeting_id, 'CALCULATION_PROGRESS', { calculation_id: calc.id, status: 'RUNNING', stage })
    }, i * STAGE_MS)
  })
  window.setTimeout(() => {
    if (meeting.calculation?.id !== calc.id) return
    if (calc.failed) {
      meeting.status = 'WAITING'
      emit(meeting.meeting_id, 'CALCULATION_FAILED', { calculation_id: calc.id, status: 'FAILED', stage: 'FAILED' })
    } else {
      meeting.status = 'RESULT'
      meeting.needs_recalculation = false
      emit(meeting.meeting_id, 'CALCULATION_COMPLETED', { calculation_id: calc.id })
    }
  }, STAGES.length * STAGE_MS)
}

// ---------- API 흉내 ----------

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const noContent = () => new Response(null, { status: 204 })
const error = (status: number, code: string, message: string) => json({ error_code: code, message }, status)

const me = (meeting: MockMeeting) => meeting.participants.find((p) => p.nickname === myNickname())

function meetingView(meeting: MockMeeting): MeetingDetail & { confirmed_candidate?: unknown } {
  const completed = meeting.participants.filter((p) => p.origin).length
  return {
    meeting_id: meeting.meeting_id,
    invite_code: meeting.invite_code,
    name: meeting.name,
    meeting_at: meeting.meeting_at,
    purposes: meeting.purposes,
    capacity: meeting.capacity,
    status: meeting.status,
    host_participant_id: meeting.participants.find((p) => p.is_host)!.participant_id,
    participant_count: meeting.participants.length,
    origin_completed_count: completed,
    needs_recalculation: meeting.needs_recalculation,
    participants: meeting.participants.map(({ origin, ...view }) => ({ ...view, origin_place_name: origin?.place_name ?? null })),
    confirmed_candidate: meeting.confirmed
      ? { candidate_id: meeting.confirmed.candidate_id, place_name: meeting.confirmed.place_name, rank: meeting.confirmed.rank }
      : undefined,
  }
}

const delay = () => new Promise((resolve) => window.setTimeout(resolve, 250))

async function handle(method: string, path: string, query: URLSearchParams, body: Record<string, unknown>) {
  await delay()
  let m: RegExpMatchArray | null

  // 인증
  if (path === '/api/v1/auth/me')
    return json(
      loggedIn
        ? { authenticated: true, user: { user_id: 1, nickname: myNickname(), email: 'hyojin@example.com', login_type: 'EMAIL' } }
        : { authenticated: false, user: null },
    )
  if (path === '/api/v1/auth/login') {
    loggedIn = true
    return json({ user_id: 1, nickname: myNickname(), login_type: 'EMAIL', onboarding_required: false })
  }
  if (path === '/api/v1/auth/logout') {
    loggedIn = false
    return noContent()
  }
  if (path === '/api/v1/auth/signup')
    return json({ user_id: 2, nickname: body.nickname, email: body.email, onboarding_required: true }, 201)
  // 카카오 최초 가입 (더미: /signup/kakao 로 직접 들어가 확인)
  if (path === '/api/v1/auth/kakao/signup' && method === 'GET')
    return json({ nickname: '카카오친구', csrf_header: 'X-XSRF-TOKEN', csrf_token: 'mock-csrf-token' })
  if (path === '/api/v1/auth/kakao/signup' && method === 'POST') {
    loggedIn = true
    return json({ user_id: 3, nickname: body.nickname ?? '카카오친구', login_type: 'KAKAO', onboarding_required: true })
  }
  if (path === '/api/v1/auth/email-availability') return json({ email: query.get('email'), available: true })
  if (!loggedIn && path.startsWith('/api/v1/members')) return error(401, 'UNAUTHORIZED', '로그인이 필요합니다.')

  // 장소 검색
  if (path === '/api/v1/places/search') {
    const keyword = (query.get('query') ?? '').replace(/\s/g, '')
    return json({ places: PLACES.filter((p) => p.place_name.replace(/\s/g, '').includes(keyword.slice(0, 2))) })
  }

  // 회원
  if (path === '/api/v1/members/me') {
    if (method === 'PATCH') return json({ member_id: 1, nickname: body.nickname })
    if (method === 'DELETE') return noContent()
    return json({ member_id: 1, nickname: myNickname(), email: 'hyojin@example.com', login_type: 'EMAIL' })
  }
  if (path === '/api/v1/members/me/password') return noContent()
  if (path === '/api/v1/members/me/origins') {
    if (method === 'POST') {
      const origin = { ...(body as unknown as (typeof origins)[number]), origin_id: nextOriginId++ }
      origins.push(origin)
      return json({ origin_id: origin.origin_id }, 201)
    }
    return json({ origins })
  }
  if ((m = path.match(/^\/api\/v1\/members\/me\/origins\/(\d+)$/))) {
    const id = Number(m[1])
    if (method === 'DELETE') origins = origins.filter((o) => o.origin_id !== id)
    else
      origins = origins.map((o) =>
        o.origin_id === id
          ? { ...(body as unknown as (typeof origins)[number]), origin_id: id }
          : body.is_default
            ? { ...o, is_default: false }
            : o,
      )
    return noContent()
  }
  if (path === '/api/v1/members/me/meetings') {
    const upcoming = query.get('type') === 'UPCOMING'
    const list = upcoming
      ? [...meetings.values()].map((mt) => ({
          meeting_id: mt.meeting_id,
          name: mt.name,
          meeting_at: mt.meeting_at,
          participant_count: mt.participants.length,
          status: mt.status,
          confirmed_place_name: mt.confirmed?.place_name ?? null,
        }))
      : [{ meeting_id: 90, name: '지난달 스터디', meeting_at: '2026-11-20T19:00:00+09:00', participant_count: 3, status: 'PAST', confirmed_place_name: '왕십리역' }]
    return json({ meetings: list })
  }

  // 약속 만들기
  if (path === '/api/v1/meetings' && method === 'POST') {
    const id = nextMeetingId++
    meetings.set(id, {
      meeting_id: id,
      name: (body.name as string) || '새 약속',
      meeting_at: body.meeting_at as string,
      purposes: body.purposes as Purpose[],
      capacity: body.capacity as number,
      status: 'WAITING',
      needs_recalculation: false,
      invite_code: `NEW${id}`,
      participants: [person(nextParticipantId++, 'A', myNickname(), null, true)],
      calculation: null,
      confirmed: null,
    })
    return json({ meeting_id: id, name: body.name, status: 'WAITING', invite_code: `NEW${id}`, invite_url: `/r/NEW${id}` }, 201)
  }

  // 초대
  if ((m = path.match(/^\/api\/v1\/invitations\/([^/]+)(\/participants\/(user|guest))?$/))) {
    const meeting = [...meetings.values()].find((mt) => mt.invite_code === m![1])
    if (!meeting) return error(404, 'INVITATION_NOT_FOUND', '초대 링크를 찾을 수 없습니다.')
    if (!m[2]) {
      const host = meeting.participants.find((p) => p.is_host)!
      return json({
        meeting_id: meeting.meeting_id,
        meeting_name: meeting.name,
        host_nickname: host.nickname,
        meeting_at: meeting.meeting_at,
        purposes: meeting.purposes,
        participant_count: meeting.participants.length,
        capacity: meeting.capacity,
        status: meeting.status,
        already_joined: !!me(meeting),
        can_join: meeting.participants.length < meeting.capacity && meeting.status !== 'CONFIRMED',
        participants: meeting.participants.map(({ label, nickname, origin_status }) => ({ label, nickname, origin_status })),
      })
    }
    const nickname = m[3] === 'guest' ? (body.nickname as string) : myNickname()
    if (meeting.participants.some((p) => p.nickname === nickname))
      return error(409, 'DUPLICATE_NICKNAME', '이미 사용 중인 닉네임입니다.')
    const joined = person(nextParticipantId++, String.fromCharCode(65 + meeting.participants.length), nickname, null)
    meeting.participants.push(joined)
    if (m[3] === 'guest') sessionStorage.setItem('evenu:mock:as', nickname)
    emit(meeting.meeting_id, 'PARTICIPANT_JOINED', { participant_id: joined.participant_id })
    return json({ meeting_id: meeting.meeting_id, participant_id: joined.participant_id, nickname, default_origin_applied: false }, 201)
  }

  // 약속방
  if ((m = path.match(/^\/api\/v1\/meetings\/(\d+)(\/.*)?$/))) {
    const meeting = meetings.get(Number(m[1]))
    if (!meeting) return error(404, 'MEETING_NOT_FOUND', '약속방을 찾을 수 없습니다.')
    const rest = m[2] ?? ''
    const mine = me(meeting)
    if (!mine) return error(403, 'NOT_PARTICIPANT', '해당 약속방의 참여자가 아닙니다.')

    if (rest === '' && method === 'PATCH') {
      if (!mine.is_host) return error(403, 'NOT_HOST', '방장만 수정할 수 있습니다.')
      if (typeof body.capacity === 'number' && body.capacity < meeting.participants.length)
        return error(409, 'CAPACITY_TOO_SMALL', '현재 참여 인원보다 적게 줄일 수 없습니다.')
      if (meeting.status === 'RESULT' && (body.meeting_at || body.purposes)) meeting.needs_recalculation = true
      Object.assign(meeting, body, body.name === '' ? { name: '날짜로 만든 약속' } : {})
      emit(meeting.meeting_id, 'MEETING_UPDATED')
      return noContent()
    }
    if (rest === '') return json(meetingView(meeting))

    if (rest === '/participants/me/origin') {
      if (method === 'PUT') {
        mine.origin = body as unknown as MockParticipant['origin']
        mine.origin_status = 'COMPLETED'
        if (meeting.status === 'RESULT') meeting.needs_recalculation = true
        emit(meeting.meeting_id, 'ORIGIN_UPDATED', { participant_id: mine.participant_id })
        return json({ participant_id: mine.participant_id, origin_status: 'COMPLETED', needs_recalculation: meeting.needs_recalculation })
      }
      return mine.origin ? json(mine.origin) : error(404, 'ORIGIN_NOT_FOUND', '출발지가 없습니다.')
    }

    if ((m = rest.match(/^\/participants\/(\d+)$/)) && method === 'DELETE') {
      meeting.participants = meeting.participants.filter((p) => p.participant_id !== Number(m![1]))
      emit(meeting.meeting_id, 'PARTICIPANT_REMOVED')
      return noContent()
    }

    if (rest === '/calculations' && method === 'POST') {
      if (!mine.is_host) return error(403, 'NOT_HOST', '방장만 계산을 시작할 수 있습니다.')
      const id = `calc_${meeting.meeting_id}_${Date.now()}`
      // 이름이 "실패" 로 시작하는 약속은 계산 실패를 흉내 냄
      meeting.calculation = { id, startedAt: Date.now(), failed: meeting.name.startsWith('실패') }
      meeting.status = 'CALCULATING'
      runCalculation(meeting)
      return json({ calculation_id: id, meeting_id: meeting.meeting_id, status: 'RUNNING', stage: STAGES[0] }, 202)
    }

    if ((m = rest.match(/^\/calculations\/(.+)$/))) {
      const stage = meeting.calculation ? stageOf(meeting) : 'FAILED'
      const status = stage === 'COMPLETED' ? 'COMPLETED' : stage === 'FAILED' ? 'FAILED' : 'RUNNING'
      return json({
        calculation_id: m[1],
        meeting_id: meeting.meeting_id,
        status,
        stage,
        ...(status === 'FAILED' ? { error_code: 'NO_AVAILABLE_CANDIDATE', message: '계산 가능한 후보 장소가 없습니다.' } : {}),
      })
    }

    if (rest === '/recommendations') {
      if (meeting.status === 'CALCULATING') return error(409, 'CALCULATION_IN_PROGRESS', '계산 중입니다.')
      if (!meeting.calculation || meeting.calculation.failed) return error(404, 'RECOMMENDATIONS_NOT_FOUND', '현재 추천 결과가 없습니다.')
      if (meeting.needs_recalculation) return error(409, 'RECOMMENDATIONS_STALE', '입력이 변경되어 재계산이 필요합니다.')
      return json({
        meeting_id: meeting.meeting_id,
        calculation_id: meeting.calculation.id,
        status: meeting.status,
        time_basis: 'UNSCHEDULED',
        recommendations: recommendationsOf(meeting),
      })
    }

    if ((m = rest.match(/^\/recommendations\/([^/]+)\/routes$/))) {
      const candidate = recommendationsOf(meeting).find((r) => r.candidate_id === m![1])!
      return json({
        candidate_id: candidate.candidate_id,
        place_name: candidate.place_name,
        time_basis: 'UNSCHEDULED',
        routes: candidate.participant_times.map((t, i) => {
          const from = meeting.participants.find((p) => p.participant_id === t.participant_id)?.origin?.place_name ?? '출발지'
          // 실제 서버 형태: 지하철 시간만 알고 도보는 null, 나머지는 분류 안 된 시간
          if (i % 2 === 0) {
            const subway = Math.round(t.total_time_min * 0.57)
            return {
              participant_id: t.participant_id,
              label: t.label,
              total_time_min: t.total_time_min,
              moving_time_min: subway,
              walking_time_min: null,
              unclassified_time_min: Math.round((t.total_time_min - subway) * 10) / 10,
              transfer_count: 1,
              fare: 1550,
              segments: [{ type: 'SUBWAY', line: '2호선', from, to: candidate.place_name, duration_min: subway }],
            }
          }
          return {
            participant_id: t.participant_id,
            label: t.label,
            total_time_min: t.total_time_min,
            walking_time_min: 8,
            transfer_count: 1,
            fare: 1550,
            segments: [
              { type: 'WALK', duration_min: 4 },
              { type: 'SUBWAY', line: '2호선', from, to: '중간 환승역', duration_min: Math.round((t.total_time_min - 8) / 2) },
              { type: 'BUS', line: '2412번', from: '중간 환승역', to: candidate.place_name, duration_min: Math.round((t.total_time_min - 8) / 2) },
              { type: 'WALK', duration_min: 4 },
            ],
          }
        }),
      })
    }

    if ((m = rest.match(/^\/recommendations\/([^/]+)\/nearby$/))) {
      const category = query.get('category') ?? 'RESTAURANT'
      const names: Record<string, string[]> = {
        RESTAURANT: ['양꼬치 골목집', '능동 국수', '화양 삼겹살', '건대 초밥', '한우 국밥'],
        CAFE: ['커먼그라운드 카페', '화양 로스터리', '노란 다방'],
        ACTIVITY: ['코인 노래방', '보드게임 카페', '방탈출 화양점'],
      }
      const list = names[category].map((name, i) => ({
        place_id: `${category}_${i}`,
        name,
        category_name: category === 'RESTAURANT' ? '음식점' : category === 'CAFE' ? '카페' : '놀거리',
        distance_m: 120 + i * 140,
        walking_time_min: null,
        reason: i === 0 ? '모임 목적과 잘 맞아요.' : undefined,
        place_url: 'https://place.map.kakao.com/',
      }))
      if (query.get('sort') === 'ACCURACY') list.reverse()
      return json({ candidate_id: m[1], category, total_count: list.length, places: list })
    }

    if (rest === '/confirmation' && method === 'DELETE') {
      meeting.status = 'RESULT'
      meeting.confirmed = null
      emit(meeting.meeting_id, 'CONFIRMATION_CANCELLED')
      return json({ meeting_id: meeting.meeting_id, status: 'RESULT' })
    }

    if (rest === '/confirmation' && method === 'POST') {
      const candidate = recommendationsOf(meeting).find((r) => r.candidate_id === body.candidate_id)!
      meeting.status = 'CONFIRMED'
      meeting.confirmed = candidate
      emit(meeting.meeting_id, 'MEETING_CONFIRMED')
      return json({
        meeting_id: meeting.meeting_id,
        status: 'CONFIRMED',
        confirmed_candidate: { candidate_id: candidate.candidate_id, place_name: candidate.place_name, rank: candidate.rank },
        share_code: 'SHARE1',
        share_url: `${window.location.origin}/s/SHARE1`,
      })
    }
  }

  return error(404, 'MOCK_NOT_FOUND', `더미 데이터에 없는 API예요: ${method} ${path}`)
}

// ---------- 설치 ----------

export function installMockServer() {
  const realFetch = window.fetch.bind(window)
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, window.location.origin)
    if (!url.pathname.startsWith('/api/')) return realFetch(input, init)
    const method = (init?.method ?? 'GET').toUpperCase()
    let body: Record<string, unknown> = {}
    if (typeof init?.body === 'string') {
      try {
        body = JSON.parse(init.body)
      } catch {
        body = {}
      }
    }
    return handle(method, url.pathname, url.searchParams, body)
  }
  window.EventSource = FakeEventSource as unknown as typeof EventSource
  // 초대 코드는 약속방을 만든 브라우저에만 저장되므로, 더미 약속방(101)에도 넣어 둠
  const sessionKey = 'evenu:meeting:101'
  const saved = JSON.parse(localStorage.getItem(sessionKey) ?? '{}')
  localStorage.setItem(sessionKey, JSON.stringify({ ...saved, inviteCode: '7KD2Q' }))
  console.info('[evenu] 더미 데이터 모드예요. 실제 서버에 요청하지 않아요.')
}
