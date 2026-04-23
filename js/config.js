/**
 * Configuration constants for SF Apartment Finder
 */

// Walmart office location: 850 Cherry Ave, San Bruno, CA
export const OFFICE = { lat: 37.6213, lng: -122.4098, label: '850 Cherry Ave, San Bruno' };

// Rush-hour traffic multiplier applied to OSRM free-flow times.
// SF→San Bruno corridor typically 1.4-1.7x during AM/PM peaks.
export const RUSH_HOUR_MULTIPLIER = 1.55;

// Max acceptable commute in minutes (after multiplier)
export const MAX_COMMUTE_MIN = 30;

// How close (meters) an apartment must be to a shuttle stop to count as "on the route"
export const SHUTTLE_PROXIMITY_M = 800; // ~0.5 mi

// Radius (meters) to scan for amenities / parks / groceries
export const POI_RADIUS_M = 800;

// Radius (meters) to scan for crime incidents
export const CRIME_RADIUS_M = 400;

// Approximate shuttle stops: Financial District → SoMa → Mission Bay → Glen Park BART → San Bruno
// These represent likely corporate shuttle pickup points along the I-280 corridor.
export const SHUTTLE_STOPS = [
  { lat: 37.7946, lng: -122.3955, name: 'Embarcadero BART' },
  { lat: 37.7897, lng: -122.4009, name: 'Rincon Hill / Folsom & 1st' },
  { lat: 37.7849, lng: -122.3968, name: 'South Beach / AT&T Park' },
  { lat: 37.7764, lng: -122.3943, name: 'Mission Bay / UCSF' },
  { lat: 37.7685, lng: -122.3920, name: 'Dogpatch / 3rd St' },
  { lat: 37.7531, lng: -122.4180, name: '24th St Mission BART' },
  { lat: 37.7329, lng: -122.4343, name: 'Glen Park BART' },
  { lat: 37.7085, lng: -122.4694, name: 'Daly City BART' },
  { lat: 37.6562, lng: -122.4210, name: 'San Bruno BART' },
  { lat: OFFICE.lat, lng: OFFICE.lng, name: 'Walmart Office' },
];

// Walmart brand palette
export const COLORS = {
  blue:    '#0053e2',
  spark:   '#ffc220',
  red:     '#ea1100',
  green:   '#2a8703',
  gray10:  '#f2f2f2',
  gray50:  '#cccccc',
  gray100: '#888888',
  gray160: '#2e2e2e',
};
