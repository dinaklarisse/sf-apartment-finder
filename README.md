# SF Apartment Finder

Interactive dashboard to evaluate San Francisco apartments for commuting to
**Walmart, 850 Cherry Ave, San Bruno, CA**.

## Criteria

An address **passes** if it meets _either_:

1. **Shuttle route** — within ~0.5 mi of an estimated corporate shuttle stop
   (Embarcadero → BART corridor → San Bruno along I-280).
2. **Rush-hour drive** — estimated ≤ 30 minutes during peak traffic
   (OSRM free-flow time × 1.55 multiplier).

## Neighborhood Scores

| Tag | Source |
|-----|--------|
| 🚶 Walkability | Nearby transit, dining, shops (Overpass) |
| 🌳 Parks | Park count within 800 m (Overpass) |
| 🛡️ Safety | Crime incidents in last 12 months (DataSF) |
| 🛒 Groceries | Supermarkets, pharmacies, convenience (Overpass) |

## Run

Open `index.html` in a browser. No build step needed — uses ES modules + CDN
libraries (Tailwind, Leaflet). Requires internet for API calls.

## Disclaimers

- Shuttle stops are **approximated** — not official Walmart routes.
- Drive times use OSRM free-flow × 1.55x, a rough Bay Area rush-hour estimate.
- Crime data from [DataSF](https://data.sfgov.org/) — may lag a few weeks.
