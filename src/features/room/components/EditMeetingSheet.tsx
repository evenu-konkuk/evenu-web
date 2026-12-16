import { useState } from 'react'
import { ApiError } from '@/api/client'
import type { MeetingDetail, OriginLocation, UpdateMeetingRequest } from '@/api/meetings'
import BottomSheet from '@/components/BottomSheet'
import Button from '@/components/Button'
import MeetingFields from '@/features/meeting/components/MeetingFields'
import { fromMeetingAt, MIN_CAPACITY, toMeetingAt, type MeetingFormValues } from '@/features/meeting/meetingForm'

interface EditMeetingSheetProps {
  meeting: MeetingDetail
  myOrigin: OriginLocation | null
  onClose: () => void
  /** 바뀐 것만 넘김 (안 바뀌었으면 null). 실패하면 throw */
  onSave: (changes: UpdateMeetingRequest | null, origin: OriginLocation | null) => Promise<void>
}

function errorMessageOf(error: unknown) {
  // 409: 참여 인원보다 적은 정원, 수정할 수 없는 상태 / 422: 입력값 오류
  if (error instanceof ApiError && [409, 410, 422].includes(error.status) && error.message) return error.message
  return '수정하지 못했어요. 잠시 후 다시 시도해 주세요.'
}

/** 현재 약속 정보가 채워진 채로 올라오는 수정 시트 (방장 전용) */
export default function EditMeetingSheet({ meeting, myOrigin, onClose, onSave }: EditMeetingSheetProps) {
  const current = fromMeetingAt(meeting.meeting_at)
  const [values, setValues] = useState<MeetingFormValues>(() => ({
    name: meeting.name,
    ...current,
    origin: myOrigin,
    capacity: meeting.capacity,
    purposes: meeting.purposes,
  }))
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const timeChanged = values.date !== current.date || values.time !== current.time
  const purposesChanged =
    values.purposes.length !== meeting.purposes.length || values.purposes.some((p) => !meeting.purposes.includes(p))
  const originChanged =
    values.origin !== null && (values.origin.lat !== myOrigin?.lat || values.origin.lng !== myOrigin?.lng)

  const changes: UpdateMeetingRequest = {}
  if (values.name.trim() !== meeting.name) changes.name = values.name.trim()
  if (timeChanged) changes.meeting_at = toMeetingAt(values.date, values.time)
  if (values.capacity !== meeting.capacity) changes.capacity = values.capacity
  if (purposesChanged) changes.purposes = values.purposes
  const infoChanged = Object.keys(changes).length > 0

  let missing = ''
  if (!values.date || !values.time) missing = '날짜와 도착 시간을 정해 주세요.'
  else if (values.purposes.length === 0) missing = '약속 성격을 하나 이상 골라 주세요.'

  let hint = ''
  if (meeting.status === 'RESULT' && (timeChanged || purposesChanged || originChanged))
    hint = '저장하면 추천 장소를 다시 계산해야 해요.'

  const handleSave = async () => {
    if (changes.meeting_at && new Date(changes.meeting_at).getTime() <= Date.now()) {
      setErrorMessage('도착 시간은 지금 이후로 정해 주세요.')
      return
    }
    setSaving(true)
    setErrorMessage('')
    try {
      await onSave(infoChanged ? changes : null, originChanged ? values.origin : null)
    } catch (error) {
      setErrorMessage(errorMessageOf(error))
      setSaving(false)
    }
  }

  return (
    <BottomSheet id="edit-meeting-sheet" title="약속 정보 수정" onClose={onClose}>
      <div className="mt-4">
        <MeetingFields
          values={values}
          onChange={(changed) => {
            setValues((prev) => ({ ...prev, ...changed }))
            setErrorMessage('')
          }}
          minCapacity={Math.max(MIN_CAPACITY, meeting.participant_count)}
          originEmptyHint="아직 출발지를 입력하지 않았어요. 역이나 장소를 검색해 주세요."
        />
      </div>

      <div className="sticky -bottom-5 -mx-5 -mb-5 mt-4 border-t border-background-200 bg-background-50 px-5 pb-5 pt-3">
        {(errorMessage || missing || hint) && (
          <p
            role={errorMessage ? 'alert' : undefined}
            className={`mb-2 text-center text-[11.5px] ${errorMessage ? 'text-primary-600' : 'text-foreground-500'}`}
          >
            {errorMessage || missing || hint}
          </p>
        )}
        <Button size="lg" disabled={saving || !!missing || (!infoChanged && !originChanged)} onClick={handleSave}>
          {saving ? '저장하는 중…' : '수정 내용 저장하기'}
        </Button>
      </div>
    </BottomSheet>
  )
}
