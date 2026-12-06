# Orrery Gyroscope (G1380) – Development Guide

## Architecture

- `index.html` — Standalone welcome page + gameplay HUD shell.
- `css/common.css` — Base UI components, overlays, and responsive layout.
- `css/style.css` — Custom visual theme for Orrery Gyroscope.
- `js/common.js` — `GameStorage` (`localStorage`) and procedural Web Audio `GameAudio`.
- `js/game.js` — `requestAnimationFrame` game loop, physics, state machine, and Canvas rendering.

## Running Locally

```bash
python -m http.server 5500
```

Open `http://localhost:5500/` in any modern browser.

## Shared Utilities (`js/common.js`)

- `GameHub.clamp(val, min, max)` — Bounds numeric values safely.
- `GameHub.safeCanvasContext(canvas)` — Safely obtains a 2D rendering context.
- `GameHub.debounce(fn, wait)` — Debounces rapid resize/input callbacks.
- `GameHub.safeStorageAvailable()` — Checks `localStorage` availability.

## Verification

Run `node tests/smoke-check.mjs` to validate all required files and relative asset paths.
