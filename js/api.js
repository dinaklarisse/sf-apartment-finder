/**
 * API helpers — all free, no keys needed.
 * Nominatim (geocoding), OSRM (routing), Overpass (POIs), DataSF (crime).
 */
import { OFFICE, POI_RADIUS_M, CRIME_RADIUS_M } from './config.js';

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const OSRM      = 'https://router.project-osrm.org';
const OVERPASS   = 'https://overpass-api.de/api/interpreter';
const DATASF     = 'https://data.sfgov.org/resource/wg3w-h783.json';

/**
 * Geocode a street address → { lat, lng, display_name }
 */
export async function geocode(address) {
  const q = encodeURIComponent(address);
  const url = `${NOMINATIM}/search?q=${q}&format=json&limit=1&countrycodes=us`;
  const res = await fetch(url, { headers: { 'User-Agent': 'SFApartmentFinder/1.0' } });
  const data = await res.json();
  if (!data.length) throw new Error(`Could not geocode "${address}"`);
  return { lat: +data[0].lat, lng: +data[0].lon, display_name: data[0].display_name };
}

/**
 * Get driving route duration in seconds and distance in meters (free-flow).
 */
export async function getDriveTime(fromLat, fromLng, toLat = OFFICE.lat, toLng = OFFICE.lng) {
  const url = `${OSRM}/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  const data = await res.json();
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
  const res = await fetch(OVERPASS, {
    method: 'POST',
    body: `data=${encodeURIComponent(query)}`,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  const data = await res.json();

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

/**
 * Get recent crime incidents from DataSF near given coords.
 * Returns count of incidents in the last 12 months.
 */
export async function getCrimeData(lat, lng) {
  const r = CRIME_RADIUS_M;
  const oneYearAgo = new Date();
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
  const dateStr = oneYearAgo.toISOString().split('T')[0];

  const url = `${DATASF}?$where=within_circle(point, ${lat}, ${lng}, ${r})` +
    ` AND incident_date >= '${dateStr}'&$select=count(*) as cnt`;
  try {
    const res = await fetch(encodeURI(url));
    const data = await res.json();
    return data[0]?.cnt ? +data[0].cnt : 0;
  } catch {
    // DataSF can be flaky — return null so we show "N/A" instead of wrong data
    return null;
  }
}
