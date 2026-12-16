import { useCallback, useEffect } from 'react'

interface KakaoLink {
  mobileWebUrl: string
  webUrl: string
}

/** 카카오 JavaScript SDK 중 공유에 쓰는 부분만 적은 타입 */
interface KakaoSdk {
  init(key: string): void
  isInitialized(): boolean
  Share: {
    sendDefault(settings: {
      objectType: 'feed'
      content: {
        title: string
        description: string
        imageUrl: string
        imageWidth: number
        imageHeight: number
        link: KakaoLink
      }
      buttons: { title: string; link: KakaoLink }[]
    }): void
  }
}

declare global {
  interface Window {
    Kakao?: KakaoSdk
  }
}

export interface ShareContent {
  title: string
  description: string
  /** 카카오 콘솔의 제품 링크 관리에 등록된 도메인이어야 열림 */
  url: string
  buttonTitle: string
}

const SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js'
const SDK_INTEGRITY = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj'
/** 스플래시 화면을 본뜬 커버 (public/share-cover.png) */
const COVER = { path: '/share-cover.png', width: 1200, height: 600 }

let requested = false

function loadKakaoSdk() {
  const key = import.meta.env.VITE_KAKAO_MAP_KEY
  if (requested || !key) return
  requested = true
  const script = document.createElement('script')
  script.src = SDK_URL
  script.integrity = SDK_INTEGRITY
  script.crossOrigin = 'anonymous'
  script.async = true
  script.onload = () => {
    if (window.Kakao && !window.Kakao.isInitialized()) window.Kakao.init(key)
  }
  script.onerror = () => {
    script.remove()
    requested = false // 다음에 화면을 열 때 다시 시도
  }
  document.head.appendChild(script)
}

/**
 * 커버 사진·설명·링크가 들어간 카카오톡 공유.
 * SDK 를 못 쓰면 휴대폰 공유 창을 띄우고, 그것도 없으면 false 를 돌려줌
 */
export function useKakaoShare() {
  // 클릭한 뒤에 불러오면 브라우저가 공유 창을 팝업으로 막을 수 있어 미리 불러옴
  useEffect(loadKakaoSdk, [])

  return useCallback(async ({ title, description, url, buttonTitle }: ShareContent): Promise<boolean> => {
    const kakao = window.Kakao
    if (kakao?.isInitialized()) {
      const link = { mobileWebUrl: url, webUrl: url }
      try {
        kakao.Share.sendDefault({
          objectType: 'feed',
          content: {
            title,
            description,
            imageUrl: `${window.location.origin}${COVER.path}`,
            imageWidth: COVER.width,
            imageHeight: COVER.height,
            link,
          },
          buttons: [{ title: buttonTitle, link }],
        })
        return true
      } catch (error) {
        console.warn(error)
      }
    }
    if (!navigator.share) return false
    try {
      await navigator.share({ title, text: `${title}\n${description}`, url })
    } catch {
      // 사용자가 공유 창을 닫은 경우
    }
    return true
  }, [])
}
