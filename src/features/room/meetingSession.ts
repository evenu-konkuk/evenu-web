/**
 * 약속방별로 브라우저에 기억해 두는 정보.
 *
 * - inviteCode: 초대 코드는 약속방 생성 응답에만 있어서 만들 때 저장해 둠
 * - shareUrl: 확정 결과 공유 링크도 확정 응답에만 있어서 확정할 때 저장해 둠
 * - participantId: 비회원은 /auth/me 로 닉네임을 알 수 없어서, 참여·출발지 저장 때 받은 번호로 "나"를 찾음
 *   (회원은 닉네임으로 찾으므로 필요 없음)
 * TODO: 백엔드가 상세 응답에 invite_code / is_me 를 주면 이 파일은 없애도 됨
 */
export interface MeetingSession {
  participantId?: number
  inviteCode?: string
  shareUrl?: string
}

const key = (meetingId: number) => `evenu:meeting:${meetingId}`

export function getMeetingSession(meetingId: number): MeetingSession {
  try {
    return JSON.parse(localStorage.getItem(key(meetingId)) ?? '{}') as MeetingSession
  } catch {
    return {}
  }
}

export function saveMeetingSession(meetingId: number, value: MeetingSession) {
  localStorage.setItem(key(meetingId), JSON.stringify({ ...getMeetingSession(meetingId), ...value }))
}
