/* Animated illustrated figure demo of a stretch, plus a front/back anatomical muscle map.
   The figure is built from tapered body segments driven by the same joint poses in data.js.
   Segments listed in a stretch's `hi` array are coloured to show where it should be felt. */

const SVG_NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => {
  const node = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  return node;
};

function withMid(pz) {
  if (pz.m) return pz;
  return Object.assign({}, pz, { m: [(pz.n[0] + pz.p[0]) / 2, (pz.n[1] + pz.p[1]) / 2] });
}

const ease = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const f1 = (v) => v.toFixed(1);

/* Tapered capsule from point a (radius ra) to point b (radius rb). */
function capsule(a, ra, b, rb) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy);
  if (len < 0.01) {
    const r = Math.max(ra, rb);
    return `M${f1(a[0] - r)} ${f1(a[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  }
  const px = -dy / len, py = dx / len;
  return `M${f1(a[0] + px * ra)} ${f1(a[1] + py * ra)}` +
    `L${f1(b[0] + px * rb)} ${f1(b[1] + py * rb)}` +
    `A${rb} ${rb} 0 0 0 ${f1(b[0] - px * rb)} ${f1(b[1] - py * rb)}` +
    `L${f1(a[0] - px * ra)} ${f1(a[1] - py * ra)}` +
    `A${ra} ${ra} 0 0 0 ${f1(a[0] + px * ra)} ${f1(a[1] + py * ra)}Z`;
}

function circle(c, r) { return capsule(c, r, c, r); }

/* Segment table: [name, far-side?]. Drawing order = array order. */
const PARTS = [
  ['lThigh', true], ['lShin', true], ['lFoot', true],
  ['lUpper', true], ['lFore', true], ['lHand', true],
  ['neck', false], ['torsoL', false], ['pelvis', false], ['torsoU', false], ['shoulderBar', false], ['head', false],
  ['rThigh', false], ['rShin', false], ['rFoot', false],
  ['rUpper', false], ['rFore', false], ['rHand', false],
];
// A highlight on one segment also lights its visual companions.
const HI_ALIASES = { torsoU: ['torsoU', 'shoulderBar'], pelvis: ['pelvis'] };

class StretchFigure {
  constructor(container) {
    this.svg = el('svg', { viewBox: '0 0 200 200', class: 'figure-svg', role: 'img' });
    this.ground = el('line', { x1: 14, y1: 184, x2: 186, y2: 184, class: 'fig-ground' });
    this.root = el('g');
    this.svg.append(this.ground, this.root);
    this.parts = {};
    for (const [name] of PARTS) {
      const p = el('path', { class: 'fig-part' });
      this.parts[name] = p;
      this.root.append(p);
    }
    container.replaceChildren(this.svg);
    this.raf = null;
    this.mode = 'demo';
  }

  set(stretch, { mirror = false } = {}) {
    this.stretch = stretch;
    this.A = withMid(stretch.a);
    this.B = withMid(stretch.b);
    this.front = stretch.view === 'front';
    const t = [];
    if (stretch.lying) t.push('rotate(-90 100 112) translate(0 -8)');
    if (mirror) t.push('translate(200 0) scale(-1 1)');
    this.root.setAttribute('transform', t.join(' '));
    this.ground.style.display = stretch.lying ? 'none' : '';
    this.svg.setAttribute('aria-label', `Animated demonstration: ${stretch.name}`);
    const hi = new Set((stretch.hi || []).flatMap((n) => HI_ALIASES[n] || [n]));
    for (const [name, far] of PARTS) {
      const cls = ['fig-part'];
      if (far && !this.front) cls.push('far');
      if (hi.has(name)) cls.push('hi');
      this.parts[name].setAttribute('class', cls.join(' '));
    }
    this.start = performance.now();
    this.draw(0);
  }

  /* demo: loop into and out of the stretch. hold: settle in the stretch and breathe. */
  setMode(mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.start = performance.now();
  }

  play() {
    if (this.raf) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const loop = (now) => {
      const s = (now - this.start) / 1000;
      let t;
      if (reduce) t = 1;
      else if (this.mode === 'hold' && !this.stretch.flow) {
        const settle = Math.min(1, s / 1.2);
        t = ease(settle) - (settle >= 1 ? 0.06 * (0.5 - 0.5 * Math.cos(((s - 1.2) / 4) * Math.PI * 2)) : 0);
      } else {
        // 5 s cycle: ease in 1.5 s, hold 2 s, ease out 1.5 s
        const c = s % 5;
        t = c < 1.5 ? ease(c / 1.5) : c < 3.5 ? 1 : 1 - ease((c - 3.5) / 1.5);
      }
      this.draw(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = null;
  }

  draw(t) {
    const P = {};
    for (const k in this.A) {
      const a = this.A[k], b = this.B[k] || a;
      P[k] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    const d = {};
    const front = this.front;

    // Shoulder and hip sockets: offset sideways in front view, stacked in side view.
    const sh = (side) => front ? [P.n[0] + (side === 'l' ? -13 : 13), P.n[1] + 3] : [P.n[0], P.n[1] + 3];
    const hip = (side) => front ? [P.p[0] + (side === 'l' ? -8 : 8), P.p[1]] : P.p;

    // Head sits on the neck, offset along the neck direction.
    const dx = P.h[0] - P.n[0], dy = P.h[1] - P.n[1];
    const len = Math.hypot(dx, dy) || 1;
    const headC = [P.n[0] + (dx / len) * 15, P.n[1] + (dy / len) * 15];
    d.head = circle(headC, 11.5);
    d.neck = capsule(P.n, 5, [P.n[0] + (dx / len) * 6, P.n[1] + (dy / len) * 6], 4.5);

    if (front) {
      d.torsoU = capsule(P.n, 12, P.m, 10.5);
      d.torsoL = capsule(P.m, 10.5, P.p, 11);
      d.shoulderBar = capsule(sh('l'), 6, sh('r'), 6);
      d.pelvis = capsule(hip('l'), 8, hip('r'), 8);
    } else {
      d.torsoU = capsule(P.n, 9.5, P.m, 10.5);
      d.torsoL = capsule(P.m, 10.5, P.p, 11);
      d.shoulderBar = circle(sh('r'), 6.5);
      d.pelvis = circle(P.p, 12);
    }

    for (const s of ['l', 'r']) {
      const e = P[s + 'e'], h = P[s + 'h'], k = P[s + 'k'], f = P[s + 'f'];
      d[s + 'Upper'] = capsule(sh(s), 5.2, e, 4);
      d[s + 'Fore'] = capsule(e, 4, h, 3.1);
      d[s + 'Hand'] = circle(h, 4);
      d[s + 'Thigh'] = capsule(hip(s), 8, k, 5.4);
      d[s + 'Shin'] = capsule(k, 5.4, f, 3.6);
      // Feet point forward (+x) in side view, slightly outward in front view.
      const toe = front ? [f[0] + (s === 'l' ? -4 : 4), f[1] + 2] : [f[0] + 9, f[1] + 1];
      d[s + 'Foot'] = capsule([f[0] - (front ? 0 : 2), f[1]], 3.6, toe, 2.8);
    }

    for (const name in d) this.parts[name].setAttribute('d', d[name]);
  }
}

/* ---------- Muscle map ----------
   Right half of the body in local coordinates (x = distance from the midline, y = 0..216);
   every shape is drawn twice, mirrored, so both sides match. */

const SILHOUETTE = [
  // torso half
  'M0 31 L7 32 C15 33 23 34 27 38 C31 42 32 48 30 54 L25 60 C23 72 20 82 20 92 C20 100 23 106 23 114 L21 122 L0 122 Z',
  capsule([27, 44], 6.5, [31, 80], 5),
  capsule([31, 80], 5, [34, 111], 3.8),
  'M30 112 C34 110 38 113 38 119 C38 124 35 127 33 127 C31 126 30 120 30 112 Z',
  capsule([11, 120], 11, [12, 160], 6.6),
  capsule([12, 160], 6.6, [12, 202], 3.6),
  'M8 202 L16 202 C19 205 21 208 20 211 L8 211 Z',
  'M0 22 L6 22 L7 33 L0 33 Z',
];

const REGIONS = {
  front: {
    neck: ['M1 25 L5 25 L9 35 L2 36 Z'],
    shoulders: ['M22 37 C28 36 33 42 32 52 C30 55 27 56 25 54 C25 48 24 43 19 40 Z'],
    chest: ['M2 41 C9 39 17 39 22 42 C25 47 24 54 20 57 C13 60 6 59 2 57 Z'],
    biceps: ['M26 58 C30 59 32 66 32 75 C30 78 27 77 25 74 C24 67 24 61 26 58 Z'],
    forearms: ['M29 83 C33 85 35 94 35 107 C33 110 31 110 30 108 C28 98 27 89 29 83 Z'],
    abs: ['M1.5 61 L9 61 C10 72 10 86 9 99 L1.5 103 Z'],
    obliques: ['M11 62 C16 62 19 66 20 74 C19 84 18 92 18 98 L11 100 C12 88 12 74 11 62 Z'],
    hipFlexors: ['M5 106 C12 103 19 107 20 115 L14 123 C10 118 7 112 5 106 Z'],
    quads: ['M14 124 C20 120 23 128 22 142 C21 150 19 155 15 157 C12 156 9 152 9 145 C9 136 10 128 14 124 Z'],
    adductors: ['M2 123 C6 122 9 127 9 134 C8 142 7 148 6 150 C4 146 2 136 2 123 Z'],
  },
  back: {
    neck: ['M1 26 L6 27 C10 32 16 35 22 37 L2 41 Z'],
    upperBack: ['M1 42 L21 39 C23 45 20 52 14 57 C9 61 4 65 1 67 Z'],
    shoulders: ['M22 37 C28 36 33 42 32 52 C30 55 27 56 25 54 C25 48 24 43 19 40 Z'],
    triceps: ['M26 57 C30 58 32 66 32 76 C30 79 27 78 25 75 C24 67 24 61 26 57 Z'],
    forearms: ['M29 83 C33 85 35 94 35 107 C33 110 31 110 30 108 C28 98 27 89 29 83 Z'],
    lats: ['M9 59 C16 53 23 55 24 61 C22 72 19 82 14 90 C10 88 8 82 7 74 C7 68 8 62 9 59 Z'],
    lowerBack: ['M1 76 L6 76 C9 85 11 94 12 102 L1 106 Z'],
    glutes: ['M2 108 C10 104 19 106 21 114 C22 122 18 130 10 130 C5 130 2 126 2 120 Z'],
    hamstrings: ['M6 134 C12 130 20 132 21 140 C21 148 18 154 14 157 C10 156 6 150 5 142 Z'],
    calves: ['M8 164 C13 160 18 163 18 172 C18 182 15 188 12 190 C9 188 7 182 7 174 Z'],
  },
};

function renderMuscleMap(container, targets, opts = {}) {
  const svg = el('svg', { viewBox: '0 0 200 232', class: 'muscle-svg', role: 'img' });
  const names = targets.map((m) => MUSCLES[m]).join(', ');
  svg.setAttribute('aria-label', `Muscle map. Targeted: ${names}`);
  [['front', 52], ['back', 148]].forEach(([view, cx]) => {
    for (const flip of [1, -1]) {
      const g = el('g', { transform: `translate(${cx} 4) scale(${flip} 1)` });
      const body = el('g', { class: 'body-outline' });
      SILHOUETTE.forEach((dd) => body.append(el('path', { d: dd })));
      g.append(body);
      for (const [muscle, shapes] of Object.entries(REGIONS[view])) {
        for (const dd of shapes) {
          const path = el('path', { d: dd, class: (targets.includes(muscle) ? 'mz on' : 'mz') + (opts.onToggle ? ' tap' : '') });
          if (opts.onToggle) { path.dataset.m = muscle; path.addEventListener('click', () => opts.onToggle(muscle)); }
          g.append(path);
        }
      }
      svg.append(g);
    }
    const head = el('g', { class: 'body-outline' });
    head.append(el('ellipse', { cx, cy: 16, rx: 10, ry: 12 }));
    svg.append(head);
    const label = el('text', { x: cx, y: 229, class: 'mz-label', 'text-anchor': 'middle' });
    label.textContent = view === 'front' ? 'Front' : 'Back';
    svg.append(label);
  });
  container.replaceChildren(svg);
}
