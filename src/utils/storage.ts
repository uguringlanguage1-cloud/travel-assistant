/**
 * localStorage yardımcıları. Kota dolması veya erişim engeli (gizli mod,
 * çerezler kapalı) durumlarında uygulama çökmeden çalışmaya devam eder.
 */

export function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return JSON.parse(raw) as T
  } catch (err) {
    console.warn(`"${key}" okunamadı:`, err)
    return fallback
  }
}

export function saveJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (err) {
    console.warn(`"${key}" kaydedilemedi:`, err)
    return false
  }
}

export function removeKey(key: string): void {
  try {
    localStorage.removeItem(key)
  } catch (err) {
    console.warn(`"${key}" silinemedi:`, err)
  }
}
