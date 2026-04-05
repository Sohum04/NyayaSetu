import { useState, useEffect, useRef } from 'react'
import { MapPin, Trophy, Phone, Star, Briefcase, Mail, Clock, GraduationCap, Languages, Shield, ChevronDown, ChevronUp, X, Navigation } from 'lucide-react'

const avatarColors = [
  'from-blue-500 to-blue-400',
  'from-purple-500 to-purple-400',
  'from-emerald-500 to-emerald-400',
  'from-amber-500 to-amber-400',
  'from-rose-500 to-rose-400',
  'from-cyan-500 to-cyan-400',
]

export default function LawyerCard({ lawyer, onLocate }) {
  const [expanded, setExpanded] = useState(false)
  const mapRef = useRef(null)
  const mapInstance = useRef(null)

  const winPct = (lawyer.win_rate * 100).toFixed(0)
  const colorIndex = (lawyer.name?.charCodeAt(0) || 0) % avatarColors.length
  const gradient = avatarColors[colorIndex]

  // Initialize mini-map when expanded
  useEffect(() => {
    if (!expanded || !lawyer.lat || !lawyer.lng || !mapRef.current) return
    if (mapInstance.current) return // already initialized

    import('leaflet').then((L) => {
      const map = L.map(mapRef.current, {
        zoomControl: false,
        attributionControl: false,
        dragging: true,
        scrollWheelZoom: false,
      }).setView([lawyer.lat, lawyer.lng], 16)

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
      }).addTo(map)

      const icon = L.divIcon({
        className: 'custom-marker',
        html: `<div style="width:32px;height:32px;border-radius:50%;background:linear-gradient(135deg,#d97706,#f59e0b);display:flex;align-items:center;justify-content:center;color:white;font-weight:700;font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:2px solid white;">${lawyer.name?.charAt(0)}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      })

      L.marker([lawyer.lat, lawyer.lng], { icon })
        .addTo(map)
        .bindPopup(`<strong>${lawyer.name}</strong><br/>${lawyer.office_address || lawyer.location}`)

      mapInstance.current = map
      setTimeout(() => map.invalidateSize(), 100)
    })

    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove()
        mapInstance.current = null
      }
    }
  }, [expanded, lawyer.lat, lawyer.lng])

  return (
    <div className={`card transition-all duration-300 overflow-hidden ${expanded ? 'ring-2 ring-amber-200/60 shadow-lg' : 'card-hover hover:-translate-y-0.5'}`}>
      {/* Compact view */}
      <div className="p-5">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-12 h-12 bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center text-white font-bold text-sm shrink-0 shadow-md ring-2 ring-white/80`}>
            {lawyer.name?.charAt(0)}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-gray-900 truncate">{lawyer.name}</h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="badge bg-amber-50 text-amber-700 text-[10px] border border-amber-100">
                <Briefcase className="w-2.5 h-2.5 mr-1" />
                {lawyer.specialization}
              </span>
              {lawyer.bar_council_id && (
                <span className="badge bg-blue-50 text-blue-600 text-[10px] border border-blue-100">
                  <Shield className="w-2.5 h-2.5 mr-1" />
                  Verified
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Quick info */}
        <div className="space-y-2 text-sm text-gray-600">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
              <MapPin className="w-3.5 h-3.5 text-gray-400" />
            </div>
            <span className="font-medium truncate">{lawyer.office_address || lawyer.location}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-amber-50 rounded-lg flex items-center justify-center shrink-0">
              <Star className="w-3.5 h-3.5 text-amber-500" />
            </div>
            <span className="font-medium">{lawyer.experience_years} years experience</span>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
              <Phone className="w-3.5 h-3.5 text-gray-400" />
            </div>
            <a href={`tel:${lawyer.contact?.replace(/\s/g, '')}`} className="text-xs font-medium text-blue-600 hover:underline">{lawyer.contact}</a>
          </div>
          {lawyer.email && (
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-gray-50 rounded-lg flex items-center justify-center shrink-0">
                <Mail className="w-3.5 h-3.5 text-gray-400" />
              </div>
              <a href={`mailto:${lawyer.email}`} className="text-xs font-medium text-blue-600 hover:underline truncate">{lawyer.email}</a>
            </div>
          )}
        </div>

        {/* Win rate bar */}
        <div className="mt-4 pt-3.5 border-t border-gray-100">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-gray-500 flex items-center gap-1.5 font-medium">
              <Trophy className="w-3.5 h-3.5 text-amber-600" /> Win Rate
            </span>
            <span className="font-bold text-gray-700">{winPct}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div className="bg-gradient-to-r from-amber-500 to-amber-400 h-2 rounded-full transition-all duration-700"
              style={{ width: `${winPct}%` }} />
          </div>
        </div>

        {/* Action buttons */}
        <div className="mt-3 flex gap-2">
          <button onClick={() => setExpanded(!expanded)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-gray-50 hover:bg-gray-100 rounded-xl text-xs font-semibold text-gray-700 transition-all">
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            {expanded ? 'Less' : 'Full Profile'}
          </button>
          {lawyer.lat && onLocate && (
            <button onClick={() => onLocate(lawyer)}
              className="flex items-center justify-center gap-1.5 py-2 px-3 bg-amber-50 hover:bg-amber-100 rounded-xl text-xs font-semibold text-amber-700 transition-all">
              <Navigation className="w-3.5 h-3.5" />
              Locate
            </button>
          )}
        </div>
      </div>

      {/* Expanded profile */}
      {expanded && (
        <div className="border-t border-gray-100 p-5 pt-4 space-y-4 slide-up">
          {/* Description */}
          {lawyer.description && (
            <div className="bg-gray-50 rounded-xl p-3">
              <p className="text-xs text-gray-600 leading-relaxed">{lawyer.description}</p>
            </div>
          )}

          {/* Details grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lawyer.education && (
              <div className="col-span-2">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Education</p>
                <div className="flex items-start gap-2">
                  <GraduationCap className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-gray-600">{lawyer.education}</p>
                </div>
              </div>
            )}
            {lawyer.bar_council_id && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Bar Council ID</p>
                <p className="text-xs font-mono text-gray-700 bg-gray-50 rounded-lg px-2 py-1 inline-block">{lawyer.bar_council_id}</p>
              </div>
            )}
            {lawyer.office_hours && (
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">Office Hours</p>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3 h-3 text-emerald-500" />
                  <p className="text-xs text-gray-600">{lawyer.office_hours}</p>
                </div>
              </div>
            )}
          </div>

          {/* Languages */}
          {lawyer.languages?.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Languages</p>
              <div className="flex flex-wrap gap-1.5">
                {lawyer.languages.map((l, i) => (
                  <span key={i} className="badge bg-blue-50 text-blue-700 border border-blue-100 text-[10px]">{l}</span>
                ))}
              </div>
            </div>
          )}

          {/* Practice Areas */}
          {lawyer.practice_areas?.length > 0 && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Practice Areas</p>
              <div className="flex flex-wrap gap-1.5">
                {lawyer.practice_areas.map((a, i) => (
                  <span key={i} className="badge bg-amber-50 text-amber-700 border border-amber-100 text-[10px]">{a}</span>
                ))}
              </div>
            </div>
          )}

          {/* Office Map */}
          {lawyer.lat && lawyer.lng && (
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1.5">Office Location</p>
              <div ref={mapRef} className="w-full h-48 rounded-xl overflow-hidden border border-gray-200" />
              <a href={`https://www.google.com/maps/dir/?api=1&destination=${lawyer.lat},${lawyer.lng}`}
                target="_blank" rel="noopener noreferrer"
                className="mt-2 flex items-center justify-center gap-1.5 py-2 bg-blue-50 hover:bg-blue-100 rounded-xl text-xs font-semibold text-blue-700 transition-all">
                <Navigation className="w-3.5 h-3.5" /> Get Directions on Google Maps
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
