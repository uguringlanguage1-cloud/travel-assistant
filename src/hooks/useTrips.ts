import { useCallback, useEffect, useRef, useState } from 'react'
import type { Trip } from '../types/trip'
import { newId } from '../utils/id'
import { loadJson, saveJson } from '../utils/storage'

const STORAGE_KEY = 'travel-assistant-trips'

/** Boş bir gezi şablonu oluşturur. */
export function emptyTrip(): Trip {
  const now = Date.now()
  return {
    id: newId(),
    name: 'Yeni Gezi',
    createdAt: now,
    updatedAt: now,
    start: null,
    end: null,
    sameAsStart: true,
    stops: [],
    optimized: false,
  }
}

/**
 * Gezileri localStorage'da tutar. Tüm değişiklikler anında diske yazılır.
 * JSON içe/dışa aktarma desteği vardır.
 */
export function useTrips() {
  const [trips, setTrips] = useState<Trip[]>(() => {
    const saved = loadJson<Trip[]>(STORAGE_KEY, [])
    return Array.isArray(saved) ? saved : []
  })
  const quotaWarningShown = useRef(false)

  useEffect(() => {
    const ok = saveJson(STORAGE_KEY, trips)
    if (!ok && !quotaWarningShown.current) {
      quotaWarningShown.current = true
      alert('Depolama alanı dolu: gezi kaydedilemedi. Eski gezilerden silin.')
    }
  }, [trips])

  const upsertTrip = useCallback((trip: Trip) => {
    setTrips((prev) => {
      const idx = prev.findIndex((t) => t.id === trip.id)
      const updated = { ...trip, updatedAt: Date.now() }
      if (idx === -1) return [...prev, updated]
      const next = [...prev]
      next[idx] = updated
      return next
    })
  }, [])

  const deleteTrip = useCallback((id: string) => {
    setTrips((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const duplicateTrip = useCallback((id: string) => {
    setTrips((prev) => {
      const src = prev.find((t) => t.id === id)
      if (!src) return prev
      const now = Date.now()
      const copy: Trip = {
        ...src,
        id: newId(),
        name: `${src.name} (kopya)`,
        createdAt: now,
        updatedAt: now,
      }
      return [...prev, copy]
    })
  }, [])

  /** Gezileri JSON dosyası olarak indirir. */
  const exportTrips = useCallback((ids?: string[]) => {
    const source = ids ? trips.filter((t) => ids.includes(t.id)) : trips
    const payload = {
      app: 'travel-assistant',
      version: 1,
      exportedAt: new Date().toISOString(),
      trips: source,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `gezi-planlari-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [trips])

  /** JSON dosyasından gezileri içe aktarır; kimlik çakışmasında yeni ID verilir. */
  const importTrips = useCallback((file: File): Promise<number> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onerror = () => reject(new Error('Dosya okunamadı'))
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as { trips?: Trip[] } | Trip[]
          const incoming = Array.isArray(parsed) ? parsed : (parsed.trips ?? [])
          if (!Array.isArray(incoming)) throw new Error('Geçersiz biçim')

          let added = 0
          setTrips((prev) => {
            const next = [...prev]
            const existingIds = new Set(prev.map((t) => t.id))
            for (const raw of incoming) {
              if (!raw || typeof raw !== 'object' || !raw.start) continue
              const trip: Trip = { ...raw }
              if (existingIds.has(trip.id)) {
                trip.id = newId() // aynı gezi iki kez eklenmesin
              }
              existingIds.add(trip.id)
              trip.updatedAt = Date.now()
              next.push(trip)
              added++
            }
            return next
          })
          resolve(added)
        } catch (err) {
          reject(err instanceof Error ? err : new Error('JSON çözülemedi'))
        }
      }
      reader.readAsText(file)
    })
  }, [])

  return { trips, upsertTrip, deleteTrip, duplicateTrip, exportTrips, importTrips }
}
