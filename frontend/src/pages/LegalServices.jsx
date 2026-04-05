import { useState, useEffect, useCallback } from 'react'
import {
  Search, MapPin, Phone, Navigation, Globe, ExternalLink,
  Loader2, Users, Landmark, Mail, Clock, Columns,
  Map, List, AlertCircle, ArrowUpRight, PhoneCall, Star,
  ChevronDown, ChevronUp, MapPinned, Briefcase, Info
} from 'lucide-react'

const POPULAR_CITIES = [
  'Mumbai', 'Delhi', 'Bangalore', 'Pune', 'Hyderabad', 'Chennai',
  'Kolkata', 'Ahmedabad', 'Jaipur', 'Lucknow', 'Chandigarh', 'Nagpur',
  'Bhopal', 'Indore', 'Surat', 'Patna',
]

export default function LegalServices() {
  const [city, setCity] = useState('')
  const [searchedCity, setSearchedCity] = useState('')
  const [tab, setTab] = useState('lawyer')
  const [places, setPlaces] = useState([])
  const [center, setCenter] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [gmapsUrl, setGmapsUrl] = useState('')
  const [viewMode, setViewMode] = useState('split')
  const [total, setTotal] = useState(0)
  const [defaults, setDefaults] = useState([])
  const [defaultsLoading, setDefaultsLoading] = useState(true)

  /* ── Load default contacts on mount ── */
  useEffect(() => {
    fetch('/api/search/defaults')
      .then((r) => r.json())
      .then((d) => setDefaults(d.places || []))
      .catch(() => {})
      .finally(() => setDefaultsLoading(false))
  }, [])

  /* ── Search API ── */
  const searchPlaces = useCallback(async (cityName, type) => {
    if (!cityName.trim()) return
    setLoading(true)
    setError('')
    setPlaces([])
    setSearchedCity(cityName)

    try {
      const res = await fetch(
        `/api/search/places?city=${encodeURIComponent(cityName)}&type=${type}`
      )
      const data = await res.json()

      if (data.error) {
        setError(data.error)
        if (data.center) setCenter(data.center)
        if (data.google_maps_url) setGmapsUrl(data.google_maps_url)
        return
      }

      setPlaces(data.places || [])
      setCenter(data.center)
      setGmapsUrl(data.google_maps_url || '')
      setTotal(data.total || data.places?.length || 0)
    } catch {
      setError('Failed to search. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  function handleSearch(e) {
    e.preventDefault()
    searchPlaces(city, tab)
  }

  function handleCityChip(c) {
    setCity(c)
    searchPlaces(c, tab)
  }

  // Re-search when tab changes
  useEffect(() => {
    if (searchedCity) searchPlaces(searchedCity, tab)
  }, [tab]) // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Google Maps embed URL ── */
  function getMapEmbedUrl(cityName, type) {
    const query = type === 'lawyer'
      ? `advocate lawyer office near ${cityName} India`
      : `district court near ${cityName} India`
    return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&output=embed&z=13`
  }

  function focusMarker() {}


  const showMap = viewMode !== 'list'
  const showList = viewMode !== 'map'

  return (
    <div className="p-3 sm:p-4 lg:p-8 max-w-6xl mx-auto overflow-x-hidden">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-9 h-9 sm:w-11 sm:h-11 bg-gradient-to-br from-amber-500 to-amber-400 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/20 ring-4 ring-amber-500/10">
            <Users className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="page-title mb-0">Legal Services</h1>
            <p className="text-xs text-gray-400 font-medium mt-0.5">
              Search for lawyers and courts across India · Type any city to find nearby offices
            </p>
          </div>
        </div>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="card p-4 mb-4 relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-amber-500/50 via-blue-500/30 to-violet-500/20" />
        <div className="flex gap-2 sm:gap-3 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 sm:w-5 h-4 sm:h-5 text-gray-400" />
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Enter any Indian city (e.g. Mumbai, Delhi, Pune...)"
              className="input-field pl-10 sm:pl-11 pr-3 sm:pr-4 text-sm sm:text-base"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !city.trim()}
            className="btn-primary px-4 sm:px-6 flex items-center gap-1.5 sm:gap-2 shrink-0"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4" />
            )}
            Search
          </button>
        </div>
      </form>

      {/* Popular cities */}
      {!searchedCity && (
        <div className="mb-6">
          <p className="text-xs text-gray-400 font-medium mb-2.5 flex items-center gap-1.5">
            <MapPin className="w-3 h-3" />
            Popular cities
          </p>
          <div className="flex flex-wrap gap-2">
            {POPULAR_CITIES.map((c) => (
              <button
                key={c}
                onClick={() => handleCityChip(c)}
                className="px-2.5 sm:px-3.5 py-1.5 sm:py-2 bg-white border border-gray-200 hover:border-amber-300 hover:bg-gradient-to-r hover:from-amber-50/80 hover:to-amber-50/30 hover:shadow-[0_2px_12px_rgba(217,119,6,0.06)] rounded-xl text-[11px] sm:text-xs font-semibold text-gray-600 hover:text-amber-700 transition-all flex items-center gap-1 sm:gap-1.5 active:scale-[0.97]"
              >
                <MapPin className="w-3 h-3 opacity-40" />
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tab + View controls */}
      {searchedCity && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex gap-1 p-1 bg-gray-100/80 rounded-xl backdrop-blur-sm">
            {[
              { id: 'lawyer', label: 'Lawyers', icon: Users },
              { id: 'court', label: 'Courts', icon: Landmark },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`px-3 sm:px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center gap-1.5 sm:gap-2 ${
                  tab === t.id
                    ? 'bg-white text-gray-900 shadow-sm shadow-gray-200/50'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
                }`}
              >
                <t.icon className="w-4 h-4" />
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            {total > 0 && (
              <span className="text-xs text-gray-400 font-medium">
                {total} found
              </span>
            )}
            <div className="flex gap-1 p-1 bg-gray-100 rounded-lg">
              <button
                onClick={() => setViewMode('split')}
                title="Split view"
                className={`p-2 rounded-md transition-all ${
                  viewMode === 'split'
                    ? 'bg-white shadow-sm text-gray-900'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Columns className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('map')}
                title="Map view"
                className={`p-2 rounded-md transition-all ${
                  viewMode === 'map'
                    ? 'bg-white shadow-sm text-gray-900'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <Map className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                title="List view"
                className={`p-2 rounded-md transition-all ${
                  viewMode === 'list'
                    ? 'bg-white shadow-sm text-gray-900'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            {gmapsUrl && (
              <a
                href={gmapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 rounded-lg text-xs font-semibold text-blue-700 transition-all"
              >
                <Globe className="w-3.5 h-3.5" />
                Open in Google Maps
                <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="card p-14 text-center">
          <Loader2 className="w-7 h-7 text-amber-600 animate-spin mx-auto mb-4" />
          <p className="text-sm text-gray-500 font-medium">
            Searching for {tab === 'lawyer' ? 'lawyers' : 'courts'} near{' '}
            {city}...
          </p>
          <p className="text-xs text-gray-400 mt-1">
            Querying India legal database
          </p>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="card p-6 text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-amber-500 mx-auto" />
          <p className="text-sm text-gray-600 font-medium">{error}</p>
          {gmapsUrl && (
            <a
              href={gmapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all"
            >
              <Globe className="w-4 h-4" />
              Try Google Maps Instead
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Results: Map + List */}
      {!loading && !error && searchedCity && (
        <div
          className={`${
            viewMode === 'split' ? 'grid md:grid-cols-2 gap-3 sm:gap-4' : ''
          }`}
        >
          {showMap && (
            <div className="card overflow-hidden">
              <iframe
                key={`${searchedCity}-${tab}`}
                src={getMapEmbedUrl(searchedCity, tab)}
                className={`w-full border-0 ${viewMode === 'map' ? 'h-[350px] sm:h-[450px] lg:h-[600px]' : 'h-[280px] sm:h-[380px] lg:h-[500px]'}`}
                allowFullScreen
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Legal Services Map"
              />
            </div>
          )}

          {showList && (
            <div
              className={`space-y-3 ${
                viewMode === 'split'
                  ? 'max-h-[350px] sm:max-h-[400px] lg:max-h-[500px] overflow-y-auto pr-1'
                  : ''
              }`}
            >
              {places.length === 0 ? (
                <div className="card p-10 text-center">
                  <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    {tab === 'lawyer' ? (
                      <Users className="w-7 h-7 text-gray-300" />
                    ) : (
                      <Landmark className="w-7 h-7 text-gray-300" />
                    )}
                  </div>
                  <p className="text-sm text-gray-500 font-medium mb-1">
                    No {tab === 'lawyer' ? 'lawyers' : 'courts'} found on
                    OpenStreetMap
                  </p>
                  <p className="text-xs text-gray-400 mb-4">
                    Try a larger Indian city or use Google Maps for more results
                  </p>
                  {gmapsUrl && (
                    <a
                      href={gmapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all"
                    >
                      <Globe className="w-4 h-4" />
                      Search on Google Maps
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              ) : (
                places.map((p, i) => (
                  <PlaceCard
                    key={i}
                    place={p}
                    index={i}
                    onLocate={() => focusMarker(i)}
                  />
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* Default contacts (before searching) */}
      {!searchedCity && !loading && (
        <div className="mt-2">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-amber-500 to-amber-400 rounded-xl flex items-center justify-center">
                <Star className="w-4 h-4 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-gray-900">Featured Lawyers</h2>
                <p className="text-[10px] text-gray-400">Verified professionals · Call directly</p>
              </div>
            </div>
            {defaults.length > 0 && (
              <span className="text-[10px] text-gray-400 bg-gray-50 px-2 py-0.5 rounded-full font-medium ml-auto">
                {defaults.length} contacts
              </span>
            )}
          </div>

          {defaultsLoading ? (
            <div className="card p-10 text-center">
              <Loader2 className="w-6 h-6 text-amber-500 animate-spin mx-auto mb-2" />
              <p className="text-xs text-gray-400">Loading contacts...</p>
            </div>
          ) : defaults.length === 0 ? (
            <div className="card p-10 text-center">
              <Globe className="w-10 h-10 text-amber-300 mx-auto mb-3" />
              <p className="text-sm text-gray-500">Search any city above to find lawyers & courts</p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-3">
              {defaults.map((p, i) => (
                <DefaultCard key={i} lawyer={p} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/* ── PlaceCard component ── */
function PlaceCard({ place: p, index: i, onLocate }) {
  const [expanded, setExpanded] = useState(false)
  const isLawyer = p.type === 'lawyer'

  return (
    <div className="card overflow-hidden hover:shadow-lg transition-all duration-300 group">
      {/* Top bar: accent stripe */}
      <div
        className={`h-1 ${
          isLawyer
            ? 'bg-gradient-to-r from-amber-500 to-amber-400'
            : 'bg-gradient-to-r from-blue-500 to-blue-400'
        }`}
      />

      <div className="p-4">
        <div className="flex gap-3">
          {/* Number badge */}
          <button
            onClick={onLocate}
            className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center text-white text-sm font-bold cursor-pointer hover:scale-110 transition-transform shadow-md ${
              isLawyer
                ? 'bg-gradient-to-br from-amber-600 to-amber-400'
                : 'bg-gradient-to-br from-blue-600 to-blue-400'
            }`}
            title="Show on map"
          >
            {i + 1}
          </button>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900 truncate leading-tight">
                  {p.name}
                </h3>
                {p.specialization && (
                  <p className="text-[10px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md font-semibold inline-block mt-1">
                    <Briefcase className="w-2.5 h-2.5 inline mr-0.5 -mt-px" />
                    {p.specialization}
                  </p>
                )}
              </div>
              {p.distance_km != null && (
                <span className="text-[10px] text-gray-400 font-medium bg-gray-50 px-2 py-0.5 rounded-md shrink-0">
                  {p.distance_km} km
                </span>
              )}
            </div>

            {p.address && (
              <p className="text-xs text-gray-500 mt-1.5 flex items-start gap-1">
                <MapPin className="w-3 h-3 shrink-0 mt-0.5" />
                <span className="line-clamp-2">{p.address}</span>
              </p>
            )}

            {p.description && (
              <p className="text-xs text-gray-500 mt-1 italic line-clamp-2">
                {p.description}
              </p>
            )}

            {p.opening_hours && (
              <p className="text-[10px] text-gray-400 mt-1 flex items-center gap-1">
                <Clock className="w-3 h-3 shrink-0" />
                {p.opening_hours}
              </p>
            )}
          </div>
        </div>

        {/* ── Call Button (always visible and prominent) ── */}
        <div className="mt-3 flex gap-2">
          {p.phone ? (
            <a
              href={`tel:${p.phone}`}
              className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97] min-w-0"
            >
              <PhoneCall className="w-3.5 sm:w-4 h-3.5 sm:h-4 shrink-0" />
              <span className="truncate">Call — {p.phone}</span>
            </a>
          ) : (
            <a
              href={p.google_search_url || `https://www.google.com/search?q=${encodeURIComponent(p.name + ' phone number contact')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-md shadow-amber-600/20 hover:shadow-lg hover:shadow-amber-600/30 active:scale-[0.97]"
            >
              <Phone className="w-3.5 sm:w-4 h-3.5 sm:h-4 shrink-0" />
              Find Phone
            </a>
          )}
        </div>

        {/* ── Quick action buttons ── */}
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 rounded-lg text-[11px] font-semibold text-blue-700 transition-all"
          >
            <Navigation className="w-3 h-3" />
            Directions
          </a>
          <a
            href={p.gmaps_place_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 rounded-lg text-[11px] font-semibold text-gray-600 transition-all"
          >
            <MapPinned className="w-3 h-3" />
            View on Google Maps
          </a>
          <a
            href={p.google_search_url || `https://www.google.com/search?q=${encodeURIComponent(p.name)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-3 py-1.5 bg-violet-50 hover:bg-violet-100 rounded-lg text-[11px] font-semibold text-violet-700 transition-all"
          >
            <Info className="w-3 h-3" />
            Live Details
          </a>
          {p.email && (
            <a
              href={`mailto:${p.email}`}
              className="flex items-center gap-1 px-3 py-1.5 bg-purple-50 hover:bg-purple-100 rounded-lg text-[11px] font-semibold text-purple-700 transition-all"
            >
              <Mail className="w-3 h-3" />
              {p.email}
            </a>
          )}
          {p.website && (
            <a
              href={p.website.startsWith('http') ? p.website : `https://${p.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-3 py-1.5 bg-teal-50 hover:bg-teal-100 rounded-lg text-[11px] font-semibold text-teal-700 transition-all"
            >
              <Globe className="w-3 h-3" />
              Website
            </a>
          )}
        </div>

        {/* ── Expand for raw details ── */}
        {(p.fax || p.email || p.website || p.opening_hours || p.description) && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-2 flex items-center gap-1 text-[10px] text-gray-400 hover:text-gray-600 transition-colors font-medium"
          >
            {expanded ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
            {expanded ? 'Less' : 'More'} details
          </button>
        )}

        {expanded && (
          <div className="mt-2 p-3 bg-gray-50 rounded-xl text-[11px] space-y-1.5 slide-up">
            {p.description && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">About:</span>{' '}
                {p.description}
              </p>
            )}
            {p.opening_hours && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Hours:</span>{' '}
                {p.opening_hours}
              </p>
            )}
            {p.fax && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Fax:</span>{' '}
                {p.fax}
              </p>
            )}
            {p.phone && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Phone:</span>{' '}
                {p.phone}
              </p>
            )}
            {p.email && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Email:</span>{' '}
                {p.email}
              </p>
            )}
            {p.website && (
              <p className="text-gray-600 break-all">
                <span className="font-semibold text-gray-700">Web:</span>{' '}
                {p.website}
              </p>
            )}
            <p className="text-gray-500 pt-1">
              <span className="font-semibold text-gray-700">Coordinates:</span>{' '}
              {p.lat?.toFixed(6)}, {p.lng?.toFixed(6)}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

/* ── DefaultCard — rich card for featured/default lawyers ── */
function DefaultCard({ lawyer: l }) {
  const [expanded, setExpanded] = useState(false)
  const specColors = {
    criminal: 'bg-red-50 text-red-700',
    family: 'bg-pink-50 text-pink-700',
    property: 'bg-emerald-50 text-emerald-700',
    consumer: 'bg-blue-50 text-blue-700',
    civil: 'bg-indigo-50 text-indigo-700',
    corporate: 'bg-violet-50 text-violet-700',
  }
  const colorClass =
    specColors[l.specialization?.toLowerCase()] || 'bg-amber-50 text-amber-700'

  return (
    <div className="card overflow-hidden hover:shadow-lg transition-all duration-300">
      {/* Top accent */}
      <div className="h-1 bg-gradient-to-r from-amber-500 to-amber-400" />

      <div className="p-4">
        {/* Header row */}
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-600 to-amber-400 flex items-center justify-center text-white text-base font-bold shrink-0 shadow-md">
            {l.name?.[0] || l.name?.split(' ').pop()?.[0] || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-bold text-gray-900 truncate leading-tight">
              {l.name}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              {l.specialization && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${colorClass}`}
                >
                  {l.specialization}
                </span>
              )}
              {l.location && (
                <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                  <MapPin className="w-2.5 h-2.5" />
                  {l.location}
                </span>
              )}
            </div>
          </div>
          {/* Win rate */}
          {l.win_rate > 0 && (
            <div className="text-center shrink-0">
              <div className="text-base font-extrabold text-emerald-600">
                {Math.round(l.win_rate * 100)}%
              </div>
              <div className="text-[9px] text-gray-400 font-medium">Win Rate</div>
            </div>
          )}
        </div>

        {/* Quick stats */}
        <div className="flex gap-3 mt-3">
          {l.experience_years > 0 && (
            <div className="flex items-center gap-1 text-[10px] text-gray-500 bg-gray-50 px-2 py-1 rounded-lg">
              <Briefcase className="w-3 h-3" />
              {l.experience_years} yrs exp
            </div>
          )}
          {l.languages?.length > 0 && (
            <div className="text-[10px] text-gray-500 bg-gray-50 px-2 py-1 rounded-lg truncate">
              🗣 {l.languages.join(', ')}
            </div>
          )}
        </div>

        {l.description && (
          <p className="text-[11px] text-gray-500 mt-2 line-clamp-2 leading-relaxed">
            {l.description}
          </p>
        )}

        {/* ── Call button (always prominent) ── */}
        <div className="mt-3">
          {l.phone ? (
            <a
              href={`tel:${l.phone}`}
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-700 hover:to-emerald-600 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 active:scale-[0.97]"
            >
              <PhoneCall className="w-4 h-4" />
              Call Now — {l.phone}
            </a>
          ) : (
            <a
              href={l.google_search_url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-700 hover:to-amber-600 text-white rounded-xl text-sm font-bold transition-all shadow-md shadow-amber-600/20 active:scale-[0.97]"
            >
              <Phone className="w-4 h-4" />
              Find Phone Number
            </a>
          )}
        </div>

        {/* Quick actions */}
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {l.email && (
            <a
              href={`mailto:${l.email}`}
              className="flex items-center gap-1 px-2.5 py-1 bg-purple-50 hover:bg-purple-100 rounded-lg text-[10px] font-semibold text-purple-700 transition-all"
            >
              <Mail className="w-3 h-3" />
              {l.email}
            </a>
          )}
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 rounded-lg text-[10px] font-semibold text-blue-700 transition-all"
          >
            <Navigation className="w-3 h-3" />
            Directions
          </a>
          <a
            href={l.gmaps_place_url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2.5 py-1 bg-gray-50 hover:bg-gray-100 rounded-lg text-[10px] font-semibold text-gray-600 transition-all"
          >
            <MapPinned className="w-3 h-3" />
            Google Maps
          </a>
          <a
            href={l.google_search_url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2.5 py-1 bg-violet-50 hover:bg-violet-100 rounded-lg text-[10px] font-semibold text-violet-700 transition-all"
          >
            <Info className="w-3 h-3" />
            Live Details
          </a>
        </div>

        {/* Expand for full profile */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="mt-2 flex items-center gap-1 text-[10px] text-gray-400 hover:text-gray-600 transition-colors font-medium"
        >
          {expanded ? (
            <ChevronUp className="w-3 h-3" />
          ) : (
            <ChevronDown className="w-3 h-3" />
          )}
          {expanded ? 'Hide' : 'Full'} profile
        </button>

        {expanded && (
          <div className="mt-2 p-3 bg-gray-50 rounded-xl text-[11px] space-y-2 slide-up">
            {l.address && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Office:</span>{' '}
                {l.address}
              </p>
            )}
            {l.opening_hours && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Hours:</span>{' '}
                {l.opening_hours}
              </p>
            )}
            {l.education && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Education:</span>{' '}
                {l.education}
              </p>
            )}
            {l.bar_council_id && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">Bar Council:</span>{' '}
                {l.bar_council_id}
              </p>
            )}
            {l.practice_areas?.length > 0 && (
              <div>
                <span className="font-semibold text-gray-700">Practice Areas:</span>
                <div className="flex flex-wrap gap-1 mt-1">
                  {l.practice_areas.map((a, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-white rounded-md text-[10px] font-medium text-gray-600 border border-gray-100"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {l.description && (
              <p className="text-gray-600">
                <span className="font-semibold text-gray-700">About:</span>{' '}
                {l.description}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
