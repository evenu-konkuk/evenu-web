import { createBrowserRouter } from 'react-router'
import MobileLayout from '@/components/MobileLayout'
import LoginPage from '@/features/auth/pages/LoginPage'
import HomePage from '@/features/home/pages/HomePage'
import SplashPage from '@/features/splash/pages/SplashPage'

export const router = createBrowserRouter([
  {
    element: <MobileLayout />,
    children: [
      { path: '/', element: <SplashPage /> },
      { path: '/home', element: <HomePage /> },
      { path: '/login', element: <LoginPage /> },
    ],
  },
])
