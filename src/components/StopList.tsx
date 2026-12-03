import type { Location } from '../types/trip'

interface StopListProps {
  stops: Location[]
  onMoveUp: (index: number) => void
  onMoveDown: (index: number) => void
  onRemove: (index: number) => void
}

/**
 * Aradaki durakların sıralı listesi.
 * Sıralama sürükle-bırak değil, yukarı/aşağı düğmeleriyle yapılır
 * (dokunmatik ekranda daha erişilebilir).
 */
export function StopList({ stops, onMoveUp, onMoveDown, onRemove }: StopListProps) {
  if (stops.length === 0) {
    return <p className="stop-list__empty">Henüz durak eklenmedi.</p>
  }

  return (
    <ul className="stop-list">
      {stops.map((stop, i) => (
        <li key={stop.id} className="stop-list__item">
          <span className="stop-list__order">{i + 1}</span>
          <span className="stop-list__name" title={stop.displayName}>
            {stop.name}
          </span>
          <span className="stop-list__actions">
            <button
              type="button"
              className="icon-btn"
              onClick={() => onMoveUp(i)}
              disabled={i === 0}
              aria-label={`${stop.name} durakını yukarı taşı`}
              title="Yukarı taşı"
            >
              ↑
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onMoveDown(i)}
              disabled={i === stops.length - 1}
              aria-label={`${stop.name} durakını aşağı taşı`}
              title="Aşağı taşı"
            >
              ↓
            </button>
            <button
              type="button"
              className="icon-btn"
              onClick={() => onRemove(i)}
              aria-label={`${stop.name} durakını sil`}
              title="Sil"
            >
              ✕
            </button>
          </span>
        </li>
      ))}
    </ul>
  )
}
