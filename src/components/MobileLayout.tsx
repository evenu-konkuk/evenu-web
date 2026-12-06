import { Outlet } from 'react-router'

/** 모바일 우선 레이아웃: 데스크톱에서는 모바일 폭으로 화면 중앙에 배치 (NFR-03) */
export default function MobileLayout() {
  return (
    <div className="min-h-dvh bg-gray-100">
      <div className="mx-auto min-h-dvh w-full max-w-[430px] bg-white">
        <Outlet />
      </div>
    </div>
  )
}
