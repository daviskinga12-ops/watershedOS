import { NO_DATA_COLOR, bandFor, toScore } from './scoreBands'

const TYPES = new Set(['Point', 'MultiPoint', 'LineString', 'MultiLineString', 'Polygon', 'MultiPolygon'])

// Calls fn(lon, lat) for every position; returns false if any position is not a real coordinate
function walk(coords, fn) {
  if (!Array.isArray(coords) || coords.length === 0) return false
  if (typeof coords[0] === 'number') {
    const [lon, lat] = coords
    if (coords.length < 2 || !Number.isFinite(lon) || !Number.isFinite(lat)) return false
    if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return false
    fn(lon, lat)
    return true
  }
  return coords.every((c) => walk(c, fn))
}

// The API may send geometry as an object, a JSON string, or a whole Feature. Anything unusable becomes null.
export function parseGeometry(input) {
  let g = input
  if (typeof g === 'string') {
    try {
      g = JSON.parse(g)
    } catch {
      return null
    }
  }
  if (g && g.type === 'Feature') g = g.geometry
  if (!g || typeof g !== 'object' || !TYPES.has(g.type)) return null
  return walk(g.coordinates, () => {}) ? g : null
}

// Only zones with a usable outline become map features, so one bad record cannot break the map
export function zonesToFeatureCollection(zones) {
  const features = []
  for (const z of zones || []) {
    if (!z || z.id == null) continue
    const geometry = parseGeometry(z.geojson)
    if (!geometry) continue
    const score = toScore(z.latest_health_score)
    features.push({
      type: 'Feature',
      properties: {
        id: z.id,
        name: z.name ?? null,
        zone_type: z.zone_type ?? null,
        health_score: score,
        color: score == null ? NO_DATA_COLOR : bandFor(score).color,
      },
      geometry,
    })
  }
  return { type: 'FeatureCollection', features }
}

// [west, south, east, north] around every feature, or null when there is nothing to show
export function boundsOf(collection) {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity
  for (const f of collection?.features || []) {
    walk(f.geometry.coordinates, (lon, lat) => {
      if (lon < w) w = lon
      if (lon > e) e = lon
      if (lat < s) s = lat
      if (lat > n) n = lat
    })
  }
  return Number.isFinite(w) ? [w, s, e, n] : null
}
