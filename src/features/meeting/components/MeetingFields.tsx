import { useState } from 'react'
import CapacityStepper from './CapacityStepper'
import OriginPicker from './OriginPicker'
import PurposeChips from './PurposeChips'
import { MAX_CAPACITY, MIN_CAPACITY, NAME_MAX_LENGTH, toDateInput, type MeetingFormValues } from '../meetingForm'

interface MeetingFieldsProps {
  values: MeetingFormValues
  onChange: (changed: Partial<MeetingFormValues>) => void
  /** 이미 참여한 사람보다 적게 줄일 수 없음 */
  minCapacity?: number
  originFromDefault?: boolean
  originLoading?: boolean
  originEmptyHint?: string
}

const INPUT_CLASS =
  'mt-1.5 h-11 w-full box-border rounded-md border border-background-300 bg-background-50 px-3 text-sm text-foreground-900 outline-none placeholder:text-foreground-400 focus:border-primary-400 focus:ring-2 focus:ring-primary-200'

/** 약속 이름·일시·출발지·인원·성격 입력 (만들기 화면과 수정 시트에서 같이 씀) */
export default function MeetingFields({
  values,
  onChange,
  minCapacity = MIN_CAPACITY,
  originFromDefault = false,
  originLoading = false,
  originEmptyHint,
}: MeetingFieldsProps) {
  const [today] = useState(() => toDateInput(new Date()))

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="meeting-title" className="text-[12px] font-semibold text-foreground-700">
          약속 이름
        </label>
        <input
          id="meeting-title"
          value={values.name}
          onChange={(e) => onChange({ name: e.target.value })}
          maxLength={NAME_MAX_LENGTH}
          placeholder="예) 금요일 저녁 약속"
          className={INPUT_CLASS}
        />
        <p className="mt-1.5 text-[11.5px] text-foreground-400">비워 두면 날짜로 이름을 만들어 드려요.</p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label htmlFor="meeting-date" className="text-[12px] font-semibold text-foreground-700">
            날짜
          </label>
          <input
            id="meeting-date"
            type="date"
            min={today}
            value={values.date}
            onChange={(e) => onChange({ date: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label htmlFor="meeting-time" className="text-[12px] font-semibold text-foreground-700">
            도착 시간
          </label>
          <input
            id="meeting-time"
            type="time"
            value={values.time}
            onChange={(e) => onChange({ time: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <OriginPicker
        value={values.origin}
        fromDefault={originFromDefault}
        loading={originLoading}
        emptyHint={originEmptyHint}
        onChange={(origin) => onChange({ origin })}
      />

      <CapacityStepper
        value={values.capacity}
        min={minCapacity}
        max={MAX_CAPACITY}
        onChange={(capacity) => onChange({ capacity })}
      />

      <div>
        <span className="text-[12px] font-semibold text-foreground-700">약속 성격</span>
        <PurposeChips value={values.purposes} onChange={(purposes) => onChange({ purposes })} />
        <p className="mt-2 text-[11.5px] text-foreground-400">고른 성격에 맞춰 주변 장소를 추천해 드려요.</p>
      </div>
    </div>
  )
}
