/* Original Olympic-style pictograms: black silhouettes, white accent bands, tilted orange tiles. */
const PK = (a, b, w = 5.6) => `<path d="M${a} L${b}" stroke="#111" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
function limb(a, k, f, w = 5.6) {
  return `<path d="M${a} L${k} L${f}" stroke="#111" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
}
function band(p, q, t, len = 4.6) { // short white line across a limb segment p→q at fraction t
  const [px, py] = p, [qx, qy] = q;
  const x = px + (qx - px) * t, y = py + (qy - py) * t;
  const dx = qx - px, dy = qy - py, d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d * len / 2, ny = dx / d * len / 2;
  return `<path d="M${x - nx} ${y - ny} L${x + nx} ${y + ny}" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`;
}
function man(j, o = {}) {
  const J = j;
  let s = '';
  s += limb(J.p, J.lk, J.lf) + limb(J.p, J.rk, J.rf);
  s += PK(J.n, J.p, 10.5);
  s += limb(J.n, J.le, J.lh, 4.8) + limb(J.n, J.re, J.rh, 4.8);
  s += `<ellipse cx="${J.h[0]}" cy="${J.h[1]}" rx="5" ry="6.2" fill="#111" transform="rotate(${o.tilt || 0} ${J.h[0]} ${J.h[1]})"/>`;
  s += band(J.n, J.p, 0.92, 11);
  s += band(J.lk, J.lf, 0.8) + band(J.rk, J.rf, 0.8) + band(J.le, J.lh, 0.78, 4) + band(J.re, J.rh, 0.78, 4);
  return s;
}
const ground = (x1 = 14, x2 = 86) => `<path d="M${x1} 90 Q50 80 ${x2} 90 L${x2} 94 L${x1} 94Z" fill="#111"/>`;
const wave = (y = 78) => `<path d="M8 ${y}q10-7 21 0t21 0 21 0 21 0V94H8z" fill="#111"/><path d="M12 ${y + 8}q9-5 19 0t19 0 19 0 19 0" stroke="#fff" stroke-width="1.1" fill="none"/>`;
const ring = (c, r) => `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="none" stroke="#111" stroke-width="4.5"/><circle cx="${c[0]}" cy="${c[1]}" r="${r - 4}" fill="none" stroke="#fff" stroke-width=".9"/>`;
const glove = (c, r) => `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="#111"/><path d="M${c[0] - r * .5} ${c[1] + r * .2}q${r * .5} ${r * .7} ${r} 0" stroke="#fff" stroke-width="1" fill="none"/>`;

const PICTOS = {
  run: man({ h: [60, 21], n: [55, 31], p: [44, 52], le: [38, 38], lh: [30, 46], re: [64, 40], rh: [72, 31], lk: [34, 66], lf: [20, 70], rk: [62, 60], rf: [58, 78] }, { tilt: 20 }) + ground(),
  walk: man({ h: [50, 19], n: [50, 29], p: [50, 54], le: [43, 43], lh: [40, 54], re: [57, 43], rh: [61, 53], lk: [44, 70], lf: [38, 85], rk: [57, 70], rf: [64, 82] }) + ground(),
  incline: `<path d="M8 82L92 56V94H8z" fill="#111"/><path d="M14 87L88 63" stroke="#fff" stroke-width="1.1"/>` +
    man({ h: [58, 22], n: [53, 31], p: [45, 50], le: [40, 40], lh: [32, 48], re: [60, 38], rh: [68, 44], lk: [40, 62], lf: [34, 72], rk: [58, 58], rf: [60, 68] }, { tilt: 15 }),
  stairs: `<path d="M10 92V76h18V64h18V52h18V40h18V92z" fill="#111"/><path d="M14 80h10M32 68h10M50 56h10M68 44h10" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>` +
    man({ h: [44, 14], n: [45, 23], p: [44, 40], le: [37, 31], lh: [33, 39], re: [53, 30], rh: [58, 22], lk: [38, 52], lf: [38, 64], rk: [56, 42], rf: [56, 52] }),
  elliptical: `<path d="M28 74L34 30M72 74L66 30" stroke="#111" stroke-width="3.2" stroke-linecap="round"/><rect x="22" y="78" width="56" height="8" rx="4" fill="#111"/>` +
    man({ h: [50, 17], n: [50, 27], p: [50, 49], le: [41, 40], lh: [35, 33], re: [59, 40], rh: [65, 33], lk: [44, 63], lf: [36, 76], rk: [56, 62], rf: [64, 74] }),
  cycle: ring([28, 68], 17) + ring([72, 68], 17) + `<path d="M28 68L46 50H66L72 68M46 50L40 40H34M66 50L64 40H72" stroke="#111" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` +
    man({ h: [68, 28], n: [62, 36], p: [45, 46], le: [66, 42], lh: [70, 40], re: [66, 44], rh: [71, 41], lk: [56, 58], lf: [50, 66], rk: [58, 56], rf: [54, 70] }, { tilt: 40 }),
  row: `<path d="M8 82H92" stroke="#111" stroke-width="4" stroke-linecap="round"/><rect x="26" y="74" width="12" height="5" rx="2.5" fill="#111"/>` + `<circle cx="80" cy="66" r="12" fill="#111"/><circle cx="80" cy="66" r="7.5" fill="none" stroke="#fff" stroke-width="1"/>` +
    man({ h: [44, 34], n: [43, 43], p: [34, 66], le: [54, 52], lh: [62, 56], re: [54, 54], rh: [62, 58], lk: [52, 56], lf: [68, 70], rk: [54, 58], rf: [70, 72] }, { tilt: -15 }),
  swim: wave(70) + `<ellipse cx="30" cy="62" rx="5.5" ry="5" fill="#111"/><path d="M36 66L72 66" stroke="#111" stroke-width="10" stroke-linecap="round"/><path d="M42 62L50 42L66 38" stroke="#111" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M74 66L88 62" stroke="#111" stroke-width="5" stroke-linecap="round"/><path d="M60 38l3 0" stroke="#fff" stroke-width="1.1"/>`,
  climb: `<path d="M72 6H92V94H68L76 72L66 52L74 32L68 16z" fill="#111"/><circle cx="79" cy="28" r="1.4" fill="#fff"/><circle cx="76" cy="58" r="1.4" fill="#fff"/><circle cx="82" cy="78" r="1.4" fill="#fff"/>` +
    man({ h: [48, 28], n: [49, 36], p: [48, 56], le: [42, 26], lh: [40, 14], re: [58, 28], rh: [66, 18], lk: [40, 68], lf: [46, 80], rk: [58, 66], rf: [64, 58] }),
  strength: `<path d="M12 18H88" stroke="#111" stroke-width="3" stroke-linecap="round"/><rect x="10" y="8" width="8" height="20" rx="2" fill="#111"/><rect x="82" y="8" width="8" height="20" rx="2" fill="#111"/><path d="M13 12v12M86 12v12" stroke="#fff" stroke-width="1"/>` +
    man({ h: [50, 34], n: [50, 42], p: [50, 62], le: [38, 32], lh: [30, 20], re: [62, 32], rh: [70, 20], lk: [38, 74], lf: [30, 86], rk: [62, 74], rf: [70, 86] }) + ground(),
  hiit: man({ h: [50, 18], n: [50, 28], p: [50, 52], le: [37, 24], lh: [29, 12], re: [63, 24], rh: [71, 12], lk: [39, 67], lf: [29, 84], rk: [61, 67], rf: [71, 84] }) + ground(),
  racquet: `<ellipse cx="74" cy="22" rx="7.5" ry="11" transform="rotate(35 74 22)" fill="none" stroke="#111" stroke-width="3.6"/><path d="M66 32L58 42" stroke="#111" stroke-width="3.2" stroke-linecap="round"/><circle cx="84" cy="62" r="3.5" fill="#111"/>` +
    man({ h: [42, 22], n: [45, 31], p: [46, 54], le: [34, 44], lh: [28, 38], re: [56, 44], rh: [60, 40], lk: [38, 68], lf: [28, 82], rk: [58, 68], rf: [66, 82] }, { tilt: -8 }) + ground(),
  team: `<circle cx="80" cy="76" r="7" fill="#111"/><path d="M74 75q6 4 12-1" stroke="#fff" stroke-width="1" fill="none"/>` +
    man({ h: [42, 22], n: [45, 31], p: [43, 54], le: [33, 40], lh: [24, 35], re: [55, 38], rh: [62, 45], lk: [40, 70], lf: [38, 86], rk: [60, 56], rf: [72, 68] }, { tilt: -10 }) + ground(14, 66),
  boxing: man({ h: [46, 22], n: [46, 31], p: [43, 54], le: [40, 46], lh: [52, 36], re: [60, 36], rh: [70, 33], lk: [36, 70], lf: [27, 84], rk: [54, 68], rf: [60, 84] }, { tilt: 8 }).replace(/<circle/g, '<circle') + glove([53, 34], 5) + glove([73, 32], 6.5) + ground(),
  yoga: man({ h: [50, 19], n: [50, 29], p: [50, 54], le: [41, 22], lh: [50, 8], re: [59, 22], rh: [50, 8], lk: [50, 70], lf: [50, 86], rk: [66, 62], rf: [52, 66] }) + ground(),
};
const TILTS = [[0, 2, 0, -2], [2, 0, -3, 1], [-2, 1, 2, 0], [1, -2, 0, 3], [0, 0, 2, -2]];
function pictoTile(key, i = 0) {
  const t = TILTS[i % 5];
  return `<svg viewBox="0 0 100 100"><polygon points="${6 + t[0]},${8 + t[1]} ${88 + t[2]},${5} ${88 + t[3]},${92} 5,${94 - t[1]}" fill="#e07a5f"/><polygon points="${88 + t[2]},5 ${95 + t[2]},8 ${95 + t[3]},90 ${88 + t[3]},92" fill="#b85a42"/>${PICTOS[key]}</svg>`;
}

function workoutIcon(key) {
  const i = Object.keys(WORKOUTS).indexOf(key);
  return pictoTile(key, Math.max(i, 0)).replace('<svg ', '<svg class="w-tile" aria-hidden="true" ');
}
