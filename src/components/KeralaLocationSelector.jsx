import { useEffect, useMemo, useState } from 'react'
import { LocateFixed, MapPin, Search, X } from 'lucide-react'
import { locationApi } from '../services'
import { KERALA_DISTRICTS } from '../services/locationService'

/**
 * Reusable Kerala-wide geographic selector:
 *   Kerala (All 14 Districts) -> District -> Local Body / Town / Locality
 * Supports locality search (including spelling aliases like Payyannur/Calicut/Cochin),
 * clearing locality back to district-wide browsing, and optional GPS detection trigger.
 */
export default function KeralaLocationSelector({
  district = '',
  locality = '',
  onDistrictChange,
  onLocalityChange,
  onUseLocation,
  locating = false,
  gpsLocation = null,
  showCounts = true,
  showGpsButton = false,
  compact = false,
  label = 'Location Filter',
}) {
  const [districtMeta, setDistrictMeta] = useState([])
  const [localities, setLocalities] = useState([])
  const [localitySearch, setLocalitySearch] = useState('')
  const [loadingLocalities, setLoadingLocalities] = useState(false)

  useEffect(() => {
    let active = true
    locationApi
      .districts()
      .then((res) => {
        if (active && Array.isArray(res?.data?.districts)) {
          setDistrictMeta(res.data.districts)
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!district && !localitySearch.trim()) {
      const id = setTimeout(() => {
        if (active) setLocalities([])
      }, 0)
      return () => {
        active = false
        clearTimeout(id)
      }
    }
    const timer = setTimeout(async () => {
      setLoadingLocalities(true)
      try {
        const res = await locationApi.localities({
          district: district || '',
          q: localitySearch.trim(),
        })
        if (active && Array.isArray(res?.data)) {
          setLocalities(res.data)
        }
      } catch {
        if (active) setLocalities([])
      } finally {
        if (active) setLoadingLocalities(false)
      }
    }, 180)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [district, localitySearch])

  const districtOptions = useMemo(() => {
    if (districtMeta.length > 0) return districtMeta
    return KERALA_DISTRICTS.map((d) => ({
      name: d.name,
      latitude: d.lat,
      longitude: d.lng,
      places_count: null,
      localities_count: null,
    }))
  }, [districtMeta])

  const filteredLocalities = useMemo(() => {
    const q = localitySearch.trim().toLowerCase()
    if (!q) return localities
    return localities.filter((l) => {
      const hay = `${l.name} ${l.district} ${(l.aliases || []).join(' ')} ${l.local_body_label || ''}`.toLowerCase()
      return hay.includes(q)
    })
  }, [localities, localitySearch])

  const handleDistrictSelect = (nextDistrict) => {
    onDistrictChange?.(nextDistrict)
    onLocalityChange?.('')
    setLocalitySearch('')
  }

  return (
    <div
      className="card"
      style={{
        padding: compact ? '12px 14px' : '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: 1 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              fontWeight: 700,
              fontSize: '0.86rem',
              color: '#075B36',
              whiteSpace: 'nowrap',
            }}
          >
            <MapPin size={15} /> {label}:
          </span>

          <select
            aria-label="Select Kerala district"
            className="form-select"
            style={{ width: 'auto', minWidth: 205, padding: '7px 12px' }}
            value={district || ''}
            onChange={(e) => handleDistrictSelect(e.target.value)}
          >
            <option value="">All Kerala (14 Districts)</option>
            {districtOptions.map((d) => (
              <option key={d.name} value={d.name}>
                {d.name}
                {showCounts && typeof d.places_count === 'number' ? ` (${d.places_count})` : ''}
              </option>
            ))}
          </select>

          <select
            aria-label="Select town or locality"
            className="form-select"
            style={{ width: 'auto', minWidth: 205, padding: '7px 12px' }}
            value={locality || ''}
            disabled={!district && filteredLocalities.length === 0}
            onChange={(e) => onLocalityChange?.(e.target.value)}
          >
            <option value="">
              {district
                ? loadingLocalities
                  ? 'Loading localities...'
                  : `All ${district} localities`
                : 'Select district for localities'}
            </option>
            {filteredLocalities.map((loc) => (
              <option key={loc.id} value={loc.name}>
                {loc.name}
                {loc.local_body_label && loc.local_body_label !== 'Area'
                  ? ` — ${loc.local_body_label}`
                  : ''}
                {!district ? ` (${loc.district})` : ''}
              </option>
            ))}
          </select>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              border: '1px solid #CBD5E1',
              borderRadius: 10,
              padding: '5px 10px',
              background: '#fff',
              minWidth: 185,
            }}
          >
            <Search size={14} color="#64748B" />
            <input
              type="text"
              placeholder="Find town / panchayat..."
              value={localitySearch}
              onChange={(e) => setLocalitySearch(e.target.value)}
              style={{ border: 'none', outline: 'none', fontSize: '0.84rem', width: '100%' }}
              aria-label="Search Kerala locality"
            />
            {localitySearch && (
              <button
                type="button"
                onClick={() => setLocalitySearch('')}
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#64748B', padding: 0 }}
                aria-label="Clear locality search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          {showGpsButton && onUseLocation && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onUseLocation}
              disabled={locating}
            >
              <LocateFixed size={14} /> {locating ? 'Detecting...' : 'Use My Location'}
            </button>
          )}
        </div>

        {(district || locality) && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            {locality && (
              <button
                type="button"
                className="badge badge-green"
                style={{ border: 'none', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}
                onClick={() => onLocalityChange?.('')}
                title="Clear locality filter and browse whole district"
              >
                {locality} <X size={12} />
              </button>
            )}
            {district && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => handleDistrictSelect('')}
              >
                Show All Kerala
              </button>
            )}
          </div>
        )}
      </div>

      {/* Quick search hit chips when typing a locality name with no district selected */}
      {!district && localitySearch.trim().length >= 2 && filteredLocalities.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <small className="text-muted">Matches:</small>
          {filteredLocalities.slice(0, 8).map((loc) => (
            <button
              key={loc.id}
              type="button"
              className="filter-pill"
              style={{ padding: '4px 10px', fontSize: '0.78rem' }}
              onClick={() => {
                onDistrictChange?.(loc.district)
                onLocalityChange?.(loc.name)
                setLocalitySearch('')
              }}
            >
              {loc.name} · {loc.district}
            </button>
          ))}
        </div>
      )}

      {gpsLocation?.source === 'gps' && (
        <div style={{ fontSize: '0.79rem', color: '#075B36' }}>
          <strong>GPS Active:</strong> {gpsLocation.label}
          {gpsLocation.lowAccuracy ? ' (Low accuracy — retry outdoors)' : ''}
        </div>
      )}
    </div>
  )
}
