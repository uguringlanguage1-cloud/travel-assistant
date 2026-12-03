import type { Location } from '../types/trip'
import { haversineKm } from './distance'

/** Rotanın toplam kuş uçuşu uzunluğu (km): start → stops → end. */
export function routeLengthKm(start: Location, stops: Location[], end: Location): number {
  const path = [start, ...stops, end]
  let total = 0
  for (let i = 1; i < path.length; i++) {
    total += haversineKm(path[i - 1], path[i])
  }
  return total
}

/**
 * Durakları en kısa toplam mesafeye göre sıralar.
 * - 8 durağa kadar: tüm permütasyonları dener (optimal sonuç)
 * - Daha fazlasında: en yakın komşu sezgisel yöntemi
 *
 * Başlangıç noktası sabittir; sıralama yalnızca duraklara uygulanır.
 * Dönüş noktası (end) toplam maliyete dahildir.
 */
export function optimizeStops(start: Location, stops: Location[], end: Location): Location[] {
  if (stops.length <= 1) return [...stops]

  if (stops.length <= 8) {
    return bruteForceOrder(start, stops, end)
  }
  return nearestNeighborOrder(start, stops)
}

/** 8! = 40.320 permütasyon — ms düzeyinde biter. */
function bruteForceOrder(start: Location, stops: Location[], end: Location): Location[] {
  let bestOrder: Location[] = []
  let bestCost = Infinity

  const indices = stops.map((_, i) => i)
  const perm = (arr: number[]): number[][] => {
    if (arr.length <= 1) return [arr]
    const result: number[][] = []
    for (let i = 0; i < arr.length; i++) {
      const rest = [...arr.slice(0, i), ...arr.slice(i + 1)]
      for (const p of perm(rest)) {
        result.push([arr[i], ...p])
      }
    }
    return result
  }

  for (const order of perm(indices)) {
    const candidate = order.map((i) => stops[i])
    const cost = routeLengthKm(start, candidate, end)
    if (cost < bestCost) {
      bestCost = cost
      bestOrder = candidate
    }
  }
  return bestOrder
}

/** En yakın komşu: her adımda kalan en yakın durağa git. */
function nearestNeighborOrder(start: Location, stops: Location[]): Location[] {
  const remaining = [...stops]
  const ordered: Location[] = []
  let current = start

  while (remaining.length > 0) {
    let bestIdx = 0
    let bestDist = Infinity
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(current, remaining[i])
      if (d < bestDist) {
        bestDist = d
        bestIdx = i
      }
    }
    current = remaining[bestIdx]
    ordered.push(current)
    remaining.splice(bestIdx, 1)
  }
  return ordered
}
