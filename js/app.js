/* Cooldown — app logic: state, routine tailoring, player, screens. */

const PREP_SEC = 6;
const SWITCH_SEC = 5;
const HOLD_TO_END_MS = 3000;
const PENDING_EXPIRES_H = 12; // an unstretched workout older than this is logged as skipped
const STORE_KEY = 'cooldown.v1';

/* ---------- State ---------- */

function defaultState() {
  return {
    settings: { voice: false, minutes: 10, onboarded: false, activities: [] },
    pending: null,
    history: [],
    factSeen: {},
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const d = defaultState();
      const settings = { ...d.settings, ...(s.settings || {}) };
      delete settings.lock; // Stretch Lock was removed
      if (!s.settings || s.settings.onboarded === undefined) settings.onboarded = true; // existing users skip the welcome
      delete s.unlockUntil;
      // Upper/Lower body workouts were removed; fold any saved ones into Strength.
      const fix = (w) => (w === 'upper' || w === 'lower' ? 'strength' : w);
      if (s.pending) s.pending.workout = fix(s.pending.workout);
      if (Array.isArray(s.history)) s.history.forEach((x) => { x.workout = fix(x.workout); });
      return { ...d, ...s, settings, history: Array.isArray(s.history) ? s.history : [], factSeen: s.factSeen || {} };
    }
  } catch (e) { /* storage unavailable or corrupt: start fresh */ }
  return null;
}

const firstRun = !loadState();
let state = loadState() || defaultState();
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* non-fatal */ }
}

const $ = (id) => document.getElementById(id);

/* ---------- Routine tailoring ---------- */

function stretchCost(s, hold) {
  return PREP_SEC + hold * (s.bilateral ? 2 : 1) + (s.bilateral ? SWITCH_SEC : 0);
}

function buildRoutine(workoutKey, minutes, customLoad, mustInclude = []) {
  const budget = minutes * 60;
  const baseHold = minutes <= 5 ? 25 : minutes >= 15 ? 40 : 30;
  const need = { ...(customLoad || WORKOUTS[workoutKey].load) };
  const picked = [];
  let used = 0;
  let pool = STRETCHES.slice();
  // Stretches that must go in first (e.g. ones that directly target a muscle the user tapped as tight).
  for (const s of mustInclude) {
    if (used + stretchCost(s, baseHold) > budget) break;
    picked.push(s);
    used += stretchCost(s, baseHold);
    pool = pool.filter((x) => x !== s);
    s.muscles.forEach((m) => { if (need[m]) need[m] *= 0.35; });
  }

  while (true) {
    let best = null, bestScore = 0;
    for (const s of pool) {
      if (used + stretchCost(s, baseHold) > budget) continue;
      const score = s.muscles.reduce((sum, m) => sum + (need[m] || 0), 0);
      if (score > bestScore + 1e-6 || (best && Math.abs(score - bestScore) < 1e-6 && stretchCost(s, baseHold) < stretchCost(best, baseHold))) {
        best = s; bestScore = score;
      }
    }
    if (!best || bestScore < 0.5) break;
    picked.push(best);
    used += stretchCost(best, baseHold);
    pool = pool.filter((s) => s !== best);
    best.muscles.forEach((m) => { if (need[m]) need[m] *= 0.35; }); // favour coverage of other worked muscles
  }

  // If the relevant stretches run out before the time does, hold each one longer.
  const units = picked.reduce((n, s) => n + (s.bilateral ? 2 : 1), 0);
  const overhead = picked.reduce((n, s) => n + PREP_SEC + (s.bilateral ? SWITCH_SEC : 0), 0);
  let hold = baseHold;
  if (units) hold = Math.max(baseHold, Math.min(60, Math.floor((budget - overhead) / units / 5) * 5));

  picked.sort((a, b) => POSITION_ORDER[a.position] - POSITION_ORDER[b.position]);
  const total = picked.reduce((n, s) => n + stretchCost(s, hold), 0);
  const targets = [...new Set(picked.flatMap((s) => s.muscles))];
  return { workout: workoutKey, minutes, hold, stretches: picked, total, targets };
}

/* A routine is built either for a workout or for muscles the user tapped as tight. */
const routineNoun = (r) => r.noun || WORKOUTS[r.workout].noun;
const routineLoad = (r) => r.load || WORKOUTS[r.workout].load;

function flattenSteps(routine) {
  const steps = [];
  routine.stretches.forEach((s, i) => {
    steps.push({ type: 'prep', s, i, dur: PREP_SEC, side: s.bilateral ? 'right' : null });
    if (s.bilateral) {
      steps.push({ type: 'hold', s, i, dur: routine.hold, side: 'right' });
      steps.push({ type: 'switch', s, i, dur: SWITCH_SEC, side: 'left' });
      steps.push({ type: 'hold', s, i, dur: routine.hold, side: 'left' });
    } else {
      steps.push({ type: 'hold', s, i, dur: routine.hold, side: null });
    }
  });
  return steps;
}

/* ---------- Voice & sound ---------- */

let audioCtx = null;
function beep(freq = 660, ms = 120, vol = 0.08) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(vol, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + ms / 1000);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + ms / 1000);
  } catch (e) { /* audio unsupported */ }
}

function speak(text, { force = false } = {}) {
  if (!('speechSynthesis' in window)) return;
  if (!state.settings.voice && !force) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

function announce(text) { $('sr-announce').textContent = text; }

/* ---------- Navigation ---------- */

const SCREENS = ['start', 'welcome', 'tight', 'today', 'time', 'routine', 'player', 'done', 'library', 'detail', 'progress'];
let current = 'today';
function show(name) {
  SCREENS.forEach((n) => { $('screen-' + n).hidden = n !== name; });
  current = name;
  const nav = $('screen-' + name).hasAttribute('data-nav');
  $('tabbar').hidden = !nav;
  $('app').classList.toggle('no-nav', !nav);
  document.querySelectorAll('#tabbar button').forEach((b) => {
    if (b.dataset.tab === name) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  if (name !== 'detail' && detailFig) detailFig.stop();
  window.scrollTo(0, 0);
  if (name === 'today') renderToday();
  if (name === 'time') renderTime();
  if (name === 'tight') renderTight();
  if (name === 'progress') renderProgress();
  if (name === 'library') renderLibrary();
}

document.querySelectorAll('#tabbar button').forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));

/* ---------- Dialog ---------- */

function confirmDialog(title, body, okLabel = 'OK') {
  return new Promise((resolve) => {
    $('dialog-h').textContent = title;
    $('dialog-body').textContent = body;
    $('dialog-ok').textContent = okLabel;
    $('dialog').hidden = false;
    $('dialog-ok').focus();
    const done = (v) => { $('dialog').hidden = true; cleanup(); resolve(v); };
    const ok = () => done(true), no = () => done(false);
    const bd = (e) => { if (e.target === $('dialog')) done(false); };
    const cleanup = () => {
      $('dialog-ok').removeEventListener('click', ok);
      $('dialog-cancel').removeEventListener('click', no);
      $('dialog').removeEventListener('click', bd);
    };
    $('dialog-ok').addEventListener('click', ok);
    $('dialog-cancel').addEventListener('click', no);
    $('dialog').addEventListener('click', bd);
  });
}

/* ---------- Notification (simulated workout-ended prompt) ---------- */

let notifTimer = null;
function notify(title, body) {
  $('notif-title').textContent = title;
  $('notif-body').textContent = body;
  $('notif').hidden = false;
  clearTimeout(notifTimer);
  notifTimer = setTimeout(() => { $('notif').hidden = true; }, 5000);
}
$('notif').addEventListener('click', () => { $('notif').hidden = true; show('today'); });

/* ---------- Today ---------- */

function minutesAgo(ts) {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.round(h / 24)} d ago`;
}

/* Accountability: a workout that never got its stretch is logged as skipped. */
function logSkippedPending() {
  const p = state.pending;
  if (!p) return;
  state.history.push({
    date: p.endedAt, workout: p.workout, minutes: state.settings.minutes, stretches: 0,
    completed: false, skipped: true, pct: 0, survey: null,
  });
  state.pending = null;
}

function expireStalePending() {
  if (state.pending && Date.now() - state.pending.endedAt > PENDING_EXPIRES_H * 3600000) logSkippedPending();
}

function dayStatus(d) {
  const key = dayKey(d);
  const items = state.history.filter((h) => dayKey(h.date) === key);
  if (items.some((h) => h.completed)) return 'done';
  if (items.some((h) => h.skipped)) return 'skipped';
  if (items.length) return 'partial';
  return 'none';
}

function weekCells() {
  const labels = { done: 'stretched', skipped: 'skipped', partial: 'ended early', none: 'no workout' };
  const cells = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const st = dayStatus(d);
    const name = d.toLocaleDateString(undefined, { weekday: 'narrow' });
    const full = d.toLocaleDateString(undefined, { weekday: 'long' });
    cells.push(`<li class="day ${st}${i === 0 ? ' today' : ''}" aria-label="${full}: ${labels[st]}"><span class="dot" aria-hidden="true"></span><span class="dname" aria-hidden="true">${name}</span></li>`);
  }
  return `<ol class="week-row">${cells.join('')}</ol>`;
}
function renderWeek() {
  const s = streak();
  const week = state.history.filter((h) => Date.now() - h.date < 7 * 86400000);
  const skipped = week.filter((h) => !h.completed).length;
  $('week').innerHTML = `
    <div class="week-head">
      <span class="eyebrow">Last 7 days</span>
      <span class="muted small">${skipped ? `${skipped} skipped or ended early` : 'Nothing skipped'}</span>
    </div>
    ${weekCells()}
    <div class="week-legend muted small"><span><i class="lg done"></i>Stretched</span><span><i class="lg skipped"></i>Skipped</span><span><i class="lg partial"></i>Ended early</span></div>`;
  const pill = $('streak-pill');
  pill.textContent = s === 1 ? '1-day streak' : `${s}-day streak`;
  pill.classList.toggle('zero', s === 0);
}
/* Today's compact week strip, plus the streak nudge above it. */
function renderTodayWeek() {
  const s = streak();
  const doneToday = dayStatus(new Date()) === 'done';
  let daysDone = 0;
  for (let i = 0; i < 7; i++) { const d = new Date(); d.setDate(d.getDate() - i); if (dayStatus(d) === 'done') daysDone++; }
  $('today-week').innerHTML = `
    <div class="week-head">
      <span class="eyebrow">This week</span>
      <span class="muted small">${daysDone} of 7 days stretched</span>
    </div>
    ${weekCells()}`;
  const nudge = $('streak-nudge');
  nudge.hidden = !(s > 0 && !doneToday);
  nudge.textContent = `Stretch today to keep your ${s}-day streak.`;
}
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}
function renderVoiceChip() {
  const on = state.settings.voice;
  $('today-voice').setAttribute('aria-pressed', String(on));
  $('today-voice-label').textContent = on ? 'Voice on' : 'Voice off';
}

function setVoice(on) {
  state.settings.voice = on;
  save();
  renderVoiceChip();
  $('btn-voice').setAttribute('aria-pressed', String(on));
  if (on) speak('Voice instructions are on.');
  else if ('speechSynthesis' in window) speechSynthesis.cancel();
}
$('today-voice').addEventListener('click', () => setVoice(!state.settings.voice));

function renderToday() {
  expireStalePending();
  const p = state.pending;
  $('today-pending').hidden = !p;
  $('today-clear').hidden = !!p;
  $('today-sim').hidden = !!p;
  $('greet-hi').textContent = greeting();
  renderWeek();
  renderTodayWeek();
  renderMiniTightMap($('today-tight-map'), openTightWith);
  renderVoiceChip();
  if (!p) {
    const last = state.history[state.history.length - 1];
    const week = state.history.filter((h) => h.completed && Date.now() - h.date < 7 * 86400000);
    const mins = week.reduce((n, h) => n + (h.minutes || 0), 0);
    $('clear-title').textContent = !last ? 'Ready when you are.' : last.skipped ? 'Last routine was skipped.' : !last.completed ? 'Routine ended early.' : 'You’re stretched out.';
    $('clear-stats').hidden = !week.length;
    $('clear-stats').textContent = `${week.length} ${week.length === 1 ? 'cooldown' : 'cooldowns'} · ${mins} min this week`;
    $('clear-sub').textContent = last ? 'Your next routine is built automatically when your next workout ends.' : 'Finish a workout and your first routine builds itself.';
    renderSimChips();
    return;
  }
  const w = WORKOUTS[p.workout];
  $('detect-title').textContent = w.label;
  $('hero-line').textContent = `Nice ${w.noun}. Let’s loosen up.`;
  $('detect-icon').innerHTML = workoutIcon(p.workout);
  $('detect-meta').textContent = `${p.duration} min · ended ${minutesAgo(p.endedAt)} · from Health`;
  $('btn-change').textContent = `Not ${/^[aeiou]/i.test(w.noun) ? 'an' : 'a'} ${w.noun}?`;
  $('btn-continue').textContent = `See my ${state.settings.minutes}-min cooldown`;
  // The card shows the muscles this workout loaded hardest.
  const worked = Object.entries(w.load).sort((a, b) => b[1] - a[1]).map(([m]) => m);
  $('worked-list').textContent = `Mostly your ${listText(worked.slice(0, 4).map((m) => MUSCLES[m].toLowerCase()))}. Your cooldown will focus here.`;
  renderMuscleMap($('worked-map'), worked.filter((m) => w.load[m] >= 2));
}

/* Step 2: choose a length, preview the routine it builds. */
function renderTime() {
  const p = state.pending;
  if (!p) { show('today'); return; }
  const w = WORKOUTS[p.workout];
  document.querySelectorAll('#time-picker button').forEach((b) => {
    b.setAttribute('aria-checked', String(Number(b.dataset.min) === state.settings.minutes));
  });
  const r = buildRoutine(p.workout, state.settings.minutes);
  const pv = $('preview');
  pv.innerHTML = `
    <div class="map-mini" id="pv-map"></div>
    <div>
      <div class="pv-head">${r.stretches.length} stretches for your ${w.noun}</div>
      <div class="pv-num">Targets ${listText(r.targets.slice(0, 5).map((m) => MUSCLES[m].toLowerCase()))}.</div>
    </div>`;
  renderMuscleMap($('pv-map'), r.targets);
}

function listText(arr) {
  if (arr.length < 2) return arr.join('');
  return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
}

$('time-picker').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.settings.minutes = Number(b.dataset.min);
  save();
  renderTime();
});
$('time-picker').addEventListener('keydown', (e) => {
  if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
  e.preventDefault();
  const opts = [5, 10, 15];
  const i = opts.indexOf(state.settings.minutes) + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1);
  state.settings.minutes = opts[(i + 3) % 3];
  save(); renderTime();
  $('time-picker').querySelector(`[data-min="${state.settings.minutes}"]`).focus();
});

// Correct the detected workout: tap 1 opens the sheet, tap 2 picks.
$('btn-change').addEventListener('click', () => {
  const grid = $('sheet-grid');
  grid.innerHTML = '';
  for (const [key, w] of Object.entries(WORKOUTS)) {
    const b = document.createElement('button');
    b.innerHTML = `${workoutIcon(key)}<span></span>`;
    b.lastChild.textContent = w.label;
    if (key === state.pending.workout) b.setAttribute('aria-current', 'true');
    b.addEventListener('click', () => {
      state.pending.workout = key;
      save();
      $('sheet').hidden = true;
      renderToday();
      announce(`Workout changed to ${w.label}`);
    });
    grid.append(b);
  }
  $('sheet').hidden = false;
  grid.querySelector('button').focus();
});
$('btn-sheet-cancel').addEventListener('click', () => { $('sheet').hidden = true; });
$('sheet').addEventListener('click', (e) => { if (e.target === $('sheet')) $('sheet').hidden = true; });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { $('sheet').hidden = true; }
});

function renderSimChips() {
  const mine = (state.settings.activities || []).filter((k) => WORKOUTS[k]);
  const rest = Object.keys(WORKOUTS).filter((k) => !mine.includes(k));
  const fill = (row, keys) => {
    row.innerHTML = '';
    for (const key of keys) {
      const b = document.createElement('button');
      b.className = 'chip';
      b.innerHTML = `${workoutIcon(key)}<span></span>`;
      b.lastChild.textContent = WORKOUTS[key].label;
      b.addEventListener('click', () => simulateWorkout(key));
      row.append(b);
    }
  };
  fill($('sim-chips'), mine.length ? mine : rest);
  fill($('sim-chips-more'), mine.length ? rest : []);
  document.querySelector('.sim-more').hidden = !mine.length;
}

/* Single seam for workout detection. The prototype simulates it; a real source
   (Strava, HealthKit via a native wrapper) would call onWorkoutDetected() instead. */
function onWorkoutDetected({ workout, duration, endedAt }) {
  logSkippedPending(); // a new workout while the last one is still unstretched = skipped
  state.pending = { workout, duration, endedAt };
  save();
  show('today');
  notify(`${WORKOUTS[workout].label} finished`, `Nice work. Your ${state.settings.minutes}-min cooldown is ready.`);
}

function simulateWorkout(key) {
  onWorkoutDetected({ workout: key, duration: 25 + Math.round(Math.random() * 40), endedAt: Date.now() });
}

/* ---------- Routine overview ---------- */

let routine = null;

function thumb(stretch) {
  const d = document.createElement('div');
  d.className = 'thumb';
  const f = new StretchFigure(d);
  f.set(stretch);
  f.draw(1);
  return d;
}

function fmtDur(sec) {
  const m = Math.floor(sec / 60), s = sec % 60;
  return m ? (s ? `${m} min ${s} s` : `${m} min`) : `${s} s`;
}

$('btn-build').addEventListener('click', () => {
  routine = buildRoutine(state.pending.workout, state.settings.minutes);
  renderRoutine();
  show('routine');
});

function routineTotal(r = routine) {
  return r.stretches.reduce((n, s) => n + stretchCost(s, r.hold), 0);
}

function renderRoutine() {
  routine.total = routineTotal();
  routine.targets = [...new Set(routine.stretches.flatMap((s) => s.muscles))];
  $('routine-sub').textContent = `${routine.stretches.length} stretches · about ${Math.round(routine.total / 60)} min · ${routine.hold} s holds. Tailored to your ${routineNoun(routine)}.`;
  const list = $('routine-list');
  list.innerHTML = '';
  routine.stretches.forEach((s, i) => {
    const li = document.createElement('li');
    li.className = 'swipe';
    li.innerHTML = `<div class="swipe-bg" aria-hidden="true">${SWAP_ICON}Swap</div>
      <div class="swipe-row"><div class="r-info"><div class="r-name"></div><div class="r-meta"></div></div>
      <button class="swap-btn" aria-label="Swap this stretch">${SWAP_ICON}</button></div>`;
    const row = li.querySelector('.swipe-row');
    row.prepend(thumb(s));
    li.querySelector('.r-name').textContent = s.name;
    li.querySelector('.r-meta').textContent = `${s.muscles.map((m) => MUSCLES[m]).join(' · ')} — ${s.bilateral ? `${routine.hold} s each side` : `${routine.hold} s`}`;
    li.querySelector('.swap-btn').setAttribute('aria-label', `Swap ${s.name}`);
    li.querySelector('.swap-btn').addEventListener('click', () => openSwap(i));
    attachSwipe(row, () => openSwap(i));
    list.append(li);
  });
}

/* ---------- Swap a stretch ---------- */

const SWAP_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>';
const SWIPE_OPEN = 72;

function attachSwipe(row, onSwap) {
  let x0 = null, dx = 0, dragging = false;
  row.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.swap-btn')) return;
    x0 = e.clientX; dx = 0; dragging = false;
  });
  row.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    dx = Math.min(0, e.clientX - x0);
    if (!dragging && Math.abs(e.clientX - x0) > 8) { dragging = true; row.setPointerCapture(e.pointerId); row.classList.add('dragging'); }
    if (dragging) row.style.transform = `translateX(${Math.max(dx, -140)}px)`;
  });
  const end = () => {
    if (x0 === null) return;
    const fire = dragging && dx <= -SWIPE_OPEN;
    x0 = null; dragging = false;
    row.classList.remove('dragging');
    row.style.transform = '';
    if (fire) onSwap();
  };
  row.addEventListener('pointerup', end);
  row.addEventListener('pointercancel', end);
}

let swapIndex = null;
function swapCandidates(i, r = routine, { ignoreTime = false } = {}) {
  const cur = r.stretches[i];
  const inRoutine = new Set(r.stretches.map((s) => s.id));
  const budget = r.minutes * 60 + 40; // small slack so a swap never blows the time budget
  const load = routineLoad(r);
  const baseTotal = routineTotal(r) - stretchCost(cur, r.hold);
  return STRETCHES
    .filter((c) => !inRoutine.has(c.id) && (ignoreTime || baseTotal + stretchCost(c, r.hold) <= budget))
    .map((c) => {
      const shared = c.muscles.filter((m) => cur.muscles.includes(m));
      return { c, shared, score: shared.length * 10 + c.muscles.reduce((n, m) => n + (load[m] || 0), 0) * 0.5 };
    })
    .filter((x) => x.shared.length > 0) // must target at least one of the same muscles
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
}

function openSwap(i) {
  swapIndex = i;
  const cur = routine.stretches[i];
  $('swap-sub').textContent = `Other stretches for ${listText(cur.muscles.map((m) => MUSCLES[m].toLowerCase()))}, to replace “${cur.name}”.`;
  const list = $('swap-list');
  list.innerHTML = '';
  const cands = swapCandidates(i);
  if (!cands.length) {
    list.innerHTML = '<p class="muted">No other stretch targets the same muscles within your time.</p>';
  }
  cands.forEach(({ c, shared }) => {
    const b = document.createElement('button');
    b.className = 'swap-opt';
    b.append(thumb(c));
    const info = document.createElement('div');
    info.innerHTML = '<div class="r-name"></div><div class="r-meta"></div>';
    info.querySelector('.r-name').textContent = c.name;
    info.querySelector('.r-meta').textContent = `Targets ${listText(shared.map((m) => MUSCLES[m].toLowerCase()))}` +
      (c.muscles.length > shared.length ? ` · also ${listText(c.muscles.filter((m) => !shared.includes(m)).map((m) => MUSCLES[m].toLowerCase()))}` : '');
    b.append(info);
    b.addEventListener('click', () => {
      routine.stretches[swapIndex] = c;
      routine.stretches.sort((a, z) => POSITION_ORDER[a.position] - POSITION_ORDER[z.position]);
      closeSwap();
      renderRoutine();
      announce(`Swapped for ${c.name}`);
    });
    list.append(b);
  });
  $('swap-sheet').hidden = false;
  const first = list.querySelector('button');
  (first || $('btn-swap-cancel')).focus();
}
function closeSwap() { $('swap-sheet').hidden = true; swapIndex = null; }
$('btn-swap-cancel').addEventListener('click', closeSwap);
$('swap-sheet').addEventListener('click', (e) => { if (e.target === $('swap-sheet')) closeSwap(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSwap(); });

$('btn-routine-back').addEventListener('click', () => show((routine && routine.back) || 'time'));
$('btn-continue').addEventListener('click', () => {
  routine = buildRoutine(state.pending.workout, state.settings.minutes);
  routine.back = 'today';
  renderRoutine();
  show('routine');
});
$('btn-length').addEventListener('click', () => show('time'));
$('btn-quick-reset').addEventListener('click', startQuickTry);
$('btn-time-back').addEventListener('click', () => show('today'));
$('btn-start').addEventListener('click', () => startPlayer(routine));

/* ---------- Player ---------- */

let run = null;
let playerFig = null;
const RING_LEN = 2 * Math.PI * 52;

function startPlayer(r) {
  beep(0, 1, 0.0001); // unlock audio on this user gesture
  run = { routine: r, steps: flattenSteps(r), idx: -1, stepStart: 0, pausedAt: 0, paused: false, timer: null, lastWhole: null, factsUsed: new Set() };
  run.totalDur = run.steps.reduce((n, s) => n + s.dur, 0);
  if (!playerFig) playerFig = new StretchFigure($('figure'));
  show('player');
  setHoldLabel();
  $('btn-voice').setAttribute('aria-pressed', String(state.settings.voice));
  $('btn-pause').textContent = 'Pause';
  $('screen-player').classList.remove('paused');
  nextStep();
  playerFig.play();
  run.timer = setInterval(tick, 200);
}

function nextStep() {
  run.idx++;
  if (run.idx >= run.steps.length) return finishRoutine(true);
  const st = run.steps[run.idx];
  run.stepStart = performance.now();
  run.lastWhole = null;
  const s = st.s;
  const total = run.routine.stretches.length;
  $('player-count').textContent = `Stretch ${st.i + 1} of ${total}`;
  $('stretch-name').textContent = s.name;
  $('stretch-tags').innerHTML = s.muscles.map((m) => `<span class="tag">${MUSCLES[m]}</span>`).join('');
  const sideTxt = st.side ? ` · ${st.side} side` : '';
  $('screen-player').dataset.phase = st.type;
  const phase = $('phase');
  phase.classList.toggle('switch', st.type === 'switch');

  if (st.type === 'prep') {
    showFact(pickFact(s));
    phase.textContent = 'Get into position' + sideTxt;
    $('steps').innerHTML = s.steps.map((t) => `<li></li>`).join('');
    $('steps').querySelectorAll('li').forEach((li, k) => { li.textContent = s.steps[k]; });
    playerFig.set(s, { mirror: false });
    playerFig.setMode('demo');
    renderMuscleMap($('player-map'), s.muscles);
    speak(`${s.name}. ${s.bilateral ? 'Start with your right side. ' : ''}${s.steps.join(' ')}`);
    announce(`${s.name}. Get into position.`);
    beep(520, 140);
  } else if (st.type === 'hold') {
    phase.textContent = (s.flow ? 'Move with your breath' : 'Hold') + sideTxt;
    playerFig.set(s, { mirror: st.side === 'left' });
    playerFig.setMode(s.flow ? 'demo' : 'hold');
    if (st.side === 'left') speak('Hold the left side.');
    beep(780, 160);
  } else if (st.type === 'switch') {
    phase.textContent = 'Switch sides';
    playerFig.set(s, { mirror: true });
    playerFig.setMode('demo');
    speak('Switch sides.');
    announce('Switch sides.');
    beep(620, 140);
  }

  // What's next
  const nextStretch = run.routine.stretches[st.i + 1];
  $('next-up').textContent = nextStretch ? `Next: ${nextStretch.name}` : 'Last stretch';
  tick();
}

/* Research facts: prefer one about the muscles being stretched, least-recently shown first,
   and never repeat a fact within the same routine. */
function pickFact(stretch) {
  const used = run.factsUsed;
  const fresh = FACTS.filter((f) => !used.has(f.id));
  const pool = fresh.length ? fresh : FACTS;
  const specific = pool.filter((f) => f.muscles.some((m) => stretch.muscles.includes(m)));
  const general = pool.filter((f) => !f.muscles.length);
  const candidates = specific.length ? specific : general.length ? general : pool;
  const seen = state.factSeen || {};
  const pick = candidates.slice().sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0))[0];
  used.add(pick.id);
  state.factSeen = { ...seen, [pick.id]: Date.now() };
  save();
  return pick;
}

function showFact(f) {
  $('fact-text').textContent = f.text;
  const a = $('fact-src');
  a.textContent = f.cite;
  a.href = f.url;
}

function tick() {
  if (!run || run.paused) return;
  const st = run.steps[run.idx];
  const elapsed = (performance.now() - run.stepStart) / 1000;
  const left = Math.max(0, st.dur - elapsed);
  const whole = Math.ceil(left);
  $('ring-num').textContent = whole;
  $('ring-fg').style.strokeDashoffset = String(RING_LEN * (1 - left / st.dur));
  if (whole !== run.lastWhole) {
    if (st.type === 'hold' && whole <= 3 && whole > 0) {
      beep(880, 80, 0.05);
      if (whole === 3 && state.settings.voice) speak('Three, two, one.');
    }
    run.lastWhole = whole;
  }
  const done = run.steps.slice(0, run.idx).reduce((n, s) => n + s.dur, 0) + Math.min(elapsed, st.dur);
  $('progress-fill').style.width = (100 * done / run.totalDur).toFixed(1) + '%';
  if (left <= 0) nextStep(); // timer advances to the next stretch on its own
}

function pausePlayer() {
  run.paused = true;
  run.pausedAt = performance.now();
  $('btn-pause').textContent = 'Resume';
  playerFig.stop();
  $('screen-player').classList.add('paused');
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  announce('Paused');
}
function resumePlayer() {
  run.stepStart += performance.now() - run.pausedAt;
  run.paused = false;
  $('btn-pause').textContent = 'Pause';
  playerFig.play();
  $('screen-player').classList.remove('paused');
  announce('Resumed');
}

$('btn-pause').addEventListener('click', () => {
  if (!run) return;
  if (run.paused) { resumePlayer(); return; }
  pausePlayer();
  openPauseSheet();
});

/* Pausing offers a safe way out: if a stretch hurts, skip or switch it and still finish the routine. */
function openPauseSheet() {
  const st = run.steps[run.idx];
  $('pause-sub').textContent = `Does “${st.s.name}” hurt or feel wrong? Sharp or sudden pain means stop. Skip it or switch to a different stretch, and you can still finish your routine.`;
  $('pause-main').hidden = false;
  $('pause-swapview').hidden = true;
  $('pause-sheet').hidden = false;
  $('pz-resume').focus();
}
function closePauseSheet() { $('pause-sheet').hidden = true; }

/* Rebuild the step list after the routine changes and restart at stretch #i. */
function restartAtStretch(i) {
  const r = run.routine;
  if (i >= r.stretches.length) return finishRoutine(true);
  run.steps = flattenSteps(r);
  run.totalDur = run.steps.reduce((n, x) => n + x.dur, 0);
  run.idx = run.steps.findIndex((x) => x.i === i && x.type === 'prep') - 1;
  run.paused = false;
  $('btn-pause').textContent = 'Pause';
  $('screen-player').classList.remove('paused');
  nextStep();
  playerFig.play();
}

$('pz-resume').addEventListener('click', () => { closePauseSheet(); if (run && run.paused) resumePlayer(); });
$('pz-skip').addEventListener('click', () => {
  const i = run.steps[run.idx].i;
  const name = run.routine.stretches[i].name;
  run.skips = (run.skips || 0) + 1;
  run.routine.stretches.splice(i, 1);
  closePauseSheet();
  announce(`Skipped ${name}`);
  restartAtStretch(i);
});
$('pz-swap').addEventListener('click', () => {
  const i = run.steps[run.idx].i;
  const cur = run.routine.stretches[i];
  const list = $('pz-swap-list');
  list.innerHTML = '';
  $('pz-swap-sub').textContent = `Other stretches for ${listText(cur.muscles.map((m) => MUSCLES[m].toLowerCase()))}.`;
  const cands = swapCandidates(i, run.routine, { ignoreTime: true });
  if (!cands.length) list.innerHTML = '<p class="muted">No other stretch targets the same muscles. You can skip this one instead.</p>';
  cands.forEach(({ c, shared }) => {
    const b = document.createElement('button');
    b.className = 'swap-opt';
    b.append(thumb(c));
    const info = document.createElement('div');
    info.innerHTML = '<div class="r-name"></div><div class="r-meta"></div>';
    info.querySelector('.r-name').textContent = c.name;
    info.querySelector('.r-meta').textContent = `Targets ${listText(shared.map((m) => MUSCLES[m].toLowerCase()))}` +
      (c.muscles.length > shared.length ? ` · also ${listText(c.muscles.filter((m) => !shared.includes(m)).map((m) => MUSCLES[m].toLowerCase()))}` : '');
    b.append(info);
    b.addEventListener('click', () => {
      run.swaps = (run.swaps || 0) + 1;
      run.routine.stretches[i] = c;
      closePauseSheet();
      announce(`Switched to ${c.name}`);
      restartAtStretch(i);
    });
    list.append(b);
  });
  $('pause-main').hidden = true;
  $('pause-swapview').hidden = false;
  (list.querySelector('button') || $('pz-back')).focus();
});
$('pz-back').addEventListener('click', () => { $('pause-main').hidden = false; $('pause-swapview').hidden = true; $('pz-resume').focus(); });
$('pause-sheet').addEventListener('click', (e) => { if (e.target === $('pause-sheet')) closePauseSheet(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePauseSheet(); });

$('btn-voice').addEventListener('click', () => {
  state.settings.voice = !state.settings.voice;
  save();
  $('btn-voice').setAttribute('aria-pressed', String(state.settings.voice));
  if (state.settings.voice) {
    const st = run && run.steps[run.idx];
    if (st) speak(`${st.s.name}. ${st.s.steps.join(' ')}`);
  } else if ('speechSynthesis' in window) speechSynthesis.cancel();
});

/* Friction: ending early always takes a deliberate 3-second press-and-hold. */
function setHoldLabel() {
  $('btn-hold-skip').querySelector('.hold-label').textContent = 'Hold to end early';
}
let holdTimer = null;
const holdBtn = $('btn-hold-skip');
function holdStart(e) {
  if (e.type === 'keydown') { if (e.repeat || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); }
  holdBtn.classList.add('holding');
  clearTimeout(holdTimer);
  holdTimer = setTimeout(() => { holdBtn.classList.remove('holding'); finishRoutine(false); }, HOLD_TO_END_MS);
}
function holdCancel() {
  clearTimeout(holdTimer);
  holdBtn.classList.remove('holding');
}
holdBtn.addEventListener('pointerdown', holdStart);
holdBtn.addEventListener('keydown', holdStart);
['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach((ev) => holdBtn.addEventListener(ev, holdCancel));
holdBtn.addEventListener('contextmenu', (e) => e.preventDefault());
holdBtn.addEventListener('click', () => announce('Press and hold for 3 seconds to end early.'));

function finishRoutine(completed) {
  if (!run) return;
  clearInterval(run.timer);
  playerFig.stop();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  const done = run.steps.slice(0, Math.max(0, run.idx)).reduce((n, s) => n + s.dur, 0);
  const r = run.routine;
  if (r.quick) { // the 2-minute taster: not a real post-workout cooldown, so it isn't logged
    run = null;
    if (completed) {
      beep(660, 150); setTimeout(() => beep(990, 220), 160);
      speak('Nice. That is Cooldown.');
      $('done-sub').textContent = 'That’s Cooldown. Next time, your routine is built around the workout you just did.';
      $('survey').hidden = true;
      $('share-block').hidden = true;
      $('survey-thanks').hidden = true;
      $('btn-done').textContent = state.settings.onboarded ? 'Back to today' : 'Set up my cooldowns';
      show('done');
    } else {
      show(state.settings.onboarded ? 'today' : 'welcome');
    }
    return;
  }
  state.history.push({
    date: Date.now(), workout: r.workout, minutes: r.minutes, stretches: r.stretches.length,
    kind: r.kind || 'workout', label: r.label,
    completed, pct: completed ? 100 : Math.round(100 * done / run.totalDur), survey: null,
    skips: run.skips || 0, swaps: run.swaps || 0,
  });
  if (r.kind !== 'tight') state.pending = null; // a tight-spot routine doesn't use up the workout's cooldown
  save();
  run = null;
  if (completed) {
    beep(660, 150); setTimeout(() => beep(990, 220), 160);
    speak('Routine complete. Nice work.');
    const s = streak();
    $('done-sub').textContent = `${r.stretches.length} stretches ${r.kind === 'tight' ? 'for your tight spots' : `after your ${routineNoun(r)}`}. ${s > 1 ? `That’s a ${s}-day streak.` : 'Streak started.'}`;
    prepareShareCard(r, s);
    $('survey').hidden = false;
    $('btn-done').textContent = 'Back to today';
    $('survey-thanks').hidden = true;
    document.querySelectorAll('#survey [data-answer]').forEach((b) => b.removeAttribute('aria-pressed'));
    show('done');
  } else {
    show('today');
  }
}

/* ---------- Survey ---------- */

document.querySelectorAll('#survey [data-answer]').forEach((b) => b.addEventListener('click', () => {
  const last = state.history[state.history.length - 1];
  if (last) { last.survey = b.dataset.answer; save(); }
  document.querySelectorAll('#survey [data-answer]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  $('survey-thanks').hidden = false;
}));
$('btn-done').addEventListener('click', () => {
  if (state.settings.onboarded) return show('today');
  show('welcome'); welcomeStep(2);
});

/* ---------- Library ---------- */

const AREAS = {
  all: { label: 'All', muscles: null },
  legs: { label: 'Legs', muscles: ['quads', 'hamstrings', 'calves', 'adductors'] },
  hips: { label: 'Hips & glutes', muscles: ['hipFlexors', 'glutes'] },
  back: { label: 'Back & core', muscles: ['lowerBack', 'lats', 'upperBack', 'obliques', 'abs'] },
  upper: { label: 'Arms, chest & neck', muscles: ['shoulders', 'chest', 'triceps', 'biceps', 'forearms', 'neck'] },
};
let libArea = 'all';
let libBuilt = false;

function renderLibrary() {
  const filter = $('lib-filter');
  filter.innerHTML = '';
  for (const [key, a] of Object.entries(AREAS)) {
    const b = document.createElement('button');
    b.className = 'chip';
    b.textContent = a.label;
    b.setAttribute('aria-pressed', String(key === libArea));
    b.addEventListener('click', () => { libArea = key; renderLibrary(); });
    filter.append(b);
  }
  const list = $('lib-list');
  list.innerHTML = '';
  const area = AREAS[libArea];
  STRETCHES.filter((s) => !area.muscles || s.muscles.some((m) => area.muscles.includes(m))).forEach((s) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.append(thumb(s));
    const info = document.createElement('div');
    info.innerHTML = '<div class="r-name"></div><div class="r-meta muted small"></div>';
    info.querySelector('.r-name').textContent = s.name;
    info.querySelector('.r-meta').textContent = s.muscles.map((m) => MUSCLES[m]).join(' · ');
    b.append(info);
    b.addEventListener('click', () => openDetail(s));
    li.append(b);
    list.append(li);
  });
  libBuilt = true;
}

let detailFig = null;
let detailStretch = null;
function openDetail(s) {
  detailStretch = s;
  $('detail-title').textContent = s.name;
  if (!detailFig) detailFig = new StretchFigure($('detail-figure'));
  detailFig.set(s);
  detailFig.setMode('demo');
  detailFig.play();
  renderMuscleMap($('detail-map'), s.muscles);
  $('detail-tags').innerHTML = s.muscles.map((m) => `<span class="tag">${MUSCLES[m]}</span>`).join('');
  const ol = $('detail-steps');
  ol.innerHTML = '';
  s.steps.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ol.append(li); });
  show('detail');
}
$('btn-detail-back').addEventListener('click', () => show('library'));
$('btn-detail-speak').addEventListener('click', () => {
  if (detailStretch) speak(`${detailStretch.name}. ${detailStretch.steps.join(' ')}`, { force: true });
});

/* ---------- Progress ---------- */

function dayKey(ts) { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; }

function streak() {
  const days = new Set(state.history.filter((h) => h.completed).map((h) => dayKey(h.date)));
  let n = 0;
  const d = new Date();
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1); // streak survives until today ends
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function renderProgress() {
  renderWeek();
  const all = state.history;
  const h = all.filter((x) => x.kind !== 'tight'); // 'stretched after' only counts post-workout routines
  const done = h.filter((x) => x.completed).length;
  const skipped = h.filter((x) => x.skipped).length;
  const ended = h.length - done - skipped;
  const rate = h.length ? Math.round(100 * done / h.length) : null;
  const rated = h.filter((x) => x.survey);
  const helpful = rated.length ? Math.round(100 * rated.filter((x) => x.survey === 'yes').length / rated.length) : null;
  const stat = (num, label, goal, met) => `<div class="stat"><div class="stat-num">${num}</div><div class="stat-label">${label}</div>${goal ? `<div class="stat-goal ${met ? 'met' : ''}">${goal}</div>` : ''}</div>`;
  const parts = [skipped && `${skipped} skipped`, ended && `${ended} ended early`].filter(Boolean).join(' · ');
  $('stats').innerHTML =
    stat(streak(), 'Day streak', `Best: ${bestStreak()} days`) +
    stat(all.filter((x) => x.completed).length, 'Routines finished') +
    stat(rate === null ? '–' : rate + '%', 'Workouts stretched after', parts || (h.length ? 'None skipped' : ''), false) +
    stat(helpful === null ? '–' : helpful + '%', 'Found the demos helpful', `Goal: 75%${rated.length ? ` · ${rated.length} answers` : ''}`, helpful !== null && helpful >= 75);

  const ul = $('history');
  ul.innerHTML = '';
  if (!all.length) {
    ul.innerHTML = '<li class="empty">No routines yet. Finish a workout to get your first one.</li>';
  }
  all.slice(-10).reverse().forEach((x) => {
    const li = document.createElement('li');
    const d = new Date(x.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    li.innerHTML = `<span></span><span class="h-status ${x.completed ? 'done' : 'skip'}">${x.completed ? 'Finished' : x.skipped ? 'Skipped' : `Ended at ${x.pct}%`}</span>`;
    li.firstChild.textContent = `${d} · ${x.label || WORKOUTS[x.workout].label} · ${x.minutes} min`;
    ul.append(li);
  });

  $('set-voice').checked = state.settings.voice;
}

function bestStreak() {
  const days = [...new Set(state.history.filter((h) => h.completed).map((h) => { const d = new Date(h.date); d.setHours(0, 0, 0, 0); return d.getTime(); }))].sort((a, b) => a - b);
  let best = 0, cur = 0, prev = null;
  for (const t of days) {
    cur = prev !== null && Math.round((t - prev) / 86400000) === 1 ? cur + 1 : 1;
    best = Math.max(best, cur);
    prev = t;
  }
  return best;
}

$('set-voice').addEventListener('change', (e) => setVoice(e.target.checked));
$('btn-reset').addEventListener('click', async () => {
  const ok = await confirmDialog('Reset all data?', 'This clears your history, survey answers and settings on this device.', 'Reset');
  if (!ok) return;
  state = defaultState();
  save();
  renderProgress();
});

/* ---------- Where are you tight? ---------- */

let tightPicks = [];
function toggleTight(m) {
  tightPicks = tightPicks.includes(m) ? tightPicks.filter((x) => x !== m) : [...tightPicks, m];
  renderTight();
}
// Neighbouring muscles get a little weight, so a routine can fill the chosen time
// with related stretches once the tight spots themselves are covered.
const NEIGHBOURS = {
  quads: ['hipFlexors', 'adductors'], hamstrings: ['calves', 'glutes', 'lowerBack'], calves: ['hamstrings'],
  adductors: ['hipFlexors', 'hamstrings'], glutes: ['hamstrings', 'lowerBack', 'hipFlexors'], hipFlexors: ['quads', 'glutes'],
  lowerBack: ['glutes', 'hamstrings', 'obliques'], upperBack: ['shoulders', 'lats', 'neck'], lats: ['upperBack', 'triceps', 'obliques'],
  abs: ['obliques', 'hipFlexors'], obliques: ['abs', 'lowerBack', 'lats'], neck: ['upperBack', 'shoulders'],
  shoulders: ['chest', 'upperBack', 'triceps'], chest: ['shoulders', 'biceps'], biceps: ['forearms', 'chest'],
  triceps: ['shoulders', 'lats'], forearms: ['biceps'],
};
function tightRoutine() {
  const load = {};
  tightPicks.forEach((m) => (NEIGHBOURS[m] || []).forEach((n) => { load[n] = 1; }));
  tightPicks.forEach((m) => { load[m] = 3; });
  // Every stretch for a tapped muscle goes in first: most tapped muscles covered, then shortest.
  const direct = STRETCHES
    .filter((x) => x.muscles.some((m) => tightPicks.includes(m)))
    .sort((a, b) => b.muscles.filter((m) => tightPicks.includes(m)).length - a.muscles.filter((m) => tightPicks.includes(m)).length
      || stretchCost(a, 30) - stretchCost(b, 30));
  const r = buildRoutine(null, state.settings.minutes, load, direct);
  return Object.assign(r, {
    kind: 'tight', load, noun: 'tight spots', label: 'Tight spots', back: 'tight',
    workout: (state.pending && state.pending.workout) || 'hiit', // only used as a fallback; noun/load come from the picks
  });
}
function renderTight() {
  renderMuscleMap($('tight-map'), tightPicks, { onToggle: toggleTight });
  $('tight-map').querySelector('svg').setAttribute('aria-hidden', 'true');
  const list = $('tight-list');
  list.innerHTML = '';
  for (const [m, name] of Object.entries(MUSCLES)) {
    const b = document.createElement('button');
    b.className = 'chip text-chip';
    b.textContent = name;
    b.setAttribute('aria-pressed', String(tightPicks.includes(m)));
    b.addEventListener('click', () => toggleTight(m));
    list.append(b);
  }
  $('tight-picked').textContent = tightPicks.length
    ? `Tight: ${listText(tightPicks.map((m) => MUSCLES[m].toLowerCase()))}`
    : 'Nothing picked yet';
  document.querySelectorAll('#tight-time button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.min) === state.settings.minutes)));
  const go = $('btn-tight-go');
  if (!tightPicks.length) { go.disabled = true; go.textContent = 'Tap where you’re tight'; return; }
  const r = tightRoutine();
  go.disabled = !r.stretches.length;
  go.textContent = `Build my routine · ${r.stretches.length} stretch${r.stretches.length === 1 ? '' : 'es'}, ${Math.max(1, Math.round(r.total / 60))} min`;
}
$('tight-time').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  state.settings.minutes = Number(b.dataset.min); save(); renderTight();
});
$('btn-tight-back').addEventListener('click', () => show(state.settings.onboarded ? 'today' : 'welcome'));
$('btn-tight-clear').addEventListener('click', () => { tightPicks = []; renderTight(); });
$('btn-tight-go').addEventListener('click', () => {
  routine = tightRoutine();
  renderRoutine();
  show('routine');
});
document.querySelectorAll('[data-open-tight]').forEach((b) => b.addEventListener('click', () => show('tight')));
/* Tapping a muscle on a mini map (Today, end of setup) opens the tight screen with that spot picked. */
function openTightWith(m) {
  tightPicks = [m];
  show('tight');
}
function renderMiniTightMap(container, onPick) {
  renderMuscleMap(container, [], { onToggle: onPick });
  container.querySelector('svg').setAttribute('aria-hidden', 'true');
}

/* ---------- Welcome (first visit) ---------- */

const WL_STEPS = 4;
let wlDemo = null;
function welcomeStep(n) {
  for (let i = 1; i <= WL_STEPS; i++) $('wl-' + i).hidden = i !== n;
  $('screen-welcome').classList.toggle('hero', n === 1);
  if (n === 1) startWelcomeDemo(); else stopWelcomeDemo();
  if (n === 2) renderWelcomeGrid();
  if (n === 3) renderWelcomeTime();
  if (n === 4) renderWelcomeReady();
  $('screen-welcome').dataset.step = n;
  window.scrollTo(0, 0);
}
/* Step 1: a small live preview of the player, using the real stretch figure. */
const WL_DEMO = ['quad', 'lunge', 'chest'];
function startWelcomeDemo() {
  if (!wlDemo) wlDemo = { fig: new StretchFigure($('wl-demo-fig')), i: 0, timer: null };
  const showDemo = () => {
    const st = STRETCHES.find((x) => x.id === WL_DEMO[wlDemo.i % WL_DEMO.length]);
    wlDemo.fig.set(st);
    wlDemo.fig.play();
    $('wl-demo-name').textContent = st.name;
    wlDemo.sec = 30;
  };
  showDemo();
  clearInterval(wlDemo.timer);
  wlDemo.timer = setInterval(() => {
    wlDemo.sec -= 1;
    if (wlDemo.sec <= 22) { wlDemo.i += 1; showDemo(); }
    $('wl-demo-sec').textContent = wlDemo.sec;
  }, 1000);
}
function stopWelcomeDemo() {
  if (!wlDemo) return;
  clearInterval(wlDemo.timer);
  wlDemo.fig.stop && wlDemo.fig.stop();
}
function renderWelcomeGrid() {
  const grid = $('wl-grid');
  grid.innerHTML = '';
  const picks = state.settings.activities || [];
  for (const [key, w] of Object.entries(WORKOUTS)) {
    const b = document.createElement('button');
    b.className = 'wl-opt';
    b.setAttribute('aria-pressed', String(picks.includes(key)));
    b.innerHTML = `${workoutIcon(key)}<span></span>`;
    b.lastChild.textContent = w.label;
    b.addEventListener('click', () => {
      const cur = state.settings.activities || [];
      state.settings.activities = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key];
      b.setAttribute('aria-pressed', String(state.settings.activities.includes(key)));
      updateWelcomeNext();
    });
    grid.append(b);
  }
  updateWelcomeNext();
}
function updateWelcomeNext() {
  const n = (state.settings.activities || []).length;
  $('wl-next').disabled = !n;
  $('wl-next').textContent = n ? 'Continue' : 'Pick at least one';
}
function renderWelcomeTime() {
  document.querySelectorAll('#wl-time button').forEach((b) => {
    b.setAttribute('aria-checked', String(Number(b.dataset.min) === state.settings.minutes));
  });
  $('wl-voice').checked = state.settings.voice;
}
function renderWelcomeReady() {
  const acts = state.settings.activities.map((k) => WORKOUTS[k].label);
  const list = acts.length > 3 ? `${acts.slice(0, 3).join(', ')} +${acts.length - 3} more` : acts.join(', ');
  $('wl-summary').textContent = `${list} · ${state.settings.minutes} min · voice ${state.settings.voice ? 'on' : 'off'}`;
  const box = $('wl-finished');
  box.innerHTML = '';
  for (const key of state.settings.activities) {
    const b = document.createElement('button');
    b.className = 'wl-opt';
    b.innerHTML = `${workoutIcon(key)}<span></span>`;
    b.lastChild.textContent = WORKOUTS[key].label;
    b.addEventListener('click', () => finishWelcome(key));
    box.append(b);
  }
  renderMiniTightMap($('wl-tight-map'), (m) => { finishWelcome(null, true); openTightWith(m); });
}
function finishWelcome(workoutKey, stay) {
  state.settings.onboarded = true;
  save();
  stopWelcomeDemo();
  if (stay) return;
  if (!workoutKey) return show('today');
  // In the real app this comes from Health/Strava. Here the user tells us what they just did.
  onWorkoutDetected({ workout: workoutKey, duration: 35 + Math.round(Math.random() * 20), endedAt: Date.now() - 2 * 60000 });
}
/* The 2-minute taster: one stretch each for chest & shoulders, legs and back, no setup needed. */
const QUICK_TRY = ['chest', 'downdog', 'child'];
function startQuickTry() {
  stopWelcomeDemo();
  const stretches = QUICK_TRY.map((id) => STRETCHES.find((x) => x.id === id));
  routine = { workout: 'hiit', minutes: 2, hold: 30, stretches, quick: true };
  routine.total = routineTotal(routine);
  routine.targets = [...new Set(stretches.flatMap((x) => x.muscles))];
  startPlayer(routine);
}
$('wl-start').addEventListener('click', () => welcomeStep(2));
$('wl-try').addEventListener('click', startQuickTry);
document.querySelectorAll('[data-wl-back]').forEach((b) => b.addEventListener('click', () => welcomeStep(Number($('screen-welcome').dataset.step) - 1)));
$('wl-next').addEventListener('click', () => welcomeStep(3));
$('wl-time').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  state.settings.minutes = Number(b.dataset.min);
  save();
  renderWelcomeTime();
});
$('wl-voice').addEventListener('change', (e) => { state.settings.voice = e.target.checked; save(); renderVoiceChip(); });
$('wl-next2').addEventListener('click', () => welcomeStep(4));
$('wl-later').addEventListener('click', () => finishWelcome(null));

/* ---------- Demo start: first-time vs returning ---------- */

/* A believable returning user: picked workouts, 4-day streak, one skip earlier in the week. */
function demoReturningState() {
  const s = defaultState();
  s.settings = { ...s.settings, onboarded: true, minutes: 10, voice: false, activities: ['run', 'cycle', 'strength'] };
  const day = 86400000;
  const at = (daysAgo) => Date.now() - daysAgo * day - 2 * 3600000;
  const done = (daysAgo, workout, stretches) => ({ date: at(daysAgo), workout, minutes: 10, stretches, completed: true, pct: 100 });
  s.history = [
    { date: at(6), workout: 'run', minutes: 10, stretches: 0, completed: false, skipped: true, pct: 0 },
    done(4, 'run', 8), done(3, 'strength', 7), done(2, 'cycle', 8), done(1, 'run', 8),
  ];
  return s;
}
$('st-new').addEventListener('click', () => {
  state = defaultState();
  save();
  show('welcome');
  welcomeStep(1);
});
$('st-return').addEventListener('click', () => {
  state = demoReturningState();
  save();
  onWorkoutDetected({ workout: 'run', duration: 42, endedAt: Date.now() - 3 * 60000 });
});
$('btn-demo-start').addEventListener('click', () => show('start'));

/* ---------- Boot ---------- */

expireStalePending();
show('start'); // demo build: always open on the first-time / returning chooser
if (state.pending && (firstRun || Date.now() - state.pending.endedAt < 15 * 60000)) {
  setTimeout(() => state.pending && notify(`${WORKOUTS[state.pending.workout].label} finished`, `Your ${state.settings.minutes}-min cooldown is ready.`), 600);
}
save();
