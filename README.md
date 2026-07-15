# OrbitIQ — Space Intelligence Platform

Interactive 3D satellite tracking platform running on **live, authoritative
data**: CelesTrak GP element sets (OMM) joined with the CelesTrak SATCAT on
NORAD ID, propagated with SGP4 (satellite.js) in a Web Worker, rendered over a
NASA Blue Marble / Black Marble Earth with a real solar-ephemeris terminator
and GMST-locked geography.

## Demo

https://github.com/user-attachments/assets/07bcbcae-defe-4380-93ea-0e576caaa710

## Data honesty rules (non-negotiable)

1. **No field is ever fabricated.** Every value is a verbatim upstream field,
   a physical derivation from the real elements, or "—". Rows whose source
   isn't wired (operator, mission, launch vehicle) are omitted entirely.
2. All metadata joins happen on `NORAD_CAT_ID` from authoritative sources.
3. **6-digit NORAD IDs** (post July 2026 rollover) are supported end-to-end:
   OMM format (legacy TLE cannot encode them), plain-number IDs, no padding.
4. **TLE epoch age** is displayed with green (<24 h) / yellow (1–7 d) /
   red (>7 d) coding — stale element sets are the #1 source of position error.
5. Object counts are honest: the header shows *rendered / matching / loaded /
   on-orbit cataloged / total ever cataloged* explicitly.

## Data pipeline

```
CelesTrak GP (OMM/JSON, 22 groups)  ┐
                                    ├─ /api/catalog (server join, 6 h cache,
CelesTrak SATCAT (CSV, ~70k rows)   ┘   persisted to .cache/ — survives dev
                                        reloads so CelesTrak isn't re-hit;
                                        degraded rebuilds are rejected)
        ↓ one pre-joined payload (~15 MB, ~18.7k objects)
Browser: Zustand store  →  SGP4 Web Worker (satellite.js json2satrec/propagate)
        ↓ position+velocity snapshots (transferables)
Render loop extrapolates p + v·dt per frame → one InstancedMesh draw call
```

- Categories are derived ONLY from documented CelesTrak group membership +
  SATCAT `OBJECT_TYPE`; the source groups are shown in the info panel.
- Selected/hovered objects are propagated per-frame on the main thread for
  exact camera tracking and the live sub-satellite readout.
- Coordinate frames: satellites live in the ECI-mapped scene frame; the Earth
  mesh rotates by GMST(sim time); the sun vector comes from a low-precision
  solar ephemeris — so geography, terminator, and orbits stay consistent,
  including under time acceleration.
- satellite.js v7 is imported through `src/vendor/satellite.ts`, which pulls
  the pure-JS submodules directly (the package root drags in a WASM build
  with Node-only imports that browsers can't bundle).

## Run

```bash
npm install
npm run dev        # → http://localhost:3000
```

First catalog build fetches CelesTrak (~30 s) and is cached for 6 hours in
`.cache/celestrak-catalog.json`. CelesTrak rate-limits repeat fetches — do not
delete the cache repeatedly.

## Features

- Live catalog: ~18.7k objects (active + stations + GNSS + weather + science +
  major constellations + the three big debris clouds), density presets
  1k / 5k / 15k / All.
- Cinematic selection: SGP4-exact fly-to, orbit with fade-from-position
  gradient, apogee/perigee + ascending/descending node markers, motion trail,
  hover orbit preview.
- Info panel: TLE age chip, live altitude/velocity/"currently over" (1 Hz),
  SATCAT ops status / RCS / launch site (coded → named), full mean elements
  incl. B\*, expandable raw OMM record, external links (N2YO, CelesTrak,
  Heavens-Above, Space-Track).
- Filters (AND-combined): category, SATCAT object type, orbit regime,
  constellation, inclination range, RCS class, launch year, owner (top 20 by
  count, CelesTrak source codes → names).
- Search: name / NORAD / COSPAR / owner / group, Spotlight-style (⌘K).
- Sim time: pause, 1–100×; terminator and orbits track sim time.

## Known gaps (deliberate)

- **UCS Satellite Database not wired** (operator/purpose/users) — those fields
  are omitted rather than guessed. The provider seam (`src/providers`) is
  where it plugs in.
- No LOD 3D marker models yet (dots at all distances).
- Ground tracks, SOCRATES conjunctions, time scrubber: future work.
- The `/api/capture` route is a dev-only visual-verification helper; delete
  freely.

## Structure

```
src/
  app/api/catalog/   Server-side CelesTrak join + disk cache
  components/scene/  Earth (NASA textures + terminator shader), Clouds,
                     Atmosphere, Starfield, Satellites (instanced + custom
                     screen-space picking), Selection, HoverOrbit, CameraRig
  components/ui/     TopBar, Sidebar (honest counts + filters), InfoPanel,
                     HoverCard, Spotlight search, StatusBar, TimeControls
  services/          propagationEngine (worker bridge), livePropagation,
                     dataService
  workers/           propagator.worker.ts (SGP4 for the full catalog)
  providers/         Data-source seam (CelesTrakProvider; UCS goes here)
  utils/             frames (ECI↔scene, GMST, solar ephemeris), codes
                     (SATCAT owner/site/status tables), constants, format
  types/             SpaceObject domain model (real fields, nullable)
  vendor/            satellite.js browser-safe shim
public/textures/     NASA Blue Marble, Black Marble, ocean mask, clouds
```
