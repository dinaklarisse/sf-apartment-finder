/**
 * Configuration constants for SF Apartment Finder.
 *
 * Shuttle stops sourced from "Walmart Shuttle Schedule - All.pdf"
 * covering routes to SBO and Sunnyvale Crossman campus.
 */

// ── Campus definitions ──────────────────────────────────────────
export const CAMPUSES = {
  sbo: {
    id: 'sbo',
    lat: 37.6213,
    lng: -122.4098,
    label: '850 Cherry Ave, San Bruno',
    shortLabel: 'San Bruno (SBO)',
    rushMultiplier: 1.55,   // SF→San Bruno: typically 1.4-1.7x
    maxCommuteMin: 30,
  },
  sunnyvale: {
    id: 'sunnyvale',
    lat: 37.3861,
    lng: -122.0300,
    label: '640 W California Ave, Sunnyvale (Crossman)',
    shortLabel: 'Sunnyvale (Crossman)',
    rushMultiplier: 1.65,   // SF→Sunnyvale: typically 1.5-1.8x
    maxCommuteMin: 45,
  },
};

// Default campus — backward-compatible alias
export const OFFICE = CAMPUSES.sbo;

// Legacy exports — used as fallbacks; prefer campus-specific values
export const RUSH_HOUR_MULTIPLIER = CAMPUSES.sbo.rushMultiplier;
export const MAX_COMMUTE_MIN = CAMPUSES.sbo.maxCommuteMin;

// How close (meters) an apartment must be to a shuttle stop (~0.5 mi)
export const SHUTTLE_PROXIMITY_M = 800;

// Radius (meters) for POI / crime scans
// Extended to 1800m so Gaussian weighting can taper smoothly (σ = 1000m).
export const POI_RADIUS_M = 1800;
export const CRIME_RADIUS_M = 400;

// Standard deviation for distance-weighted scoring (meters).
// A POI right next door ≈ 1.0, at 1 km ≈ 0.61, at 1.8 km ≈ 0.20.
export const SCORE_SIGMA_M = 1000;

// ── Shuttle routes from the official schedule ───────────────────
// Each route has a name, service days, ordered stops, and destination(s).
// dest: 'sbo' | 'sunnyvale' | 'both'
export const SHUTTLE_ROUTES = [
  // ── Walmart corporate routes (from internal schedule pages 23-30) ──
  {
    name: 'Lombard / Van Ness / Civic Center',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#0053e2',
    stops: [
      { lat: 37.7999, lng: -122.4413, name: 'Lombard @ Scott' },
      { lat: 37.8001, lng: -122.4227, name: 'Lombard @ Van Ness' },
      { lat: 37.7982, lng: -122.4228, name: 'Van Ness @ Union' },
      { lat: 37.7876, lng: -122.4225, name: 'Bush @ Franklin' },
      { lat: 37.7884, lng: -122.4178, name: 'Bush @ Larkin' },
      { lat: 37.7872, lng: -122.4175, name: 'Larkin @ Post' },
      { lat: 37.7745, lng: -122.4146, name: '8th @ Market' },
      { lat: 37.7739, lng: -122.4161, name: '9th St @ Market' },
    ],
  },
  {
    name: 'Divisadero / Castro / Noe Valley',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#e55300',
    stops: [
      { lat: 37.7870, lng: -122.4384, name: 'Divisadero @ Pine' },
      { lat: 37.7868, lng: -122.4384, name: 'Divisadero @ Bush' },
      { lat: 37.7818, lng: -122.4382, name: 'Divisadero @ Eddy' },
      { lat: 37.7730, lng: -122.4377, name: 'Divisadero @ Oak' },
      { lat: 37.7713, lng: -122.4372, name: 'Divisadero @ Haight' },
      { lat: 37.7622, lng: -122.4351, name: 'Castro @ Market' },
      { lat: 37.7609, lng: -122.4350, name: 'Castro @ 18th' },
      { lat: 37.7516, lng: -122.4254, name: '24th @ Dolores' },
      { lat: 37.7513, lng: -122.4272, name: '24th @ Church' },
      { lat: 37.7459, lng: -122.4234, name: 'San Jose @ Valley' },
      { lat: 37.7440, lng: -122.4232, name: 'San Jose @ 29th' },
    ],
  },
  {
    name: 'Mission',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#9b2d9b',
    stops: [
      { lat: 37.7653, lng: -122.4363, name: '16th @ Market' },
      { lat: 37.7649, lng: -122.4314, name: '16th @ Sanchez' },
      { lat: 37.7649, lng: -122.4198, name: '16th @ Mission' },
      { lat: 37.7635, lng: -122.4183, name: 'S Van Ness @ 17th' },
      { lat: 37.7481, lng: -122.4211, name: 'Valencia @ 26th' },
      { lat: 37.7484, lng: -122.4182, name: 'Cesar Chavez @ Bartlett' },
      { lat: 37.7484, lng: -122.4142, name: 'Cesar Chavez @ Folsom' },
      { lat: 37.7488, lng: -122.4109, name: 'Cesar Chavez @ Florida' },
    ],
  },
  {
    name: 'Haight / NoPa',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#2a8703',
    stops: [
      { lat: 37.7692, lng: -122.4530, name: 'Stanyan @ Waller' },
      { lat: 37.7733, lng: -122.4322, name: 'Oak @ Steiner' },
      { lat: 37.7740, lng: -122.4341, name: 'Fell @ Pierce' },
    ],
  },
  {
    name: 'Park Presidio / 19th Ave / Sunset',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#00a4a6',
    stops: [
      { lat: 37.7809, lng: -122.4712, name: 'Park Presidio @ Geary' },
      { lat: 37.7601, lng: -122.4761, name: '19th @ Kirkham' },
      { lat: 37.7475, lng: -122.4754, name: '19th @ Wawona' },
      { lat: 37.7284, lng: -122.4751, name: '19th @ Buckingham' },
    ],
  },
  {
    name: 'Marin / 19th Ave',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#0e7490',
    stops: [
      { lat: 37.9735, lng: -122.5195, name: 'San Rafael Transit Center' },
      { lat: 37.9060, lng: -122.5450, name: 'Mill Valley' },
      // Then joins 19th Ave stops (Park Presidio, Kirkham, Wawona, Buckingham)
      { lat: 37.7809, lng: -122.4712, name: 'Park Presidio @ Geary' },
      { lat: 37.7601, lng: -122.4761, name: '19th @ Kirkham' },
      { lat: 37.7475, lng: -122.4754, name: '19th @ Wawona' },
      { lat: 37.7284, lng: -122.4751, name: '19th @ Buckingham' },
    ],
  },
  {
    name: 'SoMa / SFO Office',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#ea1100',
    stops: [
      { lat: 37.7978, lng: -122.4035, name: 'Broadway @ Osgood' },
      { lat: 37.7788, lng: -122.3956, name: 'Brannan @ 4th' },
      { lat: 37.7780, lng: -122.3983, name: 'Brannan @ 5th' },
    ],
  },
  {
    name: 'Glen Park / Divisadero',
    service: 'Fri only',
    dest: 'sbo',
    color: '#ffc220',
    stops: [
      { lat: 37.7713, lng: -122.4372, name: 'Divisadero @ Haight' },
      { lat: 37.7329, lng: -122.4343, name: 'Glen Park BART' },
    ],
  },
  {
    name: 'East Bay (Berkeley / Oakland)',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#888888',
    stops: [
      { lat: 37.8740, lng: -122.2830, name: 'North Berkeley BART' },
      { lat: 37.8524, lng: -122.2700, name: 'Ashby BART' },
      { lat: 37.8285, lng: -122.2670, name: 'MacArthur BART' },
      { lat: 37.8046, lng: -122.2955, name: 'West Oakland P&R' },
    ],
  },

  // ── Numbered Walmart routes (from schedule pages 13-20) ───────
  {
    name: 'Route 50 — SF → SBO / Sunnyvale',
    service: 'Mon–Thu',
    dest: 'both',
    color: '#6b21a8',
    stops: [
      { lat: 37.7988, lng: -122.3987, name: 'Broadway @ Front St' },
      { lat: 37.7745, lng: -122.4146, name: '8th @ Market' },
      { lat: 37.7635, lng: -122.4183, name: 'S Van Ness @ 17th' },
      { lat: 37.7513, lng: -122.4068, name: '25th @ Potrero' },
    ],
  },
  {
    name: 'Route 51 — SF → SBO / Sunnyvale',
    service: 'Mon–Thu',
    dest: 'both',
    color: '#b45309',
    stops: [
      { lat: 37.7692, lng: -122.4530, name: 'Stanyan @ Waller' },
      { lat: 37.7713, lng: -122.4372, name: 'Divisadero @ Haight' },
      { lat: 37.7609, lng: -122.4350, name: '18th @ Castro' },
      { lat: 37.7513, lng: -122.4272, name: '24th @ Church' },
      { lat: 37.7459, lng: -122.4234, name: 'San Jose @ Valley' },
    ],
  },
  {
    name: 'Route 52 — Cupertino → SBO',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#0369a1',
    stops: [
      { lat: 37.3230, lng: -122.0322, name: '4080 Stevens Creek Blvd, Cupertino' },
    ],
  },
  {
    name: 'Route 54 — SF → Sunnyvale (via SoMa)',
    service: 'Mon–Thu',
    dest: 'sunnyvale',
    color: '#dc2626',
    stops: [
      { lat: 37.7876, lng: -122.4225, name: 'Bush @ Franklin' },
      { lat: 37.7745, lng: -122.4146, name: '8th @ Market' },
      { lat: 37.7847, lng: -122.3908, name: 'Harrison @ 2nd' },
      { lat: 37.7625, lng: -122.3934, name: '18th @ Pennsylvania' },
    ],
  },
  {
    name: 'Route 55 — Newark / Union City → SBO',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#4d7c0f',
    stops: [
      { lat: 37.5434, lng: -122.0293, name: '6100 Newpark Mall Rd, Newark' },
      { lat: 37.5899, lng: -122.0195, name: '30600 Dyer St, Union City' },
    ],
  },
  {
    name: 'Route 57 — Pleasanton → SBO',
    service: 'Mon–Thu',
    dest: 'sbo',
    color: '#7e22ce',
    stops: [
      { lat: 37.6963, lng: -121.9105, name: '4501 Rosewood Dr, Pleasanton' },
    ],
  },
  {
    name: 'YouTube / GBus (shuttle sharing)',
    service: 'Mon–Fri (Google schedule)',
    dest: 'sbo',
    color: '#16a34a',
    stops: [
      // GBus routes serve many SF neighborhoods — pickup at 901 Cherry Ave.
      // Specific GBus stops not detailed in Walmart PDF, but riders can board
      // any GBus heading to the San Bruno / Cherry Ave area.
      { lat: 37.6208, lng: -122.4085, name: '901 Cherry Ave (GBus dropoff)' },
    ],
  },
];

// Flatten all stops for proximity checks
export const ALL_SHUTTLE_STOPS = SHUTTLE_ROUTES.flatMap(r =>
  r.stops.map(s => ({ ...s, route: r.name, service: r.service, dest: r.dest }))
);

/**
 * Get shuttle routes that serve a given campus.
 * 'both' routes are included for either campus.
 */
export function getRoutesForCampus(campusId) {
  return SHUTTLE_ROUTES.filter(r => r.dest === campusId || r.dest === 'both');
}

/**
 * Get flattened stops for a given campus.
 */
export function getStopsForCampus(campusId) {
  return getRoutesForCampus(campusId).flatMap(r =>
    r.stops.map(s => ({ ...s, route: r.name, service: r.service, dest: r.dest }))
  );
}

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
