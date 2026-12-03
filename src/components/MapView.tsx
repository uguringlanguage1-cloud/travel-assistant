import { useMemo } from 'react'
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import type { Trip } from '../types/trip'
import { greatCirclePoints } from '../utils/greatCircle'

interface MapViewProps {
  trip: Trip
}

/** Numaralı işaretçi simgesi (divIcon ile HTML etiket). */
function numberedIcon(n: number, kind: 'start' | 'end' | 'stop'): L.DivIcon {
  const cls =
    kind === 'start' ? 'marker marker--start' : kind === 'end' ? 'marker marker--end' : 'marker'
  return L.divIcon({
    className: 'marker-wrapper',
    html: `<div class="${cls}">${n}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -16],
  })
}

/** Tüm rota noktaları görünür olsun diye haritayı sığdırır. */
function FitBounds({ points }: { points: [number, number][] }) {
  const map = useMap()
  if (points.length > 1) {
    map.fitBounds(L.latLngBounds(points), { padding: [40, 40] })
  } else if (points.length === 1) {
    map.setView(points[0], 10)
  }
  return null
}

/**
 * Rota haritası: OSM kiremitleri, numaralı işaretçiler ve büyük daire
 * yaylarından oluşan rota çizgisi. Antimeridian geçen bacaklar boylam
 * unwrap ile kesintisiz çizilir (işaretçilerle aynı dünya kopyasında).
 */
export function MapView({ trip }: MapViewProps) {
  const end = trip.sameAsStart ? trip.start : trip.end

  const { markerPoints, polylines } = useMemo(() => {
    const markers: { pos: [number, number]; n: number; kind: 'start' | 'end' | 'stop'; name: string }[] = []
    const lines: [number, number][][] = []

    if (trip.start && end) {
      const path = [trip.start, ...trip.stops, end]
      path.forEach((loc, i) => {
        const kind = i === 0 ? 'start' : i === path.length - 1 ? 'end' : 'stop'
        // sameAsStart iken son nokta da 1 numarayla gösterilir
        const n = kind === 'end' && trip.sameAsStart ? 1 : kind === 'start' ? 1 : i + 1
        markers.push({ pos: [loc.lat, loc.lon], n, kind, name: loc.name })
      })

      // Bacak bazında büyük daire yayları
      for (let i = 1; i < path.length; i++) {
        const pts = greatCirclePoints(path[i - 1], path[i])
        lines.push(pts.map((p) => [p.lat, p.lon] as [number, number]))
      }
    }

    return { markerPoints: markers, polylines: lines }
  }, [trip, end])

  if (!trip.start || !end) {
    return (
      <div className="map-view map-view--placeholder">
        <p>Harita için başlangıç noktası seçin.</p>
      </div>
    )
  }

  const allPoints: [number, number][] = polylines.flat()
  const lastMarker = markerPoints[markerPoints.length - 1]

  return (
    <div className="map-view">
      <MapContainer
        center={[39.9, 35.2]} // Türkiye geneli (yoksa fitBounds devreye girer)
        zoom={6}
        scrollWheelZoom
        className="map-view__map"
        worldCopyJump={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> katkıda bulunanlar'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={allPoints} />

        {polylines.map((pts, i) => (
          <Polyline key={i} positions={pts} pathOptions={{ color: '#2e7d32', weight: 3 }} />
        ))}

        {markerPoints.map((m) => (
          <Marker
            key={`${m.name}-${m.pos[0]}-${m.pos[1]}-${m.n}`}
            position={m.pos}
            icon={numberedIcon(m.n, m.kind)}
          >
            <Popup>
              <strong>
                {m.n}. durak{m.kind === 'end' && trip.sameAsStart ? ' (dönüş)' : ''}
              </strong>
              <br />
              {m.name}
            </Popup>
          </Marker>
        ))}

        {/* Antimeridian geçişlerinde işaretçinin kaydığı kopyayı çiz */}
        {lastMarker && lastMarker.pos[1] > 180 && (
          <Marker
            position={[lastMarker.pos[0], lastMarker.pos[1] - 360]}
            icon={numberedIcon(lastMarker.n, 'end')}
          >
            <Popup>
              <strong>{lastMarker.n}. durak (dönüş)</strong>
              <br />
              {lastMarker.name}
            </Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  )
}
