import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { getMyOrigins, type MemberOrigin } from '@/api/origins'
import Button from '@/components/Button'
import PageHeader from '@/components/PageHeader'
import OriginSection from '@/features/mypage/components/OriginSection'

interface SavedOriginsProps {
  initialOrigins: MemberOrigin[]
}

/** 이미 저장한 출발지가 있는 회원에게 입력 화면 대신 보여주는 목록 (추가·기본 지정·삭제 가능) */
export default function SavedOrigins({ initialOrigins }: SavedOriginsProps) {
  const navigate = useNavigate()
  const [origins, setOrigins] = useState(initialOrigins)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2000)
    return () => window.clearTimeout(timer)
  }, [toast])

  const handleChanged = (message: string) => {
    setToast(message)
    getMyOrigins()
      .then((res) => setOrigins(res.origins))
      .catch(() => {}) // 다시 불러오지 못하면 보던 목록을 유지
  }

  return (
    <div className="flex flex-1 flex-col">
      <PageHeader title="기본 출발지" backTo="/home" />

      <main className="flex-1 px-5 pb-4">
        {toast && (
          <div
            role="status"
            className="mb-3 rounded-xl bg-foreground-950 px-4 py-3 text-[11.5px] font-medium text-background-50"
          >
            {toast}
          </div>
        )}
        <h1 className="mt-1 font-heading text-[24px] font-extrabold leading-[1.32] tracking-tight text-foreground-950">
          저장해 둔 출발지예요
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-foreground-500">
          '기본'으로 지정한 곳이 약속방에 자동으로 채워져요.
        </p>
        <OriginSection origins={origins} onChanged={handleChanged} />
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50/95 px-5 pb-5 pt-3 backdrop-blur">
        <Button size="lg" onClick={() => navigate('/home', { replace: true })}>
          홈으로
        </Button>
      </div>
    </div>
  )
}
