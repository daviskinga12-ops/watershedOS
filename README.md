# WatershedOS — Watershed degradation intelligence platform for East Africa

WatershedOS turns free satellite data into a **0–100 watershed health score** for
zone-level polygons (rural basins and urban wards), flags degraded zones with alerts,
tracks restoration work and follows up on it from space, and estimates the carbon
value of that work.

Pilot coverage: the **Tana River upper basin** (rural) and **Nairobi wards** (urban).

> **Status: early pilot.** Health-score weights are unvalidated defaults, and carbon
> numbers come from a placeholder model (see [Known limitations](#known-limitations)).

## How it works

1. **Satellite pull (every 5 days, Celery beat)** — for each zone in `watershed_zones`,
   Google Earth Engine computes:
   - **NDVI** (vegetation) now vs. a year ago, from Sentinel-2 `S2_SR_HARMONIZED`
   - **NDWI** (water/moisture) over the last year and in the dry season (Jan–Feb)
   - **bare soil %** — a proxy: share of pixels with low NDVI and low NDWI
   - **rainfall anomaly** — last 30 days vs. the 10-year mean, from CHIRPS
2. **Health score** (`backend/app/scoring/health_score.py`) — weighted 0–100:
   - 40% vegetation trend (year-over-year NDVI change, damped during drought)
   - 30% bare-soil exposure (less bare soil = healthier)
   - 30% dry-season water presence (NDWI)
   - A rainfall anomaly **discounts** the vegetation penalty, so drought-driven NDVI
     drops are not blamed on human degradation.
   - Scores below **40** raise a `health_score_low` alert (deduplicated while unresolved).
3. **Restoration follow-up (daily)** — activities logged as `planting`, `gabion` or
   `terrace` are checked 90 days later: `ndvi_improved` is set if current NDVI exceeds
   the year-ago value.
4. **Retention job (weekly)** — purges alert subscriptions older than 365 days and
   clears `logged_by` names older than 730 days. Only zone-level aggregates are stored,
   never parcel-level landowner data.

## Repository layout

```
backend/                 FastAPI + SQLAlchemy + GeoAlchemy2 (PostGIS) + Celery
  app/
    main.py              App entrypoint, CORS, router registration, /health
    database.py          DATABASE_URL + session factory
    models.py            watershed_zones, health_scores, restoration_activities,
                         alerts, carbon_estimates, alert_subscriptions
    schemas.py           Pydantic request/response models
    routers/             watersheds, alerts, restoration, carbon
    scoring/             health_score.py — the scoring formula
    earth_engine/        auth.py, ndvi_ndwi.py (used); sar.py, thermal.py, soil.py (stubs)
    tasks/               celery_app.py (beat schedule), scheduled_pull.py, retention.py
  alembic/               migrations (0001_initial_schema enables PostGIS)
  scripts/               seed_tana_zone.py, load_nairobi_wards.py
  tests/                 health-score unit tests (no DB or EE needed)
  Procfile               web / worker / beat process definitions
frontend/                React 18 + Vite + Tailwind + Mapbox GL + Recharts
  src/
    App.jsx              Dashboard + routes (/privacy, /terms)
    api.js               fetch wrapper around the backend
    components/          MapView, HealthScoreCard, AlertBanner, TrendChart,
                         RestorationForm, CarbonCalculator, AttributionFooter
    pages/Legal.jsx      Privacy and Terms (placeholder copy)
scripts/earth_engine_js/ Standalone GEE Code Editor script for manual Tana exports
```

## API

Base URL: `http://localhost:8000` locally. Interactive docs at `/docs`.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Liveness check |
| GET | `/watersheds` | All zones as GeoJSON with `latest_health_score` |
| GET | `/watersheds/{zone_id}/scores` | Full score history, oldest first |
| GET | `/watersheds/{zone_id}/health-score` | Latest score row |
| GET | `/alerts` | Unresolved alerts, newest first (includes `zone_name`) |
| POST | `/alerts/subscribe` | Store an alert email subscription (`email`, optional `zone_id`) |
| POST | `/restoration` | Log a restoration activity |
| GET | `/restoration` | List restoration activities, newest first |
| POST | `/carbon/estimate` | Placeholder carbon estimate for an activity |

CORS allows `localhost:5173`, `localhost:3000` and any `*.vercel.app` origin.

## Local setup

### Prerequisites

- Python 3.11+
- PostgreSQL with **PostGIS** (the migration runs `CREATE EXTENSION postgis`)
- Redis (Celery broker/result backend)
- Node 18+ (frontend)
- A Google Earth Engine service account with access to Sentinel-2, CHIRPS and the
  other datasets (only needed for the scheduled pull, not for running the API)

### Backend

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# create the database, e.g.: createdb watershedos
alembic upgrade head

# seed zones
python -m scripts.seed_tana_zone                 # Tana basin (bounding-box placeholder)
python -m scripts.load_nairobi_wards --path ../nairobi_wards.geojson   # urban wards

uvicorn app.main:app --reload --port 8000
```

Run the background jobs in two more terminals (from `backend/`, venv active):

```bash
celery -A app.tasks.celery_app.celery_app worker --loglevel=info
celery -A app.tasks.celery_app.celery_app beat --loglevel=info
```

To populate scores without waiting for beat, run the pipeline once:

```bash
python -c "from app.tasks.scheduled_pull import run_pipeline; print(run_pipeline())"
```

### Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

### Environment variables

Set these in `backend/.env` (loaded via python-dotenv) and `frontend/.env.local`.
Never commit `.env` files or service-account keys — both are git-ignored.

| Variable | Where | Default | Notes |
| --- | --- | --- | --- |
| `DATABASE_URL` | backend | `postgresql://localhost/watershedos` | Use the `postgresql://` form (psycopg2) |
| `REDIS_URL` | backend | `redis://localhost:6379/0` | Celery broker and backend |
| `GEE_SERVICE_ACCOUNT_JSON` | backend | *(empty)* | **Path** to the service-account JSON file **or** the JSON itself inline. If empty, falls back to `ee.Initialize()` default credentials |
| `VITE_API_URL` | frontend | `http://localhost:8000` | Backend base URL |
| `VITE_MAPBOX_ACCESS_TOKEN` | frontend | *(empty)* | Mapbox public token — the map needs it to render |

## Tests

```bash
cd backend
pytest
```

The suite covers the health-score formula only (range clamping, drought discount,
healthy vs. degraded cases) and needs no database or Earth Engine credentials.

## Known limitations

- **Carbon estimates are a placeholder.** `POST /carbon/estimate` uses a simple
  NDVI→biomass proxy with fixed per-activity factors and a hard-coded price
  (USD 8.50/tCO2e). It is **not Verra VM0047 compliant**; responses say so in
  `disclaimer` and `methodology: "placeholder_ndvi_biomass_proxy"`.
- **Score weights are authored defaults** (40/30/30) awaiting ground-truth
  validation; adjust the constants in `app/scoring/health_score.py`.
- **Tana basin seed** is an approximate bounding box; replace with the real basin
  polygon once exported from Earth Engine.
- **Alert subscriptions are stored only** — no email is sent yet, and there is no
  unsubscribe endpoint.
- **`earth_engine/sar.py`, `thermal.py`, `soil.py`** (Sentinel-1 flood/impervious
  layers, Landsat urban heat, OpenLandMap soil carbon) are written but not yet wired
  into the pipeline or API.
- **Nairobi ward loading** stores only the largest polygon of a MultiPolygon.
- **Privacy and Terms pages** are placeholder copy pending a registered business entity.
- The seed and loader scripts import `app.*`, so run them as modules from `backend/`
  (`python -m scripts.seed_tana_zone`), not as file paths. The ward loader also needs
  `geopandas` (in `requirements.txt`) and a local `nairobi_wards.geojson` download from
  opendata.go.ke — the file is git-ignored and not included.

## Deployment notes

- **Backend:** the `Procfile` defines three Railway-style processes — `web`
  (`uvicorn app.main:app --host 0.0.0.0 --port $PORT`), `worker` and `beat`. HTTPS is
  expected to be terminated by the platform. Provide `DATABASE_URL`, `REDIS_URL` and
  `GEE_SERVICE_ACCOUNT_JSON` as platform secrets.
- **Frontend:** `vercel.json` rewrites all paths to `index.html` for client-side
  routing. Set `VITE_API_URL` to the deployed backend URL and
  `VITE_MAPBOX_ACCESS_TOKEN` in the project settings, then build with `npm run build`
  (output in `dist/`).

## Data sources and attribution

Shown in the app footer (`AttributionFooter.jsx`):

- Contains modified Copernicus Sentinel data (Sentinel-2)
- CHIRPS precipitation data — Climate Hazards Center, UC Santa Barbara
- OpenLandMap soil data © OpenLandMap contributors, CC BY 4.0
- Basemap tiles via Mapbox

## License

WatershedOS is released under the **Apache License 2.0**. You may use, modify and
distribute it, including commercially, provided you keep the license and attribution
notices and state any changes you make. The license also includes an explicit patent
grant. See [LICENSE](LICENSE) for the full terms.

Copyright 2026 WatershedOS.

The satellite and map data listed above remain subject to their own providers' terms
and attribution requirements, which are separate from this code license.
