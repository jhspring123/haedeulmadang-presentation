/* ==========================================================================
   Refined Architectural Monograph Callout Lines (v7)
   - Dynamically respects top-left OR bottom-left caption + right photos + solar HUD!
   - Strict 2D bounding-box anti-overlap
   ========================================================================== */
const SVG_NS = 'http://www.w3.org/2000/svg';

export class PinOverlay {
  constructor(svgEl) {
    this.svg = svgEl;
    this.pins = [];
    this.nodes = [];
    this.hasRightPhotos = false;
    this.captionPos = 'top';
    this.hasSolarHud = false;
  }

  setPins(pins = [], opts = {}) {
    this.pins = pins || [];
    this.hasRightPhotos = !!opts.hasRightPhotos;
    this.captionPos = opts.captionPos || 'top';
    this.hasSolarHud = !!opts.hasSolarHud;

    while (this.svg.firstChild) this.svg.removeChild(this.svg.firstChild);
    this.nodes = [];

    for (const p of this.pins) {
      const tone = p.accent === 'teal' ? 'is-teal' : '';
      const g = document.createElementNS(SVG_NS, 'g');
      g.style.opacity = '0';
      g.style.transition = 'opacity 0.45s ease';

      const stem = document.createElementNS(SVG_NS, 'path');
      stem.setAttribute('class', `pin-stem ${tone}`.trim());

      const tick = document.createElementNS(SVG_NS, 'rect');
      tick.setAttribute('class', `pin-tick ${tone}`.trim());
      tick.setAttribute('width', '4');
      tick.setAttribute('height', '4');

      const plate = document.createElementNS(SVG_NS, 'rect');
      plate.setAttribute('class', 'pin-plate');
      plate.setAttribute('rx', '1');

      const label = document.createElementNS(SVG_NS, 'text');
      label.setAttribute('class', `pin-label ${tone}`.trim());
      label.textContent = p.label || '';

      const sub = document.createElementNS(SVG_NS, 'text');
      sub.setAttribute('class', 'pin-sub');
      sub.textContent = p.sub || '';

      g.appendChild(stem);
      g.appendChild(tick);
      g.appendChild(plate);
      g.appendChild(label);
      if (p.sub) g.appendChild(sub);
      this.svg.appendChild(g);
      this.nodes.push({ p, g, stem, tick, plate, label, sub });
    }

    requestAnimationFrame(() => {
      for (const n of this.nodes) n.g.style.opacity = '1';
    });
  }

  update(viewer) {
    if (!this.nodes.length) return;
    const w = window.innerWidth;
    const h = window.innerHeight;

    const placedRects = [];
    const rightReserve = this.hasRightPhotos ? Math.min(510, w * 0.32) : 64;
    const safeZones = [
      // Bottom-right arrows zone
      { x1: w - 240, y1: h - 96, x2: w, y2: h }
    ];
    if (this.captionPos === 'bottom') {
      safeZones.push({ x1: 0, y1: h - 340, x2: Math.min(780, w * 0.54), y2: h });
    } else {
      safeZones.push({ x1: 0, y1: 0, x2: Math.min(790, w * 0.54), y2: 330 });
    }
    if (this.hasSolarHud) {
      safeZones.push({ x1: 0, y1: h * 0.38, x2: 320, y2: h * 0.68 });
    }
    if (this.hasRightPhotos) {
      safeZones.push({ x1: w - rightReserve, y1: 50, x2: w, y2: h });
    }

    const items = [];
    for (const n of this.nodes) {
      const proj = viewer.projectWorld(n.p.worldPos);
      if (!proj || !proj.visible) {
        n.g.style.display = 'none';
        continue;
      }
      n.g.style.display = '';
      items.push({ n, x: proj.x, y: proj.y });
    }
    items.sort((a, b) => a.y - b.y);

    for (const it of items) {
      const { n, x, y } = it;
      const maxX = w - rightReserve - 16;
      let side = n.p.side || (x < maxX * 0.5 ? 'left' : 'right');
      if (this.hasRightPhotos && x > maxX - 180) side = 'left';
      const dir = side === 'left' ? -1 : 1;
      const diag = n.p.diag || 36;
      const shelf = n.p.shelf || 24;

      const lblLen = (n.p.label || '').length;
      const subLen = (n.p.sub || '').length;
      const boxW = Math.max(134, Math.max(lblLen * 14.2, subLen * 9.4) + 30);
      const boxH = n.p.sub ? 46 : 28;

      let kneeX = x + dir * diag;
      let kneeY = y - diag;
      let endX = kneeX + dir * shelf;

      const padX = 28;
      const padY = 34;
      if (dir > 0) {
        endX = Math.min(endX, maxX - boxW);
        kneeX = Math.min(kneeX, endX - 10);
      } else {
        endX = Math.max(endX, padX + boxW);
        kneeX = Math.max(kneeX, endX + 10);
      }
      kneeY = Math.max(padY + boxH, Math.min(h - padY - 30, kneeY));

      const makeRect = (ky) => ({
        x1: dir > 0 ? endX : endX - boxW,
        y1: ky - boxH + 4,
        x2: dir > 0 ? endX + boxW : endX,
        y2: ky + 4
      });

      const overlaps = (r, other) =>
        !(r.x2 + 10 < other.x1 || r.x1 - 10 > other.x2 || r.y2 + 8 < other.y1 || r.y1 - 8 > other.y2);

      let rect = makeRect(kneeY);
      for (let attempt = 0; attempt < 20; attempt++) {
        const hit = [...placedRects, ...safeZones].some(z => overlaps(rect, z));
        if (!hit) break;
        const preferDown = this.captionPos === 'top' && rect.y1 < 290;
        kneeY = preferDown ? kneeY + 46 : (kneeY > padY + boxH + 48 ? kneeY - 44 : kneeY + 46);
        kneeY = Math.max(padY + boxH, Math.min(h - padY - 24, kneeY));
        rect = makeRect(kneeY);
      }
      placedRects.push(rect);

      const anchor = dir > 0 ? 'start' : 'end';
      const textX = dir > 0 ? endX + 8 : endX - 8;

      n.tick.setAttribute('x', (x - 2).toFixed(1));
      n.tick.setAttribute('y', (y - 2).toFixed(1));
      n.stem.setAttribute(
        'd',
        `M ${x.toFixed(1)} ${y.toFixed(1)} L ${kneeX.toFixed(1)} ${kneeY.toFixed(1)} L ${endX.toFixed(1)} ${kneeY.toFixed(1)}`
      );

      n.plate.setAttribute('x', rect.x1.toFixed(1));
      n.plate.setAttribute('y', rect.y1.toFixed(1));
      n.plate.setAttribute('width', (rect.x2 - rect.x1).toFixed(1));
      n.plate.setAttribute('height', (rect.y2 - rect.y1).toFixed(1));

      n.label.setAttribute('x', textX.toFixed(1));
      n.label.setAttribute('y', (rect.y1 + 19).toFixed(1));
      n.label.setAttribute('text-anchor', anchor);

      if (n.p.sub) {
        n.sub.setAttribute('x', textX.toFixed(1));
        n.sub.setAttribute('y', (rect.y1 + 37).toFixed(1));
        n.sub.setAttribute('text-anchor', anchor);
      }
    }
  }
}
