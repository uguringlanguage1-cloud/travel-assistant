import { useRef } from 'react'
import type { Trip } from '../types/trip'
import { haversineKm } from '../utils/distance'

interface TripListProps {
  trips: Trip[]
  activeTripId: string | null
  onOpen: (id: string) => void
  onNew: () => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  onExportAll: () => void
  onImport: (file: File) => void
}

function tripTotalKm(trip: Trip): number | null {
  const end = trip.sameAsStart ? trip.start : trip.end
  if (!trip.start || !end) return null
  const path = [trip.start, ...trip.stops, end]
  let total = 0
  for (let i = 1; i < path.length; i++) total += haversineKm(path[i - 1], path[i])
  return total
}

/**
 * Kayıtlı gezilerin listesi: aç, çoğalt, sil; JSON dışa/içe aktarma.
 */
export function TripList({
  trips,
  activeTripId,
  onOpen,
  onNew,
  onDelete,
  onDuplicate,
  onExportAll,
  onImport,
}: TripListProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  const sorted = [...trips].sort((a, b) => b.updatedAt - a.updatedAt)

  return (
    <div className="trip-list">
      <div className="trip-list__actions">
        <button type="button" className="btn btn--primary" onClick={onNew}>
          ＋ Yeni Gezi
        </button>
        <button
          type="button"
          className="btn"
          onClick={onExportAll}
          disabled={trips.length === 0}
          title="Tüm gezileri JSON olarak indir"
        >
          ⬇ Dışa aktar
        </button>
        <button type="button" className="btn" onClick={() => fileInputRef.current?.click()}>
          ⬆ İçe aktar
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) onImport(file)
            e.target.value = '' // aynı dosya tekrar seçilebilsin
          }}
        />
      </div>

      {sorted.length === 0 ? (
        <p className="trip-list__empty">
          Henüz gezi yok. "Yeni Gezi" ile ilk rotanızı oluşturun.
        </p>
      ) : (
        <ul className="trip-list__items">
          {sorted.map((trip) => {
            const totalKm = tripTotalKm(trip)
            return (
              <li
                key={trip.id}
                className={`trip-list__item${trip.id === activeTripId ? ' trip-list__item--active' : ''}`}
              >
                <button type="button" className="trip-list__open" onClick={() => onOpen(trip.id)}>
                  <span className="trip-list__name">{trip.name}</span>
                  <span className="trip-list__meta">
                    {trip.stops.length} durak
                    {totalKm !== null && ` • ${totalKm.toFixed(0)} km`}
                    {trip.sameAsStart && ' • ⭯ dönüş aynı'}
                    {trip.optimized && ' • ⚡ sıralandı'}
                  </span>
                  <span className="trip-list__date">
                    {new Date(trip.updatedAt).toLocaleDateString('tr-TR')}
                  </span>
                </button>
                <span className="trip-list__item-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    onClick={() => onDuplicate(trip.id)}
                    aria-label={`${trip.name} gezisini çoğalt`}
                    title="Çoğalt"
                  >
                    ⧉
                  </button>
                  <button
                    type="button"
                    className="icon-btn trip-list__delete"
                    onClick={() => {
                      if (confirm(`"${trip.name}" gezisi silinsin mi?`)) onDelete(trip.id)
                    }}
                    aria-label={`${trip.name} gezisini sil`}
                    title="Sil"
                  >
                    🗑
                  </button>
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
