import { useCallback, useRef, useState } from 'react'
import type { PlaceResult } from '../types/trip'
import { cacheKey, searchPlaces } from '../utils/geocode'
import { loadJson, saveJson } from '../utils/storage'

const CACHE_KEY = 'travel-assistant-geocode-cache'
const CACHE_LIMIT = 200 // en fazla 200 arama kaydı tutulur

type CacheMap = Record<string, PlaceResult[]>

function loadCache(): CacheMap {
  const saved = loadJson<CacheMap>(CACHE_KEY, {})
  return saved && typeof saved === 'object' ? saved : {}
}

/** LRU: en fazla 200 kayıt; en eski kayıtlar düşürülür. */
function trimCache(cache: CacheMap): CacheMap {
  const entries = Object.entries(cache)
  if (entries.length <= CACHE_LIMIT) return cache
  // Kayıt sırası eklenme sırasıdır; baştan (en eski) düşür
  return Object.fromEntries(entries.slice(entries.length - CACHE_LIMIT))
}

function persistCache(cache: CacheMap): void {
  saveJson(CACHE_KEY, trimCache(cache))
}

/**
 * Nominatim arama kancası.
 * - İstek yalnızca kullanıcı Enter'a bastığında veya "Ara" düğmesine
 *   tıkladığında gönderilir (yazarken otomatik arama politikaya aykırıdır).
 * - Sonuçlar önbelleğe alınır (localStorage, en fazla 200 sorgu).
 * - Önbellekteki sorgular ağ isteği hiç yapılmadan döner.
 */
export function useNominatim() {
  const [results, setResults] = useState<PlaceResult[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cacheRef = useRef<CacheMap>(loadCache())
  const activeQueryRef = useRef<string | null>(null)

  const search = useCallback(async (query: string) => {
    const key = cacheKey(query)
    if (!key) {
      setResults([])
      setError(null)
      return
    }

    // Önbellekte varsa ağa hiç çıkmadan göster
    const cached = cacheRef.current[key]
    if (cached) {
      // LRU sırasını tazele: kaydı sona taşı
      const { [key]: _moved, ...rest } = cacheRef.current
      cacheRef.current = { ...rest, [key]: cached }
      persistCache(cacheRef.current)
      setResults(cached)
      setError(null)
      return
    }

    activeQueryRef.current = key
    setLoading(true)
    setError(null)
    try {
      const found = await searchPlaces(query)
      // Eski bir aramanın sonucu geç gelmişse yok say
      if (activeQueryRef.current === key) {
        cacheRef.current = { ...cacheRef.current, [key]: found }
        persistCache(cacheRef.current)
        setResults(found)
      }
    } catch (err) {
      if (activeQueryRef.current === key) {
        setError(err instanceof Error ? err.message : 'Arama başarısız')
        setResults([])
      }
    } finally {
      if (activeQueryRef.current === key) {
        setLoading(false)
        activeQueryRef.current = null
      }
    }
  }, [])

  const clearResults = useCallback(() => {
    setResults([])
    setError(null)
  }, [])

  return { results, loading, error, search, clearResults }
}
