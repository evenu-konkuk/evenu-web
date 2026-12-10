import { useState } from 'react'
import {
  createMyOrigin,
  deleteMyOrigin,
  updateMyOrigin,
  type MemberOrigin,
  type OriginLabel,
} from '@/api/origins'
import type { Place } from '@/api/places'
import ConfirmDialog from '@/components/ConfirmDialog'
import AddOriginSheet from './AddOriginSheet'
import SectionTitle from './SectionTitle'

const MAX_ORIGINS = 3

const LABEL_TEXT: Record<OriginLabel, string> = { HOME: '집', WORK: '회사', SCHOOL: '학교' }
const LABEL_ICON: Record<OriginLabel, string> = {
  HOME: 'ri-home-4-line',
  WORK: 'ri-building-2-line',
  SCHOOL: 'ri-school-line',
}

interface OriginSectionProps {
  origins: MemberOrigin[]
  onChanged: (message: string) => void
}

export default function OriginSection({ origins, onChanged }: OriginSectionProps) {
  const [adding, setAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<MemberOrigin | null>(null)
  const [deleting, setDeleting] = useState(false)

  const handleAddClick = () => {
    if (origins.length >= MAX_ORIGINS) {
      onChanged(`출발지는 최대 ${MAX_ORIGINS}개까지 저장할 수 있어요.`)
      return
    }
    setAdding(true)
  }

  const handleSave = async (label: OriginLabel, place: Place) => {
    setSaving(true)
    try {
      await createMyOrigin({
        label,
        place_name: place.place_name,
        address: place.road_address || place.address,
        lat: place.lat,
        lng: place.lng,
        // 처음 저장하는 출발지는 기본으로
        is_default: origins.length === 0,
      })
      setAdding(false)
      onChanged('출발지를 추가했어요.')
    } catch {
      onChanged('출발지를 추가하지 못했어요. 잠시 후 다시 시도해 주세요.')
    } finally {
      setSaving(false)
    }
  }

  const handleSetDefault = async (origin: MemberOrigin) => {
    const { origin_id: originId, ...body } = origin
    try {
      await updateMyOrigin(originId, { ...body, is_default: true })
      onChanged('기본 출발지를 변경했어요.')
    } catch {
      onChanged('기본 출발지를 바꾸지 못했어요.')
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteMyOrigin(deleteTarget.origin_id)
      onChanged('출발지를 삭제했어요.')
    } catch {
      onChanged('출발지를 삭제하지 못했어요.')
    } finally {
      setDeleting(false)
      setDeleteTarget(null)
    }
  }

  return (
    <section className="mt-7">
      <div className="flex items-center justify-between">
        <SectionTitle barClass="bg-accent-600">기본 출발지</SectionTitle>
        <button
          type="button"
          onClick={handleAddClick}
          className="cursor-pointer whitespace-nowrap text-[12px] font-semibold text-primary-600 hover:text-primary-700"
        >
          + 추가
        </button>
      </div>

      <ul className="mt-3 space-y-2">
        {origins.map((origin) => (
          <li
            key={origin.origin_id}
            className="flex items-center gap-3 rounded-xl border border-background-200 bg-background-50 px-4 py-3.5"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-100 text-accent-800">
              <i className={`${LABEL_ICON[origin.label]} text-base`} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[11.5px] text-foreground-500">{LABEL_TEXT[origin.label]}</span>
                {origin.is_default && (
                  <span className="rounded-full bg-secondary-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-secondary-800">
                    기본
                  </span>
                )}
              </div>
              <p className="mt-0.5 truncate text-[14px] font-semibold text-foreground-950">{origin.place_name}</p>
              <p className="mt-0.5 truncate text-[11.5px] text-foreground-400">{origin.address}</p>
            </div>
            {!origin.is_default && (
              <button
                type="button"
                onClick={() => handleSetDefault(origin)}
                className="shrink-0 cursor-pointer whitespace-nowrap rounded-md px-2 py-1 text-[11px] font-medium text-foreground-500 hover:bg-background-100"
              >
                기본 지정
              </button>
            )}
            <button
              type="button"
              aria-label={`${origin.place_name} 삭제`}
              onClick={() => setDeleteTarget(origin)}
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground-300 hover:bg-background-100 hover:text-foreground-600"
            >
              <i className="ri-delete-bin-line text-[15px]" />
            </button>
          </li>
        ))}
        {origins.length === 0 && (
          <li className="rounded-xl border border-dashed border-background-300 px-4 py-6 text-center text-[12px] text-foreground-400">
            저장된 출발지가 없어요. + 추가로 등록해주세요.
          </li>
        )}
      </ul>

      {deleteTarget && (
        <ConfirmDialog
          title="출발지를 삭제할까요?"
          confirmLabel={deleting ? '삭제하는 중…' : '삭제하기'}
          destructive
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        >
          {deleteTarget.place_name}
          {deleteTarget.is_default && (
            <>
              <br />
              기본 출발지를 지우면 다른 출발지가 자동으로 기본이 되지 않아요.
            </>
          )}
        </ConfirmDialog>
      )}

      {adding && <AddOriginSheet saving={saving} onClose={() => setAdding(false)} onSave={handleSave} />}
    </section>
  )
}
