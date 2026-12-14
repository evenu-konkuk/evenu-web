import { apiFetch } from './client'

export type TimeBasis = 'ARRIVE_BY' | 'UNSCHEDULED'

export interface ParticipantTime {
  participant_id: number
  label: string
  total_time_min: number
  perceived_time_min: number
}

export interface Recommendation {
  rank: number
  candidate_id: string
  place_name: string
  hub_type: string
  lat: number
  lng: number
  transit_lines?: string[]
  label_type: string
  label: string
  metrics: {
    avg_total_time_min: number
    max_gap_min: number
    avg_transfer_count: number
  }
  participant_times: ParticipantTime[]
  reason?: string
  reason_source?: string
}

export interface RecommendationResult {
  meeting_id: number
  calculation_id: string
  status: string
  /** UNSCHEDULED 는 약속 도착 시각과 무관한 일반 경로 예상 소요시간 */
  time_basis: TimeBasis
  recommendations: Recommendation[]
}

/**
 * 최신 추천 결과 조회 (GET /api/v1/meetings/{meetingId}/recommendations)
 * - 409 CALCULATION_IN_PROGRESS: 계산 중
 * - 409 RECOMMENDATIONS_STALE: 출발지 등 입력이 바뀌어 재계산 필요
 * - 404: 결과 없음
 */
export function getRecommendations(meetingId: number) {
  return apiFetch<RecommendationResult>(`/api/v1/meetings/${meetingId}/recommendations`)
}

export interface RouteSegment {
  type: string // WALK, SUBWAY, BUS ...
  line?: string
  from?: string
  to?: string
  duration_min: number
}

export interface ParticipantRoute {
  participant_id: number
  label: string
  total_time_min: number
  /** 승차(지하철·버스) 시간 = segments 시간 합 */
  moving_time_min?: number
  /** 카카오 응답에 도보 단계가 없으면 null (0분이 아님) */
  walking_time_min?: number | null
  /** 카카오 총 시간 − 단계 시간 합 (0 이상, 소수 둘째 자리 분). 걷기·환승·대기가 섞여 있어 도보로 표시하지 않음 */
  unclassified_time_min?: number
  transfer_count?: number
  fare?: number
  /** 시각 미지정 경로라 실제 출발 권장 시각이 아님 → 화면에 표시하지 않음 */
  recommended_departure_at?: string | null
  segments?: RouteSegment[]
}

export interface RouteDetail {
  candidate_id: string
  place_name: string
  time_basis?: TimeBasis
  routes: ParticipantRoute[]
}

/** 후보까지 참여자별 경로 상세 (GET …/recommendations/{candidateId}/routes) — 열 때마다 다시 조회 */
export function getRoutes(meetingId: number, candidateId: string) {
  return apiFetch<RouteDetail>(
    `/api/v1/meetings/${meetingId}/recommendations/${encodeURIComponent(candidateId)}/routes`,
  )
}

export type NearbyCategory = 'RESTAURANT' | 'CAFE' | 'ACTIVITY'
export type NearbySort = 'DISTANCE' | 'ACCURACY'

export interface NearbyPlace {
  place_id: string
  name: string
  category_name?: string
  distance_m?: number
  /** 서버가 아직 null 로 줌 */
  walking_time_min?: number | null
  reason?: string
  place_url?: string
}

export interface NearbyResult {
  candidate_id: string
  category: NearbyCategory
  total_count: number
  places: NearbyPlace[]
}

/** 후보 주변 장소 (GET …/recommendations/{candidateId}/nearby) — page 1~45, size 1~15 */
export function getNearby(
  meetingId: number,
  candidateId: string,
  params: { category: NearbyCategory; sort: NearbySort; page: number; size?: number },
) {
  const query = new URLSearchParams({
    category: params.category,
    sort: params.sort,
    page: String(params.page),
    size: String(params.size ?? 15),
  })
  return apiFetch<NearbyResult>(
    `/api/v1/meetings/${meetingId}/recommendations/${encodeURIComponent(candidateId)}/nearby?${query}`,
  )
}

export interface Confirmed {
  meeting_id: number
  status: string
  confirmed_candidate: { candidate_id: string; place_name: string; rank: number }
  share_code?: string
  share_url?: string
}

/** 장소 확정 취소 (DELETE /api/v1/meetings/{meetingId}/confirmation) — 방장만, 약속 시각 전까지. 상태는 RESULT 로 돌아감 */
export function cancelConfirmation(meetingId: number) {
  return apiFetch<{ meeting_id: number; status: string }>(`/api/v1/meetings/${meetingId}/confirmation`, {
    method: 'DELETE',
  })
}

/** 추천 장소 확정 (POST /api/v1/meetings/{meetingId}/confirmation) — 방장만 */
export function confirmMeeting(meetingId: number, candidateId: string) {
  return apiFetch<Confirmed>(`/api/v1/meetings/${meetingId}/confirmation`, {
    method: 'POST',
    body: JSON.stringify({ candidate_id: candidateId }),
  })
}
