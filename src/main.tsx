import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './app/App'

// npm run dev:mock 으로 실행하면 실제 서버 대신 더미 데이터를 씀 (배포 빌드에는 포함되지 않음)
if (import.meta.env.DEV && import.meta.env.MODE === 'mock') {
  const { installMockServer } = await import('./mocks/mockServer')
  installMockServer()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
