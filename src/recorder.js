import { formatLength, formatPct } from './units.js';

function pickSupportedMime() {
  const candidates = [
    'video/webm;codecs=h264',
    'video/mp4;codecs=avc1.42E01E',
    'video/webm;codecs=vp8',
    'video/webm',
    'video/webm;codecs=vp9',
    'video/mp4',
  ];
  if (typeof MediaRecorder === 'undefined') return '';
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return '';
}

export class ShowcaseRecorder {
  constructor({ renderer, onProgress, onComplete, onError }) {
    this.renderer = renderer;
    this.onProgress = onProgress;
    this.onComplete = onComplete;
    this.onError = onError;

    this.recording = false;
    this._lastCaptureMs = 0;
    this.aspectMode = '1:1';
    this.resMode = '2k';
    this.durationMs = 30000;
    this.startTime = 0;

    this.compCanvas = document.createElement('canvas');
    this.ctx = this.compCanvas.getContext('2d', { alpha: false });
    this.recorder = null;
    this.chunks = [];
    this.mimeType = '';

    this.savedSize = { w: window.innerWidth, h: window.innerHeight };
    this.savedPixelRatio = 1;
    this.savedCamPose = null;
  }

  getPresetConfig(aspectMode, resMode = '2k') {
    const table = {
      '1080p': { '1:1': { w: 1080, h: 1080 }, '16:9': { w: 1920, h: 1080 }, bitrate: 10_000_000 },
      '2k':    { '1:1': { w: 1440, h: 1440 }, '16:9': { w: 2560, h: 1440 }, bitrate: 18_000_000 },
      '4k':    { '1:1': { w: 2160, h: 2160 }, '16:9': { w: 3840, h: 2160 }, bitrate: 30_000_000 },
    };
    const row = table[resMode] || table['2k'];
    const dims = row[aspectMode] || row['1:1'];
    return { w: dims.w, h: dims.h, bitrate: row.bitrate };
  }

  start({ aspectMode, resMode = '2k', camera, controls, updateFrustum }) {
    if (this.recording) return;
    const mime = pickSupportedMime();
    if (!mime) {
      this.onError?.('MediaRecorder is not supported in this browser.');
      return;
    }

    this.aspectMode = aspectMode;
    this.resMode = resMode;
    this.mimeType = mime;
    const { w, h, bitrate } = this.getPresetConfig(aspectMode, resMode);
    this.compCanvas.width = w;
    this.compCanvas.height = h;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';

    this.savedSize = { w: window.innerWidth, h: window.innerHeight };
    this.savedPixelRatio = this.renderer.getPixelRatio();
    this.savedCamPose = { pos: camera.position.clone(), target: controls.target.clone() };

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(w, h, false);
    updateFrustum(w / h);

    const stream = this.compCanvas.captureStream(30);
    this.chunks = [];
    try {
      this.recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    } catch {
      this.recorder = new MediaRecorder(stream);
      this.mimeType = this.recorder.mimeType || 'video/webm';
    }

    this.recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
    };
    this.recorder.onstop = () => {
      const ext = this.mimeType.includes('mp4') ? 'mp4' : 'webm';
      const blob = new Blob(this.chunks, { type: this.mimeType || 'video/webm' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      a.download = `ada-curb-ramp-${this.aspectMode.replace(':', 'x')}-${this.resMode}-${stamp}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      this.onComplete?.(ext);
    };

    this.recording = true;
    this.startTime = performance.now();
    this.recorder.start(1000);
  }

  tick({ camera, controls, scene, state, telemetry, updateFrustum }) {
    if (!this.recording) return false;
    const _nowCap = performance.now();
    if (this._lastCaptureMs && _nowCap - this._lastCaptureMs < 32) return;
    this._lastCaptureMs = _nowCap;
    const elapsed = performance.now() - this.startTime;
    const progress = Math.min(1, elapsed / this.durationMs);

    const angle = Math.PI * 0.25 + Math.sin(progress * Math.PI * 2) * 0.65;
    const radius = 42;
    const y = 26 + Math.sin(progress * Math.PI * 2) * 4.0;
    camera.position.set(
      controls.target.x + Math.cos(angle) * radius,
      y,
      controls.target.z + Math.sin(angle) * radius
    );
    camera.lookAt(controls.target);

    this.renderer.render(scene, camera);

    const w = this.compCanvas.width;
    const h = this.compCanvas.height;
    const ctx = this.ctx;
    ctx.drawImage(this.renderer.domElement, 0, 0, w, h);

    const scale = h / 1080;
    const pad = Math.round(36 * scale);

    ctx.save();
    ctx.fillStyle = 'rgba(20, 26, 31, 0.86)';
    this.#roundRect(ctx, pad, pad, Math.round(420 * scale), Math.round(84 * scale), Math.round(12 * scale));
    ctx.fill();

    ctx.fillStyle = '#92D4BE';
    ctx.font = `600 ${Math.round(13 * scale)}px "IBM Plex Mono", monospace`;
    ctx.fillText('CONCEPTUAL FIELD SIMULATION', pad + 18 * scale, pad + 28 * scale);

    ctx.fillStyle = '#F2F6F7';
    ctx.font = `700 ${Math.round(24 * scale)}px "Space Grotesk", sans-serif`;
    ctx.fillText('ADA Curb Ramp Checker', pad + 18 * scale, pad + 60 * scale);

    const barH = Math.round(62 * scale);
    const barY = h - pad - barH;
    ctx.fillStyle = 'rgba(20, 26, 31, 0.88)';
    this.#roundRect(ctx, pad, barY, w - pad * 2, barH, Math.round(12 * scale));
    ctx.fill();

    const statusColor = telemetry.hasFail ? '#EB5244' : '#3EBD93';
    const statusText = telemetry.hasFail ? 'OUT OF REF TOLERANCE' : 'WITHIN REF RANGE';

    ctx.fillStyle = statusColor;
    ctx.beginPath();
    ctx.arc(pad + 26 * scale, barY + barH / 2, 6 * scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `600 ${Math.round(16 * scale)}px "IBM Plex Mono", monospace`;
    ctx.fillText(statusText, pad + 42 * scale, barY + 37 * scale);

    const readout = `RUN ${formatPct(state.runSlopePct)}  ·  CRS ${formatPct(state.crossSlopePct)}  ·  LND ${formatLength(state.landingWidthFt, state.unitSystem)}`;
    ctx.fillStyle = '#E8F0F2';
    ctx.font = `500 ${Math.round(15 * scale)}px "IBM Plex Mono", monospace`;
    ctx.fillText(readout, w - pad - 20 * scale - ctx.measureText(readout).width, barY + 37 * scale);

    ctx.fillStyle = 'rgba(232, 240, 244, 0.72)';
    ctx.font = `500 ${Math.round(11 * scale)}px "IBM Plex Mono", monospace`;
    ctx.fillText(
      'Educational visualization only — not for ADA/PROWAG compliance certification. · Created by Julian Gomez',
      pad + 6 * scale,
      h - Math.round(pad * 0.34)
    );
    ctx.restore();

    this.onProgress?.(progress);
    if (progress >= 1) {
      this.stop({ camera, controls, updateFrustum });
      return false;
    }
    return true;
  }

  stop({ camera, controls, updateFrustum }) {
    if (!this.recording) return;
    this.recording = false;
    this._lastCaptureMs = 0;
    if (this.recorder && this.recorder.state !== 'inactive') this.recorder.stop();
    this.renderer.setPixelRatio(this.savedPixelRatio);
    this.renderer.setSize(this.savedSize.w, this.savedSize.h, true);
    updateFrustum(this.savedSize.w / this.savedSize.h);
    if (this.savedCamPose) {
      camera.position.copy(this.savedCamPose.pos);
      controls.target.copy(this.savedCamPose.target);
      controls.update();
    }
  }

  #roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
