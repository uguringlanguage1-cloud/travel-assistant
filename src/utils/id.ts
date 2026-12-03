/**
 * Benzersiz ID üretimi.
 * crypto.randomUUID yalnızca güvenli bağlamda (HTTPS veya localhost)
 * bulunur; http://192.168.x.x gibi adreslerde çalışmaz. Bu yüzden yedek
 * üretici kullanılır.
 */
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // Yedek: zaman damgası + rastgele sonek
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 11)}`
}
