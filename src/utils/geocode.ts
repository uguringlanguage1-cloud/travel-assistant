import { newId } from './id'
import type { PlaceResult } from '../types/trip'

/**
 * Nominatim arama istekleri için merkezi hız sınırlayıcı.
 * Politikaya göre uygulama genelinde saniyede en fazla 1 istek gönderilir.
 * (https://operations.osmfoundation.org/policies/nominatim/)
 */
let lastRequestAt = 0
const MIN_INTERVAL_MS = 1000

export async function rateLimitedDelay(): Promise<void> {
  const now = Date.now()
  const wait = lastRequestAt + MIN_INTERVAL_MS - now
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait))
  lastRequestAt = Date.now()
}

/** Arama önbellek anahtarı: boşluklar temizlenir, küçük harfe çevrilir. */
export function cacheKey(query: string): string {
  return query.trim().toLowerCase()
}

/**
 * Nominatim'de yer arar. Tarayıcı User-Agent başlığını ayarlayamaz;
 * Nominatim, GitHub Pages üzerinde çalışan bir uygulamada Referer
 * başlığına göre kimliklendirir (no-referrer politikası kullanılmaz).
 */
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<PlaceResult[]> {
  const q = query.trim()
  if (!q) return []

  const params = new URLSearchParams({
    q,
    format: 'jsonv2',
    limit: '5',
    'accept-language': 'tr',
  })

  await rateLimitedDelay()

  const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!res.ok) {
    throw new Error(`Nominatim isteği başarısız (HTTP ${res.status})`)
  }

  const data = (await res.json()) as Array<{
    place_id: number
    display_name: string
    lat: string
    lon: string
  }>

  return data.map((item) => {
    // display_name "Parça 1, Parça 2, ..." biçiminde; kısa ad için ilk parça
    const name = item.display_name.split(',')[0]?.trim() || item.display_name
    return {
      id: newId(),
      name,
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
    }
  })
}
