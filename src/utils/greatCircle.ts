import type { LatLng } from '../types/trip'

const toRad = (deg: number) => (deg * Math.PI) / 180
const toDeg = (rad: number) => (rad * 180) / Math.PI

/**
 * İki nokta arasındaki büyük daire yayını noktalara böler.
 *
 * Tokyo → Honolulu gibi 180° boylamını geçen bacaklarda harita kütüphanesi
 * boylamları -180..180 aralığına sararsa çizgi yanlış taraftan (Alaska
 * üzerinden) çizilir. Bu yüzden yay boyunca üretilen noktaların boylamları
 * "unwrap" edilir: her adım önceki noktaya göre sürekli artar/azalır
 * (örn. 139.65 → 170 → 202.1). Leaflet böyle uzun boylamları aynı dünya
 * kopyasında sorunsuz çizer; işaretçiler de aynı kopyada kalır.
 */
export function greatCirclePoints(a: LatLng, b: LatLng, maxSegmentKm = 100): LatLng[] {
  const φ1 = toRad(a.lat)
  const λ1 = toRad(a.lon)
  const φ2 = toRad(b.lat)
  const λ2 = toRad(b.lon)

  // İki nokta arasındaki açısal mesafe (küresel trigonometri)
  const Δσ =
    2 *
    Math.asin(
      Math.min(
        1,
        Math.sqrt(
          Math.sin((φ2 - φ1) / 2) ** 2 +
            Math.cos(φ1) * Math.cos(φ2) * Math.sin((λ2 - λ1) / 2) ** 2
        )
      )
    )

  // Çok yakın noktalar: ara noktaya gerek yok
  if (Δσ < 1e-9) return [a, b]

  const stepCount = Math.max(2, Math.ceil((Δσ * 6371) / maxSegmentKm))
  const points: LatLng[] = []

  // Başlangıç boylamı: unwrap Zinciri b'den geriye doğru hesaplanır,
  // sonra tüm dizinin sürekli olması için normalize edilir.
  const raw: LatLng[] = []
  for (let i = 0; i <= stepCount; i++) {
    const f = i / stepCount

    // Slerp (spherical linear interpolation) — büyük daire üzerinde ara nokta
    const sinΔσ = Math.sin(Δσ)
    const A = Math.sin((1 - f) * Δσ) / sinΔσ
    const B = Math.sin(f * Δσ) / sinΔσ

    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2)
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2)
    const z = A * Math.sin(φ1) + B * Math.sin(φ2)

    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)))
    // atan2 sonucu -180..180 aralığında; unwrap daha aşağıda yapılır
    let lon = toDeg(Math.atan2(y, x))

    // İlk noktadan itibaren en kısa boylam adımını seç (unwrap)
    if (raw.length > 0) {
      const prev = raw[raw.length - 1].lon
      while (lon - prev > 180) lon -= 360
      while (lon - prev < -180) lon += 360
    }
    raw.push({ lat, lon })
  }

  // Diziyi başlangıç noktasının orijinal boylamına göre kaydır; böylece
  // çizgi her zaman a'nın bulunduğu dünya kopyasında başlar.
  const lonShift = Math.round((a.lon - raw[0].lon) / 360) * 360
  for (const p of raw) {
    points.push({ lat: p.lat, lon: p.lon + lonShift })
  }

  return points
}
