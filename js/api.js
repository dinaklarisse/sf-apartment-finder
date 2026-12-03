/**
 * API helpers — all free, no keys needed.
 * Nominatim (geocoding), OSRM (routing), Overpass (POIs), DataSF (crime).
 */
import { OFFICE, POI_RADIUS_M, CRIME_RADIUS_M } from './config.js';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const OSRM      = 'https://router.project-osrm.org';
const OVERPASS   = 'https://overpass-api.de/api/interpreter';
const DATASF     = 'https://data.sfgov.org/resource/wg3w-h783.json';
const ROUTING_FALLBACK = 'https://routing.openstreetmap.de/routed-car';
const OVERPASS_FALLBACK = 'https://overpass.kumi.systems/api/interpreter';

async function readJsonResponse(response, service) {
  const contentType = response.headers.get('content-type') || '';
  if (!response.ok) {
    throw new Error(`${service} returned HTTP ${response.status}`);
  }
  if (!contentType.includes('json')) {
    throw new Error(`${service} returned a non-JSON response`);
  }
  return response.json();
}

async function tryJsonRequests(requests, service) {
  const failures = [];
  for (const request of requests) {
    try {
      return await readJsonResponse(await request(), service);
    } catch (error) {
      failures.push(error.message);
    }
  }
  throw new Error(`${service} is unavailable (${failures.join('; ')})`);
}

/**
 * Geocode a street address → { lat, lng, display_name }
 */
export async function geocode(address) {
  const q = encodeURIComponent(address);
  const url = `${NOMINATIM}/search?q=${q}&format=json&limit=1&countrycodes=us`;
  const data = await tryJsonRequests([
    () => fetch(url, { headers: { 'User-Agent': 'SFApartmentFinder/1.0' } }),
  ], 'Geocoding service');
  if (!data.length) throw new Error(`Could not geocode "${address}"`);
  return { lat: +data[0].lat, lng: +data[0].lon, display_name: data[0].display_name };
}

/**
 * Get driving route duration in seconds and distance in meters (free-flow).
 */
export async function getDriveTime(fromLat, fromLng, toLat = OFFICE.lat, toLng = OFFICE.lng) {
  const path = `/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
  const data = await tryJsonRequests([
    () => fetch(`${OSRM}${path}`),
    () => fetch(`${ROUTING_FALLBACK}${path}`),
  ], 'Routing service');
  if (data.code !== 'Ok' || !data.routes.length) throw new Error('Routing failed');
  const route = data.routes[0];
  return {
    durationSec: route.duration,
    distanceM: route.distance,
    geometry: route.geometry,
  };
}

/**
 * Query Overpass for nearby POIs (parks, groceries, transit, restaurants, cafes, pharmacies).
 */
export async function getNearbyPOIs(lat, lng) {
  const r = POI_RADIUS_M;
  const query = `
    [out:json][timeout:25];
    (
      node["leisure"="park"](around:${r},${lat},${lng});
      way["leisure"="park"](around:${r},${lat},${lng});
      node["shop"="supermarket"](around:${r},${lat},${lng});
      node["shop"="grocery"](around:${r},${lat},${lng});
      node["shop"="convenience"](around:${r},${lat},${lng});
      node["amenity"="pharmacy"](around:${r},${lat},${lng});
      node["amenity"="cafe"](around:${r},${lat},${lng});
      node["amenity"="restaurant"](around:${r},${lat},${lng});
      node["public_transport"="stop_position"](around:${r},${lat},${lng});
      node["railway"="station"](around:${r},${lat},${lng});
      node["amenity"="bank"](around:${r},${lat},${lng});
    );
    out center;
  `;
  const request = (endpoint) => () => fetch(endpoint, {
    method: 'POST',
    body: `data=${encodeURIComponent(query)}`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  const data = await tryJsonRequests([
    request(OVERPASS),
    request(OVERPASS_FALLBACK),
  ], 'Nearby places service');

  const pois = { parks: [], groceries: [], transit: [], dining: [], other: [] };
  for (const el of data.elements) {
    const t = el.tags || {};
    const name = t.name || t.operator || 'Unnamed';
    const loc = { lat: el.lat ?? el.center?.lat, lng: el.lon ?? el.center?.lon, name };

    if (t.leisure === 'park')                                    pois.parks.push(loc);
    else if (['supermarket','grocery','convenience'].includes(t.shop) || t.amenity === 'pharmacy')
                                                                  pois.groceries.push(loc);
    else if (t.public_transport || t.railway)                    pois.transit.push(loc);
    else if (['cafe','restaurant'].includes(t.amenity))          pois.dining.push(loc);
    else                                                          pois.other.push(loc);
  }
  return pois;
}

// Crime categories that actually affect residential safety.
// Excludes noise like lost property, non-criminal, courtesy reports, traffic, etc.
const SAFETY_CATEGORIES = [
  'Assault', 'Robbery', 'Burglary', 'Motor Vehicle Theft',
  'Arson', 'Homicide', 'Weapons Carrying Etc',
  'Rape', 'Human Trafficking, Commercial Sex Acts',
  'Larceny Theft',  // includes car break-ins — a legit SF concern
];

/**
 * Get recent safety-relevant crime incidents from DataSF near given coords.
 * Returns { total, violent, property } counts over the last 12 months.
 */
export async function getCrimeData(lat, lng) {
  const r = CRIME_RADIUS_M;
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  const dateStr = oneYearAgo.toISOString().split('T')[0];

  const catFilter = SAFETY_CATEGORIES.map(c => `'${c}'`).join(',');
  const url = `${DATASF}?$where=within_circle(point, ${lat}, ${lng}, ${r})` +
    ` AND incident_date >= '${dateStr}'` +
    ` AND incident_category in(${catFilter})` +
    `&$select=incident_category, count(*) as cnt` +
    `&$group=incident_category&$order=cnt DESC`;
  try {
    const res = await fetch(encodeURI(url));
    const data = await res.json();

    const violent = ['Assault', 'Robbery', 'Homicide', 'Rape',
      'Weapons Carrying Etc', 'Human Trafficking, Commercial Sex Acts'];

    let totalCount = 0;
    let violentCount = 0;
    let propertyCount = 0;
    const breakdown = [];

    for (const row of data) {
      const cnt = +row.cnt;
      totalCount += cnt;
      if (violent.includes(row.incident_category)) {
        violentCount += cnt;
      } else {
        propertyCount += cnt;
      }
      breakdown.push({ category: row.incident_category, count: cnt });
    }

    return { total: totalCount, violent: violentCount, property: propertyCount, breakdown };
  } catch {
    // DataSF can be flaky — return null so we show "N/A" instead of wrong data
    return null;
  }
}
