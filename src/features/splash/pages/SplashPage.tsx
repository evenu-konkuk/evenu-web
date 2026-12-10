import { Fragment, useEffect } from 'react'
import { useNavigate } from 'react-router'
import Logo from '@/components/Logo'

const SPLASH_DURATION_MS = 2800
const NEXT_PATH = '/home'
const STEPS = ['출발지 입력', '공평 계산', '장소 추천']

export default function SplashPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const timer = window.setTimeout(() => navigate(NEXT_PATH, { replace: true }), SPLASH_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [navigate])

  return (
    <main className="relative flex flex-1 flex-col overflow-hidden bg-background-50">
      {/* 배경 블러 장식 */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-accent-100/70 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-primary-100/50 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 left-1/2 h-56 w-56 -translate-x-1/2 translate-y-24 rounded-full bg-secondary-100/80 blur-3xl" />

      <div className="relative flex flex-1 flex-col items-center justify-center px-8 text-center">
        <div className="relative flex h-28 w-28 items-center justify-center">
          <span className="absolute inset-0 rounded-full border border-accent-200" />
          <span className="absolute inset-2 animate-soft-pulse rounded-full border border-accent-100" />
          <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-accent-500 text-background-50">
            <i className="ri-map-pin-2-fill text-2xl" />
          </span>
        </div>

        <h1 className="mt-7 animate-fade-up">
          <Logo size="text-[46px]" />
        </h1>

        <p className="mt-3 animate-fade-up text-[13.5px] leading-relaxed text-foreground-600">
          중간이 아니라, 모두에게 공평한 곳.
          <br />
          이동 시간을 함께 계산해 약속 장소를 찾아드려요.
        </p>

        <div className="mt-7 flex animate-fade-up flex-wrap items-center justify-center gap-1.5">
          {STEPS.map((step, i) => (
            <Fragment key={step}>
              {i > 0 && <i className="ri-arrow-right-s-line text-[12px] text-background-400" />}
              <span className="whitespace-nowrap rounded-full bg-secondary-100 px-3 py-1.5 text-[11.5px] font-medium text-secondary-900">
                {step}
              </span>
            </Fragment>
          ))}
        </div>
      </div>

      <div className="relative px-8 pb-10">
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-background-200">
          <div className="h-full animate-progress rounded-full bg-accent-500" />
        </div>
        <div className="mt-4 flex items-center justify-between">
          <span className="text-[11.5px] text-foreground-400">잠시만 기다려 주세요</span>
          <button
            type="button"
            onClick={() => navigate(NEXT_PATH, { replace: true })}
            className="cursor-pointer whitespace-nowrap text-[11.5px] font-semibold text-foreground-600 underline underline-offset-4 hover:text-foreground-900"
          >
            건너뛰기
          </button>
        </div>
      </div>
    </main>
  )
}
