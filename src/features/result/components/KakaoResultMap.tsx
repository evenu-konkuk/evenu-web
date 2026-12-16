import { useEffect, useRef } from 'react'
import type { KakaoLatLng, KakaoMap, KakaoMaps, KakaoOverlay } from '../kakaoMap'
import type { ResultMapProps } from './SimpleResultMap'

interface KakaoResultMapProps extends ResultMapProps {
  maps: KakaoMaps
}

interface RankMarker {
  overlay: KakaoOverlay
  button: HTMLButtonElement
  position: KakaoLatLng
}

const BOUNDS_PADDING = 28

const MARKER_CLASS = 'flex cursor-pointer items-center justify-center rounded-full font-heading font-bold shadow-md'
const SELECTED_CLASS = `${MARKER_CLASS} h-8 w-8 border-2 border-background-50 bg-primary-500 text-[11.5px] text-background-50`
const DEFAULT_CLASS = `${MARKER_CLASS} h-6 w-6 border border-background-300 bg-background-50 text-[10px] text-foreground-700`
const ORIGIN_CLASS =
  'flex h-6 w-6 items-center justify-center rounded-full bg-foreground-950 font-heading text-[9.5px] font-bold text-background-50 shadow-sm'

/** 카카오맵 위에 추천 후보(순위)와 내 출발지를 표시 */
export default function KakaoResultMap({
  maps,
  recommendations,
  selectedIndex,
  onSelect,
  myOrigin,
}: KakaoResultMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<KakaoMap | null>(null)
  const markersRef = useRef<RankMarker[]>([])

  // 지도와 마커 만들기: 모든 지점이 한눈에 보이게 맞춤
  useEffect(() => {
    const container = containerRef.current
    const points = [...recommendations, ...(myOrigin ? [myOrigin] : [])]
    if (!container || points.length === 0) return

    const map = new maps.Map(container, { center: new maps.LatLng(points[0].lat, points[0].lng), level: 5 })
    mapRef.current = map

    markersRef.current = recommendations.map((rec, index) => {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = String(rec.rank)
      button.setAttribute('aria-label', `${rec.rank}순위 ${rec.place_name} 보기`)
      button.addEventListener('click', () => onSelect(index))
      const position = new maps.LatLng(rec.lat, rec.lng)
      const overlay = new maps.CustomOverlay({ position, content: button, clickable: true, xAnchor: 0.5, yAnchor: 0.5 })
      overlay.setMap(map)
      return { overlay, button, position }
    })

    if (myOrigin) {
      const label = document.createElement('span')
      label.className = ORIGIN_CLASS
      label.textContent = '나'
      new maps.CustomOverlay({
        position: new maps.LatLng(myOrigin.lat, myOrigin.lng),
        content: label,
        xAnchor: 0.5,
        yAnchor: 0.5,
      }).setMap(map)
    }

    if (points.length > 1) {
      const bounds = new maps.LatLngBounds()
      points.forEach((p) => bounds.extend(new maps.LatLng(p.lat, p.lng)))
      map.setBounds(bounds, BOUNDS_PADDING, BOUNDS_PADDING, BOUNDS_PADDING, BOUNDS_PADDING)
    }

    return () => {
      mapRef.current = null
      markersRef.current = []
      container.replaceChildren()
    }
  }, [maps, recommendations, myOrigin, onSelect])

  // 선택한 후보 강조. 지도를 움직여서 안 보이면 그쪽으로 이동
  useEffect(() => {
    markersRef.current.forEach(({ overlay, button, position }, index) => {
      const isSelected = index === selectedIndex
      button.className = isSelected ? SELECTED_CLASS : DEFAULT_CLASS
      overlay.setZIndex(isSelected ? 2 : 1)
      if (isSelected && mapRef.current && !mapRef.current.getBounds().contain(position)) mapRef.current.panTo(position)
    })
  }, [selectedIndex, maps, recommendations, myOrigin, onSelect])

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="추천 장소 지도"
      className="relative isolate aspect-[2/1] w-full overflow-hidden rounded-2xl border border-background-200 bg-background-100"
    />
  )
}
