/* Shareable finish card: a 1080×1920 story image of the routine you just finished.
   Built as a self-contained SVG (inline colours, no CSS), shown as a preview on the done screen,
   and turned into a PNG for the share sheet (or a download where sharing files isn't supported). */

const SHARE_W = 1080, SHARE_H = 1920;
const SHARE_SITE = /localhost|127\.0\.0\.1/.test(location.host) ? 'wonderful-gumption-7acf6c.netlify.app' : location.host;
let shareInfo = null;

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* The body map, re-coloured with inline fills so it renders outside the page's stylesheet. */
function shareMuscleMap(targets) {
  const box = document.createElement('div');
  renderMuscleMap(box, targets);
  const svg = box.querySelector('svg');
  svg.querySelectorAll('.body-outline > *').forEach((n) => n.setAttribute('fill', '#ece6dc'));
  svg.querySelectorAll('.mz').forEach((n) => {
    const on = n.classList.contains('on');
    n.setAttribute('fill', on ? '#e07a5f' : '#ddd5ca');
    n.setAttribute('stroke', on ? '#b85a42' : '#d3cabd');
    n.setAttribute('stroke-width', '.6');
  });
  svg.querySelectorAll('text').forEach((n) => n.remove());
  return svg.innerHTML;
}

// Rough text width for the card's sans-serif at a given size (no layout engine inside an image).
const textW = (t, size, bold) => t.length * size * (bold ? 0.58 : 0.5);
const fitSize = (t, max, width, bold) => Math.floor(Math.min(max, width / (t.length * (bold ? 0.58 : 0.5))));

function shareCardSVG(info) {
  const { headline1, headline2, workout, muscles, stretches, minutes, streakDays } = info;
  const big = Math.min(fitSize(headline1, 110, 888, true), fitSize(headline2, 110, 888, true));
  const tile = workout
    ? pictoTile(workout, 0).replace('<svg ', '<svg x="88" y="330" width="190" height="190" ')
    : `<g transform="translate(88 330)"><rect width="190" height="190" rx="24" fill="#e07a5f"/>
        <g transform="translate(35 30) scale(5)" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="4.5" r="2" fill="#111"/><path d="M12 7.5v7M8 10l4-1.5 4 1.5M12 14.5l-3 6M12 14.5l3 6"/><circle cx="17.5" cy="12.5" r="3" fill="#fff" stroke="none"/></g></g>`;
  const names = muscles.map((m) => MUSCLES[m].toLowerCase());
  const muscleLine = `Stretched: ${names.length > 4 ? `${names.slice(0, 4).join(', ')} and more` : listText(names)}`;
  const mSize = fitSize(muscleLine, 40, 840, false);
  const streakTxt = streakDays > 1 ? `${streakDays}-day streak` : 'Streak started';
  // Pills sized to their text and centred as a row.
  const pills = [[`${stretches} stretches`, '#ffffff', '#10304d'], [`${minutes} min`, '#ffffff', '#10304d'], [streakTxt, '#e07a5f', '#ffffff']];
  let pSize = 44, gap = 22, widths;
  do { widths = pills.map(([t]) => textW(t, pSize, true) + 64); pSize -= 2; } while (widths.reduce((n, w) => n + w, 0) + gap * 2 > 900 && pSize > 28);
  pSize += 2;
  let x = (SHARE_W - (widths.reduce((n, w) => n + w, 0) + gap * 2)) / 2;
  const pillSvg = pills.map(([t, bg, fg], i) => {
    const w = widths[i];
    const out = `<rect x="${x}" y="1610" width="${w}" height="112" rx="56" fill="${bg}"/><text x="${x + w / 2}" y="${1610 + 56 + pSize * 0.36}" font-size="${pSize}" font-weight="700" fill="${fg}" text-anchor="middle">${esc(t)}</text>`;
    x += w + gap;
    return out;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${SHARE_W}" height="${SHARE_H}" viewBox="0 0 ${SHARE_W} ${SHARE_H}" font-family="'Inter Tight','Helvetica Neue',Helvetica,Arial,sans-serif">
  <rect width="${SHARE_W}" height="${SHARE_H}" fill="#96c5f7"/>
  <circle cx="980" cy="120" r="260" fill="#ffffff" opacity=".18"/>
  <circle cx="60" cy="1820" r="220" fill="#2d6e60" opacity=".1"/>
  <g transform="translate(88 110)">
    <rect width="120" height="120" rx="30" fill="#fbf8f3"/>
    <g transform="translate(6 6) scale(.105)" fill="none" stroke-linecap="round">
      <g transform="translate(-75.5 -21.8)">
        <circle cx="560" cy="590" r="170" stroke="#2D6E60" stroke-width="92"/>
        <path d="M730 250 L730 760" stroke="#2D6E60" stroke-width="92"/>
        <path d="M680.2 469.8 A170 170 0 1 0 680.2 710.2" stroke="#E07A5F" stroke-width="92"/>
      </g>
    </g>
    <text x="150" y="80" font-size="56" font-weight="700" fill="#10304d">Cooldown</text>
  </g>
  ${tile}
  <text x="88" y="${560 + big * 0.9}" font-size="${big}" font-weight="700" fill="#10304d">${esc(headline1)}</text>
  <text x="88" y="${560 + big * 2}" font-size="${big}" font-weight="700" fill="#10304d">${esc(headline2)}</text>
  <rect x="72" y="${600 + big * 2.2}" width="936" height="${1560 - (600 + big * 2.2)}" rx="48" fill="#fbf8f3"/>
  <svg x="240" y="${630 + big * 2.2}" width="600" height="${1440 - (630 + big * 2.2)}" viewBox="0 0 200 232">${shareMuscleMap(muscles)}</svg>
  <text x="540" y="1510" font-size="${mSize}" fill="#5e6b66" text-anchor="middle">${esc(muscleLine)}</text>
  ${pillSvg}
  <text x="540" y="1800" font-size="36" font-weight="700" fill="#10304d" text-anchor="middle">Stretch smarter after every workout</text>
  <text x="540" y="1852" font-size="32" fill="#10304d" opacity=".75" text-anchor="middle">${esc(SHARE_SITE)}</text>
</svg>`;
}

/* Called from finishRoutine when a real routine is completed. */
function prepareShareCard(r, streakDays) {
  const tight = r.kind === 'tight';
  const noun = routineNoun(r);
  shareInfo = {
    headline1: tight ? 'Loosened up' : 'Cooled down',
    headline2: tight ? 'my tight spots.' : `after my ${noun}.`,
    workout: tight ? null : r.workout,
    muscles: tight ? Object.keys(r.load).filter((m) => r.load[m] >= 3) : r.targets,
    stretches: r.stretches.length,
    minutes: Math.max(1, Math.round(r.total / 60)),
    streakDays,
    label: tight ? 'tight spots' : noun,
  };
  $('share-preview').innerHTML = shareCardSVG(shareInfo);
  $('share-block').hidden = false;
  $('share-status').textContent = '';
}

function shareCardPNG() {
  return new Promise((resolve, reject) => {
    const svg = shareCardSVG(shareInfo);
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = SHARE_W; c.height = SHARE_H;
      c.getContext('2d').drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      c.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), 'image/png');
    };
    img.onerror = reject;
    img.src = url;
  });
}

$('btn-share').addEventListener('click', async () => {
  if (!shareInfo) return;
  const btn = $('btn-share');
  btn.disabled = true;
  try {
    const blob = await shareCardPNG();
    const file = new File([blob], 'my-cooldown.png', { type: 'image/png' });
    const text = `Cooled down after my ${shareInfo.label} with Cooldown. https://${SHARE_SITE}`;
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'My cooldown', text });
      $('share-status').textContent = 'Shared. Nice.';
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'my-cooldown.png';
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      $('share-status').textContent = 'Image saved. Post it to your story.';
    }
  } catch (e) {
    if (e && e.name !== 'AbortError') $('share-status').textContent = 'Couldn’t create the image. Try again.';
  } finally {
    btn.disabled = false;
  }
});
