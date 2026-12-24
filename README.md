# ADA Curb Ramp Checker

Standalone interactive 3D diorama illustrating conceptual PROWAG / ADA curb ramp slope tolerances, flare geometry, landing dimensions, and gutter counter-slope drainage ponding at a downtown intersection.

> **Educational visualization only** — not for ADA/PROWAG compliance certification, final grading, or PE sign-off. Always verify field grades with a calibrated smart level and approved project plans.

## Features

- **Live Slope & Geometry Evaluation:** Adjust **Running Slope**, **Cross Slope**, **Side Flare Slope**, **Landing Width**, and **Gutter Counter-Slope** with instant pass / tight / fail status against typical reference thresholds:
  - Running slope: max `8.3%` (`1:12`)
  - Cross slope: max `2.0%`
  - Side flare slope: max `10.0%`
  - Turning landing width: min `4.0 ft` (`1.22 m`)
  - Gutter counter-slope: max `5.0%`
- **3D Scene Overlays:** Color-coded slope heatmap, projected 3D callout labels, yellow detectable warning pad (DWP) truncated domes, dynamic ponding puddle when gutter/cross slopes trap water, and an animated wheelchair user traversing the ramp.
- **Presets & Camera Views:** One-click scenarios (`Within Ref`, `Steep Cross`, `Failed Pour`) and free-orbit camera views (`Overview`, `Ramp`, `Side Level`).
- **Dual Unit System:** Live **US Customary / SI Metric** toggle.
- **Performance:** Vanilla Three.js + Vite ES modules, capped pixel ratio (`1.5`), baked shadow map (`autoUpdate = false`), contact shadows for moving actors, and zero live-HUD backdrop blurs.
- **Discreet Video Export:** Press `R` (or click the small footer `Rec` trigger) to run a 16-second automated orbit export in `1:1` or `16:9` at `1080p`, `2K`, or `4K`.

## Local Development

```bash
npm install
npm run dev
```

Build for static hosting (e.g., GitHub Pages with `base: './'`):

```bash
npm run build
npm run preview
```

## Tech Stack

- [Three.js](https://threejs.org/) (WebGL, `OrbitControls`)
- [Vite](https://vitejs.dev/)
- Vanilla ES Modules (zero framework overhead)
