/**
 * Scoring logic for apartment evaluation.
 */
import { ALL_SHUTTLE_STOPS, SHUTTLE_PROXIMITY_M } from './config.js';

/**
 * Haversine distance between two points in meters.
 */
export function haversineM(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Check if address is near any shuttle stop.
 * Accepts an optional filtered stop list (for campus-specific checks).
 * Returns { onRoute, nearestStop, nearbyStops[] }
 */
export function checkShuttleProximity(lat, lng, stops = ALL_SHUTTLE_STOPS) {
  let nearest = { name: '', distM: Infinity, route: '', service: '' };
  const nearby = [];

  for (const stop of stops) {
    const d = haversineM(lat, lng, stop.lat, stop.lng);
    if (d < nearest.distM) {
      nearest = { name: stop.name, distM: d, route: stop.route, service: stop.service };
    }
    if (d <= SHUTTLE_PROXIMITY_M) {
      nearby.push({ ...stop, distM: d });
    }
  }

  // Deduplicate by route name for the summary
  const routeNames = [...new Set(nearby.map(s => s.route))];

  return {
    onRoute: nearest.distM <= SHUTTLE_PROXIMITY_M,
    nearest,
    nearbyStops: nearby,
    nearbyRoutes: routeNames,
  };
}

/**
 * Evaluate commute.  Returns { passesCommute, rushMinutes, freeFlowMin, method }
 * Accepts campus-specific multiplier and max commute.
 */
export function evaluateCommute(driveDurationSec, shuttleResult, rushMultiplier = 1.55, maxCommuteMin = 30) {
  const freeFlowMin = driveDurationSec / 60;
  const rushMinutes = Math.round(freeFlowMin * rushMultiplier);
  const driveOk = rushMinutes <= maxCommuteMin;
  const passesCommute = driveOk || shuttleResult.onRoute;
  const method = shuttleResult.onRoute && !driveOk ? 'shuttle' :
    driveOk && !shuttleResult.onRoute ? 'drive' :
    driveOk && shuttleResult.onRoute ? 'both' : 'none';
  return { passesCommute, rushMinutes, freeFlowMin: Math.round(freeFlowMin), method };
}

/**
 * Score walkability 0-100 based on nearby amenity density.
 * Rough heuristic: transit stops, dining, groceries each contribute.
 */
export function scoreWalkability(pois) {
  const transit = Math.min(pois.transit.length, 8) * 5;   // max 40
  const dining  = Math.min(pois.dining.length, 8) * 3;    // max 24
  const grocery = Math.min(pois.groceries.length, 6) * 4; // max 24
  const other   = Math.min(pois.other.length, 4) * 3;     // max 12
  return Math.min(transit + dining + grocery + other, 100);
}

/**
 * Score park access 0-100.
 */
export function scoreParks(pois) {
  const count = pois.parks.length;
  if (count === 0) return 0;
  if (count === 1) return 40;
  if (count === 2) return 60;
  if (count <= 4)  return 80;
  return 100;
}

/**
 * Score safety 0-100 from crime data.
 * Uses weighted scoring: violent crimes count 3x more than property crimes.
 * Thresholds calibrated for SF density (400m radius, 12 months).
 *
 * For reference in a 400m radius over 12 months:
 *   Very safe SF neighborhood: ~10-40 total filtered incidents
 *   Average neighborhood:      ~40-120
 *   Rough neighborhood:        ~120-300
 *   Tenderloin/6th St:          ~300-800+
 */
export function scoreSafety(crimeData) {
  if (crimeData === null) return null;
  // Weight violent crimes 3x vs property crimes
  const weighted = (crimeData.violent * 3) + crimeData.property;
  if (weighted <= 30)  return 95;
  if (weighted <= 60)  return 85;
  if (weighted <= 120) return 70;
  if (weighted <= 200) return 55;
  if (weighted <= 350) return 40;
  if (weighted <= 600) return 25;
  return 10;
}

/**
 * Score groceries / amenities 0-100.
 */
export function scoreGroceries(pois) {
  const g = pois.groceries.length;
  if (g === 0) return 0;
  if (g <= 2)  return 40;
  if (g <= 5)  return 65;
  if (g <= 8)  return 85;
  return 100;
}

/**
 * Return a CSS color class name for a numeric score.
 */
export function scoreColor(score) {
  if (score === null) return 'bg-gray-300 text-gray-600';
  if (score >= 75) return 'bg-emerald-100 text-emerald-800';
  if (score >= 50) return 'bg-yellow-100 text-yellow-800';
  if (score >= 25) return 'bg-orange-100 text-orange-800';
  return 'bg-red-100 text-red-800';
}

/**
 * Human-readable label for a score.
 */
export function scoreLabel(score) {
  if (score === null) return 'N/A';
  if (score >= 75) return 'Great';
  if (score >= 50) return 'Good';
  if (score >= 25) return 'Fair';
  return 'Poor';
}
