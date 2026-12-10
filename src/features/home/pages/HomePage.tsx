import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { getCurrentUser } from '@/api/auth'
import homeImage from '@/assets/home-image.jpg'
import Logo from '@/components/Logo'
import HowItWorksSection from '../components/HowItWorksSection'
import JoinByLinkSheet from '../components/JoinByLinkSheet'

export default function HomePage() {
  const [joinSheetOpen, setJoinSheetOpen] = useState(false)
  // 로그인 상태면 사람 아이콘이 마이페이지로, 아니면 로그인으로 이동
  const [loggedIn, setLoggedIn] = useState(false)

  useEffect(() => {
    let ignore = false
    getCurrentUser()
      .then((res) => !ignore && setLoggedIn(res.authenticated))
      .catch(() => {})
    return () => {
      ignore = true
    }
  }, [])

  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between px-5 pt-6">
        <Logo />
        <div className="flex items-center gap-1">
          <Link
            to="/onboarding"
            className="hidden cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] text-foreground-600 transition-colors hover:bg-background-100 min-[390px]:flex"
          >
            <i className="ri-map-pin-2-line text-sm" />
            기본 출발지
          </Link>
          <Link
            to={loggedIn ? '/mypage' : '/login'}
            aria-label={loggedIn ? '마이페이지' : '로그인'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground-800 transition-colors hover:bg-background-100"
          >
            <i className="ri-user-3-line text-lg" />
          </Link>
        </div>
      </header>

      <main className="flex-1 px-5 pb-4">
        <p className="mt-7 inline-flex items-center gap-1.5 rounded-full bg-accent-100 px-3 py-1 text-[11px] font-semibold text-accent-900 ring-1 ring-accent-200/80">
          <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary-500">
            <i className="ri-route-line text-[9px] text-background-50" />
          </span>
          체감 이동시간 기준
        </p>

        <h1 className="mt-3 font-heading text-[34px] font-extrabold leading-[1.24] tracking-[-0.035em] text-foreground-950">
          중간이 꼭
          <br />
          공평한 건
          <br />
          <span className="relative inline-block">
            <span
              className="absolute inset-x-0 bottom-[3px] h-[9px] rounded-sm bg-secondary-200"
              aria-hidden="true"
            />
            <span className="relative text-primary-600">아니니까.</span>
          </span>
        </h1>

        <p className="mt-4 text-[13.5px] leading-relaxed text-foreground-600">
          각자의 출발지에서 걸리는 시간과 환승, 도보 부담까지 비교해서
          <br />
          모두가 납득할 약속 장소를 찾아드려요.
        </p>

        <figure className="mt-6 w-full overflow-hidden rounded-2xl border border-accent-300/70 bg-accent-200">
          <img
            src={homeImage}
            alt="A·B·C 세 사람의 이동 시간이 평균 29분, 차이 5분으로 공평하게 계산된 예시 그래픽"
            className="block h-auto w-full object-cover"
          />
        </figure>

        <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-foreground-500">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-foreground-800" />
            A·B·C 이동시간
          </span>
          <span className="text-foreground-300">|</span>
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-500" />
            모두의 중간 지점
          </span>
          <span className="text-foreground-300">|</span>
          <span className="font-semibold text-accent-800">차이 5분 이내</span>
        </div>

        <HowItWorksSection />
      </main>

      <div className="sticky bottom-0 z-20 mt-auto border-t border-background-200 bg-background-50/95 px-5 pb-5 pt-3 backdrop-blur">
        <Link
          to="/meetings/new"
          className="inline-flex h-[52px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary-500 px-5 text-[15px] font-semibold text-background-50 transition-colors hover:bg-primary-600 active:bg-primary-700"
        >
          새 약속 만들기
          <i className="ri-arrow-right-line text-base" />
        </Link>
        <button
          type="button"
          onClick={() => setJoinSheetOpen(true)}
          className="mt-2 inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md border border-accent-300 bg-accent-50 px-4 text-sm font-semibold text-accent-900 transition-colors hover:bg-accent-100"
        >
          <i className="ri-link text-base" />
          초대 링크로 참여하기
        </button>
        <p className="mt-2.5 text-center text-[11.5px] leading-relaxed text-foreground-400">
          약속 만들기는 로그인 후 가능해요. 이미 초대받았다면 링크만 붙여넣어 주세요.
        </p>
      </div>

      {joinSheetOpen && <JoinByLinkSheet onClose={() => setJoinSheetOpen(false)} />}
    </div>
  )
}
