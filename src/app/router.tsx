import { createBrowserRouter } from 'react-router'
import MobileLayout from '@/components/MobileLayout'
import LoginPage from '@/features/auth/pages/LoginPage'
import SignupPage from '@/features/auth/pages/SignupPage'
import HomePage from '@/features/home/pages/HomePage'
import CreateMeetingPage from '@/features/meeting/pages/CreateMeetingPage'
import OnboardingPage from '@/features/onboarding/pages/OnboardingPage'
import SplashPage from '@/features/splash/pages/SplashPage'

export const router = createBrowserRouter([
  {
    element: <MobileLayout />,
    children: [
      { path: '/', element: <SplashPage /> },
      { path: '/home', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
      { path: '/onboarding', element: <OnboardingPage /> },
      { path: '/meetings/new', element: <CreateMeetingPage /> },
    ],
  },
])
