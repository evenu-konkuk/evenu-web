import { createBrowserRouter } from 'react-router'
import MobileLayout from '@/components/MobileLayout'
import KakaoSignupPage from '@/features/auth/pages/KakaoSignupPage'
import LoginPage from '@/features/auth/pages/LoginPage'
import { KAKAO_SIGNUP_PATH } from '@/features/auth/useKakaoSignupRedirect'
import SignupPage from '@/features/auth/pages/SignupPage'
import CalculatingPage from '@/features/calculating/pages/CalculatingPage'
import ConfirmedPage from '@/features/confirmed/pages/ConfirmedPage'
import HomePage from '@/features/home/pages/HomePage'
import CreateMeetingPage from '@/features/meeting/pages/CreateMeetingPage'
import MyPage from '@/features/mypage/pages/MyPage'
import InvitePage from '@/features/invite/pages/InvitePage'
import OnboardingPage from '@/features/onboarding/pages/OnboardingPage'
import ResultPage from '@/features/result/pages/ResultPage'
import WaitingRoomPage from '@/features/room/pages/WaitingRoomPage'
import SplashPage from '@/features/splash/pages/SplashPage'

export const router = createBrowserRouter([
  {
    element: <MobileLayout />,
    children: [
      { path: '/', element: <SplashPage /> },
      { path: '/home', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: KAKAO_SIGNUP_PATH, element: <KakaoSignupPage /> },
      { path: '/onboarding', element: <OnboardingPage /> },
      { path: '/meetings/new', element: <CreateMeetingPage /> },
      { path: '/meetings/:meetingId', element: <WaitingRoomPage /> },
      { path: '/meetings/:meetingId/calculating', element: <CalculatingPage /> },
      { path: '/meetings/:meetingId/result', element: <ResultPage /> },
      { path: '/meetings/:meetingId/confirmed', element: <ConfirmedPage /> },
      { path: '/r/:inviteCode', element: <InvitePage /> },
      { path: '/mypage', element: <MyPage /> },
    ],
  },
])
