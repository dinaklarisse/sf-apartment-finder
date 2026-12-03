/**
 * Main application logic — wires UI events to API + scoring + map.
 */
import { geocode, getDriveTime, getNearbyPOIs, getCrimeData } from './api.js';
import { checkShuttleProximity, evaluateCommute,
  scoreWalkability, scoreParks, scoreSafety, scoreGroceries,
  scoreColor, scoreLabel, haversineM } from './scoring.js';
import { initMap, showRoute, showApartment, showPOIs, drawCampus } from './map.js';
import { CAMPUSES, SHUTTLE_PROXIMITY_M, getStopsForCampus } from './config.js';

// ── Campus selection ─────────────────────────────────────────
let activeCampusId = 'sbo';
function getActiveCampus() { return CAMPUSES[activeCampusId]; }
function getCommuteDirection() {
  return $('direction-toggle')?.value || 'home-to-work';
}
function directionLabel() {
  return getCommuteDirection() === 'work-to-home' ? 'Work → Home' : 'Home → Work';
}

// ── Saved addresses (localStorage) ──────────────────────────────
const STORAGE_KEY = 'sf_apt_saved';

function loadSaved() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveAddress(entry) {
  const list = loadSaved();
  if (list.some(e => e.address === entry.address)) return;
  list.unshift(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  renderSaved();
}

function removeSaved(address) {
  const list = loadSaved().filter(e => e.address !== address);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  renderSaved();
}

// ── UI helpers ──────────────────────────────────────────────────
function $(id) { return document.getElementById(id); }

function setLoading(on) {
  $('btn-check').disabled = on;
  $('spinner').classList.toggle('hidden', !on);
  $('btn-text').textContent = on ? 'Analyzing…' : 'Check Address';
}

/**
 * Return the closest N POIs from a list, sorted by distance from (lat, lng).
 */
function closestN(items, lat, lng, n = 5) {
  return items
    .filter(p => p.lat && p.lng)
    .map(p => ({ ...p, distM: haversineM(lat, lng, p.lat, p.lng) }))
    .sort((a, b) => a.distM - b.distM)
    .slice(0, n);
}

function formatDist(meters) {
  return meters < 1000
    ? `${Math.round(meters)}m`
    : `${(meters / 1000).toFixed(1)}km`;
}

function renderPoiAccordion(emoji, label, items, lat, lng) {
  const closest = closestN(items, lat, lng);
  const count = items.length;
  const noun = count === 1 ? label.replace(/s$/, '') : label;
  if (!closest.length) {
    return `<div class="text-center text-sm text-gray-400">
      <span class="block text-lg">${emoji}</span>0 ${label}
    </div>`;
  }
  return `<details class="border border-gray-100 rounded-lg overflow-hidden">
    <summary class="flex items-center gap-2 px-4 py-3 cursor-pointer hover:bg-gray-50 transition-colors text-sm">
      <span class="text-lg">${emoji}</span>
      <span class="font-semibold text-gray-700">${count} ${noun}</span>
      <span class="ml-auto text-xs text-gray-400">closest ${closest.length} ▾</span>
    </summary>
    <ul class="border-t border-gray-100 divide-y divide-gray-50">
      ${closest.map(p => `<li class="flex items-center justify-between px-4 py-2 text-sm">
        <span class="text-gray-600 truncate">${p.name}</span>
        <span class="text-xs text-gray-400 flex-shrink-0 ml-2">${formatDist(p.distM)}</span>
      </li>`).join('')}
    </ul>
  </details>`;
}

function renderBadge(score, label) {
  const c = scoreColor(score);
  const val = score === null ? 'N/A' : score;
  const lbl = scoreLabel(score);
  return `<div class="flex flex-col items-center gap-1">
    <span class="text-xs font-medium text-gray-500 uppercase tracking-wide">${label}</span>
    <span class="px-3 py-1 rounded-full text-sm font-bold ${c}">${val}</span>
    <span class="text-xs text-gray-400">${lbl}</span>
  </div>`;
}

function renderResult(data) {
  const { commute, shuttle, pois, scores, geo, crimeData } = data;
  const passIcon = commute.passesCommute
    ? '<span class="text-green-600 text-2xl">✅</span>'
    : '<span class="text-red-600 text-2xl">❌</span>';

  const methodMap = {
    shuttle: '🚐 On shuttle route',
    drive:   '🚗 ≤30 min drive (rush hour)',
    both:    '🚐 Shuttle + 🚗 short drive',
    none:    '⚠️ Does not meet commute criteria',
  };

  const shuttleDist = shuttle.nearest.distM < 1000
    ? `${Math.round(shuttle.nearest.distM)}m`
    : `${(shuttle.nearest.distM / 1000).toFixed(1)}km`;

  const campus = getActiveCampus();

  $('result').innerHTML = `
    <div class="bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
      <!-- Header -->
      <div class="px-6 py-4 ${commute.passesCommute ? 'bg-emerald-50 border-b border-emerald-100' : 'bg-red-50 border-b border-red-100'}">
        <div class="flex items-center gap-3">
          ${passIcon}
          <div>
            <h3 class="font-bold text-lg text-gray-800">${geo.display_name}</h3>
            <p class="text-sm font-medium ${commute.passesCommute ? 'text-emerald-700' : 'text-red-700'}">
              ${methodMap[commute.method]}
            </p>
            <p class="text-xs text-gray-400 mt-0.5">${directionLabel()} · ${campus.shortLabel}</p>
          </div>
        </div>
      </div>

      <!-- Commute details -->
      <div class="px-6 py-4 border-b border-gray-100 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
        <div>
          <span class="text-gray-400 block">${directionLabel()} drive</span>
          <span class="font-bold text-gray-700">~${commute.rushMinutes} min</span>
          <span class="text-xs text-gray-400 block">(free-flow ${commute.freeFlowMin} min × ${campus.rushMultiplier}x)</span>
        </div>
        <div>
          <span class="text-gray-400 block">Nearest Shuttle Stop</span>
          <span class="font-bold text-gray-700">${shuttle.nearest.name}</span>
          <span class="text-xs text-gray-400 block">${shuttleDist} away · ${shuttle.nearest.route}</span>
        </div>
        <div>
          <span class="text-gray-400 block">On Shuttle Route?</span>
          <span class="font-bold ${shuttle.onRoute ? 'text-emerald-600' : 'text-gray-500'}">
            ${shuttle.onRoute ? `Yes (within ${SHUTTLE_PROXIMITY_M}m)` : 'No'}
          </span>
          ${shuttle.onRoute && shuttle.nearbyRoutes.length
            ? `<span class="text-xs text-emerald-500 block">${shuttle.nearbyRoutes.join(', ')}</span>`
            : ''}
          ${shuttle.onRoute
            ? `<span class="text-xs text-gray-400 block">${shuttle.nearest.service}</span>`
            : ''}
        </div>
      </div>

      <!-- Score tags -->
      <div class="px-6 py-5 border-b border-gray-100">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Neighborhood Scores</h4>
        <div class="flex flex-wrap justify-around gap-4">
          ${renderBadge(scores.walkability, '🚶 Walkability')}
          ${renderBadge(scores.parks, '🌳 Parks')}
          ${renderBadge(scores.safety, '🛡️ Safety')}
          ${renderBadge(scores.groceries, '🛒 Groceries')}
        </div>
      </div>

      <!-- POI accordions -->
      <div class="px-6 py-4 space-y-2">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Nearby Places (closest 5)</h4>
        ${renderPoiAccordion('🌳', 'parks',         pois.parks,     geo.lat, geo.lng)}
        ${renderPoiAccordion('🛒', 'stores',        pois.groceries, geo.lat, geo.lng)}
        ${renderPoiAccordion('🚇', 'transit stops', pois.transit,   geo.lat, geo.lng)}
        ${renderPoiAccordion('🍽️', 'restaurants',   pois.dining,    geo.lat, geo.lng)}
      </div>

      <!-- Crime breakdown -->
      ${crimeData ? `
      <div class="px-6 py-4 border-t border-gray-100">
        <h4 class="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">🛡️ Crime Breakdown (400m, last 12 months)</h4>
        <div class="grid grid-cols-3 gap-3 text-center text-sm mb-2">
          <div><span class="block text-xs text-gray-400">Violent</span><span class="font-bold text-red-600">${crimeData.violent}</span></div>
          <div><span class="block text-xs text-gray-400">Property</span><span class="font-bold text-orange-600">${crimeData.property}</span></div>
          <div><span class="block text-xs text-gray-400">Total</span><span class="font-bold text-gray-700">${crimeData.total}</span></div>
        </div>
        ${crimeData.breakdown.length ? `
        <details class="text-xs text-gray-500">
          <summary class="cursor-pointer hover:text-gray-700">View by category</summary>
          <ul class="mt-1 space-y-0.5 pl-2">
            ${crimeData.breakdown.map(b => `<li>${b.category}: <strong>${b.count}</strong></li>`).join('')}
          </ul>
        </details>` : ''}
      </div>` : ''}

      <!-- Save button -->
      <div class="px-6 py-3 bg-gray-50 flex justify-end">
        <button id="btn-save" class="px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors"
                style="background:#0053e2" onmouseover="this.style.background='#004ac9'" onmouseout="this.style.background='#0053e2'">
          ⭐ Save Address
        </button>
      </div>
    </div>
  `;

  $('btn-save').addEventListener('click', () => {
    saveAddress({
      address: geo.display_name,
      scores,
      passesCommute: commute.passesCommute,
      method: commute.method,
      rushMin: commute.rushMinutes,
    });
    $('btn-save').textContent = '✓ Saved!';
    $('btn-save').disabled = true;
  });
}

function renderSaved() {
  const list = loadSaved();
  const el = $('saved-list');
  if (!list.length) {
    el.innerHTML = '<p class="text-gray-400 text-sm italic">No saved addresses yet.</p>';
    return;
  }
  el.innerHTML = list.map(e => {
    const icon = e.passesCommute ? '✅' : '❌';
    return `<div class="flex items-center justify-between gap-2 p-3 bg-white rounded-lg border border-gray-100 shadow-sm">
      <div class="flex items-center gap-2 min-w-0">
        <span>${icon}</span>
        <div class="min-w-0">
          <p class="text-sm font-medium text-gray-700 truncate">${e.address}</p>
          <p class="text-xs text-gray-400">~${e.rushMin} min rush hour · Walk ${e.scores.walkability} · Safety ${e.scores.safety ?? 'N/A'}</p>
        </div>
      </div>
      <button onclick="window.__removeSaved('${e.address.replace(/'/g, "\\'")}')"
              class="text-gray-300 hover:text-red-500 text-lg flex-shrink-0" title="Remove">×</button>
    </div>`;
  }).join('');
}

// ── Main flow ───────────────────────────────────────────────────
async function analyzeAddress(address) {
  setLoading(true);
  $('result').innerHTML = '';
  $('error').classList.add('hidden');

  const campus = getActiveCampus();
  const campusStops = getStopsForCampus(activeCampusId);

  try {
    // Step 1: geocode
    const geo = await geocode(address);

    // Step 2: parallel data fetches (drive to selected campus)
    const direction = getCommuteDirection();
    const from = direction === 'work-to-home'
      ? [campus.lat, campus.lng]
      : [geo.lat, geo.lng];
    const to = direction === 'work-to-home'
      ? [geo.lat, geo.lng]
      : [campus.lat, campus.lng];

    const [driveData, pois, crimeCount] = await Promise.all([
      getDriveTime(from[0], from[1], to[0], to[1]),
      getNearbyPOIs(geo.lat, geo.lng),
      getCrimeData(geo.lat, geo.lng),
    ]);

    // Step 3: scoring (campus-specific shuttle stops + multiplier)
    const shuttle = checkShuttleProximity(geo.lat, geo.lng, campusStops);
    const commute = evaluateCommute(
      driveData.durationSec, shuttle,
      campus.rushMultiplier, campus.maxCommuteMin,
    );
    const scores = {
      walkability: scoreWalkability(pois, geo.lat, geo.lng),
      parks:       scoreParks(pois, geo.lat, geo.lng),
      safety:      scoreSafety(crimeCount),
      groceries:   scoreGroceries(pois, geo.lat, geo.lng),
    };

    // Step 4: render
    showRoute(driveData.geometry);
    showApartment(geo.lat, geo.lng, geo.display_name, commute.passesCommute, activeCampusId);
    showPOIs(pois);
    renderResult({ commute, shuttle, pois, scores, geo, crimeData: crimeCount });

  } catch (err) {
    $('error').textContent = `⚠️ ${err.message}`;
    $('error').classList.remove('hidden');
  } finally {
    setLoading(false);
  }
}

// ── Init ────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initMap(activeCampusId);
  renderSaved();

  window.__removeSaved = removeSaved;

  // Campus toggle
  $('campus-toggle').addEventListener('change', (e) => {
    activeCampusId = e.target.value;
    const campus = getActiveCampus();
    drawCampus(activeCampusId);
    $('campus-label').textContent = campus.shortLabel;
    $('result').innerHTML = '';
  });

  $('direction-toggle').addEventListener('change', () => {
    $('result').innerHTML = '';
  });

  $('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const addr = $('address').value.trim();
    if (addr) analyzeAddress(addr);
  });
});
