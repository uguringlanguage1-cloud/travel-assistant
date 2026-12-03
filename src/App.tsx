import { useCallback, useState } from 'react'
import type { Trip } from './types/trip'
import { emptyTrip, useTrips } from './hooks/useTrips'
import { TripList } from './components/TripList'
import { TripEditor } from './components/TripEditor'
import { MapView } from './components/MapView'

type Screen = 'list' | 'edit'
type MobileTab = 'editor' | 'map'

/**
 * Uygulama kökü: gezi listesi ↔ düzenleyici akışı.
 * Mobilde düzenleyici ve harita sekmelerle ayrılır; masaüstünde yan yana.
 */
export default function App() {
  const { trips, upsertTrip, deleteTrip, duplicateTrip, exportTrips, importTrips } = useTrips()
  const [screen, setScreen] = useState<Screen>('list')
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null)
  const [mobileTab, setMobileTab] = useState<MobileTab>('editor')
  const [importMessage, setImportMessage] = useState<string | null>(null)

  const handleNew = useCallback(() => {
    setActiveTrip(emptyTrip())
    setScreen('edit')
    setMobileTab('editor')
  }, [])

  const handleOpen = useCallback(
    (id: string) => {
      const trip = trips.find((t) => t.id === id)
      if (trip) {
        setActiveTrip(trip)
        setScreen('edit')
        setMobileTab('editor')
      }
    },
    [trips]
  )

  const handleSave = useCallback(() => {
    if (activeTrip) {
      upsertTrip(activeTrip)
      setScreen('list')
      setActiveTrip(null)
    }
  }, [activeTrip, upsertTrip])

  const handleImport = useCallback(
    (file: File) => {
      importTrips(file)
        .then((count) => setImportMessage(`${count} gezi içe aktarıldı.`))
        .catch((err: Error) => setImportMessage(`İçe aktarma hatası: ${err.message}`))
        .finally(() => {
          window.setTimeout(() => setImportMessage(null), 4000)
        })
    },
    [importTrips]
  )

  if (screen === 'list') {
    return (
      <div className="app">
        <header className="app__header">
          <h1 className="app__title">🗺️ Tatil Rota Planlayıcı</h1>
        </header>
        {importMessage && <div className="app__notice">{importMessage}</div>}
        <main className="app__main">
          <TripList
            trips={trips}
            activeTripId={null}
            onOpen={handleOpen}
            onNew={handleNew}
            onDelete={deleteTrip}
            onDuplicate={duplicateTrip}
            onExportAll={() => exportTrips()}
            onImport={handleImport}
          />
        </main>
        <footer className="app__footer">
          <p>
            Konum araması{' '}
            <a
              href="https://operations.osmfoundation.org/policies/nominatim/"
              target="_blank"
              rel="noreferrer"
            >
              Nominatim
            </a>{' '}
            ile yapılır; harita ve konum verileri{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
            >
              © OpenStreetMap katkıda bulunanları
            </a>{' '}
            ’na aittir.
          </p>
        </footer>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app__header app__header--editor">
        <button type="button" className="btn btn--small" onClick={() => setScreen('list')}>
          ← Geziler
        </button>
        <h1 className="app__title app__title--small">{activeTrip?.name ?? 'Gezi'}</h1>
      </header>

      <div className="app__tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'editor'}
          className={`app__tab${mobileTab === 'editor' ? ' app__tab--active' : ''}`}
          onClick={() => setMobileTab('editor')}
        >
          ✏️ Düzenle
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'map'}
          className={`app__tab${mobileTab === 'map' ? ' app__tab--active' : ''}`}
          onClick={() => setMobileTab('map')}
        >
          🗺️ Harita
        </button>
      </div>

      <main className="app__split">
        <section
          className={`app__pane app__pane--editor${mobileTab === 'editor' ? ' app__pane--visible' : ''}`}
          aria-hidden={mobileTab !== 'editor'}
        >
          {activeTrip && (
            <TripEditor trip={activeTrip} onChange={setActiveTrip} onSaved={handleSave} />
          )}
        </section>
        <section
          className={`app__pane app__pane--map${mobileTab === 'map' ? ' app__pane--visible' : ''}`}
          aria-hidden={mobileTab !== 'map'}
        >
          {activeTrip && <MapView trip={activeTrip} />}
        </section>
      </main>
    </div>
  )
}
