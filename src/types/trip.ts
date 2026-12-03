/** Coğrafi nokta (enlem/boylam). */
export interface LatLng {
  lat: number
  lon: number
}

/** Uygulamada kullanılan konum kaydı. */
export interface Location extends LatLng {
  id: string
  /** Kullanıcıya görünen kısa ad */
  name: string
  /** Nominatim'in döndürdüğü tam adres */
  displayName: string
}

/** Kayıtlı bir gezi planı. */
export interface Trip {
  id: string
  name: string
  createdAt: number
  updatedAt: number
  /** Başlangıç noktası (henüz seçilmediyse null) */
  start: Location | null
  /** Dönüş noktası (sameAsStart true iken start ile aynı kabul edilir) */
  end: Location | null
  /** Dönüş noktası başlangıçla aynı */
  sameAsStart: boolean
  /** Aradaki duraklar, ziyaret sırasına göre */
  stops: Location[]
  /** "En kısa sıraya diz" ile mi oluşturuldu */
  optimized: boolean
}

/** Nominatim arama sonucundaki bir yer. */
export interface PlaceResult {
  id: string
  /** Kısa etiket (liste halinde gösterilir) */
  name: string
  /** Tam adres */
  displayName: string
  lat: number
  lon: number
}
