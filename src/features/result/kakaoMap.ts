/** 카카오맵 SDK 중 이 앱에서 쓰는 부분만 적은 타입 */
export type KakaoLatLng = object

export interface KakaoBounds {
  extend(position: KakaoLatLng): void
  contain(position: KakaoLatLng): boolean
}

export interface KakaoMap {
  setCenter(position: KakaoLatLng): void
  setLevel(level: number): void
  setBounds(bounds: KakaoBounds, top?: number, right?: number, bottom?: number, left?: number): void
  getBounds(): KakaoBounds
  panTo(position: KakaoLatLng): void
}

export interface KakaoOverlay {
  setMap(map: KakaoMap | null): void
  setZIndex(zIndex: number): void
}

export interface KakaoMaps {
  load(callback: () => void): void
  LatLng: new (lat: number, lng: number) => KakaoLatLng
  LatLngBounds: new () => KakaoBounds
  Map: new (container: HTMLElement, options: { center: KakaoLatLng; level?: number }) => KakaoMap
  CustomOverlay: new (options: {
    position: KakaoLatLng
    content: HTMLElement
    clickable?: boolean
    xAnchor?: number
    yAnchor?: number
    zIndex?: number
  }) => KakaoOverlay
}

declare global {
  interface Window {
    kakao?: { maps: KakaoMaps }
  }
}

const LOAD_TIMEOUT_MS = 8000

let loading: Promise<KakaoMaps> | null = null

/** 카카오맵 SDK 를 한 번만 불러옴. 키가 없거나 등록되지 않은 도메인이면 실패 */
export function loadKakaoMaps(): Promise<KakaoMaps> {
  loading ??= new Promise<KakaoMaps>((resolve, reject) => {
    const key = import.meta.env.VITE_KAKAO_MAP_KEY
    if (!key) {
      reject(new Error('VITE_KAKAO_MAP_KEY 가 없음'))
      return
    }
    const script = document.createElement('script')
    const fail = (reason: string) => {
      window.clearTimeout(timer)
      script.remove()
      loading = null // 다음에 화면을 열 때 다시 시도
      reject(new Error(reason))
    }
    const timer = window.setTimeout(() => fail('카카오맵 로딩 시간 초과'), LOAD_TIMEOUT_MS)
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`
    script.async = true
    script.onerror = () => fail('카카오맵 SDK 를 불러오지 못함 (키·도메인 등록 확인)')
    script.onload = () => {
      const maps = window.kakao?.maps
      if (!maps) return fail('카카오맵 SDK 가 비어 있음')
      maps.load(() => {
        window.clearTimeout(timer)
        resolve(maps)
      })
    }
    document.head.appendChild(script)
  })
  return loading
}
