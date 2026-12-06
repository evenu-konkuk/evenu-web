import { createBrowserRouter } from 'react-router'
import MobileLayout from '@/components/MobileLayout'
import HomePage from '@/features/home/pages/HomePage'
import SplashPage from '@/features/splash/pages/SplashPage'

export const router = createBrowserRouter([
  {
    element: <MobileLayout />,
    children: [
      { path: '/', element: <SplashPage /> },
      { path: '/home', element: <HomePage /> },
    ],
  },
])
