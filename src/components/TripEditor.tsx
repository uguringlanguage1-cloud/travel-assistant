import { useMemo, useState } from 'react'
import type { Location, PlaceResult, Trip } from '../types/trip'
import { newId } from '../utils/id'
import { haversineKm } from '../utils/distance'
import { optimizeStops } from '../utils/optimizer'
import { greatCirclePoints } from '../utils/greatCircle'
import { LocationSearch } from './LocationSearch'
import { StopList } from './StopList'

interface TripEditorProps {
  trip: Trip
  onChange: (trip: Trip) => void
  onSaved: () => void
}

function toLocation(place: PlaceResult): Location {
  return {
    id: newId(),
    name: place.name,
    displayName: place.displayName,
    lat: place.lat,
    lon: place.lon,
  }
}

/**
 * Gezi düzenleyici: başlangıç/dönüş noktası, "başlangıçla aynı" seçeneği,
 * aradaki duraklar ve en kısa sıralama.
 * Değişiklikler anında üst bileşene iletilir; "Kaydet" kalıcı hale getirir.
 */
export function TripEditor({ trip, onChange, onSaved }: TripEditorProps) {
  const [nameError, setNameError] = useState<string | null>(null)

  // Rota noktaları: start → stops → end (sameAsStart iken end = start)
  const effectiveEnd = trip.sameAsStart ? trip.start : trip.end

  const legDistances = useMemo(() => {
    if (!trip.start || !effectiveEnd) return null
    const path = [trip.start, ...trip.stops, effectiveEnd]
    const legs: number[] = []
    let total = 0
    for (let i = 1; i < path.length; i++) {
      const d = haversineKm(path[i - 1], path[i])
      legs.push(d)
      total += d
    }
    return { legs, total }
  }, [trip.start, trip.stops, effectiveEnd])

  const setName = (name: string) => {
    onChange({ ...trip, name })
  }

  const handleSameAsStart = (checked: boolean) => {
    onChange({ ...trip, sameAsStart: checked, optimized: false })
  }

  const handleOptimize = () => {
    if (!trip.start || !effectiveEnd || trip.stops.length < 2) return
    const ordered = optimizeStops(trip.start, trip.stops, effectiveEnd)
    onChange({ ...trip, stops: ordered, optimized: true })
  }

  const handleSave = () => {
    if (!trip.start) {
      setNameError('Kaydetmeden önce bir başlangıç noktası seçin.')
      return
    }
    setNameError(null)
    onSaved()
  }

  return (
    <div className="trip-editor">
      <div className="trip-editor__section">
        <label className="trip-editor__label" htmlFor="trip-name">
          Gezi adı
        </label>
        <input
          id="trip-name"
          className="trip-editor__name-input"
          type="text"
          value={trip.name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Örn. Kapadokya Hafta Sonu"
        />
      </div>

      <div className="trip-editor__section">
        <h3 className="trip-editor__heading">Başlangıç</h3>
        {trip.start ? (
          <div className="trip-editor__chosen">
            <span className="trip-editor__chosen-name">{trip.start.name}</span>
            <span className="trip-editor__chosen-full">{trip.start.displayName}</span>
            <button
              type="button"
              className="btn btn--small"
              onClick={() => onChange({ ...trip, start: null, optimized: false })}
            >
              Değiştir
            </button>
          </div>
        ) : (
          <LocationSearch
            label="Nereden başlıyorsunuz?"
            onSelect={(place) => onChange({ ...trip, start: toLocation(place), optimized: false })}
          />
        )}
      </div>

      <div className="trip-editor__section">
        <label className="trip-editor__checkbox">
          <input
            type="checkbox"
            checked={trip.sameAsStart}
            onChange={(e) => handleSameAsStart(e.target.checked)}
          />
          Dönüş noktası başlangıçla aynı olsun
        </label>

        {!trip.sameAsStart && (
          <>
            <h3 className="trip-editor__heading">Dönüş</h3>
            {trip.end ? (
              <div className="trip-editor__chosen">
                <span className="trip-editor__chosen-name">{trip.end.name}</span>
                <span className="trip-editor__chosen-full">{trip.end.displayName}</span>
                <button
                  type="button"
                  className="btn btn--small"
                  onClick={() => onChange({ ...trip, end: null, optimized: false })}
                >
                  Değiştir
                </button>
              </div>
            ) : (
              <LocationSearch
                label="Nerede bitiriyorsunuz?"
                onSelect={(place) =>
                  onChange({ ...trip, end: toLocation(place), optimized: false })
                }
              />
            )}
          </>
        )}
      </div>

      <div className="trip-editor__section">
        <div className="trip-editor__stops-header">
          <h3 className="trip-editor__heading">Aradaki duraklar ({trip.stops.length})</h3>
          <button
            type="button"
            className="btn btn--small"
            onClick={handleOptimize}
            disabled={trip.stops.length < 2 || !trip.start}
            title={
              trip.stops.length >= 2 && trip.stops.length <= 8
                ? 'Tüm sıralamalar denenir (en kısa bulunur)'
                : 'En yakın komşu yöntemiyle sıralanır'
            }
          >
            ⚡ En kısa sıraya diz
          </button>
        </div>

        <StopList
          stops={trip.stops}
          onMoveUp={(i) => {
            const stops = [...trip.stops]
            ;[stops[i - 1], stops[i]] = [stops[i], stops[i - 1]]
            onChange({ ...trip, stops, optimized: false })
          }}
          onMoveDown={(i) => {
            const stops = [...trip.stops]
            ;[stops[i], stops[i + 1]] = [stops[i + 1], stops[i]]
            onChange({ ...trip, stops, optimized: false })
          }}
          onRemove={(i) => {
            const stops = trip.stops.filter((_, idx) => idx !== i)
            onChange({ ...trip, stops, optimized: false })
          }}
        />

        <div className="trip-editor__add-stop">
          <LocationSearch
            label="Durak ekle"
            hint="Sonuçlardan birine tıklayınca durak listeye eklenir."
            onSelect={(place) => {
              onChange({ ...trip, stops: [...trip.stops, toLocation(place)], optimized: false })
            }}
          />
        </div>
      </div>

      {legDistances && (
        <div className="trip-editor__distances">
          <h3 className="trip-editor__heading">Mesafeler (kuş uçuşu)</h3>
          <ul className="trip-editor__leg-list">
            {(() => {
              const path = [trip.start!, ...trip.stops, effectiveEnd!]
              return path.slice(0, -1).map((from, i) => {
                const to = path[i + 1]
                const pts = greatCirclePoints(from, to)
                const crossesAntimeridian = pts.some((p) => p.lon > 180 || p.lon < -180)
                return (
                  <li key={`${from.id}-${to.id}`} className="trip-editor__leg">
                    <span>
                      {i + 1}. {from.name} → {to.name}
                      {crossesAntimeridian && ' 🌏'}
                    </span>
                    <span className="trip-editor__leg-km">{legDistances.legs[i].toFixed(1)} km</span>
                  </li>
                )
              })
            })()}
          </ul>
          <p className="trip-editor__total">
            Toplam: <strong>{legDistances.total.toFixed(1)} km</strong>
          </p>
        </div>
      )}

      {nameError && <p className="trip-editor__error">{nameError}</p>}

      <div className="trip-editor__actions">
        <button type="button" className="btn btn--primary" onClick={handleSave}>
          💾 Kaydet
        </button>
      </div>
    </div>
  )
}
