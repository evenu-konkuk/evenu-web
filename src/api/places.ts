import { apiFetch } from './client'

export interface Place {
  place_id: string
  place_name: string
  /** 예: "교통,수송 > 지하철,전철 > 수도권2호선" */
  category_name: string
  road_address: string
  address: string
  lat: number
  lng: number
}

export interface PlaceList {
  places: Place[]
}

/** 카카오 키워드 장소 검색 (GET /api/v1/places/search) */
export function searchPlaces(query: string, init?: RequestInit) {
  const params = new URLSearchParams({ query })
  return apiFetch<PlaceList>(`/api/v1/places/search?${params}`, init)
}
