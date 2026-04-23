/**
 * Map rendering with Leaflet — multi-route shuttle visualization.
 */
import { OFFICE, SHUTTLE_ROUTES, COLORS } from './config.js';

let map = null;
let routeLayer = null;
let poiLayerGroup = null;
let markerLayer = null;

const ICON_OFFICE = L.divIcon({
  className: '',
  html: `<div style="background:${COLORS.blue};border:3px solid white;border-radius:50%;width:18px;height:18px;box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>`,
  iconSize: [18, 18], iconAnchor: [9, 9],
});

function shuttleIcon(color) {
  return L.divIcon({
    className: '',
    html: `<div style="background:${color};border:2px solid white;border-radius:50%;width:11px;height:11px;box-shadow:0 1px 3px rgba(0,0,0,.3)"></div>`,
    iconSize: [11, 11], iconAnchor: [5, 5],
  });
}

const ICON_APARTMENT = L.divIcon({
  className: '',
  html: `<div style="background:${COLORS.green};border:3px solid white;border-radius:50%;width:20px;height:20px;box-shadow:0 2px 8px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3z"/></svg>
  </div>`,
  iconSize: [20, 20], iconAnchor: [10, 10],
});

const ICON_FAIL = L.divIcon({
  className: '',
  html: `<div style="background:${COLORS.red};border:3px solid white;border-radius:50%;width:20px;height:20px;box-shadow:0 2px 8px rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center">
    <svg width="12" height="12" viewBox="0 0 24 24" fill="white"><path d="M12 3L2 12h3v8h6v-6h2v6h6v-8h3L12 3z"/></svg>
  </div>`,
  iconSize: [20, 20], iconAnchor: [10, 10],
});

/**
 * Initialize the map centered on SF.
 */
export function initMap() {
  map = L.map('map', { zoomControl: false }).setView([37.76, -122.44], 12);
  L.control.zoom({ position: 'bottomright' }).addTo(map);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap',
    maxZoom: 18,
  }).addTo(map);

  // Office marker
  L.marker([OFFICE.lat, OFFICE.lng], { icon: ICON_OFFICE })
    .bindPopup(`<strong>Walmart Office</strong><br>${OFFICE.label}`)
    .addTo(map);

  // Draw each shuttle route
  for (const route of SHUTTLE_ROUTES) {
    // Line from stops → office
    const latlngs = [
      ...route.stops.map(s => [s.lat, s.lng]),
      [OFFICE.lat, OFFICE.lng],
    ];
    L.polyline(latlngs, {
      color: route.color,
      weight: 3,
      opacity: 0.55,
      dashArray: '6 5',
    }).bindPopup(`<strong>${route.name}</strong><br>${route.service}`).addTo(map);

    // Stop markers
    for (const s of route.stops) {
      L.marker([s.lat, s.lng], { icon: shuttleIcon(route.color) })
        .bindPopup(`<strong>${s.name}</strong><br>${route.name}<br><em>${route.service}</em>`)
        .addTo(map);
    }
  }

  poiLayerGroup = L.layerGroup().addTo(map);
  markerLayer = L.layerGroup().addTo(map);
}

/**
 * Show the driving route geometry on the map.
 */
export function showRoute(geojson) {
  if (routeLayer) map.removeLayer(routeLayer);
  routeLayer = L.geoJSON(geojson, {
    style: { color: COLORS.blue, weight: 3, opacity: 0.6 },
  }).addTo(map);
}

/**
 * Place apartment marker and zoom to fit.
 */
export function showApartment(lat, lng, label, passes) {
  markerLayer.clearLayers();
  const icon = passes ? ICON_APARTMENT : ICON_FAIL;
  L.marker([lat, lng], { icon }).bindPopup(`<strong>${label}</strong>`).addTo(markerLayer);
  const bounds = L.latLngBounds([[lat, lng], [OFFICE.lat, OFFICE.lng]]);
  map.fitBounds(bounds.pad(0.3));
}

/**
 * Show nearby POI markers on the map.
 */
export function showPOIs(pois) {
  poiLayerGroup.clearLayers();
  const styles = {
    parks:     { emoji: '🌳' },
    groceries: { emoji: '🛒' },
    transit:   { emoji: '🚇' },
    dining:    { emoji: '🍽️' },
  };
  for (const [cat, items] of Object.entries(pois)) {
    const s = styles[cat];
    if (!s) continue;
    for (const p of items) {
      if (!p.lat || !p.lng) continue;
      const icon = L.divIcon({
        className: '',
        html: `<span style="font-size:14px">${s.emoji}</span>`,
        iconSize: [18, 18], iconAnchor: [9, 9],
      });
      L.marker([p.lat, p.lng], { icon })
        .bindPopup(`${s.emoji} ${p.name}`)
        .addTo(poiLayerGroup);
    }
  }
}

export function getMap() { return map; }
