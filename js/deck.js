/* ==========================================================================
   Haedeulmadang — Exhibition 3D Deck Controller (v7)
   - ONLY two visible arrows (‹ ›) + keyboard (← / → / Space) + mouse wheel
   - Smart top-left / bottom-left caption positioning
   - Middle-left Solar Time countdown HUD (WP05)
   - Serene blurred ending screen ("감사합니다") on final waypoint
   ========================================================================== */
import { CinemaViewer3D } from './viewer3d.js';
import { PinOverlay } from './overlays.js';
import { renderFrontSlide } from './front_slides.js';

const OVERLAY_MAP = {
  '1': { prefix: 'ov_plan_',  name: '종합계획도 (L01-01)' },
  '2': { prefix: 'ov_green_', name: '녹지구적도 (L01-02)' },
  '3': { prefix: 'ov_drain_', name: '우배수계획도 (L01-06)' },
  '4': { prefix: 'ov_load_',  name: '허용하중 구획도' },
  '5': { prefix: 'ov_shade_', name: '음영 분석 구획' },
  '6': { prefix: 'ov_soil_',  name: '식재기반·토심 (L01-08)' }
};

class CinemaDeck {
  constructor() {
    this.story = null;
    this.photos = {};
    this.index = 0;
    this.wheelLock = false;
    this.toastTimer = null;

    this.el = {
      canvas:     document.getElementById('stage-3d'),
      pinSvg:     document.getElementById('pin-svg'),
      loader:     document.getElementById('loader'),
      loaderFill: document.getElementById('loader-fill'),
      veil:       document.getElementById('editorial-veil'),
      endingVeil: document.getElementById('ending-veil'),
      caption:    document.getElementById('caption-layer'),
      capMeta:    document.getElementById('cap-meta'),
      capTitle:   document.getElementById('cap-title'),
      capDesc:    document.getElementById('cap-desc'),
      capFact:    document.getElementById('cap-fact'),
      solarHud:   document.getElementById('solar-hud'),
      solarClock: document.getElementById('solar-clock'),
      solarFill:  document.getElementById('solar-fill'),
      solarDot:   document.getElementById('solar-dot'),
      photoStrip: document.getElementById('photo-strip'),
      navIndex:   document.getElementById('nav-index'),
      toast:      document.getElementById('mode-toast'),
      lightbox:   document.getElementById('lightbox'),
      lbImg:      document.getElementById('lb-img'),
      lbCap:      document.getElementById('lb-cap'),
      lbClose:    document.getElementById('lb-close')
    };

    this.pins = new PinOverlay(this.el.pinSvg);
    this.viewer = new CinemaViewer3D(this.el.canvas, {
      onProgress: (ratio) => {
        if (this.el.loaderFill) this.el.loaderFill.style.width = `${Math.round(15 + ratio * 85)}%`;
      },
      onFrame: (v) => {
        this.pins.update(v);
      },
      onSunHour: (hour, phase) => {
        if (hour === null) {
          this.el.solarHud.classList.add('is-hidden');
          return;
        }
        this.el.solarHud.classList.remove('is-hidden');
        const hh = Math.floor(hour);
        const mm = Math.floor((hour - hh) * 60);
        this.el.solarClock.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        const pct = `${(Math.max(0, Math.min(1, phase || 0)) * 100).toFixed(1)}%`;
        this.el.solarFill.style.width = pct;
        this.el.solarDot.style.left = pct;
      }
    });
  }

  async init() {
    const [storyRes, photosRes] = await Promise.all([
      fetch('./data/story.json'),
      fetch('./data/photos_verified.json')
    ]);
    this.story = await storyRes.json();
    const photosJson = await photosRes.json();
    const list = Array.isArray(photosJson) ? photosJson : (photosJson.photos || []);
    for (const p of list) this.photos[p.id] = p;

    this._bindEvents();
    await this.viewer.preloadEssential();

    const startIdx = this._parseHashIndex();
    await this.goTo(startIdx, true);

    setTimeout(() => {
      this.el.loader.classList.add('is-done');
    }, 240);
  }

  _parseHashIndex() {
    const m = window.location.hash.match(/wp=(\d+)/);
    if (!m) return 0;
    const n = parseInt(m[1], 10);
    if (Number.isNaN(n)) return 0;
    return Math.max(0, Math.min(this.story.waypoints.length - 1, n));
  }

  _bindEvents() {
    window.addEventListener('hashchange', () => {
      const idx = this._parseHashIndex();
      if (idx !== this.index) this.goTo(idx, false);
    });

    window.addEventListener('keydown', (e) => {
      if (!this.el.lightbox.classList.contains('is-hidden')) {
        if (e.key === 'Escape') this._closeLightbox();
        return;
      }
      const k = e.key.toLowerCase();
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        this.step(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        this.step(-1);
      } else if (k === 'r') {
        const msg = this.viewer.replayCurrentAnimation();
        if (msg) this._showToast(msg);
      } else if (k === 'w') {
        const on = this.viewer.toggleWaterFlow();
        this._showToast(`배수 흐름선 ${on ? 'ON' : 'OFF'}`);
      } else if (k === 'x') {
        const on = this.viewer.toggleXRay();
        this._showToast(`지중 X-Ray ${on ? 'ON' : 'OFF'}`);
      } else if (k === 'c') {
        const on = this.viewer.toggleSiteDiff();
        this._showToast(on ? '10년 차 현장 실태' : '설계 원안 (2016)');
      } else if (k === 'd') {
        const on = this.viewer.toggleExplode();
        this._showToast(`단면 수직 분해 ${on ? 'ON' : 'OFF'}`);
      } else if (k === 'o') {
        const on = this.viewer.toggleFreeOrbit();
        this._showToast(`자유시점 Orbit ${on ? 'ON' : 'OFF'}`);
      } else if (OVERLAY_MAP[e.key]) {
        const cfg = OVERLAY_MAP[e.key];
        const active = this.viewer.toggleOverlay(cfg.prefix);
        this._showToast(active ? cfg.name : '계획도 오버레이 OFF');
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.viewer.freeOrbit) return;
      if (!this.el.lightbox.classList.contains('is-hidden')) return;
      if (this.wheelLock || Math.abs(e.deltaY) < 28) return;
      this.wheelLock = true;
      this.step(e.deltaY > 0 ? 1 : -1);
      setTimeout(() => { this.wheelLock = false; }, 750);
    }, { passive: true });

    this.el.lbClose.addEventListener('click', () => this._closeLightbox());
    this.el.lightbox.addEventListener('click', (e) => {
      if (e.target === this.el.lightbox) this._closeLightbox();
    });
  }

  step(delta) {
    const next = this.index + delta;
    if (next < 0 || next >= this.story.waypoints.length) return;
    this.goTo(next, false);
  }

  async goTo(idx, immediate = false) {
    this.index = idx;
    const total = this.story.waypoints.length;
    const wp = this.story.waypoints[idx];

    const targetHash = `#wp=${idx}`;
    if (window.location.hash !== targetHash) {
      history.replaceState(null, '', targetHash);
    }

    this.el.navIndex.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
    const isLightCounter = !!(
      (wp.type === 'stage3d' && wp.showSatellite) ||
      wp.frontKind === 'COVER'
    );
    this.el.navIndex.classList.toggle('is-on-satellite', isLightCounter);

    await this.viewer.applyWaypoint(immediate ? { ...wp, camera: { ...wp.camera, duration: 0.01 } } : wp);

    if (wp.type === 'editorial') {
      this._renderEditorial(wp);
      this.el.veil.classList.remove('is-hidden');
      this.el.endingVeil.classList.add('is-hidden');
      this.el.caption.classList.add('is-hidden');
      this.el.photoStrip.classList.add('is-hidden');
      this.el.solarHud.classList.add('is-hidden');
      this.pins.setPins([], {});
    } else if (wp.type === 'ending') {
      this.el.veil.classList.add('is-hidden');
      this.el.endingVeil.classList.remove('is-hidden');
      this.el.caption.classList.add('is-hidden');
      this.el.photoStrip.classList.add('is-hidden');
      this.el.solarHud.classList.add('is-hidden');
      this.pins.setPins([], {});
    } else {
      this.el.veil.classList.add('is-hidden');
      this.el.endingVeil.classList.add('is-hidden');
      const captionPos = wp.captionPos || 'top';
      this._renderCaption(wp, captionPos);
      const count = this._renderPhotos(wp.photos || []);
      this.pins.setPins(wp.pins || [], {
        hasRightPhotos: count > 0,
        captionPos,
        hasSolarHud: !!wp.sunSweep
      });
    }
  }

  _renderEditorial(wp) {
    this.el.veil.classList.toggle('is-cover-mode', wp.frontKind === 'COVER');
    renderFrontSlide(this.el.veil, wp, (src, cap) => this._openLightbox(src, cap));
  }

  _renderCaption(wp, captionPos) {
    this.el.caption.classList.add('is-hidden');
    setTimeout(() => {
      this.el.caption.classList.toggle('is-bottom', captionPos === 'bottom');
      this.el.caption.classList.toggle('is-on-satellite', !!wp.showSatellite);
      this.el.capMeta.textContent = wp.meta || '';
      this.el.capTitle.textContent = wp.title || '';
      this.el.capDesc.textContent = wp.desc || '';
      if (wp.fact) {
        this.el.capFact.textContent = wp.fact;
        this.el.capFact.className = `cap-fact${wp.factTone === 'teal' ? ' is-teal' : ''}`;
      } else {
        this.el.capFact.className = 'cap-fact is-empty';
      }
      this.el.caption.classList.remove('is-hidden');
    }, 110);
  }

  _renderPhotos(ids) {
    const valid = ids.map(id => this.photos[id]).filter(Boolean).slice(0, 2);
    if (!valid.length) {
      this.el.photoStrip.classList.add('is-hidden');
      this.el.photoStrip.classList.remove('is-single');
      this.el.photoStrip.innerHTML = '';
      return 0;
    }

    this.el.photoStrip.classList.toggle('is-single', valid.length === 1);
    this.el.photoStrip.innerHTML = '';
    for (const p of valid) {
      const fig = document.createElement('figure');
      fig.className = 'photo-item';
      const img = document.createElement('img');
      const rawFile = p.file || p.src || '';
      img.src = rawFile.startsWith('./') || rawFile.startsWith('assets/')
        ? (rawFile.startsWith('./') ? rawFile : `./${rawFile}`)
        : `./assets/photos_verified/${rawFile}`;
      img.alt = p.caption || p.id;
      img.decoding = 'async';
      const cap = document.createElement('figcaption');
      cap.textContent = p.caption || '';
      fig.appendChild(img);
      fig.appendChild(cap);
      fig.addEventListener('click', () => this._openLightbox(img.src, p.caption || ''));
      this.el.photoStrip.appendChild(fig);
    }
    this.el.photoStrip.classList.remove('is-hidden');
    return valid.length;
  }

  _openLightbox(src, caption) {
    this.el.lbImg.src = src;
    this.el.lbCap.textContent = caption;
    this.el.lightbox.classList.remove('is-hidden');
  }

  _closeLightbox() {
    this.el.lightbox.classList.add('is-hidden');
  }

  _showToast(text) {
    this.el.toast.textContent = text;
    this.el.toast.classList.add('is-visible');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.el.toast.classList.remove('is-visible');
    }, 1500);
  }
}

const deck = new CinemaDeck();
deck.init().catch(err => console.error('[CinemaDeck] Init error:', err));
