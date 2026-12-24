import { initLiveInsightCard } from './insightCard.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';

import { buildAdaPlazaDiorama } from './sceneBuilder.js';
import { evaluateAdaRamp } from './adaMath.js';
import { formatLength, formatPct } from './units.js';
import { ShowcaseRecorder } from './recorder.js';

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const isMobileViewport = () => window.innerWidth <= 780;

// =========================================================================
// 1. STATE & PRESETS
// =========================================================================
const PRESETS = {
  ref:   { runSlopePct: 7.5,  crossSlopePct: 1.5, flareSlopePct: 8.5,  landingWidthFt: 4.5, gutterSlopePct: 3.0 },
  cross: { runSlopePct: 8.2,  crossSlopePct: 3.8, flareSlopePct: 11.0, landingWidthFt: 3.6, gutterSlopePct: 4.2 },
  fail:  { runSlopePct: 12.0, crossSlopePct: 5.0, flareSlopePct: 14.5, landingWidthFt: 2.8, gutterSlopePct: 7.2 },
};

const state = {
  ...PRESETS.ref,
  showHeatmap: true,
  showTags: true,
  showPonding: true,
  showWheelchair: true,
  unitSystem: 'us',
};

// =========================================================================
// 2. RENDERER, SCENE & ORTHOGRAPHIC ISOMETRIC CAMERA
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const BASE_FRUSTUM = 36;
function getEffectiveFrustum(aspect) {
  return aspect < 1 ? BASE_FRUSTUM / Math.max(0.58, aspect) : BASE_FRUSTUM;
}

const initAspect = window.innerWidth / window.innerHeight;
const initFrustum = getEffectiveFrustum(initAspect);
const camera = new THREE.OrthographicCamera(
  (-initFrustum * initAspect) / 2,
  (initFrustum * initAspect) / 2,
  initFrustum / 2,
  -initFrustum / 2,
  0.1,
  240
);
camera.position.set(28, 26, 36);

function updateFrustum(aspect) {
  const f = getEffectiveFrustum(aspect);
  camera.left = (-f * aspect) / 2;
  camera.right = (f * aspect) / 2;
  camera.top = f / 2;
  camera.bottom = -f / 2;
  camera.updateProjectionMatrix();
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2.08;
controls.minPolarAngle = 0.18;
controls.minZoom = 0.65;
controls.maxZoom = 2.6;
controls.target.set(2.0, 1.0, -1.0);
controls.update();

const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingSub = document.getElementById('loading-sub');
if (elLoadingSub) elLoadingSub.textContent = 'Building downtown plaza…';

const diorama = buildAdaPlazaDiorama(scene, { isMobile: isCoarsePointer });
diorama.update(state, evaluateAdaRamp(state), 0);
renderer.shadowMap.needsUpdate = true;

if (elLoadingSub) elLoadingSub.textContent = 'Compiling shaders…';
renderer.compile(scene, camera);

// =========================================================================
// 3. DOM BINDINGS & 3D PROJECTED TAGS
// =========================================================================
const elStatusPill = document.getElementById('status-pill');
const elStatusText = document.getElementById('status-text');
const elMetricRun = document.getElementById('metric-run');
const elMetricCross = document.getElementById('metric-cross');
const elMetricFlare = document.getElementById('metric-flare');
const elMetricLand = document.getElementById('metric-land');
const elMetricGutter = document.getElementById('metric-gutter');
const elAdvisory = document.getElementById('panel-advisory');

const calloutLayer = document.getElementById('callout-layer');
const tags = {
  run: document.getElementById('tag-run'),
  cross: document.getElementById('tag-cross'),
  flare: document.getElementById('tag-flare'),
  land: document.getElementById('tag-land'),
  gutter: document.getElementById('tag-gutter'),
};

const ctrlRun = document.getElementById('ctrl-run');
const ctrlCross = document.getElementById('ctrl-cross');
const ctrlFlare = document.getElementById('ctrl-flare');
const ctrlLand = document.getElementById('ctrl-land');
const ctrlGutter = document.getElementById('ctrl-gutter');

const valRun = document.getElementById('val-run');
const valCross = document.getElementById('val-cross');
const valFlare = document.getElementById('val-flare');
const valLand = document.getElementById('val-land');
const lblLand = document.getElementById('lbl-land');
const valGutter = document.getElementById('val-gutter');

const chkHeat = document.getElementById('chk-heat');
const chkTags = document.getElementById('chk-tags');
const chkPond = document.getElementById('chk-pond');
const chkWc = document.getElementById('chk-wc');

const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
const camBtns = Array.from(document.querySelectorAll('.cam-btn'));
const unitBtns = Array.from(document.querySelectorAll('.unit-toggle button'));
const controlPanel = document.getElementById('control-panel');
const btnPanelToggle = document.getElementById('btn-panel-toggle');

if (isMobileViewport()) {
  controlPanel.classList.add('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', 'false');
}
btnPanelToggle.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
});

const CAM_VIEWS = {
  overview: { pos: new THREE.Vector3(28, 26, 36), target: new THREE.Vector3(2.0, 1.0, -1.0), zoom: 1.0 },
  ramp:     { pos: new THREE.Vector3(8, 12, 22), target: new THREE.Vector3(0.0, 0.6, 1.2), zoom: 1.75 },
  level:    { pos: new THREE.Vector3(26, 3.2, 1.2), target: new THREE.Vector3(0.0, 0.8, 0.5), zoom: 1.85 },
};
let camTransition = null;
controls.addEventListener('start', () => { camTransition = null; });
camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = CAM_VIEWS[btn.dataset.cam];
    if (!view) return;
    camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    camTransition = view;
  });
});

function syncReadouts() {
  valRun.textContent = formatPct(state.runSlopePct);
  valCross.textContent = formatPct(state.crossSlopePct);
  valFlare.textContent = formatPct(state.flareSlopePct);
  valLand.textContent = formatLength(state.landingWidthFt, state.unitSystem, 1);
  if (lblLand) {
    lblLand.textContent =
      state.unitSystem === 'si'
        ? 'Landing Width (min 1.2 m ref)'
        : 'Landing Width (min 4.0 ft ref)';
  }
  valGutter.textContent = formatPct(state.gutterSlopePct);
  elMetricRun.textContent = formatPct(state.runSlopePct);
  elMetricCross.textContent = formatPct(state.crossSlopePct);
  elMetricFlare.textContent = formatPct(state.flareSlopePct);
  elMetricLand.textContent = formatLength(state.landingWidthFt, state.unitSystem, 1);
  elMetricGutter.textContent = formatPct(state.gutterSlopePct);
}

function clearPresets() { presetBtns.forEach((b) => b.classList.remove('is-active')); }
function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  Object.assign(state, p);
  ctrlRun.value = String(state.runSlopePct);
  ctrlCross.value = String(state.crossSlopePct);
  ctrlFlare.value = String(state.flareSlopePct);
  ctrlLand.value = String(state.landingWidthFt);
  ctrlGutter.value = String(state.gutterSlopePct);
  presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === name));
  renderer.shadowMap.needsUpdate = true;
  syncReadouts();
}

presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
ctrlRun.addEventListener('input', () => { state.runSlopePct = Number(ctrlRun.value); clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlCross.addEventListener('input', () => { state.crossSlopePct = Number(ctrlCross.value); clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlFlare.addEventListener('input', () => { state.flareSlopePct = Number(ctrlFlare.value); clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlLand.addEventListener('input', () => { state.landingWidthFt = Number(ctrlLand.value); clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });
ctrlGutter.addEventListener('input', () => { state.gutterSlopePct = Number(ctrlGutter.value); clearPresets(); renderer.shadowMap.needsUpdate = true; syncReadouts(); });

chkHeat.addEventListener('change', () => (state.showHeatmap = chkHeat.checked));
chkTags.addEventListener('change', () => {
  state.showTags = chkTags.checked;
  calloutLayer.style.display = state.showTags ? 'block' : 'none';
});
chkPond.addEventListener('change', () => (state.showPonding = chkPond.checked));
chkWc.addEventListener('change', () => (state.showWheelchair = chkWc.checked));

unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.unitSystem = btn.dataset.unit;
    unitBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncReadouts();
  });
});

syncReadouts();

// =========================================================================
// 4. FPS PILL & DISCREET VIDEO RECORDER
// =========================================================================
const fpsPill = document.getElementById('fps-pill');
const fpsDot = document.getElementById('fps-dot');
const fpsText = document.getElementById('fps-text');
fpsPill.addEventListener('click', () => fpsPill.classList.toggle('is-minimized'));

const recordModal = document.getElementById('record-modal');
const recordBanner = document.getElementById('record-banner');
const recordStatusText = document.getElementById('record-status-text');
const mobileRecHint = document.getElementById('mobile-rec-hint');
const btnFooterRec = document.getElementById('btn-footer-rec');
const btnRecordClose = document.getElementById('btn-record-close');
const btnRecordCancel = document.getElementById('btn-record-cancel');
const btnRecordStart = document.getElementById('btn-record-start');
const btnRecordStop = document.getElementById('btn-record-stop');
const aspectBtns = Array.from(document.querySelectorAll('.aspect-btn'));
const resBtns = Array.from(document.querySelectorAll('.res-btn'));
const lblAspect1x1 = document.getElementById('lbl-aspect-1x1');
const lblAspect16x9 = document.getElementById('lbl-aspect-16x9');

let selectedAspect = '1:1';
let selectedRes = '1080p';
if (isCoarsePointer) mobileRecHint.hidden = false;

const recorder = new ShowcaseRecorder({
  renderer,
  onProgress(p) {
    recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… ${Math.round(p * 100)}%`;
  },
  onComplete() { recordBanner.hidden = true; },
  onError(msg) { recordBanner.hidden = true; elAdvisory.textContent = msg; },
});

function syncAspectLabels() {
  const c1 = recorder.getPresetConfig('1:1', selectedRes);
  const c16 = recorder.getPresetConfig('16:9', selectedRes);
  lblAspect1x1.textContent = `${c1.w} × ${c1.h}`;
  lblAspect16x9.textContent = `${c16.w} × ${c16.h}`;
}
syncAspectLabels();

function openRecordModal() {
  if (recorder.recording) {
    recorder.stop({ camera, controls, updateFrustum });
    recordBanner.hidden = true;
    return;
  }
  recordModal.hidden = false;
}
function closeRecordModal() { recordModal.hidden = true; }

aspectBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAspect = btn.dataset.aspect;
    aspectBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
  });
});
resBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRes = btn.dataset.res;
    resBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncAspectLabels();
  });
});

btnFooterRec?.addEventListener('click', openRecordModal);
btnRecordClose.addEventListener('click', closeRecordModal);
btnRecordCancel.addEventListener('click', closeRecordModal);
recordModal.addEventListener('click', (ev) => { if (ev.target === recordModal) closeRecordModal(); });
btnRecordStart.addEventListener('click', () => {
  closeRecordModal();
  recordBanner.hidden = false;
  recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… 0%`;
  recorder.start({ aspectMode: selectedAspect, resMode: selectedRes, camera, controls, updateFrustum });
});
btnRecordStop.addEventListener('click', () => {
  recorder.stop({ camera, controls, updateFrustum });
  recordBanner.hidden = true;
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'r' || ev.key === 'R') {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    openRecordModal();
  } else if (ev.key === 'Escape' && !recordModal.hidden) {
    closeRecordModal();
  }
});

window.addEventListener('resize', () => {
  if (recorder.recording) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  updateFrustum(w / h);
  if (!isMobileViewport() && controlPanel.classList.contains('is-collapsed')) {
    controlPanel.classList.remove('is-collapsed');
    btnPanelToggle.setAttribute('aria-expanded', 'true');
  }
});

// =========================================================================
// 5. MAIN LOOP + PROJECTED 3D TAGS
// =========================================================================
const _proj = new THREE.Vector3();
function updateTag(el, anchor, text, status) {
  if (!el || !state.showTags) return;
  _proj.copy(anchor).project(camera);
  const x = (_proj.x * 0.5 + 0.5) * window.innerWidth;
  const y = (-_proj.y * 0.5 + 0.5) * window.innerHeight;
  el.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  el.textContent = text;
  el.classList.toggle('is-warn', status === 'warn');
  el.classList.toggle('is-fail', status === 'fail');
}

let lastHudTick = 0;
let fpsFrames = 0;
let fpsSampleStart = performance.now();
let warmupFrames = 0;
let latestTelemetry = { hasFail: false };

function animate(nowMs) {
  requestAnimationFrame(animate);
  const timeSec = nowMs * 0.001;

  fpsFrames++;
  const fpsElapsed = nowMs - fpsSampleStart;
  if (fpsElapsed >= 500) {
    const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
    fpsFrames = 0;
    fpsSampleStart = nowMs;
    fpsText.textContent = `${fps} FPS`;
    fpsDot.classList.toggle('is-warn', fps >= 30 && fps < 50);
    fpsDot.classList.toggle('is-low', fps < 30);
  }

  const ada = evaluateAdaRamp(state);
  diorama.update(state, ada, timeSec);
  latestTelemetry.hasFail = ada.hasFail;

  if (nowMs - lastHudTick > 90) {
    lastHudTick = nowMs;
    elStatusPill.classList.remove('is-clear', 'is-caution', 'is-danger');
    if (ada.hasFail) {
      elStatusPill.classList.add('is-danger');
      elStatusText.textContent = 'Out of Ref Range';
      elAdvisory.textContent = `Exceeds conceptual PROWAG/ADA reference: ${ada.failList.join(', ')}. Review formwork grades with smart level before pouring.`;
    } else {
      elStatusPill.classList.add('is-clear');
      elStatusText.textContent = 'Within Ref Range';
      elAdvisory.textContent = `All checked ramp slopes (${ada.ratioRun} running) and landing width meet typical conceptual reference thresholds.`;
    }
  }

  if (recorder.recording) {
    recorder.tick({ camera, controls, scene, state, telemetry: latestTelemetry, updateFrustum });
  } else {
    if (camTransition) {
      camera.position.lerp(camTransition.pos, 0.12);
      controls.target.lerp(camTransition.target, 0.12);
      camera.zoom = THREE.MathUtils.lerp(camera.zoom, camTransition.zoom, 0.12);
      camera.updateProjectionMatrix();
      if (camera.position.distanceTo(camTransition.pos) < 0.12 && Math.abs(camera.zoom - camTransition.zoom) < 0.02) {
        camTransition = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);

    // Project 3D callout tags smoothly
    updateTag(tags.run, diorama.anchors.run, `Run ${formatPct(state.runSlopePct)}`, ada.runStatus);
    updateTag(tags.cross, diorama.anchors.cross, `Cross ${formatPct(state.crossSlopePct)}`, ada.crossStatus);
    updateTag(tags.flare, diorama.anchors.flare, `Flare ${formatPct(state.flareSlopePct)}`, ada.flareStatus);
    updateTag(tags.land, diorama.anchors.land, `Landing ${formatLength(state.landingWidthFt, state.unitSystem)}`, ada.landStatus);
    updateTag(tags.gutter, diorama.anchors.gutter, `Gutter ${formatPct(state.gutterSlopePct)}`, ada.gutterStatus);
  }

  if (warmupFrames < 3) {
    warmupFrames++;
    if (warmupFrames === 2 && elLoadingScreen) elLoadingScreen.classList.add('is-hidden');
  }
}

requestAnimationFrame(animate);

initLiveInsightCard();
