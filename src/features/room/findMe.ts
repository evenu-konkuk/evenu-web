import type { ParticipantView } from '@/api/meetings'

/**
 * 참여자 목록에서 "나" 찾기
 * 한 약속방 안에서 닉네임은 중복될 수 없으니 로그인한 회원은 닉네임으로 찾고,
 * 비회원(로그인 정보 없음)은 참여할 때 저장해 둔 participant_id 로 찾음
 */
export function findMe(
  participants: ParticipantView[] | undefined,
  myNickname: string | null,
  savedParticipantId: number | undefined,
) {
  return (
    participants?.find((p) => myNickname !== null && p.nickname === myNickname) ??
    participants?.find((p) => p.participant_id === savedParticipantId)
  )
}
