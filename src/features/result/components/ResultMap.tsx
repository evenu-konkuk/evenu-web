import { useEffect, useState } from 'react'
import { loadKakaoMaps, type KakaoMaps } from '../kakaoMap'
import KakaoResultMap from './KakaoResultMap'
import SimpleResultMap, { type ResultMapProps } from './SimpleResultMap'

/** 추천 후보 지도: 카카오맵을 보여주고, 불러오지 못하면 간단한 그림으로 대신함 */
export default function ResultMap(props: ResultMapProps) {
  const [maps, setMaps] = useState<KakaoMaps | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    loadKakaoMaps()
      .then((loaded) => {
        if (active) setMaps(loaded)
      })
      .catch((error) => {
        console.warn(error)
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [])

  if (failed) return <SimpleResultMap {...props} />
  if (!maps) {
    return (
      <div className="flex aspect-[2/1] w-full items-center justify-center rounded-2xl border border-background-200 bg-background-100 text-[11.5px] text-foreground-400">
        지도를 불러오는 중이에요…
      </div>
    )
  }
  return <KakaoResultMap maps={maps} {...props} />
}
