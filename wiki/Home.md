# 🏠 SF Apartment Finder — Wiki

> **Interactive dashboard to evaluate San Francisco apartments for commuting to Walmart, 850 Cherry Ave, San Bruno, CA.**

No API keys. No build step. No backend. Just open `index.html` and start hunting. 🏡

---

## Table of Contents

- [What It Does](#what-it-does)
- [How It Works](#how-it-works)
- [Features](#features)
- [Commute Criteria](#commute-criteria)
- [Shuttle Routes](#shuttle-routes)
- [Neighborhood Scores](#neighborhood-scores)
- [Tech Stack](#tech-stack)
- [Data Sources & APIs](#data-sources--apis)
- [Running Locally](#running-locally)
- [Hosting on GitHub Pages](#hosting-on-github-pages)
- [Limitations & Disclaimers](#limitations--disclaimers)

---

## What It Does

Enter a street address and the app tells you:

1. **Can you commute from here?** — via Walmart shuttle or rush-hour drive
2. **What's the neighborhood like?** — walkability, parks, safety, groceries
3. **Where is it on a map?** — with shuttle routes, driving route, and nearby POIs

Results can be saved locally for side-by-side comparison.

---

## How It Works

```
┌──────────────┐
│  User types  │
│  an address  │
└──────┬───────┘
       │
       ▼
┌──────────────┐     ┌──────────────────────────┐
│  Nominatim   │────▶│  Geocode → lat/lng       │
│  (OSM)       │     └──────────┬───────────────┘
└──────────────┘                │
                                ▼
              ┌─────────────────┼─────────────────┐
              │                 │                  │
              ▼                 ▼                  ▼
       ┌─────────────┐  ┌─────────────┐  ┌──────────────┐
       │  OSRM       │  │  Overpass   │  │  DataSF      │
       │  Drive time │  │  POIs       │  │  Crime data  │
       └──────┬──────┘  └──────┬──────┘  └──────┬───────┘
              │                │                 │
              ▼                ▼                 ▼
       ┌──────────────────────────────────────────────┐
       │  Scoring Engine (scoring.js)                 │
       │  • Shuttle proximity (haversine, ≤800m)      │
       │  • Rush-hour estimate (free-flow × 1.55x)    │
       │  • Walkability / Parks / Safety / Groceries   │
       └──────────────────┬───────────────────────────┘
                          │
                          ▼
       ┌──────────────────────────────────────────────┐
       │  Render results + Leaflet map + POI markers  │
       └──────────────────────────────────────────────┘
```

All API calls run **in parallel** where possible (drive time, POIs, and crime data fetch concurrently after geocoding).

---

## Features

| Feature | Description |
|---|---|
| 🔍 Address search | Geocodes any US address |
| 🚐 Shuttle check | Checks proximity to 17 routes |
| 🚗 Drive time | Rush-hour estimate to office |
| 🗺️ Interactive map | Leaflet with routes + POIs |
| 🚶 Walkability score | Based on nearby amenities |
| 🌳 Park score | Park count within 800m |
| 🛡️ Safety score | Crime data from DataSF |
| 🛒 Grocery score | Stores & pharmacies nearby |
| ⭐ Save & compare | localStorage persistence |
| 📱 Responsive | Works on mobile + desktop |

---

## Commute Criteria

An address **passes** if it meets **either** criterion:

### 1. Shuttle Route (≤ 0.5 mi / 800m)

The app checks if the address is within ~800 meters of any official Walmart shuttle stop using [haversine distance](https://en.wikipedia.org/wiki/Haversine_formula). If yes → ✅ pass.

### 2. Rush-Hour Drive (≤ 30 min)

| Step | Detail |
|---|---|
| Free-flow time | OSRM routing engine |
| Traffic multiplier | × 1.55 (SF→San Bruno avg) |
| Threshold | ≤ 30 minutes after multiplier |

The 1.55x multiplier is a rough Bay Area rush-hour estimate for the SF → I-280 → San Bruno corridor. Real commute times vary by time of day and exact route.

---

## Shuttle Routes

17 routes sourced from the **Walmart Shuttle Schedule PDF** (pages 13–30).

| Route | Service | Key Stops |
|---|---|---|
| Lombard / Van Ness / Civic | Mon–Thu | Lombard @ Scott → 9th @ Market |
| Divisadero / Castro / Noe | Mon–Thu | Divisadero @ Pine → San Jose @ 29th |
| Mission | Mon–Thu | 16th @ Market → Cesar Chavez |
| Haight / NoPa | Mon–Thu | Stanyan @ Waller → Fell @ Pierce |
| Park Presidio / 19th Ave | Mon–Thu | Park Presidio @ Geary → 19th @ Buckingham |
| Marin / 19th Ave | Mon–Thu | San Rafael → Mill Valley → 19th Ave |
| SoMa / SFO Office | Mon–Thu | Broadway @ Osgood → Brannan @ 5th |
| Glen Park / Divisadero | **Fri only** | Divisadero @ Haight → Glen Park BART |
| East Bay | Mon–Thu | North Berkeley BART → West Oakland |
| Route 50 (SF → SBO) | Mon–Thu | Broadway @ Front → 25th @ Potrero |
| Route 51 (SF → SBO) | Mon–Thu | Stanyan → Castro → Noe Valley |
| Route 52 (Cupertino → SBO) | Mon–Thu | Stevens Creek Blvd |
| Route 54 (SF → Sunnyvale) | Mon–Thu | Bush @ Franklin → 18th @ Pennsylvania |
| Route 55 (Newark/UC → SBO) | Mon–Thu | Newpark Mall → Union City |
| Route 57 (Pleasanton → SBO) | Mon–Thu | Rosewood Dr |
| YouTube / GBus | Mon–Fri | 901 Cherry Ave (shared shuttle) |

Each route is drawn on the map as a color-coded dashed line with clickable stop markers.

---

## Neighborhood Scores

All scores are **0–100**, rated as:

| Range | Label | Badge Color |
|---|---|---|
| 75–100 | Great | 🟢 Green |
| 50–74 | Good | 🟡 Yellow |
| 25–49 | Fair | 🟠 Orange |
| 0–24 | Poor | 🔴 Red |

### 🚶 Walkability

Heuristic based on amenity density within 800m:

| Amenity Type | Max Points | Per Item |
|---|---|---|
| Transit stops | 40 | 5 pts (up to 8) |
| Dining | 24 | 3 pts (up to 8) |
| Groceries | 24 | 4 pts (up to 6) |
| Other (banks, etc.) | 12 | 3 pts (up to 4) |

### 🌳 Parks

| Parks within 800m | Score |
|---|---|
| 0 | 0 |
| 1 | 40 |
| 2 | 60 |
| 3–4 | 80 |
| 5+ | 100 |

### 🛡️ Safety

Uses a **weighted crime score** from DataSF (400m radius, 12-month window). Violent crimes are weighted **3×** vs property crimes.

Only safety-relevant categories are counted: Assault, Robbery, Burglary, Motor Vehicle Theft, Arson, Homicide, Weapons, Rape, Human Trafficking, and Larceny Theft. Noise like lost property and traffic violations is excluded.

| Weighted Score | Safety Rating |
|---|---|
| ≤ 30 | 95 (Great) |
| ≤ 60 | 85 (Great) |
| ≤ 120 | 70 (Good) |
| ≤ 200 | 55 (Good) |
| ≤ 350 | 40 (Fair) |
| ≤ 600 | 25 (Fair) |
| > 600 | 10 (Poor) |

**SF calibration:** A "very safe" SF neighborhood sees ~10–40 incidents in this radius. The Tenderloin can see 300–800+.

### 🛒 Groceries

| Stores within 800m | Score |
|---|---|
| 0 | 0 |
| 1–2 | 40 |
| 3–5 | 65 |
| 6–8 | 85 |
| 9+ | 100 |

Counts supermarkets, grocery stores, convenience stores, and pharmacies.

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI | HTML + Tailwind CSS (CDN) |
| Maps | Leaflet.js (CDN) |
| Logic | Vanilla ES Modules (no bundler) |
| Storage | localStorage (saved addresses) |
| Server | `python3 -m http.server` (local dev) |
| Hosting | GitHub Pages (production) |

**Zero dependencies to install.** Everything loads from CDNs.

---

## Data Sources & APIs

| API | Purpose | Auth |
|---|---|---|
| [Nominatim](https://nominatim.openstreetmap.org) | Geocoding | None (rate-limited) |
| [OSRM](https://router.project-osrm.org) | Driving routes | None |
| [Overpass](https://overpass-api.de) | POI queries (OSM) | None |
| [DataSF](https://data.sfgov.org) | SF crime incidents | None |

All APIs are free and keyless. Be mindful of rate limits on Nominatim (1 req/sec).

---

## Running Locally

```bash
# Option 1: use the launch script
./start.sh

# Option 2: manual
python3 -m http.server 8099
open http://localhost:8099
```

Or just open `index.html` directly in a browser — it works, but some browsers may block ES module imports from `file://` URLs.

---

## Hosting on GitHub Pages

1. Go to your repo **Settings → Pages**
2. Set source to **Deploy from a branch**
3. Pick **main** / **/ (root)**
4. Save — your app will be live at `https://<username>.github.io/sf-apartment-finder/`

---

## Limitations & Disclaimers

- **Shuttle stops are approximated** from the PDF schedule — not official GPS coordinates.
- **Drive times use OSRM free-flow × 1.55x** — a rough Bay Area rush-hour estimate, not real-time traffic.
- **Crime data from [DataSF](https://data.sfgov.org/)** — may lag a few weeks behind real-time.
- **Walkability scores are heuristic** — not a replacement for WalkScore or similar services.
- **Nominatim rate limit** — 1 request per second. Don't spam the search button.
- This tool is for **personal apartment hunting only** — not an official Walmart product.
