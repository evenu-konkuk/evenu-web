import { Outlet } from 'react-router'
import { useKakaoSignupRedirect } from '@/features/auth/useKakaoSignupRedirect'

/** 모바일 우선 레이아웃: 데스크톱에서는 모바일 폭으로 화면 중앙에 배치 (NFR-03) */
export default function MobileLayout() {
  useKakaoSignupRedirect()

  return (
    <div className="min-h-dvh bg-background-100">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-background-50">
        <Outlet />
      </div>
    </div>
  )
}
