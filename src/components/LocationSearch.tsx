import { useState } from 'react'
import type { PlaceResult } from '../types/trip'
import { useNominatim } from '../hooks/useNominatim'

interface LocationSearchProps {
  /** Aranan yer seçildiğinde çağrılır */
  onSelect: (place: PlaceResult) => void
  /** Arama kutusunun konum etiketi */
  label: string
  /** Ana arama mı (başlangıç/dönüş) yoksa durak araması mı — yalnızca ipucu metni */
  hint?: string
}

/**
 * Nominatim yer arama kutusu.
 * Politikaya uygunluk: arama yalnızca Enter veya "Ara" düğmesiyle tetiklenir;
 * yazarken otomatik istek gönderilmez. Sonuçlar en fazla 5 kayıttır ve
 * önbelleğe alınır (bkz. useNominatim).
 */
export function LocationSearch({ onSelect, label, hint }: LocationSearchProps) {
  const [query, setQuery] = useState('')
  const { results, loading, error, search, clearResults } = useNominatim()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    void search(query)
  }

  const handleSelect = (place: PlaceResult) => {
    onSelect(place)
    setQuery('')
    clearResults()
  }

  return (
    <div className="loc-search">
      <form onSubmit={handleSubmit} className="loc-search__form" role="search">
        <label className="loc-search__label" htmlFor={`search-${label}`}>
          {label}
        </label>
        <div className="loc-search__row">
          <input
            id={`search-${label}`}
            className="loc-search__input"
            type="search"
            value={query}
            placeholder="Örn. Kapadokya, Ürgüp…"
            onChange={(e) => setQuery(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn btn--primary" disabled={loading}>
            {loading ? 'Aranıyor…' : 'Ara'}
          </button>
        </div>
        {hint && <p className="loc-search__hint">{hint}</p>}
      </form>

      {error && <p className="loc-search__error">{error}</p>}

      {results.length > 0 && (
        <ul className="loc-search__results">
          {results.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                className="loc-search__result"
                onClick={() => handleSelect(place)}
              >
                <span className="loc-search__result-name">{place.name}</span>
                <span className="loc-search__result-full">{place.displayName}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
