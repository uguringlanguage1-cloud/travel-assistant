/**
 * greatCircle util'inin hızlı doğrulaması (Node ile çalıştırılır):
 *   node scripts/test-great-circle.mjs
 *
 * Tokyo → Honolulu yayının 180° boylamını kesintisiz geçmesi beklenir;
 * noktalar tek dünya kopyasında kalır (boylamlar unwrap edilir, örn. 202.1).
 */
const toRad = (d) => (d * Math.PI) / 180
const toDeg = (r) => (r * 180) / Math.PI

function greatCirclePoints(a, b, maxSegmentKm = 100) {
  const φ1 = toRad(a.lat)
  const λ1 = toRad(a.lon)
  const φ2 = toRad(b.lat)
  const λ2 = toRad(b.lon)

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

  if (Δσ < 1e-9) return [a, b]

  const stepCount = Math.max(2, Math.ceil((Δσ * 6371) / maxSegmentKm))
  const raw = []
  for (let i = 0; i <= stepCount; i++) {
    const f = i / stepCount
    const sinΔσ = Math.sin(Δσ)
    const A = Math.sin((1 - f) * Δσ) / sinΔσ
    const B = Math.sin(f * Δσ) / sinΔσ

    const x = A * Math.cos(φ1) * Math.cos(λ1) + B * Math.cos(φ2) * Math.cos(λ2)
    const y = A * Math.cos(φ1) * Math.sin(λ1) + B * Math.cos(φ2) * Math.sin(λ2)
    const z = A * Math.sin(φ1) + B * Math.sin(φ2)

    const lat = toDeg(Math.atan2(z, Math.sqrt(x * x + y * y)))
    let lon = toDeg(Math.atan2(y, x))

    if (raw.length > 0) {
      const prev = raw[raw.length - 1].lon
      while (lon - prev > 180) lon -= 360
      while (lon - prev < -180) lon += 360
    }
    raw.push({ lat, lon })
  }

  const lonShift = Math.round((a.lon - raw[0].lon) / 360) * 360
  return raw.map((p) => ({ lat: p.lat, lon: p.lon + lonShift }))
}

// ---- Testler ----
let failed = 0
function expect(cond, msg) {
  if (cond) {
    console.log(`  ✓ ${msg}`)
  } else {
    console.error(`  ✗ HATA: ${msg}`)
    failed++
  }
}

// Test 1: Tokyo → Honolulu
console.log('Test 1: Tokyo → Honolulu (antimeridian geçişi)')
const tokyo = { lat: 35.6762, lon: 139.6503 }
const honolulu = { lat: 21.3069, lon: -157.8583 }
const pts = greatCirclePoints(tokyo, honolulu)

expect(pts[0].lon === tokyo.lon, `ilk nokta Tokyo boylamı (${pts[0].lon})`)
expect(
  pts[pts.length - 1].lon > 180,
  `son nokta unwrap edilmiş: ${pts[pts.length - 1].lon.toFixed(1)} (202 civarı beklenir)`
)
expect(
  Math.abs(pts[pts.length - 1].lon - (honolulu.lon + 360)) < 0.01,
  'son nokta Honolulu ile aynı yeri gösterir (+360 kaydırılmış)'
)

// Süreklilik: ardışık boylam farkları 180°'den küçük olmalı (kesinti yok)
let maxJump = 0
for (let i = 1; i < pts.length; i++) {
  const jump = Math.abs(pts[i].lon - pts[i - 1].lon)
  if (jump > maxJump) maxJump = jump
}
expect(maxJump < 20, `ardışık boylam farkları küçük (en büyük sıçrama: ${maxJump.toFixed(2)}°)`)

// Yay Okyanus üstünden geçmeli: başlangıç azimutu ~87° (doğu-kuzeydoğu),
// vertex (maksimum enlem) 35.8° — yani yay Japonya'dan kuzeye doğru hafif
// kıvrılıp Pasifik üzerinden iner; 40°+ Alaska rotası DEĞİL.
// Orta nokta: 32.4°N, 173.3°E — antimeridian yakınında ama Pasifik'te.
const mid = pts[Math.floor(pts.length / 2)]
expect(
  mid.lat > 30 && mid.lat < 36,
  `yay ortası Pasifik'te: ${mid.lat.toFixed(1)}°N (beklenen ~32.4°, Alaska/50°+ değil)`
)
expect(
  mid.lon > 165 && mid.lon < 180,
  `yay ortası antimeridian yakınında: ${mid.lon.toFixed(1)}°E (beklenen ~173.3°)`
)

// Test 2: Aynı kıtadaki normal bacak bozulmasın
console.log('Test 2: İzmir → Ankara (normal bacak)')
const izmir = { lat: 38.4237, lon: 27.1428 }
const ankara = { lat: 39.9334, lon: 32.8597 }
const pts2 = greatCirclePoints(izmir, ankara)
expect(
  Math.abs(pts2[0].lon - izmir.lon) < 0.01,
  `ilk nokta İzmir boylamı (${pts2[0].lon.toFixed(4)})`
)
expect(Math.abs(pts2[pts2.length - 1].lon - ankara.lon) < 0.01, 'son nokta Ankara boylamı')
expect(Math.abs(pts2[pts2.length - 1].lat - ankara.lat) < 0.01, 'son nokta Ankara enlemi')

// Test 3: Başlangıç negatif boylamdan pozitife geçiş (batıdan doğuya)
console.log('Test 3: New York → Londra (antimeridian geçmez ama unwrap doğru)')
const ny = { lat: 40.7128, lon: -74.006 }
const londra = { lat: 51.5074, lon: -0.1278 }
const pts3 = greatCirclePoints(ny, londra)
let maxJump3 = 0
for (let i = 1; i < pts3.length; i++) {
  const jump = Math.abs(pts3[i].lon - pts3[i - 1].lon)
  if (jump > maxJump3) maxJump3 = jump
}
expect(maxJump3 < 10, `kesintisiz (en büyük sıçrama: ${maxJump3.toFixed(2)}°)`)

if (failed > 0) {
  console.error(`\n${failed} test BAŞARISIZ`)
  process.exit(1)
} else {
  console.log('\nTüm testler geçti ✓')
}
