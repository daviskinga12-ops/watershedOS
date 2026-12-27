import { useEffect, useMemo, useRef, useState } from 'react'
import MapGL, { Layer, NavigationControl, Source } from 'react-map-gl'
import { boundsOf, zonesToFeatureCollection } from '../mapGeo'

// A secret token (sk.) must never reach a browser, so it is treated as missing
const RAW_TOKEN = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || ''
const TOKEN = RAW_TOKEN.startsWith('sk.') ? '' : RAW_TOKEN
if (RAW_TOKEN.startsWith('sk.')) {
  console.error('VITE_MAPBOX_ACCESS_TOKEN is a secret token (sk.). Use a public token (pk.) restricted to your site.')
}

const zoneLabel = (z) => z.name ?? `Zone ${z.id}`

// Keyboard and screen-reader way to choose a zone, and the fallback when the map cannot load
function ZonePicker({ zones, selectedId, onSelect, className = '' }) {
  if (!zones.length) return null
  return (
    <div role="group" aria-label="Zones" className={`flex gap-2 overflow-x-auto pb-1 ${className}`}>
      {zones.map((z) => {
        const on = selectedId != null && String(z.id) === String(selectedId)
        return (
          <button
            key={z.id}
            type="button"
            aria-pressed={on}
            onClick={() => onSelect?.(z.id)}
            className={`flex-none rounded-full border px-3 py-1.5 text-sm font-semibold shadow-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-watershed-mid ${
              on
                ? 'border-watershed-deep bg-watershed-deep text-white'
                : 'border-watershed-deep/20 bg-white/90 text-watershed-deep hover:bg-white'
            }`}
          >
            {zoneLabel(z)}
          </button>
        )
      })}
    </div>
  )
}

export default function MapView({ zones, selectedId, onSelect }) {
  const mapRef = useRef(null)
  const fittedTo = useRef('')
  const [ready, setReady] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [mapFailed, setMapFailed] = useState(false)

  const list = useMemo(
    () => (Array.isArray(zones) ? zones.filter((z) => z && z.id != null) : []),
    [zones],
  )
  const collection = useMemo(() => zonesToFeatureCollection(list), [list])
  const bounds = useMemo(() => boundsOf(collection), [collection])
  const byId = useMemo(() => new Map(list.map((z) => [String(z.id), z])), [list])

  const selectedKey = selectedId == null ? '' : String(selectedId)
  const isSelected = ['==', ['to-string', ['get', 'id']], selectedKey]
  const fillPaint = useMemo(
    () => ({ 'fill-color': ['get', 'color'], 'fill-opacity': ['case', isSelected, 0.78, 0.45] }),
    [selectedKey], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const linePaint = useMemo(
    () => ({ 'line-color': '#0c3b2e', 'line-width': ['case', isSelected, 3, 1.2] }),
    [selectedKey], // eslint-disable-line react-hooks/exhaustive-deps
  )

  // Frame all zones once their outlines arrive (and again only if the outlines change)
  useEffect(() => {
    if (!ready || !bounds) return
    const key = bounds.join(',')
    if (fittedTo.current === key) return
    fittedTo.current = key
    mapRef.current?.fitBounds(
      [[bounds[0], bounds[1]], [bounds[2], bounds[3]]],
      { padding: 56, maxZoom: 11, duration: 900 },
    )
  }, [ready, bounds])

  if (!TOKEN || mapFailed) {
    return (
      <div
        role="region"
        aria-label="Watershed map"
        className="relative flex h-full min-h-[320px] items-center justify-center rounded-xl border border-dashed border-watershed-deep/20 bg-white p-6 text-center text-sm text-watershed-deep/70"
      >
        {import.meta.env.DEV && !TOKEN ? 'Set VITE_MAPBOX_ACCESS_TOKEN to render the map.' : 'Map unavailable'}
        <ZonePicker
          zones={list}
          selectedId={selectedId}
          onSelect={onSelect}
          className="absolute left-3 right-3 top-3 justify-start text-left"
        />
      </div>
    )
  }

  return (
    <div
      role="region"
      aria-label="Watershed map"
      className="relative h-full min-h-[320px] overflow-hidden rounded-xl border border-watershed-deep/10"
    >
      <MapGL
        ref={mapRef}
        reuseMaps
        mapboxAccessToken={TOKEN}
        initialViewState={{ longitude: 37.0, latitude: -0.5, zoom: 7 }}
        style={{ width: '100%', height: '100%' }}
        mapStyle="mapbox://styles/mapbox/outdoors-v12"
        dragRotate={false}
        touchPitch={false}
        cursor={hovering ? 'pointer' : 'grab'}
        interactiveLayerIds={['zones-fill']}
        onLoad={() => setReady(true)}
        onMouseMove={(e) => setHovering(Boolean(e.features && e.features.length))}
        onMouseLeave={() => setHovering(false)}
        onClick={(e) => {
          const id = e.features?.[0]?.properties?.id
          if (id == null) return
          const zone = byId.get(String(id))
          if (zone) onSelect?.(zone.id) // the id exactly as the API gave it, never converted
        }}
        onError={(e) => {
          const status = e?.error?.status
          if (status === 401 || status === 403) {
            console.error('Mapbox rejected the access token', e.error)
            setMapFailed(true)
          }
        }}
      >
        <NavigationControl position="top-right" showCompass={false} />
        <Source id="zones" type="geojson" data={collection}>
          <Layer id="zones-fill" type="fill" paint={fillPaint} />
          <Layer id="zones-outline" type="line" paint={linePaint} />
        </Source>
      </MapGL>

      {/* Top edge only: the Mapbox logo and attribution at the bottom must stay visible */}
      <ZonePicker
        zones={list}
        selectedId={selectedId}
        onSelect={onSelect}
        className="absolute left-3 right-14 top-3"
      />
    </div>
  )
}
