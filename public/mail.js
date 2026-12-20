/* Shared email inbox – Gmail-style screens (loaded after app.js) */
Object.assign(ICONS, {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8"/><path d="M10 12h4"/>',
  mailopen: '<path d="M3 10l9-6 9 6v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 10l9 6 9-6"/>',
  label: '<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-8 8z"/><circle cx="8" cy="8" r="1.2"/>',
  reply: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 6 6v3"/>',
  replyall: '<path d="M7 14L2 9l5-5"/><path d="M12 14L7 9l5-5"/><path d="M7 9h8a6 6 0 0 1 6 6v3"/>',
  fwd: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0-6 6v3"/>',
  clip: '<path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l8.6-8.6a3.7 3.7 0 0 1 5.2 5.2l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6L15 6.5"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 5v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3M20 19v-4h-4"/>',
  chevU: '<path d="M6 15l6-6 6 6"/>', chevL: '<path d="M15 18l-6-6 6-6"/>', chevR: '<path d="M9 18l6-6-6-6"/>', chevD: '<path d="M6 9l6 6 6-6"/>',
  more: '<circle cx="12" cy="5" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="12" cy="19" r="1.4"/>',
  min: '<path d="M5 19h14"/>', max: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
  bold: '<path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z"/>', italic: '<path d="M19 4h-9M14 20H5M15 4L9 20"/>', under: '<path d="M7 4v7a5 5 0 0 0 10 0V4M5 21h14"/>', strike: '<path d="M5 12h14M16 6.5A4 4 0 0 0 12 5c-2.5 0-4 1.2-4 3 0 4 8 2.5 8 7 0 1.8-1.6 3-4 3a5 5 0 0 1-4.5-2"/>',
  ul: '<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4.5" cy="6" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="18" r="1"/>', ol: '<path d="M10 6h11M10 12h11M10 18h11M4 4v4M3.5 8h2M3.5 14.5c.5-1 2-1 2 .2S3.5 16 3.5 17.5h2"/>',
  quote: '<path d="M4 17v-5a5 5 0 0 1 5-5M13 17v-5a5 5 0 0 1 5-5"/><path d="M4 17h4v-4M13 17h4v-4"/>', link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  eraser: '<path d="M20 20H9L4 15a2 2 0 0 1 0-2.8l8-8a2 2 0 0 1 2.8 0l5 5a2 2 0 0 1 0 2.8L12 20"/><path d="M7 11l6 6"/>',
  alignL: '<path d="M4 6h16M4 10h10M4 14h16M4 18h10"/>', alignC: '<path d="M4 6h16M7 10h10M4 14h16M7 18h10"/>', alignR: '<path d="M4 6h16M10 10h10M4 14h16M10 18h10"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 0 0 0 12h3"/>',
  pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>', sentI: '<path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>', tray: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.7-.9 1.5-1.8-.3-1.2.4-2.2 1.6-2.2H17a4 4 0 0 0 4-4c0-5-4-10-9-10z"/><circle cx="7.5" cy="11" r="1.1"/><circle cx="10" cy="7" r="1.1"/><circle cx="15" cy="7.5" r="1.1"/>',
  bin: '<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v6M14 11v6"/>', spamI: '<path d="M8 3h8l5 5v8l-5 5H8l-5-5V8z"/><path d="M12 8v5M12 16.5v.01"/>', imp: '<path d="M4 5h11l5 7-5 7H4z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', draft: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/>', restore: '<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>', tag2: '<path d="M3 12V5a2 2 0 0 1 2-2h7l9 9-8 8z"/>',
  kbd: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>', all: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 9h18"/>', filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>', print: '<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6a1 1 0 0 1-1 1h-2"/><rect x="6" y="14" width="12" height="7"/>',
});
// ---------- theme & background ----------
const ACCENTS = { teal: ['#0f766e', '#14b8a6'], blue: ['#1a73e8', '#4285f4'], indigo: ['#4f46e5', '#818cf8'], purple: ['#7c3aed', '#a78bfa'], rose: ['#e11d48', '#fb7185'], orange: ['#ea580c', '#fb923c'], green: ['#16803c', '#4ade80'], slate: ['#475569', '#94a3b8'] };
const BGS = { none: ['None', ''], sunrise: ['Sunrise', 'linear-gradient(135deg,#f6d365,#fda085)', 0], ocean: ['Ocean', 'linear-gradient(135deg,#2193b0,#6dd5ed)', 1], forest: ['Forest', 'linear-gradient(135deg,#134e5e,#71b280)', 1], dusk: ['Dusk', 'linear-gradient(135deg,#355c7d,#6c5b7b,#c06c84)', 1], night: ['Night', 'linear-gradient(135deg,#0f2027,#203a43,#2c5364)', 1], lavender: ['Lavender', 'linear-gradient(135deg,#e0c3fc,#8ec5fc)', 0], mint: ['Mint', 'linear-gradient(135deg,#d4fc79,#96e6a1)', 0], peach: ['Peach', 'linear-gradient(135deg,#ffecd2,#fcb69f)', 0] };
// ---------- wallpapers: picture themes like Gmail's, drawn here as scalable pictures (nothing to download or host) ----------
const wRand = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const wSvg = (inner, defs = '') => "url('data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${inner}</svg>`).replace(/'/g, '%27') + "') center/cover";   // single quotes: the value is also used inside style="..." attributes
const wGrad = (id, stops, x2 = 0, y2 = 1) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const wGlow = (id, c) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;
const wBlur = (id, n) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const wPeaks = (seed, y, amp, fill, n = 11) => { const r = wRand(seed); let d = 'M0 900 L0 ' + y; for (let i = 1; i <= n; i++) d += ` L${Math.round(i * 1600 / n - 70 + r() * 140)} ${Math.round(y - r() * amp)} L${Math.round((i + .5) * 1600 / n)} ${Math.round(y + r() * amp * .4)}`; return `<path d="${d} L1700 900 Z" fill="${fill}"/>`; };
const wHills = (seed, y, amp, fill, n = 8) => { const r = wRand(seed), st = 1600 / n, p = Array.from({ length: n + 1 }, (_, i) => [i * st, y + (r() - .5) * amp * 2]); let d = `M0 900 L0 ${Math.round(p[0][1])}`; for (let i = 1; i <= n; i++) d += ` C${Math.round(p[i - 1][0] + st / 2)} ${Math.round(p[i - 1][1])} ${Math.round(p[i][0] - st / 2)} ${Math.round(p[i][1])} ${Math.round(p[i][0])} ${Math.round(p[i][1])}`; return `<path d="${d} L1600 900 Z" fill="${fill}"/>`; };
const wStars = (seed, n, maxY = 900, big = 1.8) => { const r = wRand(seed); return Array.from({ length: n }, () => `<circle cx="${Math.round(r() * 1600)}" cy="${Math.round(r() * maxY)}" r="${(.4 + r() * big).toFixed(1)}" fill="#fff" opacity="${(.3 + r() * .7).toFixed(2)}"/>`).join(''); };
const wPines = (seed, y, h, fill, n) => { const r = wRand(seed); let d = `M0 ${y + 4}H1600V900H0Z`; for (let i = 0; i < n; i++) { const x = r() * 1660 - 30, hh = h * (.55 + r() * .75), w = hh * .27; d += `M${Math.round(x - w)} ${y + 4}L${Math.round(x)} ${Math.round(y - hh)}L${Math.round(x + w)} ${y + 4}Z`; } return `<path d="${d}" fill="${fill}"/>`; };
const wCity = (seed, fill, hMin, hMax, lit) => { const r = wRand(seed); let x = -20, s = '', wn = ''; while (x < 1600) { const w = 60 + Math.round(r() * 70), h = hMin + Math.round(r() * (hMax - hMin)); s += `<rect x="${x}" y="${900 - h}" width="${w}" height="${h}" fill="${fill}"/>`; if (lit) for (let yy = 900 - h + 18; yy < 880; yy += 26) for (let xx = x + 8; xx < x + w - 10; xx += 16) if (r() < .2) wn += `<rect x="${xx}" y="${yy}" width="7" height="11" fill="#ffd27a" opacity="${(.5 + r() * .5).toFixed(2)}"/>`; x += w + 4 + Math.round(r() * 12); } return s + wn; };
const wWave = (y, amp, len, ph, fill, op) => { let d = `M0 900 L0 ${y}`; for (let x = 0; x <= 1600; x += 40) d += ` L${x} ${Math.round(y + amp * Math.sin(x / len + ph))}`; return `<path d="${d} L1600 900 Z" fill="${fill}" opacity="${op}"/>`; };
const wBokeh = (seed, n, cols, rMin, rMax, op, blur) => { const r = wRand(seed); return `<g filter="url(#${blur})">${Array.from({ length: n }, () => `<circle cx="${Math.round(r() * 1600)}" cy="${Math.round(r() * 900)}" r="${Math.round(rMin + r() * (rMax - rMin))}" fill="${cols[Math.floor(r() * cols.length)]}" opacity="${(op * (.4 + r() * .6)).toFixed(2)}"/>`).join('')}</g>`; };
const WALLS = {
  wmountain: ['Mountains', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/><circle cx="1150" cy="470" r="190" fill="url(#g)"/><circle cx="1150" cy="470" r="62" fill="#fff4d6"/>${wStars(3, 60, 380)}${wPeaks(11, 560, 150, '#7a5c8e')}${wPeaks(23, 640, 170, '#4a3b6b')}${wPeaks(37, 730, 150, '#2a2450')}${wPeaks(51, 820, 110, '#15122e')}`, wGrad('s', [[0, '#1c1b4a'], [.55, '#b5628f'], [1, '#ffb88a']]) + wGlow('g', '#ffd9a0')), 1],
  wbeach: ['Beach sunset', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/><circle cx="800" cy="520" r="210" fill="url(#g)"/><circle cx="800" cy="520" r="78" fill="#fff1c9"/><rect y="520" width="1600" height="380" fill="url(#w)"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${650 + 10 * i - 4 * i * i}" y="${545 + i * 34}" width="${300 - 20 * i + 8 * i * i}" height="${5 + i}" rx="3" fill="#ffe2a8" opacity="${(.7 - i * .08).toFixed(2)}"/>`).join('')}<path d="M0 900 L0 850 Q400 800 800 852 T1600 832 L1600 900 Z" fill="#e6bd86"/><path d="M0 900 L0 880 Q500 850 1000 885 T1600 870 L1600 900 Z" fill="#f4d6a2"/>`, wGrad('s', [[0, '#2b1055'], [.5, '#d4508a'], [1, '#ffb36b']]) + wGrad('w', [[0, '#f1893f'], [.35, '#8a3f7a'], [1, '#2a1950']]) + wGlow('g', '#ffc86b')), 1],
  wdesert: ['Desert dunes', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/><circle cx="1250" cy="300" r="150" fill="url(#g)"/><circle cx="1250" cy="300" r="46" fill="#fff6dc"/>${wHills(7, 560, 40, '#eeb06b', 5)}${wHills(19, 650, 50, '#d98a4f', 4)}${wHills(29, 740, 45, '#bd6a3f', 4)}${wHills(41, 830, 35, '#93482f', 3)}`, wGrad('s', [[0, '#f7c58a'], [1, '#fdeccf']]) + wGlow('g', '#fff3c9')), 0],
  wforest: ['Pine forest', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/><circle cx="1100" cy="260" r="160" fill="url(#g)"/>${wPines(5, 600, 210, '#4f8a79', 60)}<rect y="470" width="1600" height="260" fill="url(#f)"/>${wPines(9, 700, 260, '#2e6458', 46)}<rect y="580" width="1600" height="250" fill="url(#f)"/>${wPines(13, 820, 330, '#17433e', 34)}${wPines(21, 905, 330, '#0b2a28', 22)}`, wGrad('s', [[0, '#134e5e'], [.6, '#6ea58f'], [1, '#d6e8c9']]) + wGlow('g', '#f7f3c8') + wGrad('f', [[0, '#cfe8da" stop-opacity="0'], [1, '#cfe8da" stop-opacity=".55']])), 1],
  wcity: ['City lights', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/><circle cx="1240" cy="190" r="54" fill="#f4f0dc"/><circle cx="1240" cy="190" r="160" fill="url(#g)" opacity=".5"/>${wStars(4, 90, 420)}${wCity(8, '#1a2342', 240, 560, true)}${wCity(15, '#0e1429', 120, 360, true)}<rect y="840" width="1600" height="60" fill="#070a17"/>`, wGrad('s', [[0, '#0b1026'], [.65, '#2b2d63'], [1, '#c8628a']]) + wGlow('g', '#f4f0dc')), 1],
  waurora: ['Aurora', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/>${wStars(6, 200, 600)}<g filter="url(#b)"><path d="M0 330 C300 150 520 420 820 250 S1300 120 1600 300 L1600 470 C1300 330 1100 560 800 430 S300 560 0 470Z" fill="url(#a1)" opacity=".85"/><path d="M0 430 C260 300 560 520 860 380 S1340 280 1600 400 L1600 520 C1350 460 1100 640 830 520 S280 640 0 540Z" fill="url(#a2)" opacity=".6"/></g>${wPeaks(31, 700, 170, '#9db3d9')}${wPeaks(43, 770, 140, '#4a5d8e')}${wPeaks(57, 840, 100, '#1b2447')}`, wGrad('s', [[0, '#050a1f'], [1, '#14284a']]) + wGrad('a1', [[0, '#2dffb2'], [1, '#2a7bff']]) + wGrad('a2', [[0, '#b36bff'], [1, '#2dffb2']]) + wBlur('b', 26)), 1],
  wblossom: ['Blossom', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/>${wBokeh(12, 46, ['#ffffff', '#ffd6e5', '#ffb3cf', '#fff0f5'], 18, 90, .55, 'b')}${wHills(3, 700, 40, '#f4a9c2', 5)}${wHills(8, 780, 36, '#e98aaa', 4)}${wHills(14, 850, 28, '#d56d92', 3)}`, wGrad('s', [[0, '#ffe3ef'], [.6, '#ffc2d8'], [1, '#ffa9c6']]) + wBlur('b', 9)), 0],
  wspace: ['Space', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/>${wBokeh(21, 9, ['#7a3cff', '#ff4fa3', '#2f7bff'], 120, 260, .22, 'b')}${wStars(2, 260, 900, 1.6)}<g transform="translate(1180 560)"><circle r="130" fill="url(#p)"/><ellipse rx="230" ry="46" transform="rotate(-18)" fill="none" stroke="#e8d7ff" stroke-width="9" opacity=".55"/></g>`, `<radialGradient id="s" cx=".35" cy=".3" r="1"><stop offset="0" stop-color="#2b1a5e"/><stop offset=".6" stop-color="#0c0a26"/><stop offset="1" stop-color="#03030c"/></radialGradient>` + `<radialGradient id="p" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#ffc9a1"/><stop offset=".6" stop-color="#c25a9a"/><stop offset="1" stop-color="#3a1a5e"/></radialGradient>` + wBlur('b', 40)), 1],
  wwaves: ['Waves', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/>${wWave(430, 40, 110, 0, '#ffffff', .18)}${wWave(520, 46, 95, 1.7, '#ffffff', .2)}${wWave(610, 50, 130, 3.1, '#bfe9ff', .28)}${wWave(700, 44, 100, 4.4, '#7cc7f4', .45)}${wWave(790, 36, 120, 5.6, '#2a86c9', .8)}`, wGrad('s', [[0, '#1fa2ff'], [.5, '#12d8fa'], [1, '#a6ffcb']])), 0],
  wlake: ['Lake', () => { const m = wPeaks(17, 470, 190, '#5b4a7e', 9) + wPeaks(26, 500, 120, '#33295a', 10); return wSvg(`<rect width="1600" height="900" fill="url(#s)"/><circle cx="520" cy="360" r="170" fill="url(#g)"/><circle cx="520" cy="360" r="46" fill="#fff0d0"/>${m}<rect y="470" width="1600" height="430" fill="url(#l)"/><g transform="translate(0 940) scale(1 -1)" clip-path="url(#c)" opacity=".32">${m}</g>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${200 + i * 210}" y="${520 + i * 55}" width="${260 - i * 14}" height="3" rx="2" fill="#fff" opacity=".18"/>`).join('')}`, wGrad('s', [[0, '#2a2a6e'], [.6, '#c46a8f'], [1, '#ffc79a']]) + wGrad('l', [[0, '#c9779a'], [1, '#1b1840']]) + wGlow('g', '#ffe1ae') + '<clipPath id="c"><rect y="470" width="1600" height="430"/></clipPath>'); }, 1],
  wautumn: ['Autumn', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/><circle cx="360" cy="300" r="170" fill="url(#g)"/><circle cx="360" cy="300" r="52" fill="#fff6dc"/>${wHills(2, 560, 34, '#e6a04a', 5)}${wHills(6, 650, 44, '#d7742f', 5)}${wHills(10, 740, 40, '#b5482a', 4)}${wHills(14, 830, 32, '#7c2e22', 3)}${wBokeh(5, 26, ['#ffcf6b', '#ff9a3c', '#e8572a'], 8, 26, .8, 'b')}`, wGrad('s', [[0, '#f9a76c'], [1, '#fde7c2']]) + wGlow('g', '#fff3c9') + wBlur('b', 2)), 0],
  wbokeh: ['Night lights', () => wSvg(`<rect width="1600" height="900" fill="url(#s)"/>${wBokeh(33, 34, ['#ff4fa3', '#41d6ff', '#ffc45a', '#9a6bff'], 30, 110, .7, 'b')}${wBokeh(44, 40, ['#ffffff', '#ffd9a0', '#9ae7ff'], 6, 20, .8, 'c')}`, wGrad('s', [[0, '#0b1026'], [1, '#2a1b4d']], 1, 1) + wBlur('b', 14) + wBlur('c', 2)), 1],
};
for (const [k, [l, f, d]] of Object.entries(WALLS)) BGS[k] = [l, f(), d];
const WALL_KEYS = Object.keys(WALLS);
const THEME_DEF = { mode: 'auto', accent: 'teal', bg: 'none', bgImg: '', light: false, density: 'comfortable' };
const THEME = { ...THEME_DEF };
// every team member has their own look: kept per user in this browser and on the server, never shown to anyone else
const themeKey = () => 'wd_theme_' + (S.me ? S.me.id : 'x');
let themeSync;
const saveTheme = () => {
  try { localStorage.setItem(themeKey(), JSON.stringify(THEME)); } catch { toast('Could not save — the picture may be too large', true); }
  clearTimeout(themeSync); themeSync = setTimeout(() => { const { _uid, ...t } = THEME; api('/me/theme', { method: 'PUT', body: t }).catch(e => /large/i.test(e.message) && toast(e.message, true)); }, 600);
};
async function loadTheme() {
  const uid = S.me && S.me.id; if (!uid || THEME._uid === uid) return;
  Object.assign(THEME, THEME_DEF); THEME._uid = uid;
  try { Object.assign(THEME, JSON.parse(localStorage.getItem(themeKey()) || '{}')); } catch {}
  try { const t = await api('/me/theme'); if (t && t.theme && Object.keys(t.theme).length) { Object.assign(THEME, THEME_DEF, t.theme); try { localStorage.setItem(themeKey(), JSON.stringify(THEME)); } catch {} } } catch {}
}
function applyTheme() {
  const r = document.documentElement, dark = THEME.mode === 'dark' || (THEME.mode === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  THEME.mode === 'auto' ? r.removeAttribute('data-theme') : r.setAttribute('data-theme', THEME.mode);
  const [a, b] = ACCENTS[THEME.accent] || ACCENTS.teal, br = dark ? `color-mix(in srgb, ${b} 80%, white)` : a;
  r.style.setProperty('--brand', br); r.style.setProperty('--brand-2', b); r.style.setProperty('--brand-soft', `color-mix(in srgb, ${a} ${dark ? 28 : 13}%, var(--surface))`);
  r.style.setProperty('--brand-ink', dark ? '#04110f' : '#fff');
  r.style.setProperty('--side', `color-mix(in srgb, ${a} 26%, #070d0c)`); r.style.setProperty('--side-2', `color-mix(in srgb, ${a} 40%, #070d0c)`);
  r.style.setProperty('--gsel', `color-mix(in srgb, ${a} ${dark ? 38 : 20}%, var(--surface))`);
  const g = $('#gm'); if (g) { g.classList.remove('d-compact', 'd-cozy'); if (THEME.density !== 'comfortable') g.classList.add('d-' + THEME.density); }
  applyBg();
}
// the picture / colour sits behind the WHOLE app (every screen), panels become frosted glass — like Gmail's themes
function applyBg() {
  const r = document.documentElement, b = document.body, p = BGS[THEME.bg], img = THEME.bg === 'custom' && THEME.bgImg, any = !!(img || (p && p[1])), light = !!(img ? THEME.light : p && p[2]);
  const shade = img && THEME.light ? 'linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,.28)),' : '';
  b.style.background = img ? `${shade}url(${img}) center/cover fixed` : p && p[1] ? p[1] + ' fixed' : '';
  r.classList.toggle('themed', any && !!S.me); r.classList.toggle('tl', light);
  const g = $('#gm'); if (g) { g.style.background = ''; g.classList.toggle('themed', any); g.classList.toggle('tl', light); }
}
// a different person signing in on this computer must never inherit the previous person's look
function resetTheme() { Object.assign(THEME, THEME_DEF); delete THEME._uid; document.documentElement.removeAttribute('data-theme'); applyTheme(); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme());
applyTheme();
function openTheme() {
  const draw = bg => {
    bg.querySelector('.modal').innerHTML = `<h3>Appearance</h3>
    <div class="h3" style="font-size:13px">Mode</div><div class="seg" id="tmode">${[['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-v="${k}" class="${THEME.mode === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="h3" style="font-size:13px;margin-top:16px">Accent colour</div><div class="swatches" id="tacc">${Object.entries(ACCENTS).map(([k, [a, b]]) => `<button data-v="${k}" title="${k}" class="${THEME.accent === k ? 'on' : ''}" style="background:linear-gradient(135deg,${a},${b})">${THEME.accent === k ? ic('check') : ''}</button>`).join('')}</div>
    <div class="h3" style="font-size:13px;margin-top:16px">Background <span class="hint" style="font-weight:500">(whole app — only you see it)</span></div><div class="bgs" id="tbg">${Object.entries(BGS).filter(([k]) => !WALL_KEYS.includes(k)).map(([k, [l, g]]) => `<button data-v="${k}" class="${THEME.bg === k ? 'on' : ''}" style="${g ? `background:${g}` : ''}"><span>${l}</span></button>`).join('')}<button data-v="custom" class="${THEME.bg === 'custom' ? 'on' : ''}" style="${THEME.bgImg ? `background:url(${THEME.bgImg}) center/cover` : ''}"><span>${THEME.bgImg ? 'My picture' : '+ Upload'}</span></button></div><input type="file" id="tfile" accept="image/*" hidden>
    <div class="h3" style="font-size:13px;margin-top:16px">Wallpapers <span class="hint" style="font-weight:500">(pictures, like Gmail's themes)</span></div><div class="bgs wall" id="twall">${WALL_KEYS.map(k => `<button data-v="${k}" title="${BGS[k][0]}" class="${THEME.bg === k ? 'on' : ''}" style="background:${BGS[k][1]}"><span>${BGS[k][0]}</span></button>`).join('')}</div>
    ${THEME.bg === 'custom' ? `<label class="hint" style="display:block;margin-top:8px"><input type="checkbox" id="tlt" ${THEME.light ? 'checked' : ''}> Dark picture — use light text and darken it a little</label>` : ''}
    <div class="h3" style="font-size:13px;margin-top:16px">Density</div><div class="seg" id="tden">${[['comfortable', 'Comfortable'], ['cozy', 'Spacious'], ['compact', 'Compact']].map(([k, l]) => `<button data-v="${k}" class="${THEME.density === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="acts" style="margin-top:20px"><button class="btn" id="treset">Reset</button><button class="btn primary" id="cx">Done</button></div>`;
    bg.querySelector('.modal').style.maxWidth = '560px';
    const set = (k, v) => { THEME[k] = v; saveTheme(); applyTheme(); draw(bg); };
    $('#twall', bg).onclick = e => { const b = e.target.closest('button'); b && set('bg', b.dataset.v); };
    $('#cx', bg).onclick = () => bg.remove();
    $('#treset', bg).onclick = () => { Object.assign(THEME, THEME_DEF); saveTheme(); applyTheme(); draw(bg); };
    $('#tmode', bg).onclick = e => { const b = e.target.closest('button'); b && set('mode', b.dataset.v); };
    $('#tacc', bg).onclick = e => { const b = e.target.closest('button'); b && set('accent', b.dataset.v); };
    $('#tden', bg).onclick = e => { const b = e.target.closest('button'); b && set('density', b.dataset.v); };
    $('#tbg', bg).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.v === 'custom' && !THEME.bgImg) return $('#tfile', bg).click(); set('bg', b.dataset.v); };
    if ($('#tlt', bg)) $('#tlt', bg).onchange = e => set('light', e.target.checked);
    $('#tfile', bg).onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(), u = URL.createObjectURL(f); im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); THEME.bgImg = c.toDataURL('image/jpeg', .8); set('bg', 'custom'); }; im.onerror = () => toast('That file is not a picture', true); im.src = u; };
  };
  modal('', (bg) => draw(bg));
}
S.mail = { threads: [], accounts: [], folder: 'inbox', q: '', acc: '', sel: null, mails: [], img: new Set(), chk: new Set(), page: 0, rail: true, more: false, drafts: [], scheduled: [], drawer: false, filter: '', open: new Set(), reply: null, cw: null, cur: '', mcur: '' };
const PAGE = 50;
const fmtSize = n => n > 1073741824 ? (n / 1073741824).toFixed(2) + ' GB' : n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const readFiles = files => Promise.all([...files].map(f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok({ filename: f.name, type: f.type, size: f.size, b64: String(r.result).split(',')[1] }); r.onerror = no; r.readAsDataURL(f); })));
S.mail.arch = { rows: [], loading: false, capped: false, missing: false, days: 365 };
const mthread = id => S.mail.threads.find(t => t.id === id) || S.mail.arch.rows.find(t => t.id === id);
// ---------- Archive: mail older than one year is kept on the NAS; it is searched there and opened read-only ----------
let archT = 0, archSeq = 0;
function archiveLoad(q, now) {
  clearTimeout(archT); const seq = ++archSeq; q = String(q || '').trim(); S.mail.arch.loading = true;
  const show = () => { if (S.view === 'mail' && $('#grail') && !S.mail.sel) gmList(); if (document.querySelector('.gm-sug') && document.activeElement === $('#mq')) { const at = msugAt; msugShow(); if (at >= 0 && at < msugItems.length) { msugAt = at; const rs = document.querySelectorAll('.gm-sug .si'); rs[at] && rs[at].classList.add('on'); } } };
  archT = setTimeout(async () => {
    try { const r = await api('/mailbox/archive?q=' + encodeURIComponent(q)); if (seq !== archSeq) return; Object.assign(S.mail.arch, { rows: r.rows || [], capped: !!r.capped, missing: !!r.missing, days: r.keepDays || 365 }); }
    catch (e) { if (seq === archSeq) toast(e.message, true); }
    if (seq === archSeq) { S.mail.arch.loading = false; show(); }
  }, now ? 0 : 300); show();
}
const mpost = async (id, a, body) => { const r = await api(`/mailbox/${id}/${a}`, { method: 'POST', body }); if (r.warn) toast(r.warn, true); return r; };
const COLORS = ['#d93025', '#1a73e8', '#188038', '#e37400', '#9334e6', '#c5221f', '#0b8043', '#a142f4', '#e8710a', '#12b5cb', '#d01884', '#5f6368'];
const hue = s => COLORS[[...String(s || '?')].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];
const mav = (name, email, cls = '') => `<span class="mav ${cls}" style="background:${hue(email || name)}">${esc(initials(name || email || '?'))}</span>`;
const addrList = l => (l || []).map(a => `<span class="ad" data-em="${esc(a.email)}" data-nm="${esc(a.name || '')}">${esc(a.name ? `${a.name} <${a.email}>` : a.email)}</span>`).join(', ');
function mailCopy(t, msg) {
  const ok = () => toast(msg || 'Copied');
  try { navigator.clipboard.writeText(t).then(ok, () => legacy()); } catch { legacy(); }
  function legacy() { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); ok(); } catch {} a.remove(); }
}
const addrFull = (n, e) => n && n.toLowerCase() !== String(e).toLowerCase() ? `${n} <${e}>` : e;
function addrMenu(ev, name, email) {
  ev.preventDefault(); ev.stopPropagation();
  const a = { getBoundingClientRect: () => ({ left: ev.clientX, bottom: ev.clientY, top: ev.clientY, right: ev.clientX }) };
  gmenu(a, [{ t: 'Copy email address', f: () => mailCopy(email, 'Email address copied') }, ...(name ? [{ t: 'Copy name and address', f: () => mailCopy(addrFull(name, email), 'Copied') }] : [])]);
}
document.addEventListener('contextmenu', e => {
  const ad = e.target.closest && e.target.closest('.ad[data-em]'); if (ad && !(window.getSelection && String(getSelection()).trim())) return addrMenu(e, ad.dataset.nm, ad.dataset.em);
  const em = e.target.closest && e.target.closest('.mt .em'); if (em) { const t = em.textContent.replace(/^<|>$/g, ''); if (t.includes('@')) addrMenu(e, '', t); }
}, true);
const nameOf = a => (a && (a.name || a.email)) || '';
function mDate(ts, long) {
  const d = new Date(ts), n = new Date(), tm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (long) { const diff = Math.max(0, (n - d) / 6e4), rel = diff < 1 ? 'just now' : diff < 60 ? `${Math.round(diff)} minutes ago` : diff < 1440 ? `${Math.round(diff / 60)} hours ago` : `${Math.round(diff / 1440)} days ago`; return `${d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}, ${tm} (${rel})`; }
  if (d.toDateString() === n.toDateString()) return tm; return d.getFullYear() === n.getFullYear() ? d.toLocaleDateString([], { day: 'numeric', month: 'short' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short', year: '2-digit' });
}

// small popup menu
function gmenu(anchor, items) {
  document.querySelectorAll('.gmenu').forEach(x => x.remove());
  const m = document.createElement('div'); m.className = 'gmenu';
  m.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}" ${it.dis ? 'disabled' : ''}>${it.chk !== undefined ? `<span class="ck">${it.chk ? ic('check') : ''}</span>` : ''}${it.dot ? `<i class="dot" style="background:${it.dot}"></i>` : ''}<span>${esc(it.t)}</span></button>`).join('');
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - m.offsetWidth - 8) + 'px'; m.style.top = Math.min(r.bottom + 4, innerHeight - m.offsetHeight - 8) + 'px';
  m.onclick = e => { const b = e.target.closest('button'); if (!b) return; m.remove(); items[+b.dataset.i].f(); };
  setTimeout(() => document.addEventListener('mousedown', function f(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', f); } }), 0);
}

// ---------- folders / search ----------
const allLabels = () => { const s = new Set(S.mail.labels || []); for (const t of S.mail.threads) if (t.labels) for (const l of t.labels) s.add(l); return [...s].sort((a, b) => a.localeCompare(b)); };
const mperm = k => isAdmin() || !!((S.mail.perms || {})[k]);
const canBulk = () => { if (isAdmin()) return true; const f = (S.mail.perms || {}).bulk; return !!(f && (f.ids || []).includes(S.me && S.me.id)); };   // Bulk mail only for the members the admin ticked
const canFwd = () => { if (isAdmin()) return true; const f = (S.mail.perms || {}).forward; return !f || f.all !== false || (f.ids || []).includes(S.me && S.me.id); };
// admin switch "show the original Gmail labels": when it is off, team members use private labels of their own
const privMode = () => !isAdmin() && (S.mail.perms || {}).showGmailLabels === false;
const canMakeLabel = () => isAdmin() || privMode() || mperm('createLabels');
const keepScroll = fn => { const g = $('#gread'), y = g ? g.scrollTop : 0; fn(); const h = $('#gread'); if (h && y) h.scrollTop = y; };
function inFolder(t, f) {
  const me = S.me.id;
  if (t.archived || f === 'archive') return f === 'archive' && !!t.archived;
  if (f === 'trash') return !!t.trashed;
  if (f === 'spam') return !!t.spam && !t.trashed;
  if (t.trashed || t.spam) return false;
  if (f === 'important') return !!t.important;
  if (f === 'inbox') return t.status === 'open' && (t.agentId === me || (t.sharedWith || []).includes(me) || !!t.viaFull || (isAdmin() && !!S.mail.acc && t.accountId === S.mail.acc)); // admin: picking a mailbox shows that whole mailbox
  if (f === 'unassigned') return t.status === 'open' && !t.agentId;
  if (f === 'star') return t.starred;
  if (f === 'sent') return t.sent;
  if (f === 'done') return t.status === 'resolved';
  if (f === 'all') return true;
  if (f.startsWith('label:')) return (t.labels || []).includes(f.slice(6));
  return true;
}
const qparts = str => { const out = []; String(str || '').replace(/(-?)"([^"]+)"|(\S+)/g, (_, n, q, w) => { out.push(q !== undefined ? { neg: !!n, t: q } : w.length > 1 && w[0] === '-' ? { neg: true, t: w.slice(1) } : { neg: false, t: w }); }); return out; };
// ---------- Gmail-style highlight of the words you searched for (list rows, subject, mail body) ----------
function hlTerms(q) {
  q = q === undefined ? (S.mail && S.mail.q) : q; const out = new Set();
  qparts(q).forEach(k => {
    if (k.neg || !k.t) return; let t = k.t.replace(/^"|"$/g, '');
    const m = /^([a-z_]+):(.*)$/i.exec(t);
    if (m) { if (!['from', 'to', 'subject', 'cc', 'bcc', 'filename'].includes(m[1].toLowerCase())) return; t = m[2].replace(/^"|"$/g, ''); if (t.toLowerCase() === 'me') return; }
    else if (t === 'OR' || t === 'AND') return;
    t = t.trim(); if (t.length >= 2) out.add(t);
  });
  return [...out].sort((a, b) => b.length - a.length);
}
const hlRe = ts => ts && ts.length ? new RegExp('(' + ts.map(x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi') : null;
// escaped HTML of txt with every searched word wrapped in <mark class="shl">
function hlh(txt, ts) {
  txt = String(txt == null ? '' : txt); const re = hlRe(ts || hlTerms()); if (!re) return esc(txt);
  return txt.split(re).map((p, i) => i % 2 ? `<mark class="shl">${esc(p)}</mark>` : esc(p)).join('');
}
const INMAP = { inbox: 'inbox', starred: 'star', star: 'star', sent: 'sent', done: 'done', archive: 'done', trash: 'trash', bin: 'trash', spam: 'spam', important: 'important', all: 'all', anywhere: 'all' };
function matchQuery(t, q) {
  if (!q) return true; let rest = q.toLowerCase();
  const op = (re, fn) => { rest = rest.replace(re, (m, v) => { v = v.replace(/^"|"$/g, ''); ok = ok && fn(v); return ''; }); }; let ok = true;
  const days = d => Date.now() - t.updatedAt <= d * 864e5, bytes = v => { const m = /^(\d+(?:\.\d+)?)([kmg]?)b?$/.exec(v); return m ? +m[1] * ({ '': 1, k: 1024, m: 1048576, g: 1073741824 }[m[2]]) : 0; };
  op(/\bfrom:("[^"]+"|\S+)/g, v => (t.who + ' ' + t.whoEmail + ' ' + (t.people || []).map(p => p.name).join(' ')).toLowerCase().includes(v));
  op(/\bto:("[^"]+"|\S+)/g, v => (t.whoEmail + ' ' + t.accountLabel).toLowerCase().includes(v));
  op(/\bsubject:("[^"]+"|\S+)/g, v => t.subject.toLowerCase().includes(v));
  op(/\blabel:("[^"]+"|\S+)/g, v => (t.labels || []).some(l => l.toLowerCase() === v));
  op(/\bis:(unread|read|starred|done)\b/g, v => v === 'unread' ? t.unread > 0 : v === 'read' ? !t.unread : v === 'starred' ? t.starred : t.status === 'resolved');
  op(/\bhas:(attachment|file)\b/g, () => !!t.hasFiles);
  op(/\blarger:(\S+)/g, v => (t.size || 0) > bytes(v)); op(/\bsmaller:(\S+)/g, v => (t.size || 0) < bytes(v));
  op(/\bnewer_than:(\d+)d\b/g, v => days(+v)); op(/\bolder_than:(\d+)d\b/g, v => !days(+v));
  op(/\bin:(\S+)/g, v => v === 'anywhere' || v === 'all' ? true : inFolder(t, INMAP[v] || v));
  const hay = [t.subject, t.who, (t.people || []).map(p => p.name).join(' '), t.whoEmail, t.orgName, t.snippet, (t.labels || []).join(' ')].join(' ').toLowerCase();
  return ok && qparts(rest).every(k => !k.t || hay.includes(k.t) !== k.neg);
}
// Search: first the instant answer from the mail already loaded here (same operators as Gmail), then Gmail itself answers over ALL mail.
// Hits that are not loaded yet are fetched and added automatically, so the list keeps growing until it is complete.
let remoteT = 0, remoteSeq = 0;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function remoteSearch(now) {
  clearTimeout(remoteT); const q = S.mail.q.trim(); S.mail.remote = null; S.mail.searching = false; S.mail.pending = 0; const seq = ++remoteSeq;
  if (!q) return;
  S.mail.searching = true;
  const live = () => seq === remoteSeq && S.mail.q.trim() === q, acc = S.mail.acc ? '&acc=' + encodeURIComponent(S.mail.acc) : '';
  const show = () => { if (S.view === 'mail' && $('#grail') && !S.mail.sel) gmList(); if (document.querySelector('.gm-sug') && document.activeElement === $('#mq')) { const at = msugAt; msugShow(); if (at >= 0 && at < msugItems.length) { msugAt = at; const rs = document.querySelectorAll('.gm-sug .si'); rs[at] && rs[at].classList.add('on'); } } };
  remoteT = setTimeout(async () => {
    try {
      const l = await api('/mailbox/search?mode=local&q=' + encodeURIComponent(q) + acc); if (!live()) return;
      S.mail.remote = { q, ids: new Set(l.ids || []), local: true }; show();
      if (!now) await sleep(250); if (!live()) return;
      for (let n = 0; n < 40; n++) {
        const r = await api('/mailbox/search?q=' + encodeURIComponent(q) + acc); if (!live()) return;
        if (r.local && r.error && !S.mail.gmErr) { S.mail.gmErr = r.error; }
        if (r.ids && r.ids.some(id => !mthread(id))) { const d = await api('/mailbox?all=1'); if (!live()) return; S.mail.threads = d.threads; S.mail.labels = d.labels || S.mail.labels; }
        S.mail.remote = { q, ids: new Set(r.ids || []), local: !!r.local }; S.mail.pending = r.pending || 0; show();
        if (!r.pending || !r.loaded) break;
      }
    } catch { /* the list already shows the instant answer */ }
    if (live()) { S.mail.searching = false; S.mail.pending = 0; show(); }
  }, now ? 0 : 150);
}
const visible = () => S.mail.folder === 'archive' ? S.mail.arch.rows.filter(t => (!S.mail.acc || t.accountId === S.mail.acc)) : S.mail.remote && S.mail.q && S.mail.remote.q === S.mail.q.trim() ? S.mail.threads.filter(t => S.mail.remote.ids.has(t.id) && (!S.mail.acc || t.accountId === S.mail.acc) && (S.mail.filter === 'unread' ? t.unread > 0 : true)).sort((a, b) => b.updatedAt - a.updatedAt) : S.mail.threads.filter(t => (!S.mail.acc || t.accountId === S.mail.acc) && (S.mail.q ? (/\bin:(trash|bin|spam|anywhere)\b/i.test(S.mail.q) || (!t.trashed && !t.spam)) : inFolder(t, S.mail.folder)) && matchQuery(t, S.mail.q) && (S.mail.filter === 'unread' ? t.unread > 0 : true)).sort((a, b) => b.updatedAt - a.updatedAt);
// unread conversations per folder and per label, counted in ONE pass over the mail (like Gmail's sidebar numbers)
function railCounts() {
  const c = { inbox: 0, unassigned: 0, labels: {} }, me = S.me.id;
  for (const t of S.mail.threads) {
    if (!t.unread || t.trashed || t.spam || (S.mail.acc && t.accountId !== S.mail.acc)) continue;
    if (t.status === 'open') { if (t.agentId === me || (t.sharedWith || []).includes(me) || t.viaFull || (isAdmin() && S.mail.acc)) c.inbox++; else if (!t.agentId) c.unassigned++; }
    if (t.labels) for (const l of t.labels) c.labels[l] = (c.labels[l] || 0) + 1;
  }
  return c;
}


// ---------- search box: suggestions + recent searches (like Gmail) ----------
const SUG_OPS = [['from:', 'Sender'], ['to:', 'Recipient'], ['subject:', 'Words in the subject'], ['label:', 'Conversations with a label'], ['has:attachment', 'Has an attachment'], ['filename:', 'Attachment name or type, e.g. pdf'], ['is:unread', 'Unread'], ['is:read', 'Already read'], ['is:starred', 'Starred'], ['is:important', 'Marked important'], ['in:inbox', 'Only the inbox'], ['in:sent', 'Sent mail'], ['in:trash', 'Bin'], ['in:spam', 'Spam'], ['in:anywhere', 'Everywhere, including Bin and Spam'], ['newer_than:', 'e.g. 7d, 2m, 1y'], ['older_than:', 'e.g. 30d, 6m, 1y'], ['after:', 'Date, e.g. 2026/01/31'], ['before:', 'Date, e.g. 2026/12/31'], ['larger:', 'e.g. 5M'], ['smaller:', 'e.g. 500K'], ['cc:', 'Copied to'], ['bcc:', 'Blind-copied to'], ['OR', 'Either word']];
const SUG_VALUES = { in: ['inbox', 'sent', 'starred', 'important', 'done', 'trash', 'spam', 'anywhere'], is: ['unread', 'read', 'starred', 'important', 'done'], has: ['attachment', 'nouserlabels', 'userlabels'] };
const recentKey = () => 'mailRecent:' + (S.me ? S.me.id : '');
const getRecent = () => { try { return JSON.parse(localStorage.getItem(recentKey()) || '[]').slice(0, 10); } catch { return []; } };
function addRecent(q) { q = String(q || '').trim(); if (!q) return; try { localStorage.setItem(recentKey(), JSON.stringify([q, ...getRecent().filter(x => x !== q)].slice(0, 10))); } catch {} }
function delRecent(q) { try { localStorage.setItem(recentKey(), JSON.stringify(getRecent().filter(x => x !== q))); } catch {} }
function contactsFor(frag) { // people from the loaded mail, most frequent first
  const f = frag.toLowerCase(), by = new Map();
  for (const t of S.mail.threads) { const e = (t.whoEmail || '').toLowerCase(); if (!e) continue; const c = by.get(e) || { email: e, name: t.who && t.who.toLowerCase() !== e ? t.who : '', n: 0 }; c.n++; by.set(e, c); }
  return [...by.values()].filter(c => !f || c.email.includes(f) || c.name.toLowerCase().includes(f)).sort((a, b) => b.n - a.n).slice(0, 7);
}
let msugItems = [], msugAt = -1, msugApply = null;
function msugClose() { const b = document.querySelector('.gm-sug'); if (b) b.remove(); msugItems = []; msugAt = -1; }
function msugBuild() {
  const inp = $('#mq'); if (!inp) return []; const v = inp.value, pos = inp.selectionStart ?? v.length, head = v.slice(0, pos), tail = v.slice(pos);
  const m = /(-?)(\S*)$/.exec(head), neg = m[1], tok = m[2], base = head.slice(0, head.length - m[0].length), out = [];
  const put = (label, hint, ins, go, extra = {}) => out.push({ label, hint, value: base + neg + ins + (go ? '' : '') + tail, go, ...extra });
  if (!v.trim()) { for (const r of getRecent()) out.push({ label: r, recent: true, value: r, go: true }); for (const [o, h] of SUG_OPS.slice(0, 5)) out.push({ label: o, hint: h, value: o, go: false }); return out; }
  const kv = /^([a-z_]+):(.*)$/i.exec(tok);
  if (kv) {
    const op = kv[1].toLowerCase(), val = kv[2].replace(/^"/, '').toLowerCase();
    if (['from', 'to', 'cc', 'bcc'].includes(op)) for (const c of contactsFor(val)) put(c.name ? `${c.name}` : c.email, c.name ? c.email : '', `${op}:${c.email}`, true, { person: c.email });
    else if (op === 'label') for (const l of allLabels().filter(l => l.toLowerCase().includes(val)).slice(0, 8)) put(l, '', `label:${/\s/.test(l) ? '"' + l + '"' : l}`, true, { dot: hue(l) });
    else if (SUG_VALUES[op]) for (const x of SUG_VALUES[op].filter(x => x.startsWith(val)).slice(0, 8)) put(`${op}:${x}`, '', `${op}:${x}`, true);
    return out;
  }
  const f = tok.toLowerCase();
  if (f) {
    for (const [o, h] of SUG_OPS) if (o.toLowerCase().startsWith(f) && o.toLowerCase() !== f) put(o, h, o, !o.endsWith(':'));
    for (const c of contactsFor(f).slice(0, 4)) put(c.name || c.email, c.name ? c.email : '', `from:${c.email}`, true, { person: c.email, pre: 'From' });
    for (const r of getRecent().filter(r => r.toLowerCase().startsWith(v.toLowerCase()) && r !== v).slice(0, 3)) out.push({ label: r, recent: true, value: r, go: true });
  }
  // like Gmail: the search itself, then the mails that match it (subject + people + date), then "All search results"
  const hits = (kv ? [] : visible().slice(0, 5)).map(t => ({ thread: t, value: v, go: true }));
  const head2 = v.trim() ? [{ label: v.trim(), recent: true, value: v.trim(), go: true, typed: true }] : [];
  const ops = out.filter(x => !x.typed).slice(0, 4);
  return [...head2, ...hits, ...(hits.length ? [] : ops.filter(x => !x.recent)), ...(v.trim() ? [{ foot: true, label: `All search results for "${v.trim()}"`, value: v.trim(), go: true }] : [])];
}
function msugShow() {
  const inp = $('#mq'); if (!inp || document.activeElement !== inp) return; const box = inp.closest('.gm-search'), old = document.querySelector('.gm-sug'); if (old) old.remove();
  msugItems = msugBuild(); msugAt = -1; if (!msugItems.length) return;
  const el = document.createElement('div'); el.className = 'gm-sug';
  const hl = txt => { const ws = qparts(inp.value).filter(k => !k.neg && k.t && !/^[a-z_]+:/i.test(k.t)).map(k => k.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')); let h = esc(txt || ''); if (ws.length) h = h.replace(new RegExp('(' + ws.join('|') + ')', 'gi'), '<b>$1</b>'); return h; };
  const chips = [['has:attachment', 'Has attachment'], ['newer_than:7d', 'Last 7 days'], ['from:me', 'From me']];
  const rowH = (x, i) => x.thread ? `<div class="si mrow" data-i="${i}"><span class="sic">${ic('mail')}</span><span class="sl2"><span class="s1">${hl(x.thread.subject || '(no subject)')}</span><span class="s2">${esc((x.thread.people || []).map(p => p.name).join(', ') || x.thread.who || '')}</span></span><span class="sd">${esc(fmtTime(x.thread.updatedAt))}</span></div>`
    : x.foot ? `<div class="si foot" data-i="${i}"><span class="sic">${ic('search')}</span><span class="sl">${esc(x.label)}</span><span class="sh">Press ENTER</span></div>`
    : x.typed ? `<div class="si" data-i="${i}"><span class="sic">${ic('clock')}</span><span class="sl">${hl(x.label)}</span></div>`
    : `<div class="si" data-i="${i}">${x.recent ? `<span class="sic">${ic('clock')}</span>` : x.dot ? `<span class="sic"><i class="dot" style="background:${x.dot}"></i></span>` : x.person ? mav(x.label, x.person, 'sm') : `<span class="sic">${ic('search')}</span>`}<span class="sl">${x.pre ? `<em>${x.pre}:</em> ` : ''}${esc(x.label)}</span>${x.hint ? `<span class="sh">${esc(x.hint)}</span>` : ''}${x.recent ? `<button class="ib sm sx" data-x="${i}" title="Remove from recent searches">${ic('x')}</button>` : ''}</div>`;
  const show0 = msugItems.some(x => x.typed || x.thread || x.foot);
  el.innerHTML = (show0 ? `<div class="sfil">${chips.map(([q, l]) => `<button type="button" class="sfb" data-q="${q}">${l}</button>`).join('')}</div>` : '') + msugItems.map(rowH).join('');
  el.onmousedown = e => e.preventDefault(); // keep the focus in the box
  el.onclick = e => { const fb = e.target.closest('.sfb'); if (fb) { const cur = inp.value.trim(); if (!cur.includes(fb.dataset.q)) { inp.value = (cur + ' ' + fb.dataset.q).trim(); msugApply(inp.value, true); addRecent(inp.value); } msugClose(); inp.blur(); return; } const x = e.target.closest('[data-x]'); if (x) { delRecent(msugItems[+x.dataset.x].label); msugShow(); return; } const r = e.target.closest('.si'); if (r) msugPick(msugItems[+r.dataset.i]); };
  const r = box.getBoundingClientRect(); // lives on <body>, above every panel, so nothing can cover it
  el.style.cssText = `left:${r.left}px;top:${r.bottom + 4}px;width:${r.width}px`; document.body.appendChild(el);
}
function msugPick(x) {
  const inp = $('#mq'); if (x.thread) { addRecent(x.value); msugClose(); inp.blur(); openMail(x.thread.id); return; } inp.value = x.value; msugClose();
  if (x.go) { msugApply(x.value, true); addRecent(x.value); inp.blur(); } else { msugApply(x.value); inp.focus(); inp.setSelectionRange(x.value.length, x.value.length); msugShow(); }
}
function searchBoxWire(doSearch) {
  msugApply = doSearch; const inp = $('#mq');
  inp.onfocus = msugShow; inp.onblur = () => setTimeout(msugClose, 120); inp.onclick = msugShow;
  inp.onkeydown = e => {
    const rows = [...document.querySelectorAll('.gm-sug .si')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!rows.length) { msugShow(); return e.preventDefault(); } e.preventDefault(); msugAt = e.key === 'ArrowDown' ? (msugAt + 1 >= rows.length ? -1 : msugAt + 1) : (msugAt - 1 < -1 ? rows.length - 1 : msugAt - 1); rows.forEach((r, i) => r.classList.toggle('on', i === msugAt)); return; }
    if (e.key === 'Enter') { e.preventDefault(); if (msugAt >= 0 && msugItems[msugAt]) return msugPick(msugItems[msugAt]); const v = inp.value.trim(); msugClose(); if (v) { addRecent(v); doSearch(v, true); } return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (rows.length) return msugClose(); if (inp.value) { inp.value = ''; doSearch('', true); } inp.blur(); }
  };
}

// ---------- the mailbox you picked in the top bar stays picked (per person, on this computer) until you change it ----------
const accKey = () => 'mailAcc:' + (S.me ? S.me.id : '');
function accSave() { try { localStorage.setItem(accKey(), S.mail.acc || ''); } catch {} }
function accRestore() {
  if (S.mail.accInit) return; S.mail.accInit = true; // only once per page load: after that, the person's own choice in this session wins
  let v = null; try { v = localStorage.getItem(accKey()); } catch {}
  if (v === null) return; S.mail.acc = v && S.mail.accounts.some(a => a.id === v) ? v : ''; const el = $('#macc'); if (el) el.value = S.mail.acc;
}

// ---------- screen ----------
// The mail page opens at once: the frame is drawn straight away (with the mail already loaded last time, if any) and the
// mailbox, drafts, scheduled list, theme and signature are fetched together in the background, then the list is refreshed.
function viewMail() {
  const first = !S.mail.loaded;
  mailScreen(); if (first) { const m = $('#gmain'); if (m) m.innerHTML = `<div class="empty"><div><div class="big">${ic('mail')}</div><b>Loading your mail…</b></div></div>`; }
  const gotMail = api('/mailbox').then(d => { S.mail.threads = d.threads; S.mail.accounts = d.accounts; S.mail.defAcc = d.defaultAccount || ''; S.mail.labels = d.labels || []; S.mail.perms = d.perms || {}; S.mail.loaded = true; accRestore(); if (S.mail.acc && !S.mail.accounts.some(a => a.id === S.mail.acc)) S.mail.acc = ''; }).catch(e => toast(e.message, true));
  loadTheme().then(() => { if (S.view === 'mail' && $('#gm')) { applyTheme(); applyBg(); } }).catch(() => {}); loadSig();
  Promise.all([gotMail, loadExtra()]).then(() => {
    if (S.view !== 'mail' || !$('#gm')) return; // the person already went to another page
    const multi = S.mail.accounts.length > 1;
    if (multi !== !!$('#macc')) mailScreen(); else gmRender();
    backProgress();
  });
}
function mailScreen() {
  const multi = S.mail.accounts.length > 1;
  $('#main').innerHTML = `<div class="gm ${S.mail.rail ? '' : 'railc'} ${S.mail.drawer ? 'drawer' : ''}" id="gm">
    <div class="gm-top"><button class="ib" id="gmmenu" title="Main menu">${ic('menu')}</button>
      <div class="gm-title">${ic('mail')}<span>Mail</span></div>
      <div class="gm-search">${ic('search')}<input type="search" id="mq" placeholder="Search mail  (try from:, subject:, label:, is:unread, has:attachment)" value="${esc(S.mail.q)}" autocomplete="off"><button class="ib sm" id="mclr" title="Clear search" ${S.mail.q ? '' : 'hidden'}>${ic('x')}</button><button class="ib sm" id="mopt" title="Show search options">${ic('sliders')}</button></div>
      ${multi ? `<select id="macc" class="gm-acc" title="Mailbox"><option value="">All mailboxes</option>${S.mail.accounts.map(a => `<option value="${a.id}" ${S.mail.acc === a.id ? 'selected' : ''}>${esc(a.label)}</option>`).join('')}</select>` : ''}
      <div class="gm-top-r"><button class="ib" id="mpo" title="Find PO / P.R and email it">${ic('box')}</button><button class="ib" id="mkb" title="Keyboard shortcuts (?)">${ic('kbd')}</button><button class="ib" id="mthm" title="Theme & background">${ic('palette')}</button>${isAdmin() ? `<button class="ib" id="mrul" title="Routing rules (domain → person)">${ic('filter')}</button><button class="ib" id="msync" title="Fetch from Gmail now">${ic('refresh')}</button><button class="ib" id="mcfg" title="Mailbox settings">${ic('cog')}</button>` : ''}</div></div>
    <div class="gm-prog" id="gprog" hidden></div>
    <div class="gm-body"><nav class="gm-rail" id="grail"></nav><div class="gm-scrim" id="gscrim"></div><section class="gm-main" id="gmain"></section></div></div>`;
  $('#gmmenu').onclick = () => { if (innerWidth <= 860) S.mail.drawer = !S.mail.drawer; else S.mail.rail = !S.mail.rail; $('#gm').classList.toggle('railc', !S.mail.rail); $('#gm').classList.toggle('drawer', S.mail.drawer); };
  $('#gscrim').onclick = () => { S.mail.drawer = false; $('#gm').classList.remove('drawer'); };
  const doSearch = (v, now) => { S.mail.q = v; S.mail.gmErr = ''; if (S.mail.folder === 'archive') archiveLoad(v, now); else remoteSearch(now); S.mail.page = 0; S.mail.chk.clear(); S.mail.sel = null; $('#mclr').hidden = !v; gmRender(); };
  $('#mq').oninput = e => { doSearch(e.target.value); msugShow(); };
  $('#mclr').onclick = () => { $('#mq').value = ''; doSearch('', true); $('#mq').focus(); msugShow(); };
  searchBoxWire(doSearch);
  if ($('#macc')) $('#macc').onchange = e => { S.mail.acc = e.target.value; S.mail.page = 0; accSave(); gmRender(); };
  if (isAdmin()) {
    $('#msync').onclick = async e => { const b = e.currentTarget; b.classList.add('spin'); try { const r = await api('/mailbox/sync', { method: 'POST' }); toast(r.error ? r.error : r.added ? `${r.added} new email${r.added > 1 ? 's' : ''}` : 'Up to date', !!r.error); await mreload(); } catch (err) { toast(err.message, true); } b.classList.remove('spin'); };
    $('#mcfg').onclick = mailSettings; $('#mrul').onclick = rulesModal;
  }
  $('#mkb').onclick = kbHelp; $('#mthm').onclick = openTheme; $('#mopt').onclick = () => searchPanel(); $('#mpo').onclick = poWindow;
  gmRender(); backProgress();
}
async function loadExtra() { try { S.mail.drafts = (await api('/mailbox/drafts')).drafts; S.mail.scheduled = (await api('/mailbox/scheduled')).scheduled; } catch {} }
async function mreload() { const d = await api('/mailbox'); S.mail.threads = d.threads; S.mail.accounts = d.accounts; if (S.mail.acc && !d.accounts.some(a => a.id === S.mail.acc)) S.mail.acc = ''; /* a mailbox you can no longer open must not stay selected */ S.mail.defAcc = d.defaultAccount || ''; S.mail.labels = d.labels || []; S.mail.perms = d.perms || {}; await loadExtra(); if (S.mail.folder === 'archive') archiveLoad(S.mail.q, true); if (S.mail.sel && !mthread(S.mail.sel)) S.mail.sel = null; gmRender(); }
function gmLayer() { // an open email is one Back step: Alt+← returns to the list instead of leaving the section
  if (S.mail.sel && !(S.mail.lay && LAYERS.includes(S.mail.lay))) S.mail.lay = layerPush(() => { S.mail.lay = null; if (S.mail.reply && S.mail.reply.flush) S.mail.reply.flush(); S.mail.sel = null; gmRender(); });
  else if (!S.mail.sel && S.mail.lay) { const l = S.mail.lay; S.mail.lay = null; layerDrop(l); }
}
function gmRender() { if (!$('#grail')) return; gmLayer(); navSoon(); applyBg(); gmRail(); S.mail.sel ? gmThread() : ['drafts', 'scheduled'].includes(S.mail.folder) && !S.mail.q ? gmQueue() : gmList(); }

function gmRail() {
  const main = [['inbox', 'tray', 'Inbox'], ['star', 'star', 'Starred'], ['sent', 'sentI', 'Sent'], ['drafts', 'draft', 'Drafts'], ...(isAdmin() ? [['unassigned', 'user', 'Unassigned']] : [])];
  const more = [['important', 'imp', 'Important'], ['scheduled', 'clock', 'Scheduled'], ['done', 'archive', 'Done'], ...(isAdmin() ? [['all', 'all', 'All mail']] : []), ['archive', 'archive', 'Older mail (archive)'], ['spam', 'spamI', 'Spam'], ['trash', 'bin', 'Bin']];
  const lb = allLabels(), rc = railCounts(), cnt = k => k === 'drafts' ? S.mail.drafts.length : k === 'scheduled' ? S.mail.scheduled.length : (rc[k] || 0);
  const row = ([k, i, l]) => { const n = cnt(k); return `<button class="fl ${S.mail.folder === k && !S.mail.q ? 'on' : ''}" data-f="${k}" title="${l}">${ic(i)}<span class="fn">${l}</span>${n ? `<b class="fc">${n}</b>` : ''}</button>`; };
  const moreOn = S.mail.more || more.some(m => m[0] === S.mail.folder);
  const railY = $('#grail').scrollTop;
  $('#grail').innerHTML = `<button class="compose" id="gcomp" title="Compose">${ic('pencil')}<span>Compose</span></button>
    ${canBulk() ? `<button class="fl" id="gbulk" title="Bulk mail: a sheet of people, bulk send / forward, and their responses">${ic('user')}<span class="fn">Bulk mail</span><span class="bkn pill" style="margin-left:auto;background:#f59e0b;color:#2b1700" ${S.bulkUnseen ? '' : 'hidden'}>${S.bulkUnseen || ''}</span></button>` : ''}
    ${main.map(row).join('')}
    <button class="fl" id="gmore" title="${moreOn ? 'Less' : 'More'}">${ic(moreOn ? 'chevU' : 'chevD')}<span class="fn">${moreOn ? 'Less' : 'More'}</span></button>
    ${moreOn ? more.map(row).join('') + `<button class="fl" id="gmanage" title="Manage labels">${ic('cog')}<span class="fn">Manage labels</span></button>${canMakeLabel() ? `<button class="fl" id="gnl2" title="Create new label">${ic('plus')}<span class="fn">Create new label</span></button>` : ''}` : ''}
    <button class="fl" id="gbook" title="Contacts">${ic('user')}<span class="fn">Contacts</span></button>
    <button class="fl" id="gsig" title="My signature">${ic('edit')}<span class="fn">My signature</span></button>
    <button class="fl" id="gam" title="My auto reply">${ic('spark')}<span class="fn">My auto reply</span></button>
    ${S.mail.accounts.length > 1 ? `<button class="fl" id="gdef" title="Which mailbox new messages are sent from">${ic('mail')}<span class="fn">My default sender</span></button>` : ''}
    ${mperm('filters') ? `<button class="fl" id="gflt" title="Filters">${ic('filter')}<span class="fn">Filters</span></button>` : ''}
    <div class="lbh"><span>Labels</span><span><button class="ib sm" id="glm" title="Manage labels">${ic('cog')}</button>${canMakeLabel() ? `<button class="ib sm" id="gnl" title="Create new label">${ic('plus')}</button>` : ''}</span></div>
    ${lb.map(l => { const n = rc.labels[l] || 0; return `<button class="fl ${n ? 'un' : ''} ${S.mail.folder === 'label:' + l && !S.mail.q ? 'on' : ''}" data-f="label:${esc(l)}" title="${esc(l)}${n ? ` — ${n} unread` : ''}"><i class="dot" style="background:${hue(l)}"></i><span class="fn">${esc(l)}</span>${n ? `<b class="fc">${n > 999 ? '999+' : n}</b>` : ''}</button>`; }).join('') || '<div class="hint" style="padding:4px 14px 0">No labels yet</div>'}`;
  $('#grail').scrollTop = railY;
  railDropWire();
  $('#gcomp').onclick = () => compose();
  $('#gmore').onclick = () => { S.mail.more = !moreOn; gmRail(); };
  $('#gbook').onclick = () => bookModal();
  if ($('#gbulk')) { $('#gbulk').onclick = () => bulkOpen(); if (!window._bkT || Date.now() - window._bkT > 30000) { window._bkT = Date.now(); if (typeof bkBadge === 'function') bkBadge(); } }
  $('#gsig').onclick = sigModal; if ($('#gam')) $('#gam').onclick = () => typeof amMyModal === 'function' && amMyModal(); if ($('#gdef')) $('#gdef').onclick = defSenderModal; if ($('#gflt')) $('#gflt').onclick = manageFilters; $('#glm').onclick = manageLabels;
  if ($('#gnl')) $('#gnl').onclick = newLabel; if ($('#gnl2')) { $('#gnl2').onclick = newLabel; $('#gmanage').onclick = manageLabels; }
  $('#grail').onclick = e => { const b = e.target.closest('.fl[data-f]'); if (!b) return; S.mail.folder = b.dataset.f; S.mail.q = ''; $('#mq').value = ''; if (b.dataset.f === 'archive') archiveLoad('', true); $('#mclr').hidden = true; S.mail.sel = null; S.mail.page = 0; S.mail.chk.clear(); S.mail.drawer = false; $('#gm').classList.remove('drawer'); gmRender(); };
}
async function newLabel() {
  const l = (await gprompt('New label name') || '').trim(); if (!l) return;
  try { await api('/mailbox/labels', { method: 'POST', body: { name: l } }); await mreload(); S.mail.folder = 'label:' + l; S.mail.sel = null; S.mail.q = ''; if ($('#mq')) $('#mq').value = ''; toast(privMode() ? 'Label created' : 'Label created in Gmail'); gmRender(); } catch (e) { toast(e.message, true); }
}
function manageLabels() {
  const lb = allLabels(), canDel = mperm('deleteLabels') || privMode();
  modal(`<h3>Labels</h3><p class="hint" style="margin-bottom:10px">${privMode() ? 'These are your own labels — only you can see them. Use them to sort and filter your mail.' : 'These are your Gmail labels — the same ones you see in Gmail.'} ${privMode() ? 'Deleting one only removes it from your conversations.' : canDel ? 'Deleting a label removes it from Gmail too (the emails stay).' : 'Only the admin can delete labels.'}</p>
    ${lb.map(l => { const n = S.mail.threads.filter(t => (t.labels || []).includes(l)).length; return `<div class="row" style="padding:8px 0;border-bottom:1px solid var(--line)"><i class="dot" style="background:${hue(l)}"></i><b style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(l)}</b><span class="hint">${n} conversation${n === 1 ? '' : 's'}</span><button class="btn sm" data-sh="${esc(l)}">Show</button>${canDel ? `<button class="btn sm ghost danger" data-rm="${esc(l)}" title="Delete label">${ic('trash')}</button>` : ''}</div>`; }).join('') || '<div class="hint">No labels in Gmail yet.</div>'}
    <div class="acts">${canMakeLabel() ? `<button class="btn" id="mlnew">${ic('plus')} New label</button>` : ''}<button class="btn primary" id="cx">Close</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = close; if ($('#mlnew', bg)) $('#mlnew', bg).onclick = () => { close(); newLabel(); };
    bg.onclick = async e => {
      const sh = e.target.closest('[data-sh]'), rm = e.target.closest('[data-rm]');
      if (sh) { close(); S.mail.folder = 'label:' + sh.dataset.sh; S.mail.q = ''; if ($('#mq')) $('#mq').value = ''; S.mail.sel = null; gmRender(); }
      if (rm && await gconfirm(`Delete the label “${rm.dataset.rm}”? It will be removed from Gmail and from every conversation (the emails are not deleted).`)) { try { await api('/mailbox/labels', { method: 'DELETE', body: { name: rm.dataset.rm } }); close(); await mreload(); toast('Label deleted'); } catch (err) { toast(err.message, true); } }
    };
  });
}

const FOLDER_NAME = { archive: 'Archive (older mail)', inbox: 'Inbox', star: 'Starred', sent: 'Sent', unassigned: 'Unassigned', done: 'Done', all: 'All mail', important: 'Important', spam: 'Spam', trash: 'Bin', drafts: 'Drafts', scheduled: 'Scheduled' };
function gmList() {
  const all = visible(), pages = Math.max(1, Math.ceil(all.length / PAGE)); if (S.mail.page >= pages) S.mail.page = pages - 1;
  const lkey = [S.mail.folder, S.mail.q, S.mail.acc, S.mail.filter, S.mail.page].join('|'); if (S.mail.listKey !== lkey) { S.mail.listKey = lkey; S.mail.listY = 0; } // a different folder / search / page starts at the top
  const list = all.slice(S.mail.page * PAGE, S.mail.page * PAGE + PAGE), sel = S.mail.chk, ids = list.map(t => t.id), nsel = ids.filter(i => sel.has(i)).length;
  const bulk = nsel > 0, fname = (S.mail.q ? 'Search results' : (FOLDER_NAME[S.mail.folder] || S.mail.folder.replace('label:', ''))) + (S.mail.folder === 'archive' && S.mail.arch.capped ? ' — newest 300, type to narrow' : '');
  const unreadTotal = S.mail.threads.filter(t => t.unread > 0 && inFolder(t, S.mail.folder) && (!S.mail.acc || t.accountId === S.mail.acc)).length;
  $('#gmain').innerHTML = `<div class="gm-tools">
      <div class="selbox"><label class="cb"><input type="checkbox" id="gall" ${nsel && nsel === ids.length ? 'checked' : ''} ${ids.length ? '' : 'disabled'}><i class="${nsel && nsel < ids.length ? 'part' : ''}"></i></label><button class="ib sm" id="gsm" title="Select">${ic('chevD')}</button></div>
      ${bulk ? (S.mail.folder === 'trash' ? `<button class="ib" data-b="restore" title="Restore to inbox">${ic('restore')}</button><button class="ib" data-b="purge" title="Delete forever">${ic('trash')}</button>` : `<button class="ib" data-b="archive" title="${S.mail.folder === 'done' ? 'Move to inbox' : 'Mark as done (archive)'}">${ic('archive')}</button><button class="ib" data-b="${S.mail.folder === 'spam' ? 'restore' : 'spam'}" title="${S.mail.folder === 'spam' ? 'Not spam' : 'Report spam'}">${ic('spamI')}</button><button class="ib" data-b="trash" title="Delete">${ic('bin')}</button>`) + `<button class="ib" data-b="unread" title="Mark as unread">${ic('mail')}</button><button class="ib" data-b="read" title="Mark as read">${ic('mailopen')}</button><button class="ib" data-b="star" title="Star">${ic('star')}</button><button class="ib" data-b="important" title="Toggle important">${ic('imp')}</button><button class="ib" data-b="label" title="Label as">${ic('label')}</button><button class="ib" data-b="popdf" title="Download the PDFs of the selected mails, each named by the PO number inside it" style="width:auto;padding:0 10px;gap:6px;display:inline-flex;align-items:center;font-size:12.5px;font-weight:600">${ic('doc')} PDFs by PO</button><span class="hint selc">${nsel} selected</span>`
        : `<button class="ib" id="grf" title="Refresh">${ic('refresh')}</button><span class="gm-fn">${esc(fname)}</span>${S.mail.q && S.mail.searching ? `<span class="hint srch">${ic('refresh')} Searching all mail${S.mail.pending ? ` — loading ${S.mail.pending} more` : ''}…</span>` : ''}${unreadTotal ? `<span class="hint">${unreadTotal} unread</span>` : ''}${S.mail.folder === 'trash' && all.length ? `<button class="btn sm" id="gempty">Empty Bin now</button>` : ''}`}
      <span class="sp"></span><span class="pg">${all.length ? `${S.mail.page * PAGE + 1}–${Math.min(all.length, (S.mail.page + 1) * PAGE)} of ${all.length}` : '0'}</span>
      <button class="ib" id="gpv" title="Newer" ${S.mail.page ? '' : 'disabled'}>${ic('chevL')}</button><button class="ib" id="gnx" title="Older" ${S.mail.page < pages - 1 ? '' : 'disabled'}>${ic('chevR')}</button></div>
    <div class="gm-tabs"><button class="${S.mail.filter === '' ? 'on' : ''}" data-ft="">${ic('tray')} All</button><button class="${S.mail.filter === 'unread' ? 'on' : ''}" data-ft="unread">${ic('mail')} Unread</button></div>
    <div class="gm-rows" id="grows">${list.length ? list.map(rowHtml).join('') : `<div class="empty"><div><div class="big">${ic('mail')}</div><b>${S.mail.q ? 'No messages matched your search.' : S.mail.folder === 'inbox' ? 'Your inbox is empty' : (S.mail.folder === 'archive' ? (S.mail.arch.loading ? 'Searching the archive…' : S.mail.q ? 'No older mail matched' : 'The archive is empty') : 'Nothing in ' + esc(fname))}</b><div class="hint" style="margin-top:4px">${S.mail.folder === 'archive' ? 'Mail older than ' + S.mail.arch.days + ' days is kept on your NAS. Type in the search box to look through it.' : S.mail.accounts.length ? 'New mail appears automatically.' : isAdmin() ? 'Add a Gmail mailbox with the gear button at the top.' : 'Ask your admin to connect the mailbox.'}</div></div></div>`}</div>`;
  const rows = $('#grows');
  rows.scrollTop = S.mail.listY || 0; rows.onscroll = () => { S.mail.listY = rows.scrollTop; };
  rows.ondragstart = e => mailDragStart(e, sel); rows.ondragend = mailDragEnd;
  rows.onclick = async e => {
    const row = e.target.closest('.gr'); if (!row) return; const id = row.dataset.id, t = mthread(id);
    if (e.target.closest('.cb')) { sel.has(id) ? sel.delete(id) : sel.add(id); return gmList(); }
    if (e.target.closest('.gst')) { await tdo([id], 'star'); return; }
    const a = e.target.closest('[data-ra]'); if (a) { await tdo([id], a.dataset.ra); return; }
    const at = e.target.closest('[data-att]'); if (at) { previewThread(t, +at.dataset.att); return; } // open the PDF / picture without opening the mail
    openMail(id);
  };
  $('#gall').onchange = e => { ids.forEach(i => e.target.checked ? sel.add(i) : sel.delete(i)); gmList(); };
  $('#gsm').onclick = e => gmenu(e.currentTarget, [['All', () => ids.forEach(i => sel.add(i))], ['None', () => sel.clear()], ['Read', () => { sel.clear(); list.filter(t => !t.unread).forEach(t => sel.add(t.id)); }], ['Unread', () => { sel.clear(); list.filter(t => t.unread).forEach(t => sel.add(t.id)); }], ['Starred', () => { sel.clear(); list.filter(t => t.starred).forEach(t => sel.add(t.id)); }]].map(([t, f]) => ({ t, f: () => { f(); gmList(); } })));
  if ($('#grf')) $('#grf').onclick = e => { e.currentTarget.classList.add('spin'); mreload().catch(err => toast(err.message, true)); };
  $$('[data-b]', $('#gmain')).forEach(b => b.onclick = async e => { const k = b.dataset.b, picked = [...sel]; if (k === 'label') return labelMenu(b, picked); if (k === 'popdf') return bulkPoPdfs(picked, b); if (k === 'purge' && !await gconfirm('Delete forever?')) return; tdo(picked, k === 'archive' && S.mail.folder === 'done' ? 'reopen' : k); });
  if ($('#gempty')) $('#gempty').onclick = async () => { if (await gconfirm('Delete all conversations in the Bin forever? (Gmail also clears its own Bin after 30 days.)')) tdo(all.map(t => t.id), 'purge'); };
  $('#gpv').onclick = () => { S.mail.page--; gmList(); }; $('#gnx').onclick = () => { S.mail.page++; gmList(); };
  $$('[data-ft]', $('#gmain')).forEach(b => b.onclick = () => { S.mail.filter = b.dataset.ft; S.mail.page = 0; gmList(); });
}
function gmQueue() {
  const sch = S.mail.folder === 'scheduled', items = sch ? S.mail.scheduled : S.mail.drafts;
  const to = d => (d.to || []).join(', ') || '(no recipient)';
  $('#gmain').innerHTML = `<div class="gm-tools"><button class="ib" id="grf" title="Refresh">${ic('refresh')}</button><span class="gm-fn">${sch ? 'Scheduled' : 'Drafts'}</span><span class="hint">${items.length} ${sch ? 'waiting to send' : 'saved'}</span></div>
    <div class="gm-rows" id="grows">${items.length ? items.map(d => `<div class="gr q" data-id="${d.id}"><span class="gwho">${sch ? '' : '<b class="draftl">Draft</b> '}${esc(to(d))}</span><span class="gsub"><b>${esc(d.subject || '(no subject)')}</b>${d.error ? `<span class="chip" style="--c:#d93025">Failed: ${esc(d.error)}</span>` : ''}${d.files ? `<span class="gcl">${ic('clip')}</span>` : ''}</span><span class="gdt" style="width:auto;padding-right:8px">${sch ? ic('clock').replace('class="i"', 'class="i" style="width:14px;height:14px;vertical-align:-2px"') + ' ' + new Date(d.sendAt).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : fmtTime(d.updatedAt)}</span><button class="ib sm" data-del="${d.id}" title="${sch ? 'Cancel sending' : 'Discard draft'}">${ic(sch ? 'x' : 'bin')}</button></div>`).join('') : `<div class="empty"><div><div class="big">${ic(sch ? 'clock' : 'draft')}</div><b>${sch ? 'No scheduled emails' : 'No saved drafts'}</b><div class="hint" style="margin-top:4px">${sch ? 'Use the arrow next to Send in a new message to send later.' : 'Close a message you started and it is saved here.'}</div></div></div>`}</div>`;
  $('#grf').onclick = () => mreload().catch(e => toast(e.message, true));
  $('#grows').onclick = async e => {
    const row = e.target.closest('.gr'); if (!row) return; const id = row.dataset.id;
    if (e.target.closest('[data-del]')) { if (sch && !await gconfirm('Cancel this scheduled email?')) return; await api(`/mailbox/${sch ? 'scheduled' : 'drafts'}/${id}`, { method: 'DELETE' }); await loadExtra(); gmRender(); return; }
    if (!sch) { const d = S.mail.drafts.find(x => x.id === id); if (d && d.threadId && mthread(d.threadId)) { S.mail.folder = 'inbox'; await openMail(d.threadId); if (S.mail.sel === d.threadId && S.mail.mails.length) replyOpen(d.replyMode || 'reply', d.mid, d); } else if (d) compose({ draft: d }); }
  };
}
function rowHtml(t) {
  const on = S.mail.chk.has(t.id), a = agent(t.agentId), rest = ' – ' + t.snippet;
  const ats = (t.atts || []).slice(0, 3).map((f, n) => `<span class="attc" data-att="${n}" title="${esc(f.name)} — click to open">${fileIcon(f.name, f.type)}<span class="attn">${esc(f.name)}</span></span>`).join('') + ((t.attTotal || 0) > 3 ? `<span class="attc attm" data-att="3" title="Show the other attachments">+${t.attTotal - 3}</span>` : '');
  const age = t.newAt ? Date.now() - t.newAt : 1e9, fresh = age < 7000 && t.unread;
  return `<div ${fresh ? `style="animation-delay:-${age}ms"` : ''} class="gr ${fresh ? 'fresh' : ''} ${t.unread ? 'un' : ''} ${on ? 'on' : ''} ${S.mail.cur === t.id ? 'cur' : ''} ${ats ? 'hasatt' : ''}" data-id="${t.id}" draggable="true">
    <span class="cb"><input type="checkbox" ${on ? 'checked' : ''} tabindex="-1"><i></i></span>
    <button class="gst ${t.starred ? 'on' : ''}" title="${t.starred ? 'Starred' : 'Not starred'}">${ic('star')}</button>
    ${t.important ? `<span class="imp" title="Important">${ic('imp')}</span>` : ''}<span class="gwho" title="${esc((t.people || []).map(p => p.name).join(', '))}">${whoHtml(t)}${t.count > 1 ? ` <em>${t.count}</em>` : ''}</span>
    <span class="gsub">${t.orgName ? `<span class="chip org">${esc(t.orgName)}</span>` : ''}${(t.labels || []).slice(0, 3).map(l => `<span class="chip" style="--c:${hue(l)}">${esc(l)}</span>`).join('')}<b>${hlh(t.subject || '(no subject)')}</b><span class="sn">${hlh(rest)}</span></span>
    ${a && a.id !== S.me.id ? `<span class="who-a" title="Handled by ${esc(a.name)}">${avatar(a, 'sm')}</span>` : ''}${t.hasFiles ? `<span class="gcl">${ic('clip')}</span>` : ''}
    <span class="gdt">${fmtTime(t.updatedAt)}</span>
    ${ats ? `<div class="gatt">${ats}</div>` : ''}
    <span class="gra">${t.trashed || t.spam ? `<button class="ib sm" data-ra="restore" title="${t.spam ? 'Not spam' : 'Restore'}">${ic('restore')}</button>${t.trashed ? `<button class="ib sm" data-ra="purge" title="Delete forever">${ic('trash')}</button>` : ''}` : `<button class="ib sm" data-ra="${t.status === 'resolved' ? 'reopen' : 'resolve'}" title="${t.status === 'resolved' ? 'Move to inbox' : 'Done (archive)'}">${ic('archive')}</button><button class="ib sm" data-ra="trash" title="Delete">${ic('bin')}</button><button class="ib sm" data-ra="${t.unread ? 'read' : 'unread'}" title="${t.unread ? 'Mark as read' : 'Mark as unread'}">${ic(t.unread ? 'mailopen' : 'mail')}</button>`}</span></div>`;
}
// run an action on several threads
const OPT = { read: t => { t.unread = 0; }, unread: t => { t.unread = Math.max(1, t.unread || 0); }, star: t => { t.starred = !t.starred; }, important: t => { t.important = !t.important; }, resolve: t => { t.status = 'resolved'; }, reopen: t => { t.status = 'open'; }, trash: t => { t.trashed = true; }, spam: t => { t.spam = true; t.trashed = false; }, restore: t => { t.trashed = false; t.spam = false; } };
async function tdo(ids, act) {
  if (S.mail.folder === 'archive' && ids.some(i => (mthread(i) || {}).archived)) return toast('Older mail is read-only. Open it and press “Restore” to work on it.', true);
  const map = { archive: 'resolve' }, a = map[act] || act;
  const todo = ids.map(mthread).filter(t => t && !(a === 'purge' && !t.trashed) && !(a === 'read' && !t.unread) && !(a === 'unread' && t.unread));
  if (a === 'purge' && !todo.length) return;
  try {
    // 1) the screen changes immediately  2) the server (and Gmail behind it) is told in parallel  3) no full reload of the mailbox afterwards
    if (a === 'purge') { const gone = new Set(todo.map(t => t.id)); S.mail.threads = S.mail.threads.filter(t => !gone.has(t.id)); } else if (OPT[a]) todo.forEach(OPT[a]);
    S.mail.chk.clear(); if (['resolve', 'reopen', 'trash', 'spam', 'restore', 'purge'].includes(a)) S.mail.sel = null; keepScroll(gmRender);
    const sent = Promise.all(todo.map(t => mpost(t.id, a)));
    if (a === 'trash') toast(ids.length > 1 ? `${ids.length} conversations moved to the Bin` : 'Conversation moved to the Bin');
    if (a === 'spam') toast('Reported as spam'); if (a === 'restore') toast('Restored');
    if (a === 'resolve') toast(ids.length > 1 ? `${ids.length} conversations marked done` : 'Conversation marked done — archived in Gmail');
    if (a === 'reopen') toast('Moved to inbox');
    await sent;
  } catch (e) { toast(e.message, true); mreload().catch(() => {}); }
}
// ---------- drag a conversation (or all ticked ones) onto a label / folder on the left, like Gmail ----------
// Dropping on a label adds the label and — when you drag from the Inbox — takes the conversation out of the Inbox.
let dragIds = [];
const dropKind = f => f.startsWith('label:') ? 'label' : ['inbox', 'done', 'star', 'important', 'spam', 'trash'].includes(f) ? f : '';
function mailDragStart(e, sel) {
  const row = e.target.closest && e.target.closest('.gr'); if (!row || !row.dataset.id) return;
  const id = row.dataset.id, t = mthread(id); if (!t || t.archived) return e.preventDefault(); // older mail is read-only
  dragIds = sel.has(id) ? [...sel] : [id];
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.subject || 'mail');
  const g = document.createElement('div'); g.className = 'mdrag-img'; g.textContent = dragIds.length > 1 ? `${dragIds.length} conversations` : (t.subject || '(no subject)');
  document.body.appendChild(g); e.dataTransfer.setDragImage(g, 12, 12); setTimeout(() => g.remove(), 0);
  document.body.classList.add('mdrag'); row.classList.add('dragging');
}
function mailDragEnd() { dragIds = []; document.body.classList.remove('mdrag'); $$('.fl.dropt').forEach(x => x.classList.remove('dropt')); $$('.gr.dragging').forEach(x => x.classList.remove('dragging')); }
function railDropWire() {
  const rail = $('#grail'); if (!rail) return;
  const tgt = e => { if (!dragIds.length) return null; const b = e.target.closest && e.target.closest('.fl[data-f]'); return b && dropKind(b.dataset.f) && b.dataset.f !== S.mail.folder ? b : null; };
  rail.ondragover = e => { const b = tgt(e); $$('.fl.dropt', rail).forEach(x => x !== b && x.classList.remove('dropt')); if (!b) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; b.classList.add('dropt'); };
  rail.ondragleave = e => { if (!rail.contains(e.relatedTarget)) $$('.fl.dropt', rail).forEach(x => x.classList.remove('dropt')); };
  rail.ondrop = e => { const b = tgt(e); if (!b) return; e.preventDefault(); const ids = dragIds; mailDragEnd(); dropMail(b.dataset.f, ids); };
}
async function dropMail(f, ids) {
  const k = dropKind(f), th = ids.map(mthread).filter(t => t && !t.archived); if (!k || !th.length) return;
  if (k === 'label') {
    // dragged into a label = "Move to": it leaves the Inbox and shows only under the label (from any list, not only the Inbox view: search results, All mail, Starred ...)
    const l = f.slice(6), name = th.length > 1 ? `${th.length} conversations` : 'Conversation', hid = new Set(th.filter(t => t.status === 'open').map(t => t.id));
    th.forEach(t => { t.labels = [...new Set([...(t.labels || []), l])]; if (hid.has(t.id)) t.status = 'resolved'; });
    S.mail.chk.clear(); S.mail.sel = null; keepScroll(gmRender); toast(`${name} moved to “${l}”${hid.size ? ' — removed from the Inbox' : ''}`);
    try { await Promise.all(th.map(t => mpost(t.id, 'label', { label: l, add: true, hide: hid.has(t.id) }))); } catch (err) { toast(err.message, true); mreload().catch(() => {}); }
    return;
  }
  const idl = pick => th.filter(pick).map(t => t.id), go = async (l, a) => { if (l.length) await tdo(l, a); };
  if (k === 'done') return go(idl(t => t.status !== 'resolved'), 'resolve');
  if (k === 'inbox') { await go(idl(t => t.trashed || t.spam), 'restore'); return go(idl(t => t.status === 'resolved' && !t.trashed && !t.spam), 'reopen'); }
  if (k === 'star') return go(idl(t => !t.starred), 'star');
  if (k === 'important') return go(idl(t => !t.important), 'important');
  return go(th.map(t => t.id), k); // spam / trash
}
function labelMenu(anchor, ids) {
  const th = ids.map(mthread).filter(Boolean), lb = allLabels();
  const items = lb.map(l => { const has = th.every(t => (t.labels || []).includes(l)); return { t: l, dot: hue(l), chk: has, f: async () => { th.forEach(t => { t.labels = has ? (t.labels || []).filter(x => x !== l) : [...new Set([...(t.labels || []), l])]; }); S.mail.chk.clear(); keepScroll(gmRender); try { await Promise.all(th.map(t => mpost(t.id, 'label', { label: l, add: !has }))); } catch (e) { toast(e.message, true); mreload(); } } }; });
  items.push('-', { t: 'Create new', f: async () => { const l = await gprompt(privMode() ? 'Label name' : 'Label name (created in Gmail if it does not exist yet)'); if (!l || !l.trim()) return; try { for (const t of th) await mpost(t.id, 'label', { label: l.trim(), add: true }); S.mail.chk.clear(); await mreload(); } catch (e) { toast(e.message, true); } } });
  gmenu(anchor, items);
}

// ---------- opening / reading ----------
async function openMail(id) {
  if (S.mail.reply && S.mail.reply.flush) S.mail.reply.flush(); // a reply being written is saved as a draft
  S.mail.sel = id; S.mail.cur = id; S.mail.mcur = ''; S.mail.reply = null; S.mail.mails = []; S.mail.open = new Set();
  const t0 = mthread(id); if (t0 && t0.unread) { t0.unread = 0; mpost(id, 'read').catch(() => {}); } // marked read straight away; Gmail follows in the background
  gmLayer(); navFlush(); // an opened mail is one Back step (Alt+← returns to the list / label you came from)
  gmThread();
  try {
    const rr = await api('/mailbox/' + id); S.mail.mails = rr.mails; const ms = S.mail.mails; if (rr.recovering) mRecoverPoll(id, 0);
    ms.forEach((m, i) => { if (i === ms.length - 1 || (m.dir === 'in' && !m.seen)) S.mail.open.add(m.id); });
    // like Gmail: a reply you started and left is shown open under the conversation, ready to carry on
    const dr = (S.mail.drafts || []).find(x => x.threadId === id && x.replyMode); if (dr && S.mail.sel === id && !S.mail.reply) S.mail.reply = { mode: dr.replyMode, mid: dr.mid || '', draft: dr, auto: true };
  } catch (e) { toast(e.message, true); }
  gmThread(); gmRail();
  const gr = $('#gread'); if (gr && S.mail.sel === id && !kbTyping(document.activeElement)) gr.focus({ preventScroll: true }); // Tab now moves through this mail: buttons, then attachments
}
// The conversation arrives as readable text at once; the formatted (HTML) body of each OPEN message is fetched on its own and swapped in when it is here.
function mHtmlFill() {
  const id = S.mail.sel; if (!id) return;
  for (const m of S.mail.mails || []) {
    if (!S.mail.open.has(m.id) || !m.hasHtml || m.html || m.htmlBusy) continue;
    m.htmlBusy = true;
    api(`/mailbox/${id}/html/${m.id}`).then(r => { m.html = r.html || ''; if (!m.html) m.hasHtml = false; if (S.mail.sel !== id || !m.html) return; const b = $(`.mh[data-tg="${m.id}"] .mb`); if (b && S.mail.open.has(m.id)) b.innerHTML = mailFrame(m); }).catch(() => {}).finally(() => { m.htmlBusy = false; });
  }
}
// the original HTML of some mails is being fetched again in the background: show it when it arrives, without disturbing a reply being written
function mRecoverPoll(id, n) {
  setTimeout(async () => {
    if (S.mail.sel !== id || n > 14) return;
    try {
      const r = await api('/mailbox/' + id); if (S.mail.sel !== id) return;
      if (r.mails.filter(m => m.hasHtml).length > (S.mail.mails || []).filter(m => m.hasHtml).length) { S.mail.mails = r.mails; if (!S.mail.reply) gmThread(); }
      if (r.recovering) mRecoverPoll(id, n + 1);
    } catch {}
  }, 4000);
}
// HTML emails run inside a sandboxed frame: no access to the app, no network except pictures you allow.
const URL_RE = /\b((?:https?:\/\/|www\.)[^\s<>"']*[^\s<>"'.,;:!?)\]}])/gi;
// plain-text mail: make web addresses clickable (like Gmail does)
const linkText = s => esc(s).replace(URL_RE, u => `<a href="${/^www\./i.test(u) ? 'https://' : ''}${u.replace(/&amp;/g, '&')}" target="_blank" rel="noopener noreferrer">${u}</a>`);
// is the app currently drawn on a dark surface? (then the mail's colours are inverted so it blends into the dark theme instead of sitting in a white box; pictures keep their real colours)
function darkSurface() { const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;color:var(--surface)'; document.body.appendChild(d); const c = (getComputedStyle(d).color.match(/\d+(\.\d+)?/g) || [255, 255, 255]).map(Number); d.remove(); return (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) < 128; }
// the names in a conversation row: everyone who wrote (first names when there are several, like Gmail), the person with a new mail in bold
function whoHtml(t) {
  if (t.sent && !t.unread && t.count && S.mail.folder === 'sent') return hlh('To: ' + t.who);
  const ps = t.people || []; if (!ps.length) return hlh(t.who);
  const nm0 = p => p.name !== 'me' ? (p.name.includes(',') ? p.name.split(',')[0] : p.name.split(/\s+/)[0]) : p.name;
  if ((t.nPeople || ps.length) > 2 && t.firstWho && ps.length) { const f = t.firstWho, l = ps[ps.length - 1]; return `<span class="${f.unread ? 'pn' : ''}">${hlh(nm0(f))}</span> .. <span class="${l.unread ? 'pn' : ''}">${hlh(nm0(l))}</span>`; } // 3+ people: first .. last, like Gmail
  const nm = p => ps.length > 1 && p.name !== 'me' ? (p.name.includes(',') ? p.name.split(',')[0] : p.name.split(/\s+/)[0]) : p.name;
  return ps.map(p => `<span class="${p.unread ? 'pn' : ''}">${hlh(nm(p))}</span>`).join(', ');
}
function mailFrame(m) {
  const n = Math.random().toString(36).slice(2), load = S.mail.img.has(m.id), dark = darkSurface();
  const hre = hlRe(hlTerms()), hts = JSON.stringify(hre ? hre.source : '').replace(/</g, '\\u003c');
  const csp = `default-src 'none'; img-src data: ${load ? 'https: http:' : ''}; style-src 'unsafe-inline'; font-src data:; script-src 'nonce-${n}'`;
  const doc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${csp}"><base target="_blank"><style>html,body{margin:0;background:transparent}body{${dark ? 'filter:invert(1) hue-rotate(180deg);' : ''}font:14px/1.5 Arial,sans-serif;color:#222;overflow-wrap:break-word;overflow-y:hidden;overflow-x:auto}td,th{word-break:normal;overflow-wrap:normal}table{max-width:none}${dark ? 'img{filter:hue-rotate(180deg) invert(1)}' : ''}a{color:#1155cc}mark.shl{background:#fde293;color:#202124;border-radius:2px;padding:0}img{max-width:100%;height:auto}blockquote{margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex}</style>${m.html}<script nonce="${n}">
const re=${URL_RE.toString()};
try{const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),ns=[];let x;while(x=w.nextNode()){if(!x.parentElement.closest('a,style,script,textarea')&&/(https?:[/][/]|www[.])/i.test(x.nodeValue))ns.push(x)}
for(const t of ns){const s=t.nodeValue,f=document.createDocumentFragment();let last=0;for(const mm of s.matchAll(new RegExp(re.source,'gi'))){const u=mm[0];f.append(s.slice(last,mm.index));const a=document.createElement('a');a.href=(/^www[.]/i.test(u)?'https://':'')+u;a.target='_blank';a.rel='noopener noreferrer';a.textContent=u;f.append(a);last=mm.index+u.length}f.append(s.slice(last));t.replaceWith(f)}}catch(e){}
try{const HS=${hts};if(HS){const rx=new RegExp(HS,'gi'),w2=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),ns2=[];let y;while(y=w2.nextNode()){if(y.nodeValue.trim()&&!y.parentElement.closest('style,script,textarea,title,mark'))ns2.push(y)}
for(const t of ns2){const s=t.nodeValue;rx.lastIndex=0;if(!rx.test(s))continue;rx.lastIndex=0;const parts=s.split(rx),f=document.createDocumentFragment();parts.forEach((pt,i)=>{if(i%2){const k=document.createElement('mark');k.className='shl';k.textContent=pt;f.append(k)}else if(pt)f.append(pt)});t.replaceWith(f)}}}catch(e){}
try{const bar=document.createElement('div');bar.style.cssText='position:absolute;display:none;z-index:9;background:rgba(32,33,36,.86);border-radius:6px;padding:3px;gap:2px;box-shadow:0 1px 4px rgba(0,0,0,.4)';
const mk=(t,d,fn)=>{const b=document.createElement('button');b.type='button';b.title=t;b.style.cssText='border:0;background:transparent;width:30px;height:28px;border-radius:5px;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center';b.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';b.onmouseenter=()=>b.style.background='rgba(255,255,255,.2)';b.onmouseleave=()=>b.style.background='transparent';b.onclick=e=>{e.preventDefault();e.stopPropagation();fn()};bar.append(b)};
let cur=null,sel=null,hide=0;const place=()=>{if(!cur)return;const r=cur.getBoundingClientRect(),sx=scrollX,sy=scrollY;bar.style.display='flex';bar.style.left=Math.max(2,r.right+sx-bar.offsetWidth-8)+'px';bar.style.top=Math.max(2,r.bottom+sy-bar.offsetHeight-8)+'px'};
mk('Download','<path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/>',()=>{if(cur)parent.postMessage({mdl:'${m.id}',src:cur.currentSrc||cur.src,alt:cur.alt||''},'*')});
mk('Open in a new tab','<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',()=>{if(cur)parent.postMessage({mdl:'${m.id}',src:cur.currentSrc||cur.src,alt:cur.alt||'',open:1},'*')});
document.documentElement.appendChild(bar);
const big=i=>i&&i.tagName==='IMG'&&(i.naturalWidth>=80||i.width>=80)&&i.naturalHeight>=40;
document.addEventListener('mouseover',e=>{const i=e.target;if(i===bar||bar.contains(i)){clearTimeout(hide);return}if(big(i)){clearTimeout(hide);cur=i;place()}else if(cur&&!sel){clearTimeout(hide);hide=setTimeout(()=>{if(!sel){cur=null;bar.style.display='none'}},350)}});
document.addEventListener('click',e=>{const i=e.target;if(bar.contains(i))return;if(sel){sel.style.outline='';sel=null}if(big(i)){sel=i;i.style.outline='2px solid #1a73e8';i.style.outlineOffset='-2px';cur=i;place();if(!i.closest('a'))e.preventDefault()}else{cur=null;bar.style.display='none'}},true);
addEventListener('resize',place)}catch(e){}
const p=()=>parent.postMessage({mh:'${m.id}',h:document.documentElement.scrollHeight+(document.documentElement.scrollWidth>document.documentElement.clientWidth+1?18:0)},'*');addEventListener('load',p);new ResizeObserver(p).observe(document.body);p()<\/script>`;
  const remote = !load && /<img[^>]+src\s*=\s*["']?https?:/i.test(m.html);
  return `${remote ? `<div class="gpic">Images in this message are hidden. <a href="#" data-img="${m.id}">Display images below</a></div>` : ''}<iframe class="mframe" data-id="${m.id}" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" srcdoc="${esc(doc)}" allowtransparency="true" style="width:100%;border:0;background:transparent;color-scheme:light;height:140px;display:block"></iframe>`;
}
// picture inside a mail: the Download / Open buttons that appear on it (like Gmail) save or open the real picture
function mailImgBlob(src) { const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(src || ''); if (!m) return null; try { const bin = m[2] ? atob(decodeURIComponent(m[3])) : decodeURIComponent(m[3]), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: m[1] || 'image/png' }); } catch { return null; } }
window.addEventListener('message', async e => {
  const d = e.data; if (!d || !d.mdl) return; const f = $(`.mframe[data-id="${d.mdl}"]`); if (!f || e.source !== f.contentWindow) return;
  let blob = mailImgBlob(d.src);
  if (!blob && /^https?:/i.test(d.src || '')) { try { blob = await (await fetch(d.src, { mode: 'cors' })).blob(); } catch { } }
  if (!blob) { if (/^https?:/i.test(d.src || '')) window.open(d.src, '_blank', 'noopener'); else toast('This picture cannot be saved from here', true); return; }
  const url = URL.createObjectURL(blob);
  if (d.open) { window.open(url, '_blank'); setTimeout(() => URL.revokeObjectURL(url), 60000); return; }
  const ext = (blob.type.split('/')[1] || 'png').replace(/\+.*/, '').replace('jpeg', 'jpg'), base = String(d.alt || '').replace(/[^\w\-. ]+/g, '').trim().slice(0, 40) || 'picture', a = document.createElement('a');
  a.href = url; a.download = /\.\w{2,4}$/.test(base) ? base : base + '.' + ext; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000); toast('Picture saved');
});
window.addEventListener('message', e => { const d = e.data; if (!d || !d.mh) return; const f = $(`.mframe[data-id="${d.mh}"]`); if (f && e.source === f.contentWindow) f.style.height = Math.min(+d.h + 2, 20000) + 'px'; });

const replyBtnsHtml = () => `<button class="rb" data-r="reply">${ic('reply')} Reply</button><button class="rb" data-r="all">${ic('replyall')} Reply all</button>${canFwd() ? `<button class="rb" data-r="fwd">${ic('fwd')} Forward</button>` : ''}`;
// Reply / Forward open INSIDE the open conversation: the thread is not redrawn, so the screen stays where it is and moves down to the reply box
function replyOpen(mode, mid, draft) {
  if (mode === 'fwd' && !canFwd()) return toast('Forwarding mail is not switched on for you. Ask the admin.', true);
  if (!draft) draft = (S.mail.drafts || []).find(d => d.threadId === S.mail.sel && d.replyMode === mode) || null; // a saved reply to this conversation comes back
  S.mail.reply = { mode, mid: mid || '', draft };
  const rb = $('#rbtns'), host = $('#rbox'); if (!rb || !host) return gmThread();
  rb.innerHTML = ''; replyBox();
}
function replyClose() {
  S.mail.reply = null; const rb = $('#rbtns'), host = $('#rbox'); if (!rb || !host) return gmThread();
  host.innerHTML = ''; rb.innerHTML = replyBtnsHtml();
}
// keep the local drafts list in step with what was just saved
const draftCache = d => { S.mail.drafts = [d, ...(S.mail.drafts || []).filter(x => x.id !== d.id)]; };
const mailExtraRefresh = async () => { await loadExtra(); if (S.view === 'mail' && $('#grail')) { gmRail(); if (!S.mail.sel && S.mail.folder === 'drafts' && !S.mail.q) gmQueue(); } };
function gmThread() {
  const t = mthread(S.mail.sel); gmThread0(); mHtmlFill(); if (!t || !t.archived || !$('#gmain')) return;
  $$('.gm-tools .ib', $('#gmain')).forEach(b => { if (!['mbk', 'mpr', 'mnw', 'mol'].includes(b.id)) b.remove(); }); if ($('#mst')) $('#mst').remove();
  const rb = $('#rbtns'); if (!rb) return;
  rb.innerHTML = `<button class="rb" id="mrestore">${ic('restore')} Restore to my mailbox (to reply or forward)</button><span class="hint" style="margin-left:10px">From the archive (older than ${S.mail.arch.days} days) — read-only until restored.</span>`;
  $('#mrestore').onclick = async e => { e.currentTarget.disabled = true; try { await api('/mailbox/archive/' + t.id + '/restore', { method: 'POST' }); S.mail.arch.rows = S.mail.arch.rows.filter(x => x.id !== t.id); const d = await api('/mailbox'); S.mail.threads = d.threads; toast('Restored — it stays in your mailbox for 30 days'); openMail(t.id); } catch (err) { toast(err.message, true); e.currentTarget.disabled = false; } };
}
function gmThread0() {
  const el = $('#gmain'); if (!el) return; const t = mthread(S.mail.sel);
  if (!t) { S.mail.sel = null; gmLayer(); return gmList(); }
  const tok = encodeURIComponent(S.token), vis = visible(), idx = vis.findIndex(x => x.id === t.id), a = agent(t.agentId), ms = S.mail.mails;
  el.innerHTML = `<div class="gm-tools"><button class="ib" id="mbk" title="Back to ${esc(FOLDER_NAME[S.mail.folder] || 'list')}">${ic('back')}</button>
      ${t.trashed || t.spam ? `<button class="ib" id="mrstr" title="${t.spam ? 'Not spam' : 'Restore'}">${ic('restore')}</button>${t.trashed ? `<button class="ib" id="mpg" title="Delete forever">${ic('trash')}</button>` : ''}` : `<button class="ib" id="mrs" title="${t.status === 'resolved' ? 'Move to inbox' : 'Done (archive)'}">${ic('archive')}</button><button class="ib" id="msp" title="Report spam">${ic('spamI')}</button><button class="ib" id="mdl" title="Delete">${ic('bin')}</button>`}<button class="ib" id="mun" title="Mark as unread">${ic('mail')}</button><button class="ib ${t.important ? 'impon' : ''}" id="mim" title="${t.important ? 'Marked important' : 'Mark as important'}">${ic('imp')}</button><button class="ib" id="mal" title="Label as">${ic('label')}</button>
      ${isAdmin() || t.agentId === S.me.id ? `<button class="ib" id="mas" title="Hand over to…">${ic('user')}</button>` : ''}${isAdmin() ? `<button class="ib" id="mfl" title="Always send mail like this to a team member…">${ic('label')}</button>` : ''}${mperm('filters') ? `<button class="ib" id="mff" title="Filter messages like this">${ic('filter')}</button>` : ''}<button class="ib" id="mpr" title="Print">${ic('print')}</button>
      <span class="sp"></span><span class="pg">${idx >= 0 ? `${idx + 1} of ${vis.length}` : ''}</span><button class="ib" id="mnw" title="Newer" ${idx > 0 ? '' : 'disabled'}>${ic('chevL')}</button><button class="ib" id="mol" title="Older" ${idx >= 0 && idx < vis.length - 1 ? '' : 'disabled'}>${ic('chevR')}</button></div>
    <div class="gm-read" id="gread" tabindex="-1"><div class="rh"><h2>${hlh(t.subject || '(no subject)')}</h2>${(t.labels || []).map(l => `<span class="chip" style="--c:${hue(l)}">${esc(l)}<a href="#" data-rl="${esc(l)}" title="Remove label">×</a></span>`).join('')}${t.orgName ? `<span class="chip org">${esc(t.orgName)}</span>` : ''}<span class="rs"><button class="gst ${t.starred ? 'on' : ''}" id="mst" title="Star (syncs to Gmail)">${ic('star')}</button></span></div>
      <div class="hint rmeta">${S.mail.accounts.length > 1 ? esc(t.accountLabel) + ' · ' : ''}Handled by ${a ? esc(a.name) : 'nobody yet'}${t.via ? ' (matched ' + esc(t.via) + ')' : ''} · ${t.count} message${t.count === 1 ? '' : 's'}</div>
      ${ms.length ? ms.map(m => msgHtml(m, tok)).join('') : '<div class="hint" style="padding:24px">Loading…</div>'}
      <div class="rbtns" id="rbtns">${S.mail.reply ? '' : replyBtnsHtml()}</div><div id="rbox"></div></div>`;
  if (S.mail.reply) replyBox();
  else if ($('#gread')) mailDropZone($('#gread'), async fl => { S.mail.dropped = await mailTakeFiles(fl); if (!S.mail.dropped.length) return; replyOpen('reply', ''); });
  el.onclick = e => {
    const pv = e.target.closest('[data-pv]'); if (pv && !e.target.closest('[data-dl]')) { e.preventDefault(); previewMail(pv.dataset.pv, +pv.dataset.i); return; }
    const im = e.target.closest('[data-img]'); if (im) { e.preventDefault(); S.mail.img.add(im.dataset.img); const y = $('#gread').scrollTop; gmThread(); $('#gread').scrollTop = y; return; }
    const rl = e.target.closest('[data-rl]'); if (rl) { e.preventDefault(); const lab = rl.dataset.rl; t.labels = (t.labels || []).filter(x => x !== lab); rl.closest('.chip').remove(); gmRail(); mpost(t.id, 'label', { label: lab, add: false }).catch(x => { toast(x.message, true); mreload(); }); return; }
    const hd = e.target.closest('[data-tg]'); if (hd && !e.target.closest('a,button,.dt,.mdet,.mb,.mfiles,.ad') && !(window.getSelection && String(getSelection()).trim())) { const id = hd.dataset.tg; S.mail.open.has(id) ? S.mail.open.delete(id) : S.mail.open.add(id); const y = $('#gread').scrollTop; gmThread(); $('#gread').scrollTop = y; return; }
    const mm = e.target.closest('[data-mm]'); if (mm) { e.stopPropagation(); msgMenu(mm, t, mm.dataset.mm); return; }
    const dt = e.target.closest('.dtb'); if (dt) { dt.closest('.mh').classList.toggle('det'); return; }
    const rb = e.target.closest('[data-r]'); if (rb) { replyOpen(rb.dataset.r, rb.dataset.m || ''); return; }
  };
  $('#mbk').onclick = () => { if (S.mail.reply && S.mail.reply.flush) S.mail.reply.flush(); S.mail.sel = null; gmRender(); };
  $('#mst').onclick = () => { OPT.star(t); $('#mst').classList.toggle('on', t.starred); gmRail(); mpost(t.id, 'star').catch(x => { toast(x.message, true); mreload(); }); };
  if ($('#mrs')) { $('#mrs').onclick = () => tdo([t.id], t.status === 'resolved' ? 'reopen' : 'archive'); $('#msp').onclick = () => tdo([t.id], 'spam'); $('#mdl').onclick = () => tdo([t.id], 'trash'); }
  if ($('#mrstr')) $('#mrstr').onclick = () => tdo([t.id], 'restore'); if ($('#mpg')) $('#mpg').onclick = async () => await gconfirm('Delete this conversation forever?') && tdo([t.id], 'purge');
  $('#mim').onclick = () => { OPT.important(t); $('#mim').classList.toggle('impon', !!t.important); gmRail(); mpost(t.id, 'important').catch(x => { toast(x.message, true); mreload(); }); };
  $('#mun').onclick = () => { S.mail.sel = null; tdo([t.id], 'unread'); toast('Marked as unread'); };
  $('#mal').onclick = e => labelMenu(e.currentTarget, [t.id]);
  if ($('#mas')) $('#mas').onclick = e => gmenu(e.currentTarget, S.agents.filter(x => x.active && x.id !== t.agentId).map(x => ({ t: 'Hand over to ' + x.name, dot: x.color, f: async () => { try { await mpost(t.id, 'assign', { agentId: x.id }); toast('Handed over to ' + x.name); S.mail.sel = null; await mreload(); } catch (err) { toast(err.message, true); } } })));
  if ($('#mfl')) $('#mfl').onclick = () => filterModal(t); if ($('#mff')) $('#mff').onclick = () => searchPanel({ from: t.whoEmail || '' }, true);
  $('#mpr').onclick = () => printThread(t);
  $('#mnw').onclick = () => idx > 0 && openMail(vis[idx - 1].id); $('#mol').onclick = () => idx >= 0 && idx < vis.length - 1 && openMail(vis[idx + 1].id);
}
function msgHtml(m, tok) {
  const open = S.mail.open.has(m.id), who = m.dir === 'out' ? (m.by || 'me') : nameOf(m.from), em = m.from.email;
  const to = m.dir === 'out' && m.to.length ? m.to.map(x => x.name || x.email).join(', ') : 'me';
  return `<div class="mh ${open ? 'open' : ''} ${S.mail.mcur === m.id ? 'mcur' : ''}" data-tg="${m.id}">
    <div class="mt">${mav(who, em)}<div class="mi"><div class="l1"><b>${esc(who)}</b> <span class="em">&lt;${esc(em)}&gt;</span>${m.by ? ` <span class="pill green">sent by ${esc(m.by)}</span>` : ''}</div>
      ${open ? `<div class="l2 dt">to ${esc(to)} <button class="dtb" title="Show details">${ic('chevD')}</button></div>` : `<div class="l2 sn">${esc((m.text || '').replace(/\s+/g, ' ').slice(0, 140))}</div>`}</div>
      <span class="md">${(m.files || []).length ? ic('clip') : ''} ${open ? mDate(m.date, true) : mDate(m.date)}</span>
      ${open ? `<button class="ib sm" data-r="reply" data-m="${m.id}" title="Reply">${ic('reply')}</button><button class="ib sm" data-mm="${m.id}" title="More">${ic('more')}</button>` : ''}</div>
    ${open ? `<div class="mdet"><table><tr><td>from:</td><td>${addrList([m.from])}</td></tr><tr><td>to:</td><td>${addrList(m.to)}</td></tr>${m.cc && m.cc.length ? `<tr><td>cc:</td><td>${addrList(m.cc)}</td></tr>` : ''}${m.bcc && m.bcc.length ? `<tr><td>bcc:</td><td>${addrList(m.bcc)}</td></tr>` : ''}<tr><td>date:</td><td>${new Date(m.date).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</td></tr><tr><td>subject:</td><td>${esc(m.subject)}</td></tr></table></div>
    <div class="mb">${m.html ? mailFrame(m) : `<div style="white-space:pre-wrap;word-break:break-word">${linkText(m.text)}</div>`}</div>
    ${(m.files || []).filter(f => !f.inline).length ? `<div class="mfiles">${m.files.filter(f => !f.inline).map(f => mailFileCard(m, f, tok)).join('')}</div>` : ''}` : ''}</div>`;
}

// the "⋮" menu on every message (like Gmail)
// deletes ONLY the selected message; the rest of the conversation stays (a conversation with one message is moved to the Bin)
async function delMsg(t, mid) {
  if (!mid || (t.count || 0) < 2) return tdo([t.id], 'trash');
  try { await mpost(t.id, 'delmsg', { mid }); S.mail.mails = (S.mail.mails || []).filter(x => x.id !== mid); S.mail.open.delete(mid); await mreload(); toast('Message moved to the Bin'); } catch (e) { toast(e.message, true); }
}
function msgMenu(anchor, t, mid) {
  const trashed = t.trashed || t.spam, go = (mode) => replyOpen(mode, mid);
  gmenu(anchor, [
    { t: 'Reply', f: () => go('reply') }, { t: 'Reply all', f: () => go('all') }, ...(canFwd() ? [{ t: 'Forward', f: () => go('fwd') }, ...(canBulk() ? [{ t: 'Bulk forward…', f: () => bulkOpen({ fwd: { threadId: t.id, mid }, title: t.subject }) }] : [])] : []), '-',
    { t: 'Mark as unread', f: async () => { try { await mpost(t.id, 'unread'); S.mail.sel = null; await mreload(); toast('Marked as unread'); } catch (e) { toast(e.message, true); } } },
    { t: t.important ? 'Not important' : 'Mark as important', f: () => tdo([t.id], 'important') },
    { t: 'Print', f: () => printThread(S.mail.sel && mthread(S.mail.sel) || t, mid) }, '-',
    ...(trashed ? [{ t: 'Restore', f: () => tdo([t.id], 'restore') }, ...(t.trashed ? [{ t: 'Delete forever', f: async () => { if (await gconfirm('Delete forever?')) tdo([t.id], 'purge'); } }] : [])]
      : [{ t: 'Move to Done (archive)', f: () => tdo([t.id], t.status === 'resolved' ? 'reopen' : 'archive') }, { t: 'Report spam', f: () => tdo([t.id], 'spam') }, { t: 'Delete', f: () => delMsg(t, mid) }]),
  ]);
}

// ---------- rich text editor ----------
const RTE = [['undo', 'undo', 'Undo'], ['redo', 'redo', 'Redo'], '|', ['size'], '|', ['bold', 'bold', 'Bold (Ctrl+B)'], ['italic', 'italic', 'Italic (Ctrl+I)'], ['underline', 'under', 'Underline (Ctrl+U)'], ['color'], '|', ['justifyLeft', 'alignL', 'Align left'], ['justifyCenter', 'alignC', 'Center'], ['justifyRight', 'alignR', 'Align right'], '|', ['insertOrderedList', 'ol', 'Numbered list'], ['insertUnorderedList', 'ul', 'Bulleted list'], ['quote', 'quote', 'Quote'], '|', ['strikeThrough', 'strike', 'Strikethrough'], ['link', 'link', 'Insert link'], ['image', 'pic', 'Insert picture'], ['removeFormat', 'eraser', 'Remove formatting']];
const rteBar = () => `<div class="rte-bar">${RTE.map(x => x === '|' ? '<i class="sep"></i>' : x[0] === 'size' ? `<select data-size title="Font size"><option value="3">Normal</option><option value="1">Small</option><option value="5">Large</option><option value="7">Huge</option></select>` : x[0] === 'color' ? `<button type="button" class="rb2 rbcol" data-color title="Text and background colour"><b>A</b><svg viewBox="0 0 24 24" class="rbcar"><path d="M7 10l5 5 5-5z" fill="currentColor"/></svg></button>` : `<button type="button" data-cmd="${x[0]}" title="${x[2]}">${ic(x[1])}</button>`).join('')}</div>`;
function rteWire(root, ed) {
  rtePaste(ed); rteImages(ed);
  const keep = e => e.preventDefault();
  $$('[data-cmd]', root).forEach(b => { b.onmousedown = keep; b.onclick = async () => { ed.focus(); const c = b.dataset.cmd; if (c === 'quote') document.execCommand('formatBlock', false, 'blockquote'); else if (c === 'image') rtePickPics(ed); else if (c === 'link') { const u = await gprompt('Link URL', 'https://'); if (u && /^(https?:|mailto:)/i.test(u)) document.execCommand('createLink', false, u); } else document.execCommand(c); }; });
  const sz = $('[data-size]', root); if (sz) sz.onchange = () => { ed.focus(); document.execCommand('fontSize', false, sz.value); };
  const co = $('[data-color]', root); if (co) rteColors(co, ed);
}
// Text colour + Background colour: one button, one pop-up with two palettes, exactly like Gmail's
const RTE_GREYS = ['#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#efefef', '#ffffff'];
const RTE_HUES = ['#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#9900ff', '#ff00ff'];
const RTE_SHADES = [
  ['#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#d9d2e9', '#ead1dc'], ['#ea9999', '#f9cb9c', '#ffe599', '#b6d7a8', '#a2c4c9', '#a4c2f4', '#b4a7d6', '#d5a6bd'],
  ['#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#8e7cc3', '#c27ba0'], ['#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#674ea7', '#a64d79'],
  ['#990000', '#b45f06', '#bf9000', '#38761d', '#134f5c', '#1155cc', '#351c75', '#741b47'], ['#660000', '#783f04', '#7f6000', '#274e13', '#0c343d', '#1c4587', '#20124d', '#4c1130']];
function rteColors(btn, ed) {
  const st = { fore: '#000000', back: '' };
  const sw = (c, kind) => `<button type="button" class="cp-sw" data-k="${kind}" data-c="${c}" title="${c || 'No colour'}" style="${c ? `background:${c}` : ''}"${!c ? ' data-none="1"' : ''}><svg viewBox="0 0 24 24" class="cp-ck"><path d="M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z" fill="currentColor"/></svg></button>`;
  const pal = kind => `<div class="cp-col"><div class="cp-t">${kind === 'back' ? 'Background color' : 'Text color'}</div>
    <div class="cp-row">${(kind === 'back' ? ['', ...RTE_GREYS.slice(1)] : RTE_GREYS).map(c => sw(c, kind)).join('')}</div><div class="cp-row cp-hue">${RTE_HUES.map(c => sw(c, kind)).join('')}</div>
    ${RTE_SHADES.map(r => `<div class="cp-row">${r.map(c => sw(c, kind)).join('')}</div>`).join('')}</div>`;
  const mark = pop => pop.querySelectorAll('.cp-sw').forEach(b => { const cur = b.dataset.k === 'back' ? st.back : st.fore; b.classList.toggle('on', (b.dataset.c || '') === cur); });
  let pop = null;
  const close = () => { if (!pop) return; pop.remove(); pop = null; document.removeEventListener('mousedown', out, true); document.removeEventListener('keydown', key, true); };
  const out = e => { if (pop && !pop.contains(e.target) && !btn.contains(e.target)) close(); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); ed.focus(); } };
  const apply = (kind, c) => {
    ed.focus(); try { document.execCommand('styleWithCSS', false, true); } catch {}
    if (kind === 'fore') { st.fore = c || '#000000'; document.execCommand('foreColor', false, st.fore); btn.querySelector('b').style.color = st.fore === '#000000' ? '' : st.fore; }
    else { st.back = c; document.execCommand('hiliteColor', false, c || 'transparent'); btn.querySelector('b').style.background = c || ''; }
    try { document.execCommand('styleWithCSS', false, false); } catch {}
    mark(pop);
  };
  btn.onmousedown = e => e.preventDefault();                  // keep the text selected while the palette opens
  btn.onclick = () => {
    if (pop) return close();
    pop = document.createElement('div'); pop.className = 'cp-pop'; pop.innerHTML = pal('back') + pal('fore');
    pop.onmousedown = e => e.preventDefault();
    pop.onclick = e => { const b = e.target.closest('.cp-sw'); if (b) apply(b.dataset.k, b.dataset.c); };
    document.body.appendChild(pop); mark(pop);
    const r = btn.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
    pop.style.top = (r.top - h - 8 > 8 ? r.top - h - 8 : Math.min(innerHeight - h - 8, r.bottom + 8)) + 'px';   // opens above the toolbar, like Gmail
    document.addEventListener('mousedown', out, true); document.addEventListener('keydown', key, true);
  };
}
// ---------- pictures inside the message (like Gmail): paste / drop / button, then Small | Best fit | Original size | Edit alt text | Remove ----------
ICONS.pic = '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.7"/><path d="M21 16l-5-5-8 8"/>';
const PIC_RE = /^image\/(png|jpe?g|gif|webp|bmp)$/i;
function picData(f) { // read a picture; very large ones are scaled down so the mail stays light
  return new Promise((ok, fail) => {
    const fr = new FileReader(); fr.onerror = () => fail(new Error('Could not read the picture'));
    fr.onload = () => { const src = fr.result, im = new Image(); im.onerror = () => fail(new Error('That file is not a picture'));
      im.onload = () => { const W = im.naturalWidth, H = im.naturalHeight; if (/gif/i.test(f.type) || (Math.max(W, H) <= 1600 && f.size <= 900e3)) return ok({ url: src, w: W, h: H });
        const k = Math.min(1, 1600 / Math.max(W, H)), c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); ok({ url: c.toDataURL('image/jpeg', .85), w: c.width, h: c.height }); };
      im.src = src; };
    fr.readAsDataURL(f);
  });
}
const picBest = (ed, w) => Math.max(40, Math.min(w, Math.floor(ed.clientWidth - 24) || w, 650));
async function rteInsertPics(ed, files) {
  for (const f of files) {
    if (f.size > 15e6) { toast('Pictures over 15 MB were skipped', true); continue; }
    let d; try { d = await picData(f); } catch (e) { toast(e.message, true); continue; }
    ed.focus(); const sel = getSelection();
    if (!sel.rangeCount || !ed.contains(sel.anchorNode)) { const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); sel.removeAllRanges(); sel.addRange(r); }
    const id = 'np' + Math.random().toString(36).slice(2), w = picBest(ed, d.w);
    if (!document.execCommand('insertHTML', false, `<img id="${id}" src="${d.url}" alt="${esc(f.name || 'image')}" width="${w}" style="width:${w}px;max-width:100%;height:auto">`)) ed.insertAdjacentHTML('beforeend', `<img id="${id}" src="${d.url}" alt="${esc(f.name || 'image')}" width="${w}" style="width:${w}px;max-width:100%;height:auto">`);
    const im = ed.querySelector('#' + id); if (im) { im.removeAttribute('id'); ed.dispatchEvent(new Event('input', { bubbles: true })); ed.dispatchEvent(new CustomEvent('pic-select', { detail: im })); }
  }
}
function rtePickPics(ed) {
  const sel = getSelection(), saved = sel.rangeCount && ed.contains(sel.anchorNode) ? sel.getRangeAt(0).cloneRange() : null;
  const fi = document.createElement('input'); fi.type = 'file'; fi.accept = 'image/png,image/jpeg,image/gif,image/webp,image/bmp'; fi.multiple = true;
  fi.onchange = () => { const fl = [...fi.files].filter(f => PIC_RE.test(f.type)); if (saved) { ed.focus(); const s2 = getSelection(); s2.removeAllRanges(); s2.addRange(saved); } if (fl.length) rteInsertPics(ed, fl); };
  fi.click();
}
function rteImages(ed) {
  let cur = null, ov = null;
  const fire = () => ed.dispatchEvent(new Event('input', { bubbles: true }));
  const nat = im => im.naturalWidth || +im.getAttribute('width') || im.width || 0;
  const SIZES = { best: im => picBest(ed, nat(im)), small: im => Math.min(nat(im), 320), orig: nat };
  const setW = (im, w) => { w = Math.max(24, Math.round(w)); im.setAttribute('width', w); im.removeAttribute('height'); im.style.width = w + 'px'; im.style.height = 'auto'; im.style.maxWidth = w > ed.clientWidth ? 'none' : '100%'; fire(); };
  const hide = () => { cur = null; if (ov) { ov.remove(); ov = null; } };
  const place = () => {
    if (!cur || !ed.isConnected || !cur.isConnected) return hide();
    const r0 = cur.getBoundingClientRect(); let L = r0.left, T = r0.top, R = r0.right, B = r0.bottom;
    for (let el = cur.parentElement; el && el !== document.documentElement; el = el.parentElement) {   // the frame follows only the part of the picture that is really visible: a big picture scrolled inside the message / window never draws over To, Subject or the page
      const cs = getComputedStyle(el); if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue; const q = el.getBoundingClientRect();
      if (cs.overflowX !== 'visible') { L = Math.max(L, q.left); R = Math.min(R, q.right); } if (cs.overflowY !== 'visible') { T = Math.max(T, q.top); B = Math.min(B, q.bottom); }
    }
    if (R - L < 4 || B - T < 4) { ov.style.display = 'none'; return; } ov.style.display = '';
    const r = { left: L, top: T, width: R - L, height: B - T };
    Object.assign(ov.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    const tb = $('.imgtb', ov), w = Math.round(r0.width), act = ['best', 'small', 'orig'].find(k => Math.round(SIZES[k](cur)) === w);
    $$('[data-s]', tb).forEach(b => b.classList.toggle('on', b.dataset.s === act));
    tb.style.top = Math.min(r.height + 6, innerHeight - r.top - 44) + 'px';
  };
  const select = im => {
    if (cur === im) return place(); hide(); cur = im;
    ov = document.createElement('div'); ov.className = 'imgsel';
    ov.innerHTML = `<i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i><div class="imgtb"><button type="button" data-s="small">Small</button><span>|</span><button type="button" data-s="best">Best fit</button><span>|</span><button type="button" data-s="orig">Original size</button><span>|</span><button type="button" data-a="alt">Edit alt text</button><span>|</span><button type="button" data-a="rm">Remove</button></div>`;
    document.body.appendChild(ov); place();
    ov.onmousedown = e => e.preventDefault();
    ov.onclick = async e => {
      const b = e.target.closest('button'); if (!b || !cur) return; const im2 = cur;
      if (b.dataset.s) { setW(im2, SIZES[b.dataset.s](im2)); place(); }
      else if (b.dataset.a === 'rm') { hide(); im2.remove(); fire(); ed.focus(); }
      else if (b.dataset.a === 'alt') { const v = await gprompt('Alt text (describes the picture for people who cannot see it)', im2.getAttribute('alt') || ''); if (v !== null && v !== undefined && im2.isConnected) { im2.setAttribute('alt', String(v)); fire(); } }
    };
    ov.addEventListener('pointerdown', e => { // drag a corner to resize, keeping the shape
      const h = e.target.closest('[data-h]'); if (!h || !cur) return; e.preventDefault(); const im2 = cur, x0 = e.clientX, w0 = im2.getBoundingClientRect().width, left = h.dataset.h.includes('w'); h.setPointerCapture(e.pointerId);
      const mv = ev => { setW(im2, Math.min(w0 + (left ? x0 - ev.clientX : ev.clientX - x0), 2000)); place(); };
      const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); }; h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    });
  };
  ed.addEventListener('click', e => { if (e.target.tagName === 'IMG') select(e.target); else hide(); });
  ed.addEventListener('pic-select', e => requestAnimationFrame(() => select(e.detail)));
  ed.addEventListener('keydown', e => { if (!cur) return; if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); const im = cur; hide(); im.remove(); fire(); } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 || e.key === 'Enter') hide(); });
  ed.addEventListener('drop', e => { // a picture dropped on the message body goes INTO the message (files dropped elsewhere are attached)
    const fl = [...(e.dataTransfer ? e.dataTransfer.files : [])]; if (!fl.length || !fl.every(f => PIC_RE.test(f.type))) return;
    e.preventDefault(); e.stopPropagation(); const r = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY); if (r && ed.contains(r.startContainer)) { const s2 = getSelection(); s2.removeAllRanges(); s2.addRange(r); } rteInsertPics(ed, fl);
  });
  const outside = e => { if (!ed.isConnected) { cleanup(); return; } if (cur && !ov.contains(e.target) && !(e.target.tagName === 'IMG' && ed.contains(e.target))) hide(); };
  const reflow = () => { if (!ed.isConnected) cleanup(); else if (cur) place(); };
  const cleanup = () => { hide(); document.removeEventListener('mousedown', outside, true); removeEventListener('scroll', reflow, true); removeEventListener('resize', reflow); };
  document.addEventListener('mousedown', outside, true); addEventListener('scroll', reflow, true); addEventListener('resize', reflow);
}
const plain = ed => ed.innerText.replace(/\u00a0/g, ' ').trim() || (ed.querySelector('img') ? '[image]' : ''); // a message with only a picture is not empty
// Pasting from Excel / Sheets / Word: keep the rows and columns as a real table (bordered, so it also looks right in the receiver's mail)
const PT_TD = 'border:1px solid #000;padding:2px 6px;font-family:Calibri,Arial,sans-serif;font-size:14px;';
// styles of a copied cell (inline style, bgcolor attribute, or a rule from the copied <style> block, e.g. Excel / Word classes)
function cellLook(c, doc) {
  const o = { bg: '', fg: '', bold: false, ital: false, al: '', va: '', w: '', span: '' };
  const take = st => { if (!st) return; const bg = st.backgroundColor || ''; if (bg && !/^(transparent|initial|inherit|none|windowtext)$/i.test(bg)) o.bg = bg; if (st.color && !/^(windowtext|initial|inherit)$/i.test(st.color)) o.fg = st.color; const fw = st.fontWeight; if (fw && (fw === 'bold' || +fw >= 600)) o.bold = true; if (st.fontStyle === 'italic') o.ital = true; if (st.textAlign && st.textAlign !== 'general') o.al = st.textAlign; if (st.verticalAlign) o.va = st.verticalAlign; if (st.width) o.w = st.width; };
  try { for (const sh of doc.styleSheets) for (const r of sh.cssRules || []) if (r.selectorText && r.style) { try { if (c.matches(r.selectorText)) take(r.style); } catch (e) { } } } catch (e) { }
  if (c.getAttribute('bgcolor')) o.bg = c.getAttribute('bgcolor'); take(c.style);
  if (c.getAttribute('align')) o.al = c.getAttribute('align');
  const wa = c.getAttribute('width'); if (wa && !o.w) o.w = /%$/.test(wa) ? wa : wa + 'px';
  const b = c.querySelector('b,strong'); if (b && c.textContent.trim() === b.textContent.trim()) o.bold = true;
  const f = c.querySelector('font[color]'); if (f && !o.fg) o.fg = f.getAttribute('color');
  const sp = c.querySelector('span[style*="color"]'); if (sp && !o.fg && sp.style.color) o.fg = sp.style.color;
  if (c.colSpan > 1) o.span += ` colspan="${c.colSpan}"`; if (c.rowSpan > 1) o.span += ` rowspan="${c.rowSpan}"`;
  return o;
}
function pasteTable(rows, head, looks) { // rows = array of arrays of text; looks = same shape with the colours of the copied cells
  if (looks) { const esc3 = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    return `<table style="border-collapse:collapse;border:1px solid #000"><tbody>${rows.map((r, i) => `<tr>${r.map((v, j) => { const k = (looks[i] && looks[i][j]) || {}, t = esc3(v == null ? '' : v).trim(), n = /^-?[\d,]+(\.\d+)?%?$/.test(t);
      return `<td${k.span || ''} style="${PT_TD}${k.bg ? 'background:' + k.bg + ';' : ''}${k.fg ? 'color:' + k.fg + ';' : ''}${k.bold ? 'font-weight:bold;' : ''}${k.ital ? 'font-style:italic;' : ''}${k.al ? 'text-align:' + k.al + ';' : (n ? 'text-align:right;' : '')}${k.va ? 'vertical-align:' + k.va + ';' : ''}${k.w ? 'width:' + k.w + ';' : ''}">${t || '&nbsp;'}</td>`; }).join('')}</tr>`).join('')}</tbody></table><br>`; }
  const w = Math.max(...rows.map(r => r.length)), esc2 = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<table style="border-collapse:collapse;border:1px solid #000"><tbody>${rows.map((r, i) => `<tr>${Array.from({ length: w }, (_, j) => { const v = esc2(r[j] == null ? '' : r[j]).trim(), n = /^-?[\d,]+(\.\d+)?%?$/.test(v) && v; return `<${i === 0 && head ? 'th' : 'td'} style="${PT_TD}${i === 0 && head ? 'background:#92d050;font-weight:bold;' : ''}${n ? 'text-align:right;' : ''}">${v || '&nbsp;'}</${i === 0 && head ? 'th' : 'td'}>`; }).join('')}</tr>`).join('')}</tbody></table><br>`;
}
const PO_COPY_RE = /data-po=|d3e2e0|211,\s*226,\s*224|0f766e|15,\s*118,\s*110/i; // marks of the order tables made by Find PO / P.R (hex, or the rgb() form a browser copy turns them into)
function rtePaste(ed) {
  // a link inside the message box opens with Ctrl+click (a plain click only places the cursor while typing)
  ed.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); if (a && (e.ctrlKey || e.metaKey) && /^https?:|^mailto:/i.test(a.getAttribute('href'))) { e.preventDefault(); window.open(a.href, '_blank', 'noopener'); } });
  ed.addEventListener('paste', e => {
    const cd = e.clipboardData; if (!cd) return;
    const html = cd.getData('text/html'), txt = cd.getData('text/plain');
    // Excel / Sheets also put a screenshot PNG on the clipboard next to the table, so a file being present must NOT stop us.
    // Only skip when it is a pure picture paste (a file and no table / tab-separated text).
    const hasTable = /<table[\s>]/i.test(html) || (/\t/.test(txt) && /\n/.test(txt.trim()));
    const pics = [...cd.files].filter(f => PIC_RE.test(f.type));
    if (pics.length && !hasTable) { e.preventDefault(); e.stopPropagation(); rteInsertPics(ed, pics); return; } // a picture on the clipboard (screenshot, copied image) goes into the message like Gmail
    if ([...cd.files].length && !hasTable) return;
    let out = '';
    if (/<table[\s>]/i.test(html) && PO_COPY_RE.test(html)) { // an order table copied from Find PO / P.R: paste it as it is - same layout, left aligned, with its "Click to track" link
      const doc = new DOMParser().parseFromString(html, 'text/html');
      doc.querySelectorAll('script,style,meta,link,iframe,object,embed,base').forEach(x => x.remove());
      doc.querySelectorAll('*').forEach(x => [...x.attributes].forEach(a => { if (/^on/i.test(a.name)) x.removeAttribute(a.name); }));
      doc.querySelectorAll('a[href]').forEach(a => { if (/^https?:\/\/|^mailto:/i.test(a.getAttribute('href'))) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } else a.removeAttribute('href'); });
      out = doc.body.innerHTML.replace(/<!--[\s\S]*?-->/g, '').trim() + '<br>';
    } else if (/<table[\s>]/i.test(html)) { // copied from Excel / Sheets / Word / a web page: rebuild the table cleanly from its cells
      const doc = new DOMParser().parseFromString(html, 'text/html'), t = doc.querySelector('table');
      const rows = [...t.rows].map(r => [...r.cells].map(c => c.textContent.replace(/\s+/g, ' ').trim())), looks = [...t.rows].map(r => [...r.cells].map(c => cellLook(c, doc)));
      if (rows.length && rows.some(r => r.length > 1) || rows.length > 1) out = pasteTable(rows, !!t.querySelector('th') || false, looks);
    } else if (/\t/.test(txt) && /\n/.test(txt.trim())) { // plain text with tabs between columns (what Excel gives when no table travels with it)
      const rows = txt.replace(/\r/g, '').replace(/\n+$/, '').split('\n').map(l => l.split('\t'));
      if (rows.some(r => r.length > 1)) out = pasteTable(rows, false);
    }
    if (!out) return; // anything else pastes as usual
    e.preventDefault(); e.stopPropagation(); // stop any other paste handler from inserting the picture or plain text as well
    if (!document.execCommand('insertHTML', false, out)) { // fallback if the browser refuses insertHTML
      const sel = getSelection(); if (sel && sel.rangeCount) { const r = sel.getRangeAt(0); r.deleteContents(); const tpl = document.createElement('template'); tpl.innerHTML = out; r.insertNode(tpl.content); r.collapse(false); } else ed.insertAdjacentHTML('beforeend', out);
    }
  });
}
function defSenderModal() {
  modal(`<h3>My default sender</h3><p class="hint" style="margin:0 0 12px">New messages you write start from this mailbox. You can still pick another one each time.</p>
    <div class="field"><label>Send new mail from</label><select id="ds">${S.mail.accounts.map(a => `<option value="${a.id}" ${a.id === (S.mail.defAcc || S.mail.accounts[0].id) ? 'selected' : ''}>${esc(a.label)} &lt;${esc(a.user)}&gt;</option>`).join('')}</select></div>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="ok">Save</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = close; $('#ok', bg).onclick = async () => { try { await api('/me/mail-default', { method: 'PUT', body: { accountId: $('#ds', bg).value } }); S.mail.defAcc = $('#ds', bg).value; toast('Default sender saved'); close(); } catch (e) { toast(e.message, true); } };
  });
}

// recipient chips
const MAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;
const RC_NAMES = new Map(); // email -> display name, learned from the loaded mail, team and organisations
function rcLearn() {
  const put = (e, n) => { e = String(e || '').trim().toLowerCase(); n = String(n || '').trim(); if (e && n && n.toLowerCase() !== e && !RC_NAMES.has(e)) RC_NAMES.set(e, n); };
  ((S.mail && S.mail.mails) || []).forEach(m => [m.from, ...(m.to || []), ...(m.cc || []), ...(m.bcc || [])].forEach(a => a && put(a.email, a.name)));
  ((S.mail && S.mail.threads) || []).forEach(t => put(t.whoEmail, t.who));
  if (typeof mailContacts === 'function') { try { mailContacts().forEach(c => put(c.email, c.name)); } catch (e) { } }
}
const rcName = e => RC_NAMES.get(String(e || '').trim().toLowerCase()) || '';
let RC_DRAG = null; // recipient chip being dragged: { grp, id, email }
function chipField(id, list, onChange, grp) {
  const box = document.createElement('div'); box.className = 'chips-in'; rcLearn();
  const inp0 = document.createElement('input'); inp0.type = 'text'; inp0.autocomplete = 'off'; inp0.setAttribute('aria-label', id); box.appendChild(inp0);
  const sel = new Set(); box.sel = sel;
  const chipsHtml = () => list.map((e, i) => { const ok = MAIL_RE.test(e), nm = ok ? rcName(e) : ''; return `<span class="rc ${ok ? '' : 'bad'}${nm ? ' named' : ''}${sel.has(e) ? ' sel' : ''}" draggable="true" data-ci="${i}" data-email="${esc(e)}" title="${esc(nm ? nm + ' <' + e + '>' : e)} — drag to move to To, Cc or Bcc">${ok ? mav(nm, e, 'sm') : ''}<span class="rcn">${esc(nm || e)}</span><button type="button" data-x="${i}">×</button></span>`; }).join('');
  // only the chips are redrawn; the typing line stays where it is (same element, keeps focus) so the mail never jumps and you can type the next person at once
  const draw = () => { const had = document.activeElement === inp0, g = document.querySelector('#gread'), y = g ? g.scrollTop : 0; sel.forEach(x => { if (!list.includes(x)) sel.delete(x); }); box.querySelectorAll('.rc').forEach(x => x.remove()); inp0.insertAdjacentHTML('beforebegin', chipsHtml()); if (had) inp0.focus({ preventScroll: true }); if (g && g.scrollTop !== y) g.scrollTop = y; };
  const EM_RE = /[^\s<>,;"'()\[\]]+@[^\s<>,;"'()\[\]]+\.[^\s<>,;"'()\[\]]+/g;
  const catchAddrs = v => { const found = String(v).match(EM_RE); if (!found) return false; String(v).replace(/"?([^<>",;\n]+?)"?\s*<([^<>\s]+@[^<>\s]+)>/g, (m, n, e) => { n = n.trim().replace(/^['"]+|['"]+$/g, ''); if (n && !RC_NAMES.has(e.toLowerCase())) RC_NAMES.set(e.toLowerCase(), n); return m; }); found.forEach(x => { x = x.replace(/[.:]+$/, ''); if (!list.some(y => y.toLowerCase() === x.toLowerCase())) list.push(x); }); onChange && onChange(); return true; };
  const add = v => { if (catchAddrs(v)) return; v.split(/[\s,;]+/).map(x => x.replace(/^<|>$/g, '').trim()).filter(Boolean).forEach(x => { if (!list.includes(x)) list.push(x); }); onChange && onChange(); };
  function wire() {
    const inp = inp0, commit = () => { const v = inp.value; inp.value = ''; if (v.trim()) { add(v); draw(); return true; } };
    const chipTxt = emails => emails.map(x => addrFull(rcName(x), x)).join(', ');
    const pickText = () => sel.size ? chipTxt(list.filter(x => sel.has(x))) : '';
    const dropSel = () => { for (const x of [...sel]) list.splice(list.indexOf(x), 1); sel.clear(); onChange && onChange(); draw(); };
    inp.addEventListener('paste', e => { const t = (e.clipboardData || window.clipboardData).getData('text'); EM_RE.lastIndex = 0; if (t && EM_RE.test(t)) { EM_RE.lastIndex = 0; e.preventDefault(); const v = inp.value; inp.value = ''; if (v.trim()) add(v); catchAddrs(t); draw(); } EM_RE.lastIndex = 0; });
    inp.addEventListener('keydown', e => {
      const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (mod && k === 'a' && !inp.value) { e.preventDefault(); list.forEach(x => sel.add(x)); draw(); }
      else if (mod && (k === 'c' || k === 'x') && sel.size && inp.selectionStart === inp.selectionEnd) { e.preventDefault(); mailCopy(pickText(), sel.size + ' address' + (sel.size > 1 ? 'es' : '') + ' copied'); if (k === 'x') dropSel(); }
      else if ((e.key === 'Backspace' || e.key === 'Delete') && sel.size && !inp.value) { e.preventDefault(); e.stopImmediatePropagation(); dropSel(); }
      else if (sel.size && !mod && e.key.length === 1) { sel.clear(); draw(); }
    }, true);
    box.addEventListener('contextmenu', e => {
      const c = e.target.closest('.rc[data-ci]'), a = { getBoundingClientRect: () => ({ left: e.clientX, bottom: e.clientY, top: e.clientY, right: e.clientX }) };
      if (!c) return; e.preventDefault(); const em = list[+c.dataset.ci]; if (!sel.has(em)) { sel.clear(); sel.add(em); draw(); }
      gmenu(a, [{ t: sel.size > 1 ? `Copy ${sel.size} addresses` : 'Copy address', f: () => mailCopy(pickText(), 'Copied') }, ...(sel.size === 1 ? [{ t: 'Copy email only', f: () => mailCopy(em, 'Email address copied') }] : []),
        { t: 'Cut', f: () => { mailCopy(pickText(), 'Cut'); dropSel(); } }, { t: 'Remove', f: dropSel }, '-', { t: 'Select all', f: () => { list.forEach(x => sel.add(x)); draw(); } }]);
    });
    inp.onkeydown = e => { if ([',', ';', 'Enter', ' ', 'Tab'].includes(e.key) && inp.value.trim()) { if (e.key !== 'Tab') e.preventDefault(); if (commit()) inp.focus({ preventScroll: true }); } else if (e.key === 'Backspace' && !inp.value && list.length) { list.pop(); onChange && onChange(); draw(); inp.focus({ preventScroll: true }); } };
    inp.onchange = () => { if (inp.isConnected) commit(); }; inp.onblur = () => { if (inp.isConnected) commit(); };
    box.onclick = e => { const x = e.target.closest('[data-x]'); if (x) { list.splice(+x.dataset.x, 1); onChange && onChange(); draw(); return; }
      const c = e.target.closest('.rc[data-ci]'); // click a chip = select it (Ctrl / Shift add more), then Ctrl+C copies it
      if (c) { const em = list[+c.dataset.ci]; if (e.ctrlKey || e.metaKey || e.shiftKey) { sel.has(em) ? sel.delete(em) : sel.add(em); } else { const was = sel.size === 1 && sel.has(em); sel.clear(); if (!was) sel.add(em); } draw(); inp.focus({ preventScroll: true }); return; }
      if (sel.size) { sel.clear(); draw(); } inp.focus({ preventScroll: true }); };
  }
  wire();
  // drag a chip between To / Cc / Bcc (or reorder inside one field), like Gmail
  if (grp) {
    grp[id] = { list, box, onChange, draw };
    const clear = () => Object.values(grp).forEach(g => g && g.box && g.box.classList && g.box.classList.remove('dov'));
    box.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.rc[data-ci]'); if (!c) return; RC_DRAG = { grp, id, email: list[+c.dataset.ci] }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', RC_DRAG.email); setTimeout(() => { c.classList.add('dragging'); grp.reveal && grp.reveal(); }, 0); });
    box.addEventListener('dragend', () => { RC_DRAG = null; clear(); box.querySelectorAll('.dragging').forEach(x => x.classList.remove('dragging')); });
    box.addEventListener('dragover', e => { if (!RC_DRAG || RC_DRAG.grp !== grp) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'move'; clear(); box.classList.add('dov'); });
    box.addEventListener('dragleave', e => { if (!box.contains(e.relatedTarget)) box.classList.remove('dov'); });
    box.addEventListener('drop', e => {
      if (!RC_DRAG || RC_DRAG.grp !== grp) return; e.preventDefault(); e.stopPropagation(); clear();
      const src = grp[RC_DRAG.id], email = RC_DRAG.email, from = src.list.indexOf(email); RC_DRAG = null; if (from < 0) return;
      // where to drop: before/after the chip under the pointer, else at the end
      let at = list.length; const t = e.target.closest && e.target.closest('.rc[data-ci]');
      if (t) { const r = t.getBoundingClientRect(); at = +t.dataset.ci + (e.clientX > r.left + r.width / 2 ? 1 : 0); }
      if (src.list === list) { list.splice(from, 1); if (from < at) at--; list.splice(at, 0, email); onChange && onChange(); draw(); return; }
      src.list.splice(from, 1); if (!list.includes(email)) list.splice(at, 0, email);
      src.onChange && src.onChange(); onChange && onChange(); src.draw(); draw();
    });
  }
  box.flush = () => { const i = inp0; if (i && i.value.trim()) { const v = i.value; i.value = ''; add(v); draw(); } }; draw(); return box;
}
const contactList = () => ''; // suggestions now come from the custom box in pick.js (no-reply senders hidden)
const attHtml = files => files.map((f, i) => `<span class="fchip lf" data-lf="${i}" title="Click to preview">${!f.big && f.b64 && fileKind(f.filename, f.type) === 'image' ? `<img class="fth" src="data:${esc(f.type || 'image/png')};base64,${f.b64}">` : fileIcon(f.filename, f.type, 18)} ${esc(f.filename)} <small>${fmtSize(f.size)}${f.big ? ' · sent as a link' : ''}</small><button type="button" data-rm="${i}" title="Remove">×</button></span>`).join('');

// the earlier mail that goes under a reply (the server adds it when you send): shown behind a ••• chip like Gmail
function quoteChip(ms) {
  const m = (ms || [])[(ms || []).length - 1], src = m ? String((m.text || '') + (m.chain || '')).replace(/\r/g, '').trim().slice(0, 20000) : ''; if (!src) return '';
  const nm = (m.from && m.from.name) || '', em = (m.from && m.from.email) || '', who = nm && nm !== em ? `${nm} <${em}>` : em;
  return `<button type="button" class="qdots" title="Show trimmed content" onclick="var c=this.nextElementSibling;c.hidden=!c.hidden">•••</button><div class="qchain" hidden><div>On ${esc(new Date(m.date).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }))}, ${esc(who)} wrote:</div><blockquote>${esc(src)}</blockquote></div>`;
}
// ---------- inline reply / forward ----------
function replyBox() {
  const t = mthread(S.mail.sel), r = S.mail.reply, host = $('#rbox'); if (!host || !t) return;
  const ms = S.mail.mails, ref = (r.mid && ms.find(m => m.id === r.mid)) || [...ms].reverse().find(m => m.dir === 'in') || ms[ms.length - 1];
  const isF = r.mode === 'fwd', to = [], cc = [], bcc = [], files = (S.mail.dropped || []).splice(0);
  if (isF && ref && !r.draft) {   // the attachments of the mail you forward go along automatically (if that mail has none, those of the nearest earlier mail that has some); remove any with the x
    const withF = m => (m.files || []).filter(f => f && f.name && f.name !== 'inline-image'), at = ms.indexOf(ref); let src = ref, fl = withF(ref);
    for (let k = at - 1; !fl.length && k >= 0; k--) { fl = withF(ms[k]); src = ms[k]; }
    fl.forEach(f => files.push({ filename: f.name, type: f.type || '', size: f.size || 0, fwd: { mid: src.id, i: f.i } }));
  }
  if (!isF && ref) to.push(ref.dir === 'in' ? (ref.replyTo || ref.from.email) : (ref.to[0] || {}).email || t.whoEmail);
  if (r.mode === 'all' && ref) { const me = ((S.mail.accounts.find(a => a.id === t.accountId) || {}).user || '').toLowerCase(); [...ref.to, ...ref.cc].map(x => x.email).filter(e => e && e.toLowerCase() !== me && !to.includes(e)).forEach(e => cc.push(e)); }
  const dr = r.draft; if (dr) { to.splice(0, to.length, ...dr.to); cc.splice(0, cc.length, ...dr.cc); bcc.splice(0, bcc.length, ...dr.bcc); }
  const fwdBody = isF && ref ? `<br><br><div class="fwdwrap"><div class="fwdh">---------- Forwarded message ---------<br>From: ${esc(nameOf(ref.from))} &lt;${esc(ref.from.email)}&gt;<br>Date: ${new Date(ref.date).toLocaleString()}<br>Subject: ${esc(ref.subject)}<br>To: ${addrList(ref.to)}</div><br><blockquote>${esc((ref.text || '').slice(0, 20000)).replace(/\n/g, '<br>')}</blockquote></div>` : '';
  host.innerHTML = `${contactList()}<div class="rbox"><div class="rtop">${ic(isF ? 'fwd' : r.mode === 'all' ? 'replyall' : 'reply')}<div class="rsum" id="rsum" role="button" tabindex="0" title="Click to show all recipients" ${isF ? 'hidden' : ''}></div><div class="rto" id="rtow" ${isF ? '' : 'hidden'}><span class="rtl">To</span><div id="rtoc"></div>${isF ? '<button class="lnk" id="rpk" title="Choose several people from your contacts">Contacts</button>' : ''}<button class="lnk" id="rccb" ${cc.length ? 'hidden' : ''}>Cc</button><button class="lnk" id="rbcb">Bcc</button></div></div>
    ${isF ? '<div class="hint" style="margin:2px 12px 4px">Add as many addresses as you like: each person gets their own separate mail (the others are not shown). Only the Cc / Bcc you add goes to everyone.</div>' : ''}
    <div class="rcc" id="rccw" ${cc.length ? '' : 'hidden'}><span>Cc</span><div id="rccc"></div></div>
    <div class="rcc" id="rbcw" hidden><span>Bcc</span><div id="rbcc"></div></div>
    <div class="rte-ed" id="red" contenteditable="true" role="textbox" aria-multiline="true" data-ph="Write your message…">${dr ? dr.html : fwdBody}</div>${sigPrevHtml()}${isF ? '' : quoteChip(ms)}${isF && !dr ? '<div class="fwdx"><button type="button" class="btn ghost sm" id="rfx1" title="Removes only the Forwarded message / From / Date / Subject / To lines; the rest of the mail stays">✕ Remove forwarded details</button></div>' : ''}<div class="fchips" id="rfl"></div>
    ${rteBar()}<div class="rfoot"><button class="btn primary sendb" id="rsend">Send</button><label class="ib" title="Attach files">${ic('clip')}<input type="file" id="rfi" multiple hidden></label><button type="button" class="ib" id="rq" title="Attach a quotation (adds the PDF and a short message)" style="width:auto;padding:0 10px;gap:6px;display:inline-flex;align-items:center;font-size:12.5px;font-weight:600">${ic('doc')} Quotation</button>${isF ? `<label class="hint" style="display:flex;align-items:center;gap:6px;margin-left:8px" title="Finds who handles the original sender's organization / domain (routing rules) and emails them a copy"><input type="checkbox" id="rcopy" checked> Send a copy to the person who handles this organization</label>` : ''}<span class="sp"></span><button class="ib" id="rdis" title="Discard draft">${ic('trash')}</button></div></div>`;
  const grp = {}, toBox = chipField('to', to, null, grp), ccBox = chipField('cc', cc, null, grp), bcBox = chipField('bcc', bcc, null, grp); $('#rtoc').appendChild(toBox); $('#rccc').appendChild(ccBox); $('#rbcc').appendChild(bcBox);
  const ed = $('#red'); rteWire(host, ed); if (!r.auto) { if (!isF) ed.focus({ preventScroll: true }); else toBox.querySelector('input').focus({ preventScroll: true }); }
  // Gmail-style: a reply starts as one line of names ("Name (domain), … 8 more"); click it to open To / Cc / Bcc
  const dom = e => String(e).split('@')[1] || '', lab = e => rcName(e) ? `${esc(rcName(e))} (${esc(dom(e))})` : esc(e);
  const sumDraw = () => { const all = [...to, ...cc]; $('#rsum').innerHTML = all.slice(0, 4).map(lab).join(', ') + (all.length > 4 ? `<span class="rmore">${all.length - 4} more</span>` : ''); };
  let coll = !isF; if (coll) { sumDraw(); $('#rccw').hidden = true; }
  const expand = () => { if (!coll) return; coll = false; $('#rsum').hidden = true; $('#rtow').hidden = false; $('#rccw').hidden = !cc.length; $('#rbcw').hidden = !bcc.length; $('#rccb').hidden = cc.length > 0; $('#rbcb').hidden = bcc.length > 0; };
  host.expand = expand; $('#rsum').onclick = () => { expand(); toBox.querySelector('input').focus(); };
  if (dr && !isF) expand(); // a saved reply opens with its recipients showing
  $('#rsum').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#rsum').onclick(); } };
  $('#rccb').onclick = () => { expand(); $('#rccw').hidden = false; $('#rccb').hidden = true; ccBox.querySelector('input').focus(); };
  $('#rbcb').onclick = () => { expand(); $('#rbcw').hidden = false; $('#rbcb').hidden = true; bcBox.querySelector('input').focus(); };
  grp.reveal = () => { if ($('#rccw').hidden) { $('#rccw').hidden = false; $('#rccb').hidden = true; } if ($('#rbcw').hidden) { $('#rbcw').hidden = false; $('#rbcb').hidden = true; } };
  const drawF = () => { $('#rfl').innerHTML = attHtml(files); }; drawF();
  if ($('#rpk')) $('#rpk').onclick = async () => { await bookLoad(); bookPick(em => { if (!em.length) return; const i = toBox.querySelector('input'); i.value = em.join(', '); toBox.flush(); }); };
  { const x1 = $('#rfx1'); if (x1) x1.onclick = () => { ed.querySelectorAll('.fwdh').forEach(n => n.remove()); touched = true; x1.remove(); }; }
  $('#rfl').onclick = e => { const x = e.target.closest('[data-rm]'); if (x) { files.splice(+x.dataset.rm, 1); drawF(); return; } const l = e.target.closest('[data-lf]'); if (l) { const f = files[+l.dataset.lf]; if (f && f.fwd) window.open(mailFileUrl(f.fwd.mid, f.fwd.i, S.token), '_blank'); else previewLocal(files, +l.dataset.lf); } };
  $('#rfi').onchange = async e => { files.push(...await mailTakeFiles(e.target.files)); e.target.value = ''; drawF(); };
  const qts = []; $('#rq').onclick = () => qtMailPick(p => qtMailApply(p, { files, qts, to: () => to, addTo: e => { to.push(e); grp.to.draw(); if (coll) sumDraw(); }, ed, redraw: drawF }));
  mailDropZone(host.querySelector('.rbox'), async fl => { files.push(...await mailTakeFiles(fl)); drawF(); });
  // the reply is kept as a draft while it is written (like Gmail): after a pause in typing, and when you leave the conversation
  let dId = dr ? dr.id : '', tmr = 0, touched = false, savingP = Promise.resolve();
  const subj = /^(re|fwd?):/i.test(t.subject) ? t.subject : (isF ? 'Fwd: ' : 'Re: ') + t.subject;
  const saveNow = () => { clearTimeout(tmr); tmr = 0; if (r.closed || !touched) return savingP; const body = { accountId: t.accountId, to: [...to], cc: [...cc], bcc: [...bcc], subject: subj, html: ed.innerHTML, threadId: t.id, replyMode: r.mode, mid: r.mid || '' };
    savingP = savingP.then(async () => { if (r.closed) return; const d = await api('/mailbox/drafts', { method: 'POST', body: { ...body, id: dId } }); dId = d.id; draftCache(d); }).catch(() => {}); return savingP; };
  const dropDraft = () => { r.closed = true; clearTimeout(tmr); if (dId) S.mail.drafts = (S.mail.drafts || []).filter(x => x.id !== dId); return savingP.then(() => { if (dId) return api('/mailbox/drafts/' + dId, { method: 'DELETE' }).then(() => { S.mail.drafts = S.mail.drafts.filter(x => x.id !== dId); if (S.view === 'mail' && $('#grail')) gmRail(); }); }).catch(() => {}); };
  r.flush = saveNow; ed.addEventListener('input', () => { touched = true; clearTimeout(tmr); tmr = setTimeout(saveNow, 1500); });
  $('#rdis').onclick = () => { dropDraft(); replyClose(); };
  const send = async () => {
    if (S.mail.up) return toast('A large file is still uploading — wait until it finishes', true);
    if (r.sending) return; toBox.flush(); ccBox.flush(); bcBox.flush(); const b = $('#rsend'); if (!plain(ed) && !isF) return toast('The message is empty', true);
    r.sending = true; b.disabled = true; b.textContent = 'Sending…'; clearTimeout(tmr);
    try { const sent = await api(`/mailbox/${t.id}/reply`, { method: 'POST', body: { text: plain(ed) || '(forwarded)', html: ed.innerHTML, replyAll: false, forward: isF, copyHandler: isF ? !!($('#rcopy') && $('#rcopy').checked) : undefined, to: to.join(','), cc: cc.join(','), bcc: bcc.join(','), attachments: files } }); qts.forEach(id => api((String(id).startsWith('erp:') ? '/erpquotes/' + String(id).slice(4) : '/quotes/' + id) + '/marksent', { method: 'POST', body: { to: [...to, ...cc].join(', ') } }).catch(() => {})); S.mail.reply = null; await dropDraft(); const hc = sent && sent.handlerCopy; toast(isF ? (hc ? (hc.emailed ? `Forwarded — a copy was emailed to ${hc.name}${hc.org ? ' (' + hc.org + ')' : ''}` : `Forwarded — ${hc.name} can now see it in Mail (add their email in Team to also email a copy)`) : 'Message forwarded') : 'Message sent'); openMail(t.id); }
    catch (err) { r.sending = false; toast(err.message, true); b.disabled = false; b.textContent = 'Send'; }
  };
  $('#rsend').onclick = send; ed.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') send(); };
  if (!r.auto) setTimeout(() => $('#rbox') && $('#rbox').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 30);
}

// ---------- compose window (floating, bottom-right like Gmail) ----------
function compose(pre = {}) {
  if (!S.mail.accounts.length) return toast('Connect a mailbox first', true);
  if (S.mail.cw) { S.mail.cw.min = false; return cwDraw(); }
  const d = pre.draft; S.mail.cw = { min: false, max: false, draftId: d ? d.id : '', from: (d && d.accountId) || pre.from || (S.mail.accounts.some(a => a.id === S.mail.defAcc) ? S.mail.defAcc : S.mail.accounts[0].id), to: d ? [...d.to] : pre.to ? [pre.to] : [], cc: d ? [...d.cc] : [], bcc: d ? [...d.bcc] : [], showCc: !!(d && d.cc.length), showBcc: !!(d && d.bcc.length), subject: d ? d.subject : pre.subject || '', html: d ? d.html : pre.html || '', files: [] };
  cwDraw(true);
}
function cwSave(c, ed) {
  const html = ed ? ed.innerHTML : c.html, body = { accountId: c.from, to: [...c.to], cc: [...c.cc], bcc: [...c.bcc], subject: c.subject, html };
  c.saveP = (c.saveP || Promise.resolve()).then(async () => { if (c.dead || (c.sending && !c.closing)) return; const d = await api('/mailbox/drafts', { method: 'POST', body: { ...body, id: c.draftId } }); c.draftId = d.id; draftCache(d); }).catch(() => {});
  return c.saveP;
}
async function cwClose(force, discard) {
  const c = S.mail.cw; if (!c) return; const ed = $('#cwed'), has = c.to.length || c.subject || (ed && plain(ed)) || c.files.length;
  if (discard && has && !await gconfirm('Discard this draft?')) return;
  clearTimeout(c.auto); const html = ed ? ed.innerHTML : c.html; c.html = html;
  S.mail.cw = null; const w = $('#cwin'); w && w.remove();
  if (!force && !discard && has) { // like Gmail: closing keeps a draft
    cwSave(c, { innerHTML: html }).then(() => { if (!c.dead) { toast(c.files.length ? 'Draft saved (attachments are not kept in drafts)' : 'Draft saved'); return mailExtraRefresh(); } }); return;
  }
  c.dead = true; await c.saveP; // sent or discarded: the draft (also one saved while typing) goes
  if (c.draftId) api('/mailbox/drafts/' + c.draftId, { method: 'DELETE' }).then(mailExtraRefresh).catch(() => {});
}
function cwDraw(focus) {
  const c = S.mail.cw; if (!c) return; let w = $('#cwin');
  if (!w) { w = document.createElement('div'); w.id = 'cwin'; document.body.appendChild(w); }
  else { const ed = $('#cwed'); if (ed) c.html = ed.innerHTML; }
  w.className = `cwin ${c.min ? 'min' : ''} ${c.max ? 'max' : ''}`;
  const multi = S.mail.accounts.length > 1, showFrom = multi && (c.showFrom || c.from !== S.mail.defAcc); // like Gmail: the From row only appears when it matters (another sender is chosen, or you asked for it)
  w.innerHTML = `${contactList()}<div class="cw-h" id="cwh"><b>${esc(c.subject || 'New Message')}</b><span class="sp"></span><button class="ib sm" id="cwm" title="Minimize">${ic('min')}</button><button class="ib sm" id="cwx" title="${c.max ? 'Exit full screen' : 'Full screen'}">${ic('max')}</button><button class="ib sm" id="cwc" title="Close">${ic('x')}</button></div>
    <div class="cw-b">${showFrom ? `<div class="cw-r"><span>From</span><select id="cwf" title="Send from">${S.mail.accounts.map(a => `<option value="${a.id}" ${a.id === c.from ? 'selected' : ''}>${esc(a.label)} &lt;${esc(a.user)}&gt;</option>`).join('')}</select></div>` : ''}
      <div class="cw-r"><span>To</span><div class="grow" id="cwto"></div><span class="tg">${multi && !showFrom ? `<button class="lnk" id="cwfr" title="Send from another mailbox">From</button>` : ''}<button class="lnk" id="cwcc" ${c.showCc ? 'hidden' : ''}>Cc</button><button class="lnk" id="cwbc" ${c.showBcc ? 'hidden' : ''}>Bcc</button></span></div>
      <div class="cw-r" id="cwccr" ${c.showCc ? '' : 'hidden'}><span>Cc</span><div class="grow" id="cwcc2"></div></div><div class="cw-r" id="cwbcr" ${c.showBcc ? '' : 'hidden'}><span>Bcc</span><div class="grow" id="cwbc2"></div></div>
      <div class="cw-r"><input type="text" id="cwsub" placeholder="Subject" value="${esc(c.subject)}" autocomplete="off"></div>
      <div class="rte-ed cw-ed" id="cwed" contenteditable="true" role="textbox" aria-multiline="true">${c.html}</div>${sigPrevHtml()}<div class="fchips" id="cwfl">${attHtml(c.files)}</div>
      <div class="cw-drop" id="cwdrop">Drop files here to attach</div>${rteBar()}
      <div class="rfoot"><div class="split"><button class="btn primary sendb" id="cws">Send</button><button class="btn primary sch" id="cwsch" title="More send options">${ic('chevD')}</button></div><label class="ib" title="Attach files">${ic('clip')}<input type="file" id="cwfi" multiple hidden></label><button type="button" class="ib" id="cwq" title="Attach a quotation (adds the PDF, the company's email and a short message)" style="width:auto;padding:0 10px;gap:6px;display:inline-flex;align-items:center;font-size:12.5px;font-weight:600">${ic('doc')} Quotation</button><span class="hint">Ctrl+Enter to send</span><span class="sp"></span><button class="ib" id="cwd" title="Discard draft">${ic('trash')}</button></div></div>`;
  const ed = $('#cwed'); rteWire(w, ed);
  const auto = () => { clearTimeout(c.auto); c.auto = setTimeout(() => { if (S.mail.cw !== c || c.dead || c.sending) return; const e2 = $('#cwed'); if (c.to.length || c.subject || (e2 && plain(e2))) cwSave(c, e2); }, 1500); };
  const grp = {}, to = chipField('to', c.to, auto, grp), cc = chipField('cc', c.cc, auto, grp), bc = chipField('bcc', c.bcc, auto, grp); ed.addEventListener('input', auto); $('#cwto').appendChild(to); $('#cwcc2').appendChild(cc); $('#cwbc2').appendChild(bc);
  $('#cwsub').oninput = e => { c.subject = e.target.value; $('b', $('#cwh')).textContent = c.subject || 'New Message'; auto(); };
  if ($('#cwf')) { $('#cwf').onchange = e => { c.from = e.target.value; star(); };
    const row = $('#cwf').closest('.cw-r'), sb = document.createElement('button'); sb.type = 'button'; sb.className = 'btn sm'; sb.style.marginLeft = '8px'; row.append(sb);
    const star = () => { const is = S.mail.defAcc === c.from; sb.textContent = is ? '★ My default' : '☆ Make default'; sb.disabled = is; }; star();
    sb.onclick = async () => { try { await api('/me/mail-default', { method: 'PUT', body: { accountId: c.from } }); S.mail.defAcc = c.from; star(); toast('Saved: new messages will start from this mailbox'); } catch (e) { toast(e.message, true); } }; }
  grp.reveal = () => { if (!c.showCc) { c.showCc = true; $('#cwccr').hidden = false; $('#cwcc').hidden = true; } if (!c.showBcc) { c.showBcc = true; $('#cwbcr').hidden = false; $('#cwbc').hidden = true; } };
  if ($('#cwfr')) $('#cwfr').onclick = () => { c.showFrom = true; c.html = ed.innerHTML; cwDraw(); };
  $('#cwcc').onclick = () => { c.showCc = true; $('#cwccr').hidden = false; $('#cwcc').hidden = true; cc.querySelector('input').focus(); };
  $('#cwbc').onclick = () => { c.showBcc = true; $('#cwbcr').hidden = false; $('#cwbc').hidden = true; bc.querySelector('input').focus(); };
  $('#cwm').onclick = () => { c.html = ed.innerHTML; c.min = !c.min; cwDraw(); }; $('#cwh').onclick = e => { if (c.min && !e.target.closest('button')) { c.min = false; cwDraw(); } };
  $('#cwx').onclick = () => { c.html = ed.innerHTML; c.max = !c.max; cwDraw(); };
  $('#cwc').onclick = () => cwClose();
  $('#cwd').onclick = () => cwClose(false, true);
  const addFiles = async fl => { c.files.push(...await mailTakeFiles(fl)); $('#cwfl').innerHTML = attHtml(c.files); };
  $('#cwq').onclick = () => qtMailPick(p => qtMailApply(p, { files: c.files, qts: c.qts || (c.qts = []), to: () => c.to, addTo: e => { c.to.push(e); grp.to.draw(); }, subject: () => c.subject, setSubject: t => { c.subject = t; $('#cwsub').value = t; $('b', $('#cwh')).textContent = t; }, ed, redraw: () => { $('#cwfl').innerHTML = attHtml(c.files); } }));
  $('#cwfi').onchange = async e => { await addFiles(e.target.files); e.target.value = ''; };
  $('#cwfl').onclick = e => { const x = e.target.closest('[data-rm]'); if (x) { c.files.splice(+x.dataset.rm, 1); $('#cwfl').innerHTML = attHtml(c.files); return; } const l = e.target.closest('[data-lf]'); if (l) previewLocal(c.files, +l.dataset.lf); };
  w.ondragover = e => { e.preventDefault(); w.classList.add('over'); }; w.ondragleave = () => w.classList.remove('over'); w.ondrop = async e => { e.preventDefault(); w.classList.remove('over'); await addFiles(e.dataTransfer.files); };
  const check = () => {
    if (S.mail.up) return toast('A large file is still uploading — wait until it finishes', true), false;
    to.flush(); cc.flush(); bc.flush(); const bad = [...c.to, ...c.cc, ...c.bcc].find(x => !MAIL_RE.test(x));
    if (!c.to.length) return toast('Add at least one recipient', true), false; if (bad) return toast(`"${bad}" is not a valid email address`, true), false;
    if (!plain(ed) && !c.files.length) return toast('The message is empty', true), false; return true;
  };
  const later = async at => {
    if (!check()) return; try { await api('/mailbox/scheduled', { method: 'POST', body: { accountId: c.from, to: c.to, cc: c.cc, bcc: c.bcc, subject: c.subject || '(no subject)', text: plain(ed) || '(attachment)', html: ed.innerHTML, attachments: c.files, sendAt: at } }); toast('Scheduled for ' + new Date(at).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })); cwClose(true); mailExtraRefresh(); } catch (err) { toast(err.message, true); }
  };
  $('#cwsch').onclick = e => {
    const at = (d, h) => { const x = new Date(); x.setDate(x.getDate() + d); x.setHours(h, 0, 0, 0); return +x; }, mon = (() => { const x = new Date(); x.setDate(x.getDate() + ((8 - x.getDay()) % 7 || 7)); x.setHours(8, 0, 0, 0); return +x; })();
    gmenu(e.currentTarget, [{ t: 'Tomorrow morning — 8:00', f: () => later(at(1, 8)) }, { t: 'Tomorrow afternoon — 1:00 PM', f: () => later(at(1, 13)) }, { t: 'Monday morning — 8:00', f: () => later(mon) }, '-', { t: 'Pick date & time…', f: () => { const d = new Date(Date.now() + 36e5); d.setMinutes(0, 0, 0); const v = new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); modal(`<h3>Schedule send</h3><div class="field"><label>Send at</label><input type="datetime-local" id="sat" value="${v}"></div><div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="ok">Schedule</button></div>`, (bg, close) => { $('#cx', bg).onclick = close; $('#ok', bg).onclick = () => { const t = new Date($('#sat', bg).value).getTime(); close(); later(t); }; }); } }]);
  };
  const send = async () => {
    if (c.sending || c.dead) return; // one click / Ctrl+Enter = one mail, never twice
    if (!check()) return; c.sending = true; clearTimeout(c.auto); const bad = [...c.to, ...c.cc, ...c.bcc].find(x => !MAIL_RE.test(x));
    if (!c.subject.trim() && !await gconfirm('Send this message without a subject?')) { c.sending = false; return; }
    const b = $('#cws'); b.disabled = true; b.textContent = 'Sending…';
    try { await api('/mailbox/new', { method: 'POST', body: { accountId: c.from, to: c.to, cc: c.cc, bcc: c.bcc, subject: c.subject, text: plain(ed) || '(attachment)', html: ed.innerHTML, attachments: c.files } }); (c.qts || []).forEach(id => api((String(id).startsWith('erp:') ? '/erpquotes/' + String(id).slice(4) : '/quotes/' + id) + '/marksent', { method: 'POST', body: { to: [...c.to, ...c.cc].join(', ') } }).catch(() => {})); cwClose(true); toast('Message sent'); }
    catch (err) { c.sending = false; toast(err.message, true); b.disabled = false; b.textContent = 'Send'; }
  };
  $('#cws').onclick = send; ed.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') send(); };
  if (focus) to.querySelector('input').focus();
}
// ---------- Gmail keyboard shortcuts (press ? for the full list) ----------
const KB = { g: 0, star: 0 };
const KB_GO = { i: 'inbox', s: 'star', t: 'sent', d: 'drafts', a: 'all', u: 'unassigned', b: 'trash', p: 'spam', m: 'important', c: 'scheduled', e: 'done' };
const KB_HELP = [
  ['While writing (compose window & reply box)', [['Ctrl+Shift+C', 'Add Cc'], ['Ctrl+Shift+B', 'Add Bcc'], ['Ctrl+Shift+F', 'Change the From address'], ['Ctrl+Enter', 'Send'], ['Ctrl+Shift+D', 'Discard draft'], ['Esc', 'Save draft and close (compose window)'], ['Ctrl+K', 'Insert link'], ['Ctrl+B / I / U', 'Bold / italic / underline'], ['Ctrl+Shift+7 / 8', 'Numbered / bulleted list'], ['Ctrl+Shift+9', 'Quote'], ['Ctrl+Shift+L / E / R', 'Align left / centre / right'], ['Ctrl+Shift+5 / 6', 'Smaller / larger text'], ['Ctrl+[ / Ctrl+]', 'Outdent / indent'], ['Ctrl+\\', 'Remove formatting'], ['Ctrl+Z / Ctrl+Y', 'Undo / redo']]],
  ['Jump to (press g, then…)', [['g  i', 'Inbox'], ['g  s', 'Starred'], ['g  t', 'Sent'], ['g  d', 'Drafts'], ['g  c', 'Scheduled'], ['g  e', 'Done'], ['g  m', 'Important'], ['g  p', 'Spam'], ['g  b', 'Bin'], ['g  a', 'All mail (admin)'], ['g  u', 'Unassigned (admin)'], ['g  l', 'A label…']]],
  ['Compose & search', [['c', 'Compose'], ['d', 'Compose, full screen'], ['/', 'Search mail'], ['?', 'This help'], ['Shift+N', 'Refresh mail']]],
  ['In the list', [['j / k', 'Cursor down / up (older / newer)'], ['o  or  Enter', 'Open conversation'], ['x', 'Select / unselect'], ['s', 'Star / unstar'], ['e  or  y', 'Mark done (archive)'], ['#  or  Delete', 'Move to Bin'], ['!', 'Report spam'], ['Shift+I / Shift+U', 'Mark as read / unread'], ['+  or  =', 'Mark important / not important'], ['l', 'Label as…'], ['*  then  a n r u s', 'Select all / none / read / unread / starred'], ['Esc', 'Clear selection']]],
  ['In a conversation', [['j / k', 'Older / newer conversation'], ['u', 'Back to the list'], ['n / p', 'Next / previous message'], ['o  or  Enter', 'Open / close the current message'], ['Tab, then Enter', 'Go to an attachment and open it'], [';  /  :', 'Expand / collapse all messages'], ['r', 'Reply'], ['a', 'Reply all'], ['f', 'Forward'], ['e  or  y', 'Mark done (archive)'], ['[  /  ]', 'Archive and go to newer / older'], ['#  or  Delete', 'Move to Bin'], ['!', 'Report spam'], ['s', 'Star'], ['Shift+U', 'Mark as unread'], ['l', 'Label as…'], ['Esc', 'Back to the list']]],
];
function kbHelp() {
  const old = document.querySelector('.kbm'); if (old) return old.remove();
  const sec = ([h, rows]) => `<div class="kbs"><h4>${esc(h)}</h4>${rows.map(([k, d]) => `<div class="r"><span>${esc(d)}</span><span class="ks">${k.split(/\s{2,}/).map(x => /^(then|or|\/)$/i.test(x) ? `<em>${x}</em>` : `<kbd>${esc(x)}</kbd>`).join('')}</span></div>`).join('')}</div>`;
  const bg = modal(`<h3>Keyboard shortcuts</h3><div class="hint" style="margin:-4px 0 12px">On a Mac use ⌘ instead of Ctrl. Single-key shortcuts work when you are not typing in a box.</div><div class="kbh">${KB_HELP.map(sec).join('')}</div><div class="acts"><button class="btn primary" id="kbx">Close</button></div>`, (b, close) => { $('#kbx', b).onclick = close; });
  bg.classList.add('kbm');
}
const KB_LIST = () => visible().slice(S.mail.page * PAGE, S.mail.page * PAGE + PAGE);
const kbTyping = el => !!(el && el.closest && el.closest('input:not([type=checkbox]):not([type=radio]),textarea,select,[contenteditable]'));
const kbBusy = () => !!document.querySelector('.modal-bg,.pv,.gmenu,.sopt,.rsug');
const kbTargets = () => S.mail.sel ? [S.mail.sel] : S.mail.chk.size ? [...S.mail.chk] : (S.mail.cur && mthread(S.mail.cur) ? [S.mail.cur] : []);
function kbCursor(id) {
  S.mail.cur = id || ''; document.querySelectorAll('#gmain .gr').forEach(r => r.classList.toggle('cur', r.dataset.id === S.mail.cur));
  const r = id && document.querySelector(`#gmain .gr[data-id="${id}"]`); if (r) r.scrollIntoView({ block: 'nearest' });
}
function kbMove(d) {
  const ids = KB_LIST().map(t => t.id); if (!ids.length) return;
  let i = ids.indexOf(S.mail.cur); i = i < 0 ? (d > 0 ? 0 : ids.length - 1) : i + d;
  if (i >= ids.length) { if (S.mail.page < Math.ceil(visible().length / PAGE) - 1) { S.mail.page++; S.mail.cur = ''; gmList(); return kbMove(1); } i = ids.length - 1; }
  if (i < 0) { if (S.mail.page > 0) { S.mail.page--; S.mail.cur = ''; gmList(); return kbMove(-1); } i = 0; }
  kbCursor(ids[i]);
}
function kbConv(d) { const vis = visible(), i = vis.findIndex(x => x.id === S.mail.sel), n = vis[i + d]; if (i >= 0 && n) openMail(n.id); }
function kbMsg(d) {
  const ms = S.mail.mails; if (!S.mail.sel || !ms.length) return;
  let i = ms.findIndex(m => m.id === S.mail.mcur); i = i < 0 ? (d > 0 ? 0 : ms.length - 1) : Math.max(0, Math.min(ms.length - 1, i + d));
  const id = S.mail.mcur = ms[i].id;
  document.querySelectorAll('#gread .mh').forEach(x => x.classList.toggle('mcur', x.dataset.tg === id));
  const el = document.querySelector(`#gread .mh[data-tg="${id}"]`); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function kbRedrawThread(fn) {
  if (S.mail.reply) return toast('Send or discard your reply first', true);
  const g = $('#gread'), y = g ? g.scrollTop : 0; fn(); gmThread(); if ($('#gread')) $('#gread').scrollTop = y;
}
async function kbReply(mode) {
  const id = S.mail.sel || S.mail.cur; if (!id || !mthread(id)) return;
  if (S.mail.reply && S.mail.sel) { const ed = $('#red'); if (ed) ed.focus(); return; }
  if (!S.mail.sel) await openMail(id);
  if (!S.mail.mails.length) return;
  replyOpen(mode, S.mail.mcur || '');
}
function kbFolder(f) { S.mail.folder = f; S.mail.q = ''; if ($('#mq')) $('#mq').value = ''; if ($('#mclr')) $('#mclr').hidden = true; S.mail.sel = null; S.mail.page = 0; S.mail.chk.clear(); S.mail.cur = ''; S.mail.drawer = false; gmRender(); }
function kbGo(k) {
  if (k === 'l') { const lb = allLabels(); if (!lb.length) { toast('No labels yet'); return true; } gmenu(document.querySelector('.gm-title') || document.body, lb.map(l => ({ t: l, dot: hue(l), f: () => kbFolder('label:' + l) }))); return true; }
  const f = KB_GO[k]; if (!f) return false;
  if ((f === 'all' || f === 'unassigned') && !isAdmin()) { toast('Only admins can open that folder', true); return true; }
  kbFolder(f); return true;
}
function kbSelect(k) {
  if (S.mail.sel) return false; const list = KB_LIST(), sel = S.mail.chk, pick = fn => { sel.clear(); list.filter(fn).forEach(t => sel.add(t.id)); };
  if (k === 'a') pick(() => true); else if (k === 'n') sel.clear(); else if (k === 'r') pick(t => !t.unread); else if (k === 'u') pick(t => t.unread); else if (k === 's') pick(t => t.starred); else return false;
  gmList(); return true;
}
async function kbAct(act) {
  const ids = kbTargets(); if (!ids.length) return;
  const inThread = !!S.mail.sel;
  if (['archive', 'trash', 'spam'].includes(act) && !inThread && ids.length === 1 && ids[0] === S.mail.cur) { const l = KB_LIST().map(t => t.id), i = l.indexOf(ids[0]); S.mail.cur = l[i + 1] || l[i - 1] || ''; }
  if (act === 'archive') return tdo(ids, S.mail.folder === 'done' ? 'reopen' : 'archive');
  if (act === 'spam') return tdo(ids, S.mail.folder === 'spam' ? 'restore' : 'spam');
  if (act === 'unread') { if (inThread) S.mail.sel = null; await tdo(ids, 'unread'); return toast('Marked as unread'); }
  if (act === 'important') return tdo(ids, 'important');
  if (act === 'label') return labelMenu(document.querySelector('#mal') || document.querySelector('#gmain .gm-tools') || document.body, ids);
  return tdo(ids, act); // trash, star, read
}
function kbCompose(e, root, isCw) {
  const c = e.code, sh = e.shiftKey, ed = root.querySelector('.rte-ed'), q = s => root.querySelector(s);
  const cmd = n => { const b = q(`[data-cmd="${n}"]`); if (b) b.click(); return true; };
  const field = (btn, inp) => { const rb = document.getElementById('rbox'); if (rb && rb.expand) rb.expand(); const b = q(btn); if (b && !b.hidden) b.click(); else { const i = q(inp); if (i) i.focus(); } return true; };
  if (sh && c === 'KeyC') return field(isCw ? '#cwcc' : '#rccb', isCw ? '#cwcc2 input' : '#rccc input');
  if (sh && c === 'KeyB') return field(isCw ? '#cwbc' : '#rbcb', isCw ? '#cwbc2 input' : '#rbcc input');
  if (sh && c === 'KeyF') { const f = q('#cwf'); if (f) { f.focus(); return true; } return false; }
  if (sh && c === 'KeyD') { const b = q(isCw ? '#cwd' : '#rdis'); if (b) b.click(); return true; }
  if (!sh && c === 'KeyK') return cmd('link');
  if (!sh && (c === 'Enter' || c === 'NumpadEnter')) { if (e.target.id === 'cwed' || e.target.id === 'red') return false; const b = q(isCw ? '#cws' : '#rsend'); if (b) b.click(); return true; }
  if (sh && c === 'Digit7') return cmd('insertOrderedList'); if (sh && c === 'Digit8') return cmd('insertUnorderedList'); if (sh && c === 'Digit9') return cmd('quote');
  if (sh && c === 'KeyL') return cmd('justifyLeft'); if (sh && c === 'KeyE') return cmd('justifyCenter'); if (sh && c === 'KeyR') return cmd('justifyRight');
  if (sh && (c === 'Digit5' || c === 'Digit6')) { const sz = q('[data-size]'); if (!sz || !ed) return false; const o = ['1', '3', '5', '7'], i = Math.max(0, Math.min(3, o.indexOf(sz.value) + (c === 'Digit6' ? 1 : -1))); sz.value = o[i]; ed.focus(); document.execCommand('fontSize', false, o[i]); return true; }
  if (!sh && c === 'Backslash') return cmd('removeFormat');
  if (!sh && (c === 'BracketRight' || c === 'BracketLeft')) { if (ed) ed.focus(); document.execCommand(c === 'BracketRight' ? 'indent' : 'outdent'); return true; }
  return false;
}
document.addEventListener('keydown', e => {
  if (S.view !== 'mail' || !document.getElementById('gm')) return;
  const T = e.target instanceof Element ? e.target : document.body, k = e.key, mod = e.ctrlKey || e.metaKey;
  const help = document.querySelector('.kbm');
  if (help && (k === 'Escape' || (k === '?' && !kbTyping(T)))) { e.preventDefault(); help.remove(); return; }
  // ---- while writing: compose window / reply box ----
  const cwEl = document.getElementById('cwin'), inCw = !!T.closest('#cwin'), inRb = !!T.closest('#rbox');
  const root = inCw ? cwEl : inRb ? document.getElementById('rbox') : (mod && e.shiftKey && cwEl && ['KeyC', 'KeyB'].includes(e.code) ? cwEl : null);
  if (root && mod && !e.altKey) { if (kbCompose(e, root, root === cwEl)) { e.preventDefault(); e.stopPropagation(); } return; }
  if (inCw && k === 'Escape' && !kbBusy()) { e.preventDefault(); cwClose(); return; }
  // ---- everywhere else: single keys (not while typing) ----
  if (kbTyping(T) || mod || e.altKey || kbBusy()) return;
  const now = Date.now(), inThread = !!S.mail.sel, lk = k.toLowerCase();
  if (KB.g && now - KB.g < 1500) { KB.g = 0; if (kbGo(lk)) e.preventDefault(); return; }
  if (KB.star && now - KB.star < 1500) { KB.star = 0; if (kbSelect(lk)) e.preventDefault(); return; }
  KB.g = KB.star = 0;
  const fc = (k === 'Enter' || k === ' ') && T.closest && T.closest('.fcard'); // Tab to an attachment, Enter opens it (like Gmail)
  if (fc && !T.closest('a,button')) { e.preventDefault(); e.stopPropagation(); previewMail(fc.dataset.pv, +fc.dataset.i); return; }
  if (k === 'Enter' && T.closest('button,a,summary')) return;
  let hit = true;
  switch (k) {
    case 'c': compose(); break;
    case 'd': compose(); if (S.mail.cw) { S.mail.cw.max = true; cwDraw(true); } break;
    case '/': { const q = $('#mq'); if (q) q.focus(); else hit = false; break; }
    case '?': kbHelp(); break;
    case 'g': KB.g = now; break;
    case '*': KB.star = now; break;
    case 'ArrowDown': if (inThread) hit = false; else kbMove(1); break; // list: ↓ / ↑ move to the next / previous mail, Enter opens it (inside a mail the arrows just scroll)
    case 'ArrowUp': if (inThread) hit = false; else kbMove(-1); break;
    case 'j': inThread ? kbConv(1) : kbMove(1); break;
    case 'k': inThread ? kbConv(-1) : kbMove(-1); break;
    case 'n': inThread ? kbMsg(1) : hit = false; break;
    case 'p': inThread ? kbMsg(-1) : hit = false; break;
    case 'o': case 'Enter':
      if (inThread) { const id = S.mail.mcur; if (id) kbRedrawThread(() => { S.mail.open.has(id) ? S.mail.open.delete(id) : S.mail.open.add(id); }); else hit = false; }
      else if (S.mail.cur && mthread(S.mail.cur)) openMail(S.mail.cur); else hit = false; break;
    case ';': if (inThread) kbRedrawThread(() => S.mail.mails.forEach(m => S.mail.open.add(m.id))); else hit = false; break;
    case ':': if (inThread) kbRedrawThread(() => S.mail.open.clear()); else hit = false; break;
    case 'u': if (inThread) { S.mail.sel = null; gmRender(); } else mreload().catch(x => toast(x.message, true)); break;
    case 'x': if (!inThread && S.mail.cur && mthread(S.mail.cur)) { const c = S.mail.chk; c.has(S.mail.cur) ? c.delete(S.mail.cur) : c.add(S.mail.cur); gmList(); } else hit = false; break;
    case 's': kbAct('star'); break;
    case 'e': case 'y': kbAct('archive'); break;
    case '#': case 'Delete': kbAct('trash'); break;
    case '!': kbAct('spam'); break;
    case 'I': kbAct('read'); break;
    case 'U': kbAct('unread'); break;
    case '+': case '=': case '-': kbAct('important'); break;
    case 'l': kbAct('label'); break;
    case 'r': kbReply('reply'); break;
    case 'a': kbReply('all'); break;
    case 'f': if (canFwd()) kbReply('fwd'); break;
    case 'N': mreload().then(() => toast('Mail refreshed')).catch(x => toast(x.message, true)); break;
    case '[': case ']': if (inThread) { const d = k === '[' ? -1 : 1, vis = visible(), i = vis.findIndex(x => x.id === S.mail.sel), nx = vis[i + d]; tdo([S.mail.sel], S.mail.folder === 'done' ? 'reopen' : 'archive').then(() => nx && mthread(nx.id) && openMail(nx.id)); } else hit = false; break;
    case 'Escape': if (inThread) { S.mail.sel = null; gmRender(); } else if (S.mail.chk.size) { S.mail.chk.clear(); gmList(); } else if (S.mail.cur) kbCursor(''); else hit = false; break;
    default: hit = false;
  }
  if (hit) e.preventDefault();
}, true);

// ---------- routing rules (admin) ----------
async function rulesModal() {
  const { rules } = await api('/mailbox/rules'), { internal } = await api('/mailbox/internal'), ag = S.agents.filter(a => a.active), accs = S.mail.accounts;
  const nm = id => (agent(id) || {}).name || '—', an = id => id ? ((accs.find(a => a.id === id) || {}).label || 'Mailbox') : 'All mailboxes';
  modal(`<h3>Routing rules</h3><p class="hint" style="margin-bottom:12px">Mail from a company’s domain (or a single address) — or mail that has them in <b>To / CC</b> or inside a <b>forwarded</b> message — goes <b>only</b> to the person you pick — nobody else sees it. Anything that matches no rule stays with the admin as <i>Unassigned</i>. Use the same person for many domains, or set a rule for just one Gmail. An <b>Except</b> rule does the opposite: it keeps those domains / addresses away from one person, even if they see all the mail of a mailbox. Type one of your own mailbox addresses (like <i>huzaifa@mrenterprises.co.uk</i>) to hide that whole mailbox from them.</p>
    ${rules.map(r => `<div class="card pad" style="margin-bottom:8px;padding:10px 14px"><div class="row" style="justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:nowrap"><div style="flex:1 1 auto;min-width:0;overflow-wrap:anywhere;word-break:break-word"><b>${r.all ? 'All mail' : r.except ? 'Except ' + esc(r.pattern) : esc(r.pattern)}</b><div class="hint">${esc(an(r.accountId))} ${r.except ? '✕' : '→'} <b>${esc(nm(r.agentId))}</b>${r.all ? ' <span class="pill violet">sees every conversation</span>' : ''}${r.all && r.only ? ' <span class="pill amber">only this mailbox</span>' : ''}${r.all && r.catchAll ? ' <span class="pill green">gets all other &amp; unassigned mail</span>' : ''}${r.all && r.skip ? `<div class="hint">Except: ${esc(r.skip)}</div>` : ''}${r.except ? ' <span class="pill red">hidden from them</span>' : ''}</div></div><div class="row" style="gap:2px;flex:0 0 auto;flex-wrap:nowrap;align-items:center"><button class="btn sm ghost" data-ed="${r.id}" title="Edit rule">${ic('pencil')}</button><button class="btn sm ghost danger" data-rm="${r.id}" title="Delete rule">${ic('trash')}</button></div></div></div>`).join('') || '<div class="hint" style="margin-bottom:10px">No rules yet.</div>'}
    <div class="card pad" style="margin-top:10px;background:var(--surface-2)"><div class="h3" style="font-size:13.5px">Add a rule</div>
      <div class="field"><label>What do they get?</label><select id="rt"><option value="some">Specific mail: from these domains / addresses</option><option value="all">All mail of one mailbox (they see every conversation in it)</option><option value="except">Except: hide these domains / addresses (or a whole mailbox) from this person</option></select></div>
      <div class="field" id="rpf"><label>Domain(s) or email(s) <span class="hint">— separate several with commas</span></label><input type="text" id="rp" placeholder="hilton.com, billing@marriott.com"></div>
      <div class="grid g2" style="gap:12px"><div class="field"><label id="rtl">Send to</label><select id="ra">${ag.map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></div>
      <div class="field"><label>In mailbox</label><select id="rm"><option value="" id="rm0">All mailboxes</option>${accs.map(a => `<option value="${a.id}">${esc(a.label)}</option>`).join('')}</select></div></div>
      <div id="ronly" style="display:none"><div class="field"><label>Except these domains / addresses <span class="hint">— optional, they will not get or see them</span></label><input type="text" id="rsk" placeholder="hbl.com, bipl.io, billing@marriott.com"></div>
        <div class="field"><label class="chk"><input type="checkbox" id="rca"><span>Also give them all other mail and all unassigned mail of this mailbox</span></label></div>
        <div class="field"><label class="chk"><input type="checkbox" id="ro"><span>Only this mailbox — hide every other mailbox from them</span></label></div></div>
      <div class="row" style="gap:8px"><button class="btn primary" id="radd">${ic('plus')} Add rule</button><button class="btn" id="rcancel" style="display:none">Cancel edit</button></div></div>
    <div class="card pad" style="margin-top:10px"><div class="h3" style="font-size:13.5px">My company’s own addresses</div>
      <div class="hint" style="margin-bottom:6px">Mail from these (colleagues who forward or CC you) is routed by the <b>client</b> in To / CC or the original sender inside the forwarded mail — not by the colleague.</div>
      <div class="row"><input type="text" id="rint" placeholder="mrenterprises.com, boss@gmail.com" value="${esc(internal.join(', '))}" style="flex:1"><button class="btn" id="rints">Save</button></div></div>
    <div class="acts"><button class="btn" id="rap" title="Re-route mail already in the app (skips ones you handed over by hand)">Apply to existing mail</button><button class="btn" id="cx">Close</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = () => { close(); mreload().catch(() => {}); };
    $('#rt', bg).onchange = () => { const k = $('#rt', bg).value, all = k === 'all'; $('#rpf', bg).style.display = all ? 'none' : ''; $('#ronly', bg).style.display = all ? '' : 'none'; $('#rtl', bg).textContent = k === 'except' ? 'Hide from' : 'Send to'; $('#rm0', bg).hidden = all; $('#rm0', bg).disabled = all; if (all && !$('#rm', bg).value && accs[0]) $('#rm', bg).value = accs[0].id; };
    let editId = null; const isAll = () => $('#rt', bg).value === 'all';
    $('#radd', bg).onclick = async e => { e.target.disabled = true; try { await api('/mailbox/rules' + (editId ? '/' + editId : ''), { method: editId ? 'PUT' : 'POST', body: { all: isAll(), except: $('#rt', bg).value === 'except', only: isAll() && $('#ro', bg).checked, catchAll: isAll() && $('#rca', bg).checked, skip: isAll() ? $('#rsk', bg).value : '', pattern: $('#rp', bg).value, agentId: $('#ra', bg).value, accountId: $('#rm', bg).value } }); const r = await api('/mailbox/rules/apply', { method: 'POST' }); toast(r.moved ? `Rule saved — ${r.moved} existing conversation${r.moved > 1 ? 's' : ''} moved` : 'Rule saved'); close(); rulesModal(); } catch (err) { toast(err.message, true); e.target.disabled = false; } };
    $('#rints', bg).onclick = async () => { try { await api('/mailbox/internal', { method: 'PUT', body: { internal: $('#rint', bg).value } }); const r = await api('/mailbox/rules/apply', { method: 'POST' }); toast(r.moved ? `Saved — ${r.moved} conversation${r.moved > 1 ? 's' : ''} re-routed` : 'Saved'); } catch (e) { toast(e.message, true); } };
    $('#rap', bg).onclick = async () => { const r = await api('/mailbox/rules/apply', { method: 'POST' }); toast(`${r.moved} conversation${r.moved === 1 ? '' : 's'} re-routed`); };
    const endEdit = () => { editId = null; $('#radd', bg).innerHTML = `${ic('plus')} Add rule`; $('#rcancel', bg).style.display = 'none'; };
    $('#rcancel', bg).onclick = () => { endEdit(); close(); rulesModal(); };
    bg.addEventListener('click', e => { const b = e.target.closest('[data-ed]'); if (!b) return; const r = rules.find(x => x.id === b.dataset.ed); if (!r) return;
      editId = r.id; $('#rt', bg).value = r.all ? 'all' : r.except ? 'except' : 'some'; $('#rt', bg).onchange();
      $('#rp', bg).value = r.pattern || ''; $('#ra', bg).value = r.agentId; $('#rm', bg).value = r.accountId || ''; $('#rsk', bg).value = r.skip || ''; $('#rca', bg).checked = !!r.catchAll; $('#ro', bg).checked = !!r.only;
      $('#radd', bg).innerHTML = `${ic('pencil')} Save changes`; $('#rcancel', bg).style.display = ''; $('#radd', bg).scrollIntoView({ block: 'center', behavior: 'smooth' }); });
    bg.onclick = async e => { const d = e.target.closest('[data-rm]'); if (d && await gconfirm('Delete this rule? Existing conversations stay where they are.')) { await api('/mailbox/rules/' + d.dataset.rm, { method: 'DELETE' }); close(); rulesModal(); } };
  });
}

// ---------- mailbox accounts (admin) ----------
async function mailSettings() {
  const { accounts } = await api('/mailbox/accounts'), { perms } = await api('/mailbox/perms');
  modal(`<h3>Gmail mailboxes</h3><p class="hint" style="margin-bottom:12px">Add as many Gmail addresses as you need. Reading, stars, labels and “Done” stay in step with Gmail.</p>
    ${accounts.map(a => `<div class="card pad" style="margin-bottom:8px"><div class="row" style="justify-content:space-between"><div><b>${esc(a.label)}</b><div class="hint">${esc(a.user)} · ${a.total} conversation${a.total === 1 ? '' : 's'} · ${a.enabled ? 'on' : 'paused'}</div>
      <div class="hint">${a.lastSync ? 'Checked ' + new Date(a.lastSync).toLocaleTimeString() + (a.lastError ? ` — <span style="color:#dc2626">${esc(a.lastError)}</span>` : ' — OK') : 'Not checked yet'}</div></div>
      <div class="row"><button class="btn sm" data-sy="${a.id}">Sync</button><button class="btn sm" data-ed="${a.id}">Edit</button><button class="btn sm ghost danger" data-rm="${a.id}">${ic('trash')}</button></div></div></div>`).join('') || '<div class="hint">No mailbox yet.</div>'}
    <h4 style="margin:18px 0 4px;font-size:14px">What team members can do</h4><p class="hint" style="margin-bottom:6px">Like Gmail: each person's filters only touch their own conversations. Your routing rules (funnel button) stay yours.</p>
    ${[['showGmailLabels', 'Show the original Gmail labels in the team section (untick: members only see labels they make themselves, and filter their mail with those)'], ['filters', 'Create their own filters (search options → Create filter)'], ['createLabels', 'Create new labels and use them in filters'], ['deleteLabels', 'Delete labels']].map(([k, l]) => `<label class="fchk"><input type="checkbox" data-pm="${k}" ${perms[k] ? 'checked' : ''}> <span>${l}</span></label>`).join('')}
    <h4 style="margin:14px 0 4px;font-size:14px">Who can forward mail</h4><p class="hint" style="margin-bottom:6px">Only the people you pick see the Forward button and can forward. You (admin) always can.</p>
    <label class="fchk"><input type="radio" name="fwm" value="all" ${!perms.forward || perms.forward.all !== false ? 'checked' : ''}> <span>Every team member</span></label>
    <label class="fchk"><input type="radio" name="fwm" value="some" ${perms.forward && perms.forward.all === false ? 'checked' : ''}> <span>Only these members:</span></label>
    <div id="fwl" style="margin:2px 0 0 26px;${perms.forward && perms.forward.all === false ? '' : 'opacity:.45'}">${(S.agents || []).filter(x => x.role !== 'admin').map(x => `<label class="fchk"><input type="checkbox" data-fw="${esc(x.id)}" ${perms.forward && (perms.forward.ids || []).includes(x.id) ? 'checked' : ''}> <span>${esc(x.name)}</span></label>`).join('') || '<div class="hint">No team members yet.</div>'}</div>
    <h4 style="margin:14px 0 4px;font-size:14px">Who can use Bulk mail</h4><p class="hint" style="margin-bottom:6px">Bulk mail (the people sheet, bulk send / forward and responses) is shown only to the members you tick. You (admin) always have it.</p>
    <div style="margin:2px 0 0 4px">${(S.agents || []).filter(x => x.role !== 'admin').map(x => `<label class="fchk"><input type="checkbox" data-bk="${esc(x.id)}" ${((perms.bulk || {}).ids || []).includes(x.id) ? 'checked' : ''}> <span>${esc(x.name)}</span></label>`).join('') || '<div class="hint">No team members yet.</div>'}</div>
    <div class="acts"><button class="btn" id="cx">Close</button><button class="btn primary" id="ad">${ic('plus')} Add Gmail address</button></div>`, (bg, close) => {
    const bkSave = async () => { try { const r = await api('/mailbox/perms', { method: 'PUT', body: { bulk: { ids: $$('[data-bk]:checked', bg).map(x => x.dataset.bk) } } }); S.mail.perms = r.perms; toast('Saved'); } catch (err) { toast(err.message, true); } };
    bg.addEventListener('change', e => { if (e.target.closest('[data-bk]')) bkSave(); });
    const fwSave = async () => { const all = $('input[name=fwm]:checked', bg).value === 'all', ids = $$('[data-fw]:checked', bg).map(x => x.dataset.fw); $('#fwl', bg).style.opacity = all ? '.45' : ''; try { const r = await api('/mailbox/perms', { method: 'PUT', body: { forward: { all, ids } } }); S.mail.perms = r.perms; toast('Saved'); } catch (err) { toast(err.message, true); } };
    bg.addEventListener('change', e => { if (e.target.closest('[data-fw],[name=fwm]')) fwSave(); });
    bg.onchange = async e => { const c = e.target.closest('[data-pm]'); if (!c) return; try { const r = await api('/mailbox/perms', { method: 'PUT', body: { [c.dataset.pm]: c.checked } }); S.mail.perms = r.perms; toast('Saved'); } catch (err) { toast(err.message, true); c.checked = !c.checked; } };
    $('#cx', bg).onclick = () => { close(); viewMail(); }; $('#ad', bg).onclick = () => { close(); accountForm(null); };
    bg.onclick = async e => {
      const g = k => e.target.closest(`[data-${k}]`);
      if (g('ed')) { close(); accountForm(accounts.find(a => a.id === g('ed').dataset.ed)); }
      if (g('sy')) { const b = g('sy'); b.disabled = true; try { const r = await api(`/mailbox/accounts/${b.dataset.sy}/sync`, { method: 'POST' }); toast(`${r.added} new email${r.added === 1 ? '' : 's'}`); } catch (err) { toast(err.message, true); } close(); mailSettings(); }
      if (g('rm') && await gconfirm('Remove this mailbox and its emails from the app? Nothing is deleted in Gmail.')) { await api('/mailbox/accounts/' + g('rm').dataset.rm, { method: 'DELETE' }); close(); mailSettings(); }
    };
  });
}
function accountForm(a) {
  const c = a || { label: '', user: '', host: 'imap.gmail.com', port: 993, smtpHost: 'smtp.gmail.com', smtpPort: 587, fromName: '', minutes: 2, days: 14, enabled: true, orgId: '' };
  const f = (id, l, v, ph = '', t = 'text') => `<div class="field"><label>${l}</label><input type="${t}" id="${id}" value="${esc(v)}" placeholder="${esc(ph)}"></div>`;
  modal(`<h3>${a ? 'Edit' : 'Add'} Gmail mailbox</h3><p class="hint" style="margin-bottom:12px">Turn on 2-Step Verification for this Google account, then create an <b>App password</b> (Google Account → Security → App passwords). Keep “Show in IMAP” on for All Mail (Gmail → Settings → Labels).</p>
    ${f('mu', 'Gmail address', c.user, 'support@yourcompany.com')}${f('mp', 'App password', '', a && a.hasPass ? 'saved — leave blank to keep' : '16-letter app password', 'password')}${f('ml', 'Name for this mailbox', c.label, 'e.g. Hilton support')}
    <div class="field"><label>Dedicated to a company <span class="hint">(optional — everything arriving here goes to that company’s person)</span></label><select id="mo"><option value="">No — route by sender</option>${S.orgs.map(o => `<option value="${o.id}" ${o.id === c.orgId ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></div>
    <div class="grid g2" style="gap:12px">${f('mh', 'IMAP server', c.host)}${f('mhp', 'IMAP port', c.port)}${f('ms', 'SMTP server', c.smtpHost)}${f('msp', 'SMTP port', c.smtpPort)}${f('mm', 'Auto-check (fixed: every 10 seconds)', c.minutes).replace('<input','<input disabled')}${f('md', 'First sync: last N days', c.days)}</div>
    ${f('mf', 'Name shown on replies', c.fromName, 'Your Company Support')}<label class="hint"><input type="checkbox" id="men" ${c.enabled ? 'checked' : ''}> Check for new mail automatically</label>
    <label class="hint" style="display:block;margin-top:6px"><input type="checkbox" id="mla" ${c.loadAll !== false ? 'checked' : ''}> Load ALL old mail of this Gmail too (newest first, in the background)${c.backDone ? ' — done' : c.backLeft ? ` — ${c.backLeft} left` : ''}</label>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Save & sync now</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = () => { close(); mailSettings(); };
    $('#sv', bg).onclick = async e => {
      e.target.disabled = true; const v = id => $('#' + id, bg).value;
      try {
        const x = await api(a ? '/mailbox/accounts/' + a.id : '/mailbox/accounts', { method: a ? 'PUT' : 'POST', body: { user: v('mu'), pass: v('mp'), label: v('ml'), orgId: v('mo'), host: v('mh'), port: v('mhp'), smtpHost: v('ms'), smtpPort: v('msp'), minutes: v('mm'), days: v('md'), fromName: v('mf'), enabled: $('#men', bg).checked, loadAll: $('#mla', bg).checked } });
        const r = await api(`/mailbox/accounts/${x.id}/sync`, { method: 'POST' }); close(); toast(`Connected — ${r.added} email${r.added === 1 ? '' : 's'} fetched`); mailSettings();
      } catch (err) { toast(err.message, true); e.target.disabled = false; }
    };
  });
}
// "Loading all your Gmail…" bar: the old mail of every mailbox is loaded in the background, newest first
let progHide = 0;
function backProgress(justDone) {
  const el = $('#gprog'); if (!el) return;
  const act = (S.mail.accounts || []).filter(a => a.loadAll !== false && !a.backDone && a.backTotal > 0 && a.backLeft > 0);
  clearTimeout(progHide);
  if (!act.length) { if (justDone) { el.hidden = false; el.innerHTML = `<span>${ic('check')} All your Gmail is loaded</span>`; el.classList.add('ok'); progHide = setTimeout(() => { el.hidden = true; el.classList.remove('ok'); }, 4000); } else el.hidden = true; return; }
  const left = act.reduce((n, a) => n + a.backLeft, 0), total = act.reduce((n, a) => n + a.backTotal, 0), pct = Math.max(1, Math.min(99, Math.round((total - left) / total * 100)));
  el.hidden = false; el.classList.remove('ok'); el.innerHTML = `<span>${ic('refresh')} Loading all your Gmail… <b>${left.toLocaleString()}</b> older emails left</span><i><u style="width:${pct}%"></u></i>`;
}
function mailProgress(e) {
  const a = (S.mail.accounts || []).find(x => x.id === e.accountId); if (!a) return;
  const was = !a.backDone && a.backLeft > 0; a.backLeft = e.left; a.backTotal = e.total || a.backTotal; a.backDone = e.done;
  if (S.view === 'mail') backProgress(e.done && was);
}
function mailEvent(t, quiet) {
  if (t.gone) { S.mail.threads = S.mail.threads.filter(x => x.id !== t.id); if (S.view === 'mail' && $('#grail')) mailRedraw(); return; }
  const i = S.mail.threads.findIndex(x => x.id === t.id); if (i >= 0) S.mail.threads[i] = t; else S.mail.threads.push(t);
  if (!quiet && t.unread && t.agentId === S.me.id && i < 0) toast(`New email from ${t.lastFrom || t.who}`);
  if (S.view === 'mail' && $('#grail')) mailRedraw();
}
let redrawT = 0; // a sync can bring dozens of events at once; redraw once, not once per mail
function mailRedraw() { if (redrawT) return; redrawT = setTimeout(() => { redrawT = 0; if (S.view === 'mail' && $('#grail')) { gmRail(); if (!S.mail.sel) gmList(); } }, 120); }

// ---------- "always send mail like this to…" (from an open conversation) ----------
async function filterModal(t) {
  let internal = []; try { internal = (await api('/mailbox/internal')).internal; } catch {}
  const own = new Set(S.mail.accounts.map(a => (a.user || '').toLowerCase()));
  const isMine = e => own.has(e) || internal.some(p => p.includes('@') ? e === p : (e.split('@')[1] || '') === p || (e.split('@')[1] || '').endsWith('.' + p));
  const found = new Map(); // address -> where it was seen
  const add = (e, how) => { e = String(e || '').toLowerCase(); if (e && e.includes('@') && !own.has(e) && !found.has(e)) found.set(e, how); };
  for (const m of S.mail.mails) {
    add(m.from.email, 'sender'); (m.to || []).forEach(x => add(x.email, 'To')); (m.cc || []).forEach(x => add(x.email, 'CC'));
    for (const line of String(m.text || '').split('\n').slice(0, 400)) { const g = line.match(/^\W*(?:from|de|von)\s*:\s*(.+)$/i); if (g) (g[1].match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g) || []).forEach(x => add(x, 'forwarded from')); }
  }
  const addrs = [...found.keys()], doms = [...new Set(addrs.map(e => e.split('@')[1]))];
  const opts = [...addrs.map(e => `<option value="${esc(e)}">${esc(e)} (${found.get(e)}${isMine(e) ? ', my company' : ''})</option>`), ...doms.map(d => `<option value="@${esc(d)}">Everyone at ${esc(d)}</option>`)].join('');
  const ag = S.agents.filter(a => a.active);
  if (!addrs.length) return toast('No addresses found in this conversation', true);
  modal(`<h3>Always send mail like this to…</h3><p class="hint" style="margin-bottom:12px">Pick the client address (or their whole company) and a team member. From now on, mail from them — or with them in To / CC or inside a forwarded mail — goes only to that person.</p>
    <div class="field"><label>When mail involves</label><select id="fa">${opts}</select></div>
    <div class="field"><label>Send it to</label><select id="fb">${ag.map(a => `<option value="${a.id}" ${a.id === t.agentId ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></div>
    <div class="field"><label class="chk"><input type="checkbox" id="fm" checked><span>Also hand this conversation over to them now</span></label></div>
    <div class="field"><label class="chk"><input type="checkbox" id="fo" ${S.mail.accounts.length > 1 ? '' : 'disabled'}><span>Only in this mailbox (${esc(t.accountLabel || '')})</span></label></div>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Create filter</button></div>`, (bg, close) => {
    $('#cx', bg).onclick = close;
    $('#sv', bg).onclick = async e => {
      e.target.disabled = true; const who = $('#fb', bg).value;
      try {
        await api('/mailbox/rules', { method: 'POST', body: { pattern: $('#fa', bg).value, agentId: who, accountId: $('#fo', bg).checked ? t.accountId : '' } });
        const r = await api('/mailbox/rules/apply', { method: 'POST' });
        if ($('#fm', bg).checked && who !== t.agentId) await mpost(t.id, 'assign', { agentId: who });
        close(); toast(`Filter saved${r.moved ? ' — ' + r.moved + ' other conversation' + (r.moved > 1 ? 's' : '') + ' moved' : ''}`); S.mail.sel = null; await mreload();
      } catch (err) { toast(err.message, true); e.target.disabled = false; }
    };
  });
}


// ---------- attachments: preview cards, mailViewer window, drag & drop ----------
function fileKind(name, type) {
  const e = (String(name).match(/\.([A-Za-z0-9]+)$/) || [])[1]; const x = (e || '').toLowerCase(), t = String(type || '');
  if (/^(png|jpe?g|gif|webp|bmp|svg)$/.test(x) || (!x && t.startsWith('image/'))) return 'image';
  if (x === 'pdf' || t === 'application/pdf') return 'pdf';
  if (/^(xlsx|xlsm|csv|tsv)$/.test(x)) return 'sheet'; // CSV opens like Excel
  if (/^(txt|log|json|md)$/.test(x)) return 'text';
  if (/^(mp4|webm)$/.test(x)) return 'video';
  if (/^(mp3|wav|ogg|m4a)$/.test(x)) return 'audio';
  return 'other';
}
const mailExtOf = n => ((String(n).match(/\.([A-Za-z0-9]+)$/) || [])[1] || 'file').slice(0, 4).toUpperCase();
// Gmail-style file icons: red picture / red PDF / green Excel / grey for the rest
function fileIcon(name, type, px = 18) {
  const k = fileKind(name, type), x = /\.(xls[bxm]?|csv|tsv)$/i.test(name || ''), z = `width="${px}" height="${px}" viewBox="0 0 24 24" class="fic" aria-hidden="true"`;
  if (k === 'image') return `<svg ${z}><rect x="2" y="2" width="20" height="20" rx="4" fill="#d93025"/><circle cx="9" cy="9" r="1.9" fill="#fff"/><path d="M4.5 18.5l4.6-5.2 3 3.3 2.5-2.7 4.9 4.6z" fill="#fff"/></svg>`;
  if (k === 'pdf') return `<svg ${z}><rect x="2" y="2" width="20" height="20" rx="4" fill="#d93025"/><text x="12" y="15.4" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="8.6" fill="#fff">PDF</text></svg>`;
  if (k === 'sheet' || x) return `<svg ${z}><rect x="2" y="2" width="20" height="20" rx="4" fill="#188038"/><path d="M7.5 7l9 10M16.5 7l-9 10" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  if (k === 'video' || k === 'audio') return `<svg ${z}><rect x="2" y="2" width="20" height="20" rx="4" fill="#8430ce"/><path d="M9.5 7.5v9l7-4.5z" fill="#fff"/></svg>`;
  return `<svg ${z}><rect x="2" y="2" width="20" height="20" rx="4" fill="#5f6368"/><path d="M8 6.5h5.5L17 10v7.5H8z" fill="none" stroke="#fff" stroke-width="1.7" stroke-linejoin="round"/></svg>`;
}
const KCOL = { pdf: '#d93025', sheet: '#188038', text: '#5f6368', video: '#8430ce', audio: '#8430ce', other: '#5f6368', image: '#1a73e8' };
const mailFileUrl = (m, f, tok, q = '') => `/api/mailbox/file/${m.id || m}/${f.i ?? f}?token=${tok}${q}`;
function mailFileCard(m, f, tok) {
  const k = fileKind(f.name, f.type), th = k === 'image' ? `<img loading="lazy" src="${mailFileUrl(m, f, tok, '&inline=1')}" alt="">` : `<span class="fic-big">${fileIcon(f.name, f.type, 46)}</span>`;
  return `<div class="fcard" data-pv="${m.id}" data-i="${f.i}" draggable="true" tabindex="0" role="button" aria-label="Open ${esc(f.name)}" title="Click or press Enter to open · drag it to another program (desktop, folder, Outlook, WhatsApp...) to copy the file there"><div class="fth2">${th}</div><div class="fin"><span class="fn">${esc(f.name)}</span><small>${fmtSize(f.size)}</small></div><a class="fdl ib sm" data-dl href="${mailFileUrl(m, f, tok)}" download title="Download">${ic('down')}</a></div>`;
}
// Drag an attachment card out of the browser: Chrome / Edge then create the real file (same name) where it is dropped - the desktop, a folder, Outlook, WhatsApp Desktop, an ERP window ...
const DRAG_MIME = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel', xlsm: 'application/vnd.ms-excel.sheet.macroEnabled.12', csv: 'text/csv', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', txt: 'text/plain', zip: 'application/zip' };
document.addEventListener('dragstart', e => {
  const c = e.target.closest && e.target.closest('.fcard[data-pv]'); if (!c || !e.dataTransfer) return;
  const m = (S.mail.mails || []).find(x => String(x.id) === c.dataset.pv), f = m && (m.files || []).find(x => String(x.i) === c.dataset.i); if (!f) return;
  const url = new URL(mailFileUrl(m, f, encodeURIComponent(S.token), '&dl=1'), location.href).href, ext = (String(f.name).match(/\.([A-Za-z0-9]+)$/) || [])[1] || '', mime = DRAG_MIME[ext.toLowerCase()] || f.type || 'application/octet-stream';
  e.dataTransfer.setData('DownloadURL', `${mime}:${String(f.name).replace(/[:\\/]/g, '_')}:${url}`);
  e.dataTransfer.setData('text/uri-list', url); e.dataTransfer.setData('text/plain', f.name); e.dataTransfer.effectAllowed = 'copy';
}, true);
function previewMail(mailId, i) {
  const tok = encodeURIComponent(S.token), items = [];
  for (const m of S.mail.mails) for (const f of m.files || []) items.push({ name: f.name, type: f.type, size: f.size, kind: fileKind(f.name, f.type), url: mailFileUrl(m, f, tok, '&inline=1'), dl: mailFileUrl(m, f, tok), table: mailFileUrl(m, f, '' + tok, '&as=table'), mid: m.id, i: f.i });
  mailViewer(items, Math.max(0, items.findIndex(x => x.mid === mailId && x.i === i)));
}
function previewThread(t, n) { // attachments shown as chips in the list: open them without opening the mail (it stays unread)
  const tok = encodeURIComponent(S.token);
  mailViewer((t.atts || []).map(f => ({ name: f.name, type: f.type, size: f.size, kind: fileKind(f.name, f.type), url: mailFileUrl(f.mid, f, tok, '&inline=1'), dl: mailFileUrl(f.mid, f, tok), table: mailFileUrl(f.mid, f, '' + tok, '&as=table'), mid: f.mid, i: f.i })), n);
}
function previewLocal(files, idx) {
  if (files[idx] && files[idx].big) return toast('This large file is sent as a download link, so it has no preview here');
  idx = files.slice(0, idx).filter(f => !f.big).length; files = files.filter(f => !f.big);
  const items = files.map(f => { const bin = atob(f.b64), u8 = new Uint8Array(bin.length); for (let n = 0; n < bin.length; n++) u8[n] = bin.charCodeAt(n); const k0 = fileKind(f.filename, f.type), k = /\.(csv|tsv)$/i.test(f.filename) ? 'text' : k0, mime = k === 'pdf' ? 'application/pdf' : f.type || 'application/octet-stream'; const url = URL.createObjectURL(new Blob([u8], { type: k === 'text' ? 'text/plain' : mime })); return { name: f.filename, type: f.type, size: f.size, kind: k === 'sheet' ? 'other' : k, url, dl: url, local: true }; });
  mailViewer(items, idx, () => items.forEach(x => URL.revokeObjectURL(x.url)));
}

// PDF preview drawn by the app itself (pdf.js, served from /vendor): the page area is an ordinary scrolling box, so Up / Down / Page keys
// work the moment the file opens, with no click. If pdf.js cannot load, the browser's own PDF reader is used instead.
let pdfjsP = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  return pdfjsP || (pdfjsP = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = '/vendor/pdf.min.js?v=3.11.174';
    s.onload = () => { try { pdfjsLib.GlobalWorkerOptions.workerSrc = '/vendor/pdf.worker.min.js?v=3.11.174'; ok(pdfjsLib); } catch (e) { pdfjsP = null; no(e); } };
    s.onerror = () => { pdfjsP = null; no(new Error('pdf.js missing')); }; document.head.appendChild(s);
  }));
}
function pdfKey(box, e) { // returns true when the key was used
  const h = box.clientHeight, k = e.key, st = box.pdfStep || 64;
  if (k === 'ArrowDown') box.scrollBy(0, st); else if (k === 'ArrowUp') box.scrollBy(0, -st);
  else if (k === 'PageDown' || (k === ' ' && !e.shiftKey)) box.scrollBy(0, h * 0.9); else if (k === 'PageUp' || (k === ' ' && e.shiftKey)) box.scrollBy(0, -h * 0.9);
  else if (k === 'Home') box.scrollTo(0, 0); else if (k === 'End') box.scrollTo(0, box.scrollHeight);
  else if (k === '+' || k === '=') box.pdfZoom && box.pdfZoom(1.2); else if (k === '-' || k === '_') box.pdfZoom && box.pdfZoom(1 / 1.2); else if (k === '0') box.pdfZoom && box.pdfZoom(0);
  else return false; return true;
}
async function pdfView(b, it, alive) {
  const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`;
  const I_DL = svg('M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z'), I_PR = svg('M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z'), I_FS = svg('M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z');
  b.innerHTML = `<div class="pvpdfwrap"><div class="pvpill"><span>Page</span><button class="ib pgb" data-pg="-1" title="Previous page">‹</button><input class="pvpn" value="1" inputmode="numeric" title="Go to page"><span class="pvof">/ …</span><button class="ib pgb" data-pg="1" title="Next page">›</button><i class="pvsep"></i><a class="ib" data-a="dl" href="${it.dl}" download="${esc(it.name)}" title="Download">${I_DL}</a><button class="ib" data-a="print" title="Print">${I_PR}</button><button class="ib" data-a="full" title="Full screen">${I_FS}</button><i class="pvsep"></i><button class="ib" data-z="out" title="Zoom out (-)">−</button><select class="pvzs" title="Zoom"></select><button class="ib" data-z="in" title="Zoom in (+)">+</button></div><div class="pvpdf" id="pvpdf" tabindex="0"><div class="pvpages"><div class="hint" style="padding:30px;color:#fff">Loading…</div></div></div></div>`;
  const box = $('#pvpdf', b), pages = $('.pvpages', box), pill = $('.pvpill', b), pin = $('.pvpn', pill), sel = $('.pvzs', pill);
  box.focus({ preventScroll: true }); window.pdfSelectable && pdfSelectable(box);
  const lib = await loadPdfJs(), doc = await lib.getDocument({ url: it.url }).promise;
  if (!alive()) { doc.destroy(); return null; }
  pages.innerHTML = ''; $('.pvof', pill).textContent = '/ ' + doc.numPages;
  const first = await doc.getPage(1), v1 = first.getViewport({ scale: 1 });
  const BASE = 1.5; // 100% = a page about 890 px wide (an A4 sheet), like Gmail
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const fitPct = () => Math.max(25, Math.min(300, (box.clientWidth - 32) / (v1.width * BASE) * 100));
  let pct = Math.min(100, fitPct()), auto = true, io = null, lastW = box.clientWidth;
  const STEPS = [50, 75, 100, 125, 150, 200, 300];
  const setSel = () => { sel.innerHTML = STEPS.map(s => `<option value="${s}" ${Math.round(pct) === s ? 'selected' : ''}>${s}%</option>`).join('') + (STEPS.includes(Math.round(pct)) ? '' : `<option value="${Math.round(pct)}" selected>${Math.round(pct)}%</option>`) + '<option value="fit">Fit width</option>'; };
  const build = () => {
    io && io.disconnect(); pages.innerHTML = ''; const scale = pct / 100 * BASE; setSel();
    io = new IntersectionObserver(es => es.forEach(en => { if (!en.isIntersecting) return; const d = en.target; if (d.dataset.done) return; d.dataset.done = 1; io.unobserve(d); draw1(d, +d.dataset.n, scale); }), { root: box, rootMargin: '800px 0px' });
    for (let n = 1; n <= doc.numPages; n++) { const d = document.createElement('div'); d.className = 'pvpage'; d.dataset.n = n; d.style.width = Math.floor(v1.width * scale) + 'px'; d.style.height = Math.floor(v1.height * scale) + 'px'; pages.appendChild(d); io.observe(d); }
    upd();
  };
  async function draw1(d, n, scale) {
    try {
      const pg = await doc.getPage(n), vp = pg.getViewport({ scale }); if (!d.isConnected) return;
      const c = document.createElement('canvas'); c.width = Math.floor(vp.width * dpr); c.height = Math.floor(vp.height * dpr); c.style.width = Math.floor(vp.width) + 'px'; c.style.height = Math.floor(vp.height) + 'px';
      d.style.width = c.style.width; d.style.height = c.style.height;
      await pg.render({ canvasContext: c.getContext('2d'), viewport: vp, transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : null }).promise;
      if (d.isConnected) d.appendChild(c);
      // invisible text on top of the picture: words can be selected and copied (Ctrl+C), like Gmail's viewer.
      // The selecting itself is done by pdfsel.js (it follows the mouse by position, so a drag never jumps to the rest of the page).
      try { const tl = document.createElement('div'); tl.className = 'textLayer'; tl.style.setProperty('--scale-factor', vp.scale); tl.style.width = c.style.width; tl.style.height = c.style.height; d.appendChild(tl); await pdfjsLib.renderTextLayer({ textContentSource: pg.streamTextContent(), container: tl, viewport: vp, textDivs: [] }).promise; tl.dataset.done = '1';
      } catch {}
    } catch {}
  }
  const upd = () => { if (document.activeElement === pin) return; const ds = [...pages.children], mid = box.scrollTop + box.clientHeight / 2; let cur = 1; ds.forEach((d, n) => { if (d.offsetTop <= mid) cur = n + 1; }); pin.value = cur; };
  const keepPos = fn => { const keep = box.scrollTop / Math.max(1, box.scrollHeight); fn(); build(); box.scrollTop = keep * box.scrollHeight; };
  box.pdfStep = 64;
  box.pdfZoom = f => keepPos(() => { if (f === 0) { auto = true; pct = fitPct(); } else { auto = false; pct = Math.max(25, Math.min(400, pct * f)); } });
  const goPage = n => { n = Math.max(1, Math.min(doc.numPages, +n || 1)); const d = pages.children[n - 1]; if (d) box.scrollTop = d.offsetTop - 70; pin.value = n; };
  $$('.pgb', pill).forEach(x => x.onclick = () => { const cur = Math.round(+pin.value) || 1; goPage(cur + +x.dataset.pg); });
  pin.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { goPage(pin.value); pin.blur(); box.focus({ preventScroll: true }); } else if (e.key === 'Escape') { pin.blur(); box.focus({ preventScroll: true }); } };
  pin.onfocus = () => pin.select(); pin.onblur = upd;
  sel.onchange = () => { keepPos(() => { if (sel.value === 'fit') { auto = true; pct = fitPct(); } else { auto = false; pct = +sel.value; } }); box.focus({ preventScroll: true }); };
  pill.onclick = e => {
    const z = e.target.closest('[data-z]'); if (z) { box.pdfZoom(z.dataset.z === 'in' ? 1.2 : 1 / 1.2); box.focus({ preventScroll: true }); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'full') { const pv = b.closest('.pv'); if (document.fullscreenElement) document.exitFullscreen(); else pv && pv.requestFullscreen && pv.requestFullscreen().catch(() => {}); }
    if (a.dataset.a === 'print') printPdf(doc, it);
  };
  box.addEventListener('scroll', upd, { passive: true });
  box.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); box.pdfZoom(e.deltaY < 0 ? 1.1 : 1 / 1.1); } }, { passive: false });
  box.addEventListener('mouseenter', () => { if (document.activeElement !== box && document.activeElement !== pin && document.activeElement !== sel) box.focus({ preventScroll: true }); });
  build(); box.focus({ preventScroll: true });
  try { new ResizeObserver(() => { const w = box.clientWidth; if (!box.isConnected || Math.abs(w - lastW) < 3) return; lastW = w; if (auto) { keepPos(() => { pct = Math.min(100, fitPct()); }); } }).observe(box); } catch {}
  return box;
}
// print: exactly like Gmail. Pages, Paper size, Scale (Fit to paper), Two-sided etc. are all chosen in Chrome's own print window (right column). The pages of the file are drawn sharply into a print-only layer of this window and window.print() is called here,
// so Chrome shows its own print preview (Destination / Pages / Copies / More settings) instead of the old Windows printer box that appears
// when a PDF inside a hidden frame is printed. The sheet size is the file's own size and the margins are 0, so the print is the file itself.
let printing = false;
// Where a print job is drawn: a pop-up window when the app lets one open, otherwise a hidden frame inside this same window. Native / embedded shells
// (the installed Windows app) block pop-ups, so without the frame Print would never work there. Both give back an object with document / print() / addEventListener.
function printHost(width, height) {   // (replaced just below by a version with the light print layer)
  document.querySelectorAll('iframe.print-host').forEach(f => f.remove()); // a frame left by an earlier print
  let w = null; try { w = window.open('', '_blank', 'width=' + (width || 900) + ',height=' + (height || 700)); } catch {}
  // The installed Windows app (Nativefier) replaces window.open with a stand-in: it only collects what is written to it and shows it in an overlay on
  // close(). It has no document.images, addEventListener or print(). It is told apart by the missing document.images, and then used the way it was made for.
  if (w && !w.closed) return { w, frame: null, stub: !(w.document && w.document.images), close() { try { w.close(); } catch {} } };
  const fr = document.createElement('iframe'); fr.className = 'print-host'; fr.setAttribute('data-mr-invoice', '1'); fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1;
  fr.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
  document.body.appendChild(fr);
  return { w: fr.contentWindow, frame: fr, stub: false, close() { fr.remove(); } };
}
// Every print window gets a light print layer: no shadows / blur / background pictures, and big pictures are shrunk to what a printer can use (about 150 dpi on A4) right before printing. Smaller jobs reach the printer sooner.
const PRINT_LITE = '<style media="print">*{box-shadow:none!important;text-shadow:none!important;filter:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;animation:none!important;transition:none!important}body,html{background-image:none!important}</style><script>addEventListener("beforeprint",function(){try{[].forEach.call(document.images,function(im){if(!im.complete||im.dataset.lite||!im.naturalWidth||im.naturalWidth<1300||/^data:image\\/svg/.test(im.src))return;var k=1240/im.naturalWidth,c=document.createElement("canvas");c.width=1240;c.height=Math.round(im.naturalHeight*k);var g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);im.dataset.lite=1;im.src=c.toDataURL("image/jpeg",0.8)})}catch(e){}})<\/script>';
const printLiteHost = h => { try { const w = h.w; if (!h.stub && w && w.document && !w.document.__lite) { const dw = w.document.write.bind(w.document); w.document.write = html => dw(typeof html === 'string' && /<\/head>/i.test(html) ? html.replace(/<\/head>/i, PRINT_LITE + '</head>') : html); w.document.__lite = 1; } } catch (e) { } return h; };
const printHostRaw = printHost; printHost = (a, b) => printLiteHost(printHostRaw(a, b));
window.printHost = printHost;
// ---------- print an email like a real email (Gmail style): a clean white page with the subject, then every message with who / when / to, the full body and its attachment list ----------
let printingMail = false;
// An email's own <style> rules must only touch that email's body, never the page around it (a mail with "div{font-size:30px}" would change every line of the print).
// The rules are read with the browser's own CSS parser and every selector is prefixed with the body's class; <script>, <link> and <base> are dropped.
function scopedHtml(html, cls) {
  let doc; try { doc = new DOMParser().parseFromString(String(html || ''), 'text/html'); } catch { return ''; }
  const scope = '.' + cls, walk = rules => [...rules].map(r => {
    if (r.type === 1) { const sel = r.selectorText.split(',').map(x => { x = x.trim().replace(/^(html|body|:root)\b\s*/i, ''); return x ? scope + ' ' + x : scope; }).join(','); return `${sel}{${r.style.cssText}}`; }
    if (r.type === 4) return `@media ${r.conditionText}{${walk(r.cssRules)}}`;
    if (r.type === 5) return r.cssText; // @font-face
    return ''; // @import, @page, @keyframes ... are not needed on paper
  }).join('');
  let css = ''; for (const st of doc.querySelectorAll('style')) { try { const sh = new CSSStyleSheet(); sh.replaceSync(st.textContent || ''); css += walk(sh.cssRules); } catch {} }
  doc.querySelectorAll('style,script,link,base,meta,title,iframe,frame,object,embed,form').forEach(n => n.remove());
  // nothing in a mail may run: no on...= handlers and no javascript: addresses (the print page lets its own Print / Close buttons run)
  doc.body.querySelectorAll('*').forEach(n => { for (const at of [...n.attributes]) { if (/^on/i.test(at.name) || (/^(href|src|xlink:href|action|formaction|srcdoc)$/i.test(at.name) && /^\s*(javascript|vbscript):/i.test(at.value))) n.removeAttribute(at.name); } });
  return (css ? `<style>${css}</style>` : '') + doc.body.innerHTML;
}
async function printThread(t, onlyMid) {
  if (printingMail) return; printingMail = true; setTimeout(() => { printingMail = false; }, 6000); // never leave the button locked
  try {
    let ms = (S.mail.mails || []).filter(m => !onlyMid || m.id === onlyMid); if (!ms.length) { printingMail = false; return toast('Nothing to print', true); }
    toast('Preparing to print…');
    await Promise.all(ms.filter(m => m.hasHtml && !m.html).map(m => api(`/mailbox/${t.id}/html/${m.id}`).then(r => { m.html = r.html || ''; }).catch(() => {}))); // the original (formatted) body of every message, not only the ones that are open
    const host = printHost(900, 800), w = host.w; if (!w || (w.closed && !host.frame)) throw new Error('print window blocked');
    const acc = (S.mail.accounts || []).find(a => a.id === t.accountId), when = d => new Date(d).toLocaleString([], { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    const who = a => a ? (a.name && a.name !== a.email ? `${esc(a.name)} <span class="e">&lt;${esc(a.email)}&gt;</span>` : esc(a.email)) : '';
    const list = l => (l || []).map(who).join(', ');
    const one = m => {
      const files = (m.files || []).filter(f => !f.inline);
      return `<section class="m"><div class="mt"><div class="fr"><b>${m.dir === 'out' && m.by ? esc(m.by) + (m.from && m.from.email ? ` <span class="e">&lt;${esc(m.from.email)}&gt;</span>` : '') : who(m.from)}</b></div><div class="dt">${esc(when(m.date))}</div></div>
        <div class="to">To: ${list(m.to) || 'me'}${m.cc && m.cc.length ? `<br>Cc: ${list(m.cc)}` : ''}${m.bcc && m.bcc.length ? `<br>Bcc: ${list(m.bcc)}` : ''}</div>
        <div class="mb pm${String(m.id).replace(/\W/g, '')}">${m.html ? scopedHtml(m.html, 'pm' + String(m.id).replace(/\W/g, '')) : `<div style="white-space:pre-wrap;overflow-wrap:break-word">${esc(m.text || '')}</div>`}</div>
        ${files.length ? `<div class="at"><b>${files.length} attachment${files.length > 1 ? 's' : ''}</b>${files.map(f => `<div>${esc(f.name)} <span class="e">(${fmtSize(f.size)})</span></div>`).join('')}</div>` : ''}</section>`;
    };
    const br = (typeof brandInfo === 'function' && brandInfo()) || {};
    const bar = host.stub ? `<div class="bar"><span>${esc(t.subject || '')}</span><button onclick="window.print()">Print</button><button onclick="window.close()">Close</button></div>` : '';
    const anyImg = ms.some(m => S.mail.img.has(m.id));
    w.document.open();
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: ${anyImg ? 'https: http:' : ''}; style-src 'unsafe-inline'; font-src data:${host.stub ? "; script-src 'unsafe-inline'" : ''}"><title>${esc(t.subject || 'Email')}</title><style>
      @page{margin:14mm 13mm}
      html,body{margin:0;padding:0;background:#fff;color:#202124;font:13px/1.55 Arial,Helvetica,sans-serif}
      .pg{padding:0 4px}
      .bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:8px 16px;background:#202124;color:#fff;font:14px Arial,sans-serif}.bar span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .bar button{border:0;border-radius:4px;padding:7px 16px;font-weight:700;cursor:pointer;background:#f1f3f4;color:#202124}.bar button:first-of-type{background:#1a73e8;color:#fff}
      @media print{.bar{display:none!important}}
      @media screen{body{background:#eee}.pg{max-width:860px;margin:16px auto;background:#fff;padding:26px 30px}}
      .hd{display:flex;justify-content:space-between;align-items:center;gap:16px;border-bottom:1px solid #000;padding-bottom:8px;margin-bottom:12px}
      .hd .lg img{display:block;max-height:64px;max-width:240px}.hd .lg b{font:700 18px Arial,sans-serif!important;color:#202124!important}
      .hd .ow{font:700 13px Arial,sans-serif!important;color:#000!important;text-align:right}
      h1.sj{margin:0 0 8px!important;padding-bottom:4px;border-bottom:1px solid #bdc1c6;font:700 17px/1.3 Arial,sans-serif!important;color:#000!important}
      .m{padding:6px 0 12px}.m+.m{border-top:1px solid #bdc1c6;padding-top:12px}
      .mt{display:flex;justify-content:space-between;gap:16px;align-items:baseline;break-after:avoid;page-break-after:avoid}
      .fr,.mt b{font:700 12.5px Arial,sans-serif!important;color:#000!important}.e{font-weight:400!important;color:#000!important}
      .dt{white-space:nowrap;font:12.5px Arial,sans-serif!important;color:#000!important}
      .to{margin:0 0 10px;font:12px/1.4 Arial,sans-serif!important;color:#000!important}
      .mb{overflow-wrap:break-word;word-break:break-word}.mb img{max-width:100%!important;height:auto!important}.mb table{max-width:100%}
      .mb blockquote{margin:0 0 0 .8ex;border-left:1px solid #ccc;padding-left:1ex}
      .at{margin-top:12px;border-top:1px solid #dadce0;padding-top:8px;font:12px/1.6 Arial,sans-serif!important;color:#000!important;break-inside:avoid}.at b{display:block;margin-bottom:2px}
    </style></head><body>${bar}<div class="pg">
      <div class="hd"><div class="lg">${br.image ? `<img src="${esc(br.image)}" alt="">` : `<b>${esc(br.name || (acc && (acc.label || acc.user)) || 'Mail')}</b>`}</div><div class="ow">${esc((acc && (acc.fromName || '')) || '')}${acc && acc.user ? ` &lt;${esc(acc.user)}&gt;` : ''}</div></div>
      <h1 class="sj">${esc(t.subject || '(no subject)')}</h1>
      ${ms.map(one).join('')}</div></body></html>`);
    w.document.close();
    if (host.stub) { printingMail = false; return; } // the installed app shows the page in its own overlay with Print / Close
    await Promise.all([...(w.document.images || [])].map(i => i.decode ? i.decode().catch(() => {}) : 0));
    w.addEventListener('afterprint', () => { printingMail = false; host.close(); });
    setTimeout(() => { try { w.focus(); w.print(); } catch { printingMail = false; } }, 200);
  } catch (e) { printingMail = false; toast(e.message || 'Could not print', true); }
}
async function printPdf(doc, it, opt) {
  opt = opt || { pages: Array.from({ length: doc.numPages }, (_, i) => i + 1), duplex: 0, fit: 'fit' };
  if (printing) return; printing = true;
  // The pages are printed from their OWN blank window that holds nothing but the page pictures, so no viewer header, toolbar or mail screen can
  // ever reach the paper. It must be opened right now (inside the click), before anything is awaited, or the browser blocks it.
  const host = printHost(), w = host.w;
  if (w && !host.stub) { try { w.document.write('<!doctype html><title>Print</title><body style="margin:0;font:15px Arial;padding:30px;color:#555">Preparing to print…</body>'); } catch {} }
  toast('Preparing to print…');
  const urls = [];
  try {
    const first = await doc.getPage(1);
    const sc = opt.pages.length > 30 ? 1.5 : opt.pages.length > 10 ? 1.8 : 2.2; // ~110 - 160 dpi: sharp enough to read, a fraction of the size in the print queue
    for (const n of opt.pages) {
      const pg = n === 1 ? first : await doc.getPage(n), vp = pg.getViewport({ scale: sc }), c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      await pg.render({ canvasContext: g, viewport: vp }).promise;
      const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8)); c.width = c.height = 0;   // JPEG instead of PNG: about 10x smaller, so the job reaches the printer quickly
      urls.push(URL.createObjectURL(blob));
    }
    if (!w || w.closed) throw new Error('print window blocked');
    const imgs = urls.map(u => `<div class="s"><img src="${u}"></div>`).join('');
    // In the installed app the pages open in the app's own full-screen overlay, which has no toolbar of its own: Print / Close are part of the page there.
    const bar = host.stub ? `<div class="bar"><span>${esc(it.name)}</span><button onclick="window.print()">Print</button><button onclick="window.close()">Close</button></div>` : '';
    w.document.open();
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(it.name)}</title><style>
      @page{margin:0}html,body{margin:0;padding:0;background:#fff}
      .bar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:8px 16px;background:#202124;color:#fff;font:14px Arial,sans-serif}.bar span{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .bar button{border:0;border-radius:4px;padding:7px 16px;font-weight:700;cursor:pointer;background:#f1f3f4;color:#202124}.bar button:first-of-type{background:#1a73e8;color:#fff}
      @media print{.bar{display:none!important}}
      .s{width:100%;height:100vh;overflow:hidden;display:flex;align-items:center;justify-content:center;break-after:page;page-break-after:always;break-inside:avoid}
      .s:last-child{break-after:auto;page-break-after:auto}
      img{display:block;max-width:100%;max-height:100%;object-fit:contain}
      @media screen{body{background:#555}.s{height:auto;margin:0 0 12px;background:#fff}.s img{max-height:none}}
    </style></head><body>${bar}${imgs}</body></html>`);
    w.document.close();
    if (host.stub) { // the app's overlay is showing the pages; free them when it is closed
      const gone = setInterval(() => { if (document.getElementById('mr-print-preview-overlay')) return; clearInterval(gone); urls.forEach(u => URL.revokeObjectURL(u)); printing = false; }, 1500);
      printing = false; return;
    }
    const imgEls = [...w.document.images];
    await Promise.all(imgEls.map(i => i.decode ? i.decode().catch(() => {}) : 0));
    const cleanup = () => { urls.forEach(u => URL.revokeObjectURL(u)); printing = false; };
    w.addEventListener('afterprint', () => { cleanup(); host.close(); });
    w.addEventListener('pagehide', cleanup);
    setTimeout(() => { try { w.focus(); w.print(); } catch { cleanup(); } }, 150);
    setTimeout(() => { printing = false; }, 5000); // never leave the button locked
  } catch (e) {
    urls.forEach(u => URL.revokeObjectURL(u)); printing = false;
    host.close();
    toast('Could not prepare the pages for printing. Please try again.', true);
  }
}
// PDF preview (fallback): the browser's PDF reader only scrolls with Up / Down when it has the keyboard focus. Give it the focus as soon as it opens
// (it loads a moment after the frame, so try a few times) and again whenever the pointer comes over it.
// Print any PDF by its address with Chrome's own print window (Printer, Pages, Copies, Paper size, Layout, Margins, Scale…), never the old Windows box.
async function printPdfUrl(url, name) {
  if (printing) return;
  try { const lib = await loadPdfJs(), doc = await lib.getDocument({ url }).promise; return printPdf(doc, { name: name || 'Document', url }); }
  catch (e) { toast('Could not prepare the file for printing', true); }
}
function printImage(url, name) {
  const host = printHost(), w = host.w;
  if (!w) return toast('Could not open the print preview', true);
  const bar = host.stub ? `<div class="bar"><span>${esc(name || 'Image')}</span><button onclick="window.print()">Print</button><button onclick="window.close()">Close</button></div>` : '';
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(name || 'Image')}</title><style>@page{margin:0}html,body{margin:0;height:100%}body{display:flex;align-items:center;justify-content:center}img{max-width:100%;max-height:100vh;object-fit:contain}
    .bar{position:fixed;top:0;left:0;right:0;display:flex;align-items:center;gap:10px;padding:8px 16px;background:#202124;color:#fff;font:14px Arial,sans-serif}.bar span{flex:1}.bar button{border:0;border-radius:4px;padding:7px 16px;font-weight:700;cursor:pointer;background:#f1f3f4;color:#202124}.bar button:first-of-type{background:#1a73e8;color:#fff}@media print{.bar{display:none!important}}</style></head><body>${bar}<img src="${esc(url)}"></body></html>`);
  w.document.close(); if (host.stub) return; const im = w.document.images[0];
  const go = () => setTimeout(() => { try { w.focus(); w.print(); } catch {} }, 150); im.complete ? go() : (im.onload = go);
  w.addEventListener('afterprint', () => host.close());
}
// Every PDF the app opens (quotations, store orders, a PDF link in a mail…) opens in the app's own viewer that has the Print button,
// instead of a bare browser tab whose Print button shows the old Windows print box.
(() => {
  const open0 = window.open.bind(window), PDF = /\/api\/(quotes\/[^/?]+\/pdf|woo\/(order|sample)\.pdf)|\.pdf([?#]|$)/i;
  window.openRaw = open0;
  window.open = function (u, t, f) {
    try {
      const url = new URL(String(u || ''), location.href);
      if (u && url.origin === location.origin && PDF.test(url.pathname) && typeof mailViewer === 'function' && S.token) {
        const nm = decodeURIComponent(url.pathname.split('/').pop() || 'Document.pdf'); mailViewer([{ name: /\.pdf$/i.test(nm) ? nm : (nm === 'pdf' ? 'Document.pdf' : nm + '.pdf'), kind: 'pdf', size: 0, url: url.href, dl: url.href }], 0); return null;
      }
    } catch {}
    return open0(u, t, f);
  };
})();
function focusPdf(fr, once) {
  const go = () => { if (!fr.isConnected) return; try { fr.focus(); const w = fr.contentWindow; w && w.focus(); const d = fr.contentDocument, em = d && d.querySelector('embed,object'); em && em.focus && em.focus(); } catch {} };
  go(); if (!once) [60, 200, 500, 1000, 2000].forEach(t => setTimeout(go, t));
}
function mailViewer(items, at, onClose) {
  if (!items.length) return; let i = at, ctl = null; if (mailViewer.cur) mailViewer.cur(); $('.pv')?.remove();
  const el = document.createElement('div'); el.className = 'pv'; el.tabIndex = -1; document.body.appendChild(el);
  let lay = null, pdfFr = null, pdfBox = null; const back = document.activeElement; // closing the viewer returns to the attachment you came from
  const close = () => { if (!el.isConnected) return; ctl && ctl.abort(); el.remove(); setTimeout(() => { try { back && back.isConnected && back !== document.body && back.focus({ preventScroll: true }); } catch {} }, 0); document.removeEventListener('keydown', key, true); mailViewer.cur = null; layerDrop(lay); onClose && onClose(); };
  mailViewer.cur = close; lay = layerPush(close, el);
  const key = e => { // capture phase: the viewer owns the keyboard while it is open (so Esc doesn't also leave the email); Up / Down / Page keys scroll the file
    if (e.key === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); close(); }
    else if (e.altKey && e.key === 'ArrowLeft') { e.stopImmediatePropagation(); e.preventDefault(); close(); } // Alt+←: back to the list you opened it from
    else if (e.altKey) return;
    else if (e.key === 'ArrowRight' && i < items.length - 1) { e.stopImmediatePropagation(); e.preventDefault(); i++; draw(); }
    else if (e.key === 'ArrowLeft' && i > 0) { e.stopImmediatePropagation(); e.preventDefault(); i--; draw(); }
    else if (pdfBox && pdfBox.isConnected && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '') && pdfKey(pdfBox, e)) { e.stopImmediatePropagation(); e.preventDefault(); }
    else if (pdfFr && pdfFr.isConnected && ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(e.key) && document.activeElement !== pdfFr) { focusPdf(pdfFr, 1); } }; // focus slipped out of the file: give it back so the next key scrolls
  document.addEventListener('keydown', key, true);
  async function draw() {
    const it = items[i], tok = encodeURIComponent(S.token); ctl && ctl.abort(); ctl = new AbortController();
    el.innerHTML = `<div class="pvh"><button class="ib" id="pvx" title="Close (Esc)">${ic('x')}</button><i class="pvbadge" style="--c:${KCOL[it.kind] || '#5f6368'}">${esc(mailExtOf(it.name))}</i><b class="pvn">${esc(it.name)}</b><small>${it.size ? fmtSize(it.size) : ''}${items.length > 1 ? ` · ${i + 1} of ${items.length}` : ''}</small><span class="sp"></span>${items.length > 1 ? `<button class="ib" id="pvp" ${i ? '' : 'disabled'} title="Previous">${ic('chevL')}</button><button class="ib" id="pvn" ${i < items.length - 1 ? '' : 'disabled'} title="Next">${ic('chevR')}</button>` : ''}${it.kind === 'image' ? `<button class="btn sm pvpr" id="pvpr" title="Print">${ic('print')} Print</button>` : ''}<a class="btn sm" href="${it.dl}" download="${esc(it.name)}">${ic('down')} Download</a></div><div class="pvb" id="pvb"></div>`;
    if ($('#pvpr', el)) $('#pvpr', el).onclick = () => it.kind === 'image' ? printImage(it.url, it.name) : printPdfUrl(it.url, it.name);
    $('#pvx', el).onclick = close; if ($('#pvp', el)) { $('#pvp', el).onclick = () => { i--; draw(); }; $('#pvn', el).onclick = () => { i++; draw(); }; }
    const b = $('#pvb', el); b.onclick = e => { if (e.target === b) close(); };
    if (items.length > 1) { const arrow = (cls, d) => { const x = document.createElement('button'); x.className = 'pvedge ' + cls; x.title = d < 0 ? 'Previous file' : 'Next file'; x.innerHTML = ic(d < 0 ? 'chevL' : 'chevR'); x.onclick = e => { e.stopPropagation(); i += d; draw(); }; return x; }; if (i > 0) b.parentNode.insertBefore(arrow('l', -1), b); if (i < items.length - 1) b.parentNode.insertBefore(arrow('r', 1), b); }
    const none = `<div class="pvnone"><div class="fx big" style="--c:${KCOL[it.kind] || '#5f6368'}">${esc(mailExtOf(it.name))}</div><p>${it.local ? 'This file will be previewable once it is sent.' : 'No preview available for this type of file.'}</p><a class="btn primary" href="${it.dl}" download="${esc(it.name)}">${ic('down')} Download</a></div>`;
    if (it.kind === 'image') b.innerHTML = `<img class="pvimg" src="${it.url}" alt="">`;
    else if (it.kind === 'pdf') { pdfBox = null; pdfFr = null; pdfView(b, it, () => items[i] === it && el.isConnected).then(box => { if (items[i] === it) pdfBox = box; }).catch(() => { if (items[i] !== it) return; b.innerHTML = `<iframe class="pvfr" title="${esc(it.name)}"></iframe>`; const fr = $('iframe', b); try { fr.contentWindow.location.replace(it.url); } catch { fr.src = it.url; } pdfFr = fr; focusPdf(fr); fr.onload = () => focusPdf(fr); }); }
    else if (it.kind === 'video') b.innerHTML = `<video class="pvmed" src="${it.url}" controls autoplay></video>`;
    else if (it.kind === 'audio') b.innerHTML = `<audio src="${it.url}" controls autoplay></audio>`;
    else if (it.kind === 'text') { b.innerHTML = '<div class="pvtx hint">Loading…</div>'; try { const t = await (await fetch(it.url, { signal: ctl.signal })).text(); if (items[i] === it) b.innerHTML = `<pre class="pvtx" tabindex="0">${esc(t.slice(0, 300000))}</pre>`; $('.pvtx', b).focus({ preventScroll: true }); } catch (e) { if (e.name !== 'AbortError') b.innerHTML = none; } }
    else if (it.kind === 'sheet') {
      b.innerHTML = '<div class="pvtx hint">Loading…</div>';
      const load = async sheet => { try { const r = await api(it.table.replace(/^\/api/, '').replace(/\?token=[^&]*&?/, '?') + (sheet ? '&sheet=' + encodeURIComponent(sheet) : '')); if (items[i] !== it) return;
        b.innerHTML = xlApp(r, sheet || r.sheets[0], it.name); xlWire(b, load); } catch (e) { b.innerHTML = none; } };
      load();
    } else b.innerHTML = none;
  }
  draw();
}
// read dropped / picked files for sending (files over 15 MB are uploaded to the desk and sent as a download link)
async function mailTakeFiles(fl) {
  const every = [...fl], all = every.filter(f => f.size > 0), small = all.filter(f => f.size <= 15e6), big = all.filter(f => f.size > 15e6);
  if (all.length < every.length) toast('Empty files were skipped', true);
  const out = await readFiles(small);
  for (const f of big) { try { out.push(await bigUpload(f)); } catch (e) { toast(`${f.name}: ${e.message}`, true); } }
  return out;
}
// a file over 15 MB is uploaded to the desk (streamed, any size) and goes out in the mail as a download link, because mail servers refuse big attachments
function bigUpload(file) {
  return new Promise((ok, fail) => {
    S.mail.up = (S.mail.up || 0) + 1;
    let bar = document.getElementById('bigprog');
    if (!bar) { bar = document.createElement('div'); bar.id = 'bigprog'; bar.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:99999;background:rgba(17,24,39,.92);color:#fff;padding:10px 14px;border-radius:12px;font:13px system-ui;max-width:380px;box-shadow:0 8px 30px rgba(0,0,0,.3)'; document.body.appendChild(bar); }
    const row = document.createElement('div'); row.style.margin = '2px 0'; bar.appendChild(row); row.textContent = `Uploading ${file.name}… 0%`;
    const done = () => { S.mail.up = Math.max(0, (S.mail.up || 1) - 1); row.remove(); if (!bar.children.length) bar.remove(); };
    const x = new XMLHttpRequest(); x.open('POST', `/api/mailbox/bigfile?name=${encodeURIComponent(file.name)}&type=${encodeURIComponent(file.type || '')}`);
    x.setRequestHeader('Authorization', 'Bearer ' + S.token); x.setRequestHeader('Content-Type', 'application/octet-stream');
    x.upload.onprogress = e => { if (e.lengthComputable) row.textContent = `Uploading ${file.name}… ${Math.round(e.loaded / e.total * 100)}% (${fmtSize(e.loaded)} of ${fmtSize(e.total)})`; };
    x.onload = () => { done(); let r = {}; try { r = JSON.parse(x.responseText); } catch {} if (x.status >= 200 && x.status < 300 && r.id) { toast(r.local ? `${file.name} uploaded — but the desk address is local, so people outside your network cannot open the link` : `${file.name} (${fmtSize(r.size)}) uploaded — it goes out as a download link`, !!r.local); ok({ big: true, id: r.id, filename: r.name, type: r.type, size: r.size, url: r.url }); } else if (x.status === 401) { logout(); fail(new Error('Session expired')); } else fail(new Error(r.error || (x.status === 413 ? 'Refused by the web server in front of the desk (increase its upload limit)' : 'Upload failed (' + x.status + ')'))); };
    x.onerror = () => { done(); fail(new Error('Upload failed (connection lost)')); }; x.onabort = x.onerror;
    x.send(file);
  });
}
// drag & drop files onto an element
function mailDropZone(el, onFiles) {
  if (!el) return; let n = 0; const has = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
  el.classList.add('dz');
  el.addEventListener('dragenter', e => { if (!has(e)) return; e.preventDefault(); n++; el.classList.add('over'); });
  el.addEventListener('dragover', e => { if (!has(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; el.classList.add('over'); });
  el.addEventListener('dragleave', e => { if (!has(e)) return; if (--n <= 0) { n = 0; el.classList.remove('over'); } });
  el.addEventListener('drop', e => { if (!has(e)) return; e.preventDefault(); e.stopPropagation(); n = 0; el.classList.remove('over'); if (e.dataTransfer.files.length) onFiles(e.dataTransfer.files); });
}


// ---------- Gmail-style search options + "Create filter" (every team member) ----------
ICONS.sliders = '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>';
function applySearch(q) { S.mail.q = q; addRecent(q); remoteSearch(true); S.mail.page = 0; S.mail.chk.clear(); S.mail.sel = null; if ($('#mq')) { $('#mq').value = q; $('#mclr').hidden = !q; } gmRender(); }
const SEARCH_IN = [['anywhere', 'All mail'], ['inbox', 'Inbox'], ['starred', 'Starred'], ['sent', 'Sent'], ['done', 'Done (archived)'], ['trash', 'Bin'], ['spam', 'Spam']];
const WITHIN = [['', 'Any time'], ['1d', '1 day'], ['3d', '3 days'], ['7d', '1 week'], ['14d', '2 weeks'], ['30d', '1 month'], ['60d', '2 months'], ['180d', '6 months'], ['365d', '1 year']];
function searchPanel(pre = {}, startFilter = false) {
  document.querySelector('.sopt')?.remove();
  const bar = $('.gm-search'), r = bar ? bar.getBoundingClientRect() : { left: 80, top: 8, bottom: 56, width: 640 };
  const el = document.createElement('div'); el.className = 'sopt'; el.style.cssText = `left:${r.left}px;top:${r.bottom + 4}px;width:${Math.min(Math.max(r.width, 520), innerWidth - r.left - 12)}px`;
  const f = (id, l, v = '', ph = '') => `<div class="sr"><label for="so_${id}">${l}</label><input id="so_${id}" value="${esc(v)}" placeholder="${esc(ph)}" autocomplete="off"></div>`;
  el.innerHTML = `${f('from', 'From', pre.from)}${f('to', 'To', pre.to)}${f('subject', 'Subject', pre.subject)}${f('has', 'Has the words', pre.has)}${f('not', "Doesn't have", pre.not)}
    <div class="sr"><label>Size</label><div class="sr3"><select id="so_sop"><option value="gt">greater than</option><option value="lt">less than</option></select><input id="so_size" type="number" min="0" step="any"><select id="so_unit"><option>MB</option><option>KB</option></select></div></div>
    <div class="sr"><label>Date within</label><div class="sr3"><select id="so_within">${WITHIN.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></div></div>
    <div class="sr"><label>Search</label><div class="sr3"><select id="so_in">${SEARCH_IN.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}${allLabels().length ? '<optgroup label="Labels">' + allLabels().map(l => `<option value="label:${esc(l)}">${esc(l)}</option>`).join('') + '</optgroup>' : ''}</select></div></div>
    <div class="sr"><label></label><label class="fchk"><input type="checkbox" id="so_att"> <span>Has attachment</span></label></div>
    <div class="sfoot">${mperm('filters') ? '<button class="lnk" id="so_cf">Create filter</button>' : ''}<button class="btn primary" id="so_go">Search</button></div>`;
  document.body.appendChild(el);
  const g = id => $('#so_' + id, el).value.trim(), close = () => { el.remove(); document.removeEventListener('mousedown', out, true); };
  const out = e => { if (!el.contains(e.target) && !e.target.closest('#mopt') && !e.target.closest('.modal-bg')) close(); }; setTimeout(() => document.addEventListener('mousedown', out, true), 0);
  const crit = () => { const c = { from: g('from'), to: g('to'), subject: g('subject'), has: g('has'), not: g('not'), attach: $('#so_att', el).checked }; const n = parseFloat($('#so_size', el).value); if (n > 0) { c.sizeOp = g('sop'); c.sizeBytes = Math.round(n * ($('#so_unit', el).value === 'MB' ? 1048576 : 1024)); } return c; };
  const go = () => {
    const c = crit(), q = [], w = (k, v) => { if (v) q.push(/\s/.test(v) && !/^".*"$/.test(v) ? `${k}:"${v}"` : `${k}:${v}`); };
    w('from', c.from); w('to', c.to); w('subject', c.subject); if (c.has) q.push(c.has); qparts(c.not).forEach(k => q.push('-' + (/\s/.test(k.t) ? `"${k.t}"` : k.t)));
    if (c.sizeBytes) q.push(`${c.sizeOp === 'gt' ? 'larger' : 'smaller'}:${$('#so_unit', el).value === 'MB' ? $('#so_size', el).value + 'M' : $('#so_size', el).value + 'K'}`);
    if (g('within')) q.push('newer_than:' + g('within')); const inn = g('in'); if (inn.startsWith('label:')) w('label', inn.slice(6)); else if (inn !== 'anywhere') q.push('in:' + inn);
    if (c.attach) q.push('has:attachment'); close(); applySearch(q.join(' '));
  };
  $('#so_go', el).onclick = go; el.onkeydown = e => { if (e.key === 'Enter') go(); else if (e.key === 'Escape') close(); };
  if ($('#so_cf', el)) $('#so_cf', el).onclick = () => { let c; try { c = crit(); } catch { return; } if (!c.from && !c.to && !c.subject && !c.has && !c.not && !c.sizeBytes && !c.attach) return toast('Fill in at least one search option first', true); close(); filterDialog(c, () => searchPanel(Object.fromEntries(['from', 'to', 'subject', 'has', 'not'].map(k => [k, c[k]])))); };
  (startFilter ? $('#so_cf', el) : $('#so_from', el))?.focus?.();
}
const critText = c => [c.from && `From: ${c.from}`, c.to && `To: ${c.to}`, c.subject && `Subject: ${c.subject}`, c.has && `Has the words: ${c.has}`, c.not && `Doesn't have: ${c.not}`, c.sizeBytes && `Size ${c.sizeOp === 'gt' ? '>' : '<'} ${fmtSize(c.sizeBytes)}`, c.attach && 'Has attachment'].filter(Boolean).join(' · ');
const actText = a => [a.archive && 'Skip the Inbox (archive)', a.read && 'Mark as read', a.star && 'Star it', a.label && `Apply label “${a.label}”`, a.important && 'Mark as important', a.notImportant && 'Never mark as important', a.trash && 'Delete it'].filter(Boolean).join(' · ');
function filterDialog(c, back) {
  const lbs = allLabels(), canNew = canMakeLabel(), multi = S.mail.accounts.length > 1;
  modal(`<div class="row" style="gap:10px;margin-bottom:12px">${back ? `<button class="ib" id="fdb" title="Back to search options">${ic('back')}</button>` : ''}<h3 style="margin:0">Create filter</h3></div>
    <p class="hint" style="margin-bottom:4px">When a message is an exact match for your search criteria:</p><div class="fcrit">${esc(critText(c))}</div>
    <div class="fopts"><label class="fchk"><input type="checkbox" id="fa_archive"> <span>Skip the Inbox (Archive it)</span></label>
    <label class="fchk"><input type="checkbox" id="fa_read"> <span>Mark as read</span></label>
    <label class="fchk"><input type="checkbox" id="fa_star"> <span>Star it</span></label>
    <div class="fchk-row"><label class="fchk"><input type="checkbox" id="fa_label"> <span>Apply the label:</span></label><select id="fa_lsel"><option value="">Choose label…</option>${lbs.map(l => `<option>${esc(l)}</option>`).join('')}${canNew ? '<option value="__new">New label…</option>' : ''}</select><input id="fa_lnew" placeholder="Label name" hidden></div>
    <label class="fchk"><input type="checkbox" id="fa_trash"> <span>Delete it</span></label>
    <label class="fchk"><input type="checkbox" id="fa_imp"> <span>Always mark it as important</span></label>
    <label class="fchk"><input type="checkbox" id="fa_nimp"> <span>Never mark it as important</span></label>
    ${multi ? `<div class="fchk-row"><span class="hint">Only in</span><select id="fa_acc"><option value="">all mailboxes</option>${S.mail.accounts.map(a => `<option value="${a.id}">${esc(a.label)}</option>`).join('')}</select></div>` : ''}
    <label class="fchk"><input type="checkbox" id="fa_now" checked> <span>Also apply filter to <b id="fa_n">…</b> matching conversations</span></label></div>
    <p class="hint">Only your own conversations are affected. “Archive”, “Delete”, labels, stars and read marks are copied to Gmail.</p>
    <div class="acts"><button class="btn" id="cx">Cancel</button><button class="btn primary" id="sv">Create filter</button></div>`, (bg, close) => {
    const $b = id => $('#' + id, bg), acc = () => ($b('fa_acc') ? $b('fa_acc').value : '');
    const count = () => api('/mailbox/filters/preview', { method: 'POST', body: { criteria: c, accountId: acc() } }).then(r => { $b('fa_n').textContent = r.count; }).catch(() => { $b('fa_n').textContent = '0'; }); count(); if ($b('fa_acc')) $b('fa_acc').onchange = count;
    $b('fa_lsel').onchange = e => { $b('fa_lnew').hidden = e.target.value !== '__new'; $b('fa_label').checked = !!e.target.value; if (!$b('fa_lnew').hidden) $b('fa_lnew').focus(); };
    $b('fa_imp').onchange = e => { if (e.target.checked) $b('fa_nimp').checked = false; }; $b('fa_nimp').onchange = e => { if (e.target.checked) $b('fa_imp').checked = false; };
    $b('cx').onclick = close; if ($b('fdb')) $b('fdb').onclick = () => { close(); back(); };
    $b('sv').onclick = async e => {
      const a = { archive: $b('fa_archive').checked, read: $b('fa_read').checked, star: $b('fa_star').checked, trash: $b('fa_trash').checked, important: $b('fa_imp').checked, notImportant: $b('fa_nimp').checked };
      if ($b('fa_label').checked) { const v = $b('fa_lsel').value === '__new' ? $b('fa_lnew').value.trim() : $b('fa_lsel').value; if (!v) return toast('Choose or type a label', true); a.label = v; }
      if (!Object.values(a).some(Boolean)) return toast('Choose at least one action', true);
      if (a.trash && !await gconfirm('This filter will move every matching email to the Bin. Continue?')) return;
      e.target.disabled = true;
      try {
        if (a.label && !allLabels().includes(a.label) && canMakeLabel()) await api('/mailbox/labels', { method: 'POST', body: { name: a.label } });
        const r = await api('/mailbox/filters', { method: 'POST', body: { criteria: c, actions: a, accountId: acc(), applyExisting: $b('fa_now').checked } });
        close(); await mreload(); toast(r.warn || `Filter created${r.applied ? ' — applied to ' + r.applied + ' conversation' + (r.applied === 1 ? '' : 's') : ''}`, !!r.warn);
      } catch (err) { toast(err.message, true); e.target.disabled = false; }
    };
  });
}
async function manageFilters() {
  let d; try { d = await api('/mailbox/filters'); } catch (e) { return toast(e.message, true); }
  const rows = d.filters.map(f => `<div class="card pad fli ${f.enabled === false ? 'off' : ''}"><div style="flex:1;min-width:0"><div class="fcrit" style="margin:0 0 4px">${esc(critText(f.criteria))}</div><div class="hint">${esc(actText(f.actions))}${isAdmin() && f.ownerName ? ` · <b>${esc(f.ownerName)}</b>` : ''}</div></div>
    <button class="btn sm" data-tg="${f.id}">${f.enabled === false ? 'Turn on' : 'Turn off'}</button><button class="btn sm ghost danger" data-rm="${f.id}" title="Delete filter">${ic('trash')}</button></div>`).join('');
  modal(`<h3>Filters</h3><p class="hint" style="margin-bottom:10px">Filters run automatically on new mail that comes to you. ${isAdmin() ? 'As admin you see everyone’s filters.' : ''}</p>${rows || '<div class="hint" style="padding:10px 0">No filters yet. Use the search options button (next to the search bar) → <b>Create filter</b>.</div>'}
    <div class="acts"><button class="btn" id="cx">Close</button>${mperm('filters') ? `<button class="btn primary" id="fnew">${ic('plus')} New filter</button>` : ''}</div>`, (bg, close) => {
    $('#cx', bg).onclick = close; if ($('#fnew', bg)) $('#fnew', bg).onclick = () => { close(); searchPanel({}, true); };
    bg.onclick = async e => {
      const tg = e.target.closest('[data-tg]'), rm = e.target.closest('[data-rm]');
      try {
        if (tg) { const f = d.filters.find(x => x.id === tg.dataset.tg); await api('/mailbox/filters/' + f.id, { method: 'PUT', body: { enabled: f.enabled === false } }); close(); manageFilters(); }
        if (rm && await gconfirm('Delete this filter?')) { await api('/mailbox/filters/' + rm.dataset.rm, { method: 'DELETE' }); close(); manageFilters(); }
      } catch (err) { toast(err.message, true); }
    };
  });
}

// ---------- Find PO / P.R inside Email: search, choose the fields you want, then copy / WhatsApp / email them as a neat table ----------
// every detail of a found order as [label, value, link?]: the order's own fields first, then every column of its sheet row (DC no, dispatch date, branch address, packages ...)
const poFk = l => String(l || '').toLowerCase().replace(/\b(no|number|nr)\b\.?/g, '').replace(/[^a-z0-9]/g, '');
function poFields(r) {
  const out = [], seen = new Set(), add = (l, v, url) => {
    l = String(l || '').trim(); v = String(v == null ? '' : v).trim();
    if (!l || !v || /^#(N\/A|REF!|VALUE!)/i.test(v) || /^(-+|n\/?a|nil)$/i.test(v)) return;
    const k = poFk(l); if (!k || seen.has(k)) return; seen.add(k); out.push([l, v, url || (/^https?:\/\//i.test(v) ? v : '')]);
  };
  add('PO No', r.po || r.orderId); add('P.R No', r.pr); add('Company', r.organization || r.company); add('Customer', r.customer); add('Status', r.status);
  add('CN No', r.cn); add('Courier', r.courier); add('Track link', r.trackUrl, r.trackUrl); add('Order date', r.day); add('Dispatch date', r.dispatchDay); add('Parcels', r.parcelCount || (r.parcels && r.parcels.length > 1 ? r.parcels.length : ''));
  for (const [l, v] of r.sheet || []) add(l, v);
  return out;
}
const PO_STD = ['PO No', 'P.R No', 'Company', 'Customer', 'Status', 'CN No', 'Courier', 'Track link', 'Order date', 'Dispatch date', 'Parcels'];
const PO_DEF = /^(po|pr|cn|courier|tracklink|dc|dispatchdate|status|company|branch\w*|nofpackages|packages|parcels?|parcelcount|nofparcels?|req)$/;
const poKey = () => 'poFields:' + (S.me ? S.me.id : '');
function poCfg() { try { const c = JSON.parse(localStorage.getItem(poKey()) || 'null'); if (c && Array.isArray(c.sel)) return { sel: c.sel, layout: c.layout || 'auto', title: c.title !== false }; } catch (e) { } return { sel: null, layout: 'auto', title: true }; }
const poSave = c => { try { localStorage.setItem(poKey(), JSON.stringify(c)); } catch (e) { } };
const POC = { teal: '#0f766e', deep: '#0b3d38', soft: '#eef6f5', line: '#d3e2e0', zebra: '#f8fbfb' };
function poPill(s) {
  const t = String(s || 'Received').toLowerCase(), c = /dispatch|deliver|complete|done/.test(t) ? ['#e6f4ea', '#137333'] : /cancel|return/.test(t) ? ['#fce8e6', '#c5221f'] : /pending|receiv|process|hold/.test(t) ? ['#fef7e0', '#b06000'] : ['#e8f0fe', '#1a56c4'];
  return `<span style="display:inline-block;padding:2px 10px;border-radius:12px;background:${c[0]};color:${c[1]};font-weight:bold;font-size:12px;white-space:nowrap">${esc(s || 'Received')}</span>`;
}
const poLinkText = (l, v) => /track/i.test(l) || /track/i.test(v) ? 'Click to track' : /^https?:/i.test(v) ? 'Open link' : v;
const poCell = ([l, v, url]) => poFk(l) === 'status' ? poPill(v) : url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(url)}" style="color:#1155cc;text-decoration:underline;font-weight:bold">${esc(poLinkText(l, v))}</a>` : esc(v).replace(/\n/g, '<br>');
const poPick = (r, keys) => { const m = new Map(poFields(r).map(f => [poFk(f[0]), f])); return keys.map(k => m.get(k)).filter(Boolean); };
const poTitle = r => 'PO ' + (r.po || r.orderId);
// the plain-text version (WhatsApp, and the "plain" half of Copy)
function poText(r, keys, title) { const rows = poPick(r, keys); return (title ? `*${poTitle(r)}* — ${r.status || 'Received'}\n` : '') + rows.map(([l, v]) => `${l}: ${v}`).join('\n'); }
// one order as a card: coloured title bar, label column, value column
function poCardHtml(r, keys, title) {
  const rows = poPick(r, keys), td = 'padding:7px 12px;border-top:1px solid ' + POC.line + ';vertical-align:top;';
  return `<table data-po="1" style="border-collapse:collapse;width:100%;max-width:640px;font-family:Calibri,Arial,sans-serif;font-size:14px;border:1px solid ${POC.line}">`
    + (title ? `<tr><td colspan="2" style="background:${POC.teal};color:#ffffff;padding:9px 12px;font-weight:bold;font-size:15px">${esc(poTitle(r))} &nbsp; ${poPill(r.status)}</td></tr>` : '')
    + rows.map((f, i) => `<tr><td style="${td}width:34%;background:${POC.soft};font-weight:bold;color:${POC.deep}">${esc(f[0])}</td><td style="${td}${i % 2 ? 'background:' + POC.zebra + ';' : ''}">${poCell(f)}</td></tr>`).join('') + '</table>';
}
// several orders as ONE table: a column per chosen field, a row per order
function poTableHtml(rs, keys, labels) {
  const th = 'background:' + POC.teal + ';color:#ffffff;padding:8px 10px;text-align:left;border:1px solid #0b5f58;font-weight:bold;font-size:13px;white-space:nowrap';
  return `<table data-po="1" style="border-collapse:collapse;font-family:Calibri,Arial,sans-serif;font-size:13.5px;border:1px solid ${POC.line}"><tr>${keys.map(k => `<th style="${th}">${esc(labels.get(k) || k)}</th>`).join('')}</tr>`
    + rs.map((r, i) => { const m = new Map(poFields(r).map(f => [poFk(f[0]), f])); return `<tr>${keys.map(k => `<td style="padding:7px 10px;border:1px solid ${POC.line};vertical-align:top;${i % 2 ? 'background:' + POC.zebra + ';' : ''}">${m.get(k) ? poCell(m.get(k)) : ''}</td>`).join('')}</tr>`; }).join('') + '</table>';
}
function poWindow() {
  let w = $('#powin'); if (w) { w.remove(); return; }
  w = document.createElement('div'); w.id = 'powin'; w.className = 'powin';
  w.innerHTML = `<div class="po-h"><b>Find PO / P.R</b><span class="sp"></span><button class="btn sm" id="pofld" title="Choose which details go in the message">${ic('sliders')} Fields</button><button class="ib sm" id="pox" title="Close">${ic('x')}</button></div>
    <div class="po-b"><div class="search">${ic('search')}<input type="search" id="poq" placeholder="PO, P.R, DC no, CN, branch code, address, customer or company" autocomplete="off"></div>
    <input type="email" id="poto" placeholder="Email to (any address) — optional" autocomplete="off" style="margin:8px 0">
    <div id="pofe" hidden></div><div id="pobar" class="po-bar" hidden></div>
    <div id="pores" class="po-res"><div class="hint">Type at least 2 characters (or press Enter). Search any PO, P.R, DC no, CN, branch code, branch address, customer or company.</div></div></div>`;
  document.body.appendChild(w);
  let rs = [], t, seq = 0, shown = 12, edit = false, cfg = poCfg(), q0 = ''; const chosen = new Set(), cache = new Map();
  const labels = () => { const m = new Map(PO_STD.map(l => [poFk(l), l])); rs.forEach(r => poFields(r).forEach(f => { const k = poFk(f[0]); if (!m.has(k)) m.set(k, f[0]); })); (cfg.sel || []).forEach(k => { if (!m.has(k)) m.set(k, k); }); return m; };
  const keys = () => { const L = labels(); return cfg.sel ? cfg.sel.filter(k => L.has(k)) : [...L.keys()].filter(k => PO_DEF.test(k)); };
  const layoutOf = list => cfg.layout === 'auto' ? (list.length > 1 ? 'table' : 'card') : cfg.layout === 'table' ? 'table' : 'card';
  const htmlFor = list => { const ks = keys(); return layoutOf(list) === 'table' ? poTableHtml(list, ks, labels()) : list.map(r => poCardHtml(r, ks, cfg.title)).join('<br>'); };
  const textFor = list => list.map(r => poText(r, keys(), cfg.title)).join('\n\n');
  const save = () => { poSave(cfg); };
  const draw = () => {
    const out = $('#pores'), L = labels(), ks = keys();
    if (edit) { // the field chooser: tick what to show, move up / down
      const all = [...ks, ...[...L.keys()].filter(k => !ks.includes(k))];
      $('#pofe').hidden = false; $('#pofe').innerHTML = `<div class="po-fe"><div class="po-fh"><b>Details to show</b><button class="lnk" id="pofr">Reset</button></div>
        <div class="po-fl">${all.map(k => { const on = ks.includes(k), i = ks.indexOf(k); return `<div class="po-fi ${on ? 'on' : ''}"><label><input type="checkbox" data-k="${esc(k)}" ${on ? 'checked' : ''}> <span>${esc(L.get(k))}</span></label>${on ? `<button class="ib sm" data-up="${esc(k)}" title="Move up" ${i === 0 ? 'disabled' : ''}>▲</button><button class="ib sm" data-dn="${esc(k)}" title="Move down" ${i === ks.length - 1 ? 'disabled' : ''}>▼</button>` : ''}</div>`; }).join('')}</div>
        <div class="po-fo"><label>Layout <select id="polay"><option value="auto" ${cfg.layout === 'auto' ? 'selected' : ''}>Automatic (card for one, table for several)</option><option value="card" ${cfg.layout === 'card' ? 'selected' : ''}>Card for each order</option><option value="table" ${cfg.layout === 'table' ? 'selected' : ''}>One table with columns</option></select></label>
        <label class="fchk"><input type="checkbox" id="potit" ${cfg.title ? 'checked' : ''}> <span>Coloured title bar (PO number + status)</span></label></div></div>`;
    } else $('#pofe').hidden = true;
    const bar = $('#pobar'); bar.hidden = !rs.length;
    bar.innerHTML = rs.length ? `<label class="fchk"><input type="checkbox" id="poall" ${chosen.size === Math.min(rs.length, shown) && chosen.size ? 'checked' : ''}> <span>Select all</span></label><span class="sp"></span>${chosen.size ? `<span class="hint">${chosen.size} selected</span><button class="btn sm" data-bcopy>${ic('edit')} Copy</button><button class="btn sm wa" data-bwa>${ic('wa')} WhatsApp</button><button class="btn sm primary" data-bsend>${ic('mail')} Email ${chosen.size} as one</button>` : '<span class="hint">Tick orders to send several together</span>'}` : '';
    if (!rs.length) return;
    const near = rs[0].near;
    out.innerHTML = (near ? `<div class="hint">No exact match for “${esc(q0)}”. Closest numbers (one digit different):</div>` : '') + rs.slice(0, shown).map((r, i) => `<div class="po-r"><div class="po-t"><label class="po-ck"><input type="checkbox" data-ck="${i}" ${chosen.has(i) ? 'checked' : ''}></label><div class="po-ti"><b>${esc(poTitle(r))}</b>${r.pr ? ` <span class="hint">PR ${esc(r.pr)}</span>` : ''}${r.cn ? ` <span class="hint">CN ${esc(r.cn)}</span>` : ''}<div class="hint">${esc(r.organization || r.company || '')}${r.customer ? ' · ' + esc(r.customer) : ''}${r.courier ? ' · ' + esc(r.courier) : ''}${r.day ? ' · ' + esc(r.day) : ''}</div></div>${orderPill(r.status)}</div>
      ${r.matched && r.matched.length ? `<div class="hint" style="color:var(--brand)">Found in: ${r.matched.map(([l, v]) => `<b>${esc(l)}</b> ${esc(v)}`).join(' · ')}</div>` : ''}
      <details class="po-d" ${i < 2 ? 'open' : ''}><summary>Preview of the message</summary><div class="po-pv">${layoutOf([r]) === 'table' ? poTableHtml([r], ks, L) : poCardHtml(r, ks, cfg.title)}</div></details>
      <div class="po-act"><button class="btn sm" data-copy="${i}" title="Copy the details (pastes as a table into a mail)">${ic('edit')} Copy</button><button class="btn sm wa" data-wa="${i}" title="Send on WhatsApp">${ic('wa')} WhatsApp</button>${S.mail.cw ? `<button class="btn sm" data-add="${i}" title="Insert into the message you are writing">Add to draft</button>` : ''}<button class="btn sm primary" data-send="${i}" title="Open a new mail with this message ready">${ic('mail')} Email</button></div></div>`).join('')
      + (rs.length > shown ? `<button class="btn sm" id="pomore">Show ${Math.min(12, rs.length - shown)} more (${rs.length - shown} left)</button>` : '');
  };
  const run = async now => {
    const q = $('#poq').value.trim(), out = $('#pores'), my = ++seq; q0 = q;
    if (q.length < 2) { rs = []; chosen.clear(); $('#pobar').hidden = true; out.innerHTML = '<div class="hint">Type at least 2 characters.</div>'; return; }
    const hit = cache.get(q.toLowerCase());
    if (!hit) out.innerHTML = `<div class="hint po-wait">${ic('refresh')} Searching…</div>`;
    try {
      const res = hit || (await api('/track/search?q=' + encodeURIComponent(q))).results.slice(0, 40); if (my !== seq) return;
      if (!hit) { cache.set(q.toLowerCase(), res); if (cache.size > 40) cache.delete(cache.keys().next().value); setTimeout(() => cache.delete(q.toLowerCase()), 60000); }
      rs = res.map(r => ({ ...r })); chosen.clear(); shown = 12;
    } catch (e) { if (my === seq) out.innerHTML = `<div class="hint">${esc(e.message)}</div>`; return; }
    if (!rs.length) { $('#pobar').hidden = true; out.innerHTML = `<div class="hint">No match for “${esc(q)}”.</div>`; return; }
    draw();
  };
  $('#pox').onclick = () => w.remove(); $('#poq').focus();
  $('#pofld').onclick = () => { edit = !edit; if (edit && !cfg.sel) cfg.sel = keys(); draw(); };
  $('#poq').oninput = () => { clearTimeout(t); t = setTimeout(run, 380); };
  $('#poq').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); run(); } };
  const compose1 = (list, to) => { // open a new mail holding these orders
    if (!S.mail.accounts.length) return toast('Connect a mailbox first', true);
    if (S.mail.cw) cwClose(true);
    const r = list[0], subj = list.length > 1 ? `${list.length} orders — ${list.map(x => x.po || x.orderId).slice(0, 4).join(', ')}${list.length > 4 ? '…' : ''}` : `PO ${r.po || r.orderId}${r.pr ? ' / PR ' + r.pr : ''} — ${r.status}`;
    compose({ to, subject: subj, html: `<div>Dear Sir/Madam,</div><br>${htmlFor(list)}<br><div>Regards</div>` });
  };
  const copy = async list => { const h = htmlFor(list), tx = textFor(list); try { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([h], { type: 'text/html' }), 'text/plain': new Blob([tx], { type: 'text/plain' }) })]); toast('Copied — paste it into a mail and the table keeps its colours'); } catch (e) { navigator.clipboard.writeText(tx).then(() => toast('Details copied (text)'), () => toast('Could not copy', true)); } };
  const waList = list => { const r = { ...list[0], text: textFor(list) }; waSendOrder(r); };
  w.addEventListener('change', e => {
    const el = e.target; if (el.id === 'poall') { chosen.clear(); if (el.checked) rs.slice(0, shown).forEach((_, i) => chosen.add(i)); draw(); return; }
    if (el.dataset.ck !== undefined) { el.checked ? chosen.add(+el.dataset.ck) : chosen.delete(+el.dataset.ck); const bar = $('#pobar'); draw(); return; }
    if (el.dataset.k !== undefined) { const k = el.dataset.k, ks = keys(); cfg.sel = el.checked ? [...ks, k] : ks.filter(x => x !== k); save(); draw(); return; }
    if (el.id === 'polay') { cfg.layout = el.value; save(); draw(); return; }
    if (el.id === 'potit') { cfg.title = el.checked; save(); draw(); }
  });
  w.addEventListener('click', e => {
    const up = e.target.closest('[data-up]'), dn = e.target.closest('[data-dn]');
    if (up || dn) { const k = (up || dn).dataset[up ? 'up' : 'dn'], a = keys(), i = a.indexOf(k), j = i + (up ? -1 : 1); if (i >= 0 && j >= 0 && j < a.length) { [a[i], a[j]] = [a[j], a[i]]; cfg.sel = a; save(); draw(); } return; }
    if (e.target.closest('#pofr')) { cfg = { sel: null, layout: 'auto', title: true }; poSave(cfg); cfg.sel = keys(); draw(); return; }
    if (e.target.closest('#pomore')) { shown += 12; draw(); return; }
    const pick = () => [...chosen].sort((a, b) => a - b).map(i => rs[i]).filter(Boolean);
    if (e.target.closest('[data-bcopy]')) return copy(pick()); if (e.target.closest('[data-bwa]')) return waList(pick());
    if (e.target.closest('[data-bsend]')) return compose1(pick(), $('#poto').value.trim());
    const cp = e.target.closest('[data-copy]'), wa = e.target.closest('[data-wa]'), a = e.target.closest('[data-add]'), s = e.target.closest('[data-send]');
    if (cp) return copy([rs[+cp.dataset.copy]]); if (wa) return waList([rs[+wa.dataset.wa]]);
    if (!a && !s) return;
    const r = rs[+(a || s).dataset[a ? 'add' : 'send']], to = $('#poto').value.trim();
    if (a && S.mail.cw) { const ed = $('#cwed'); if (ed) S.mail.cw.html = ed.innerHTML; S.mail.cw.html += '<br>' + htmlFor([r]); if (to && !S.mail.cw.to.includes(to)) S.mail.cw.to.push(to); cwDraw(); toast('Details added to your message'); return; }
    compose1([r], to);
  });
}

// Spreadsheet preview that looks like Excel: column letters, row numbers, grid lines, fills, fonts, borders, merged cells, widths and heights
function xlColName(i) { let n = '', k = i + 1; while (k > 0) { const m = (k - 1) % 26; n = String.fromCharCode(65 + m) + n; k = Math.floor((k - 1) / 26); } return n; }
function xlHtml(r) {
  const L = r.look, rows = r.rows, nr0 = rows.length, nc0 = Math.min(40, Math.max(1, ...rows.map(x => x.length), ...L.merges.map(m => m[3] + 1)));
  // like a real worksheet the grid carries on past the data: at least columns A–Z and 60 rows
  const nr = Math.min(500, Math.max(nr0, 60)), nc = Math.min(40, Math.max(nc0, 26));
  const K = (i, j) => L.css[(L.sty[i] && L.sty[i][j]) || 0] || L.css[0], grid = L.grid ? '1px solid #d4d4d4' : '1px solid #fff';
  const skip = new Set(), span = {};
  for (const [r1, c1, r2, c2] of L.merges) { if (r1 >= nr) continue; span[r1 + ',' + c1] = { rs: Math.min(r2, nr - 1) - r1 + 1, cs: Math.min(c2, nc - 1) - c1 + 1 }; for (let i = r1; i <= Math.min(r2, nr - 1); i++) for (let j = c1; j <= Math.min(c2, nc - 1); j++) if (i !== r1 || j !== c1) skip.add(i + ',' + j); }
  const val = (i, j) => (rows[i] && rows[i][j]) || '';
  const bd = (i, j, rs, cs) => { // one border per side, taken from this cell or from the touching side of its neighbour so neighbours never disagree
    const own = K(i, j).b, i2 = i + rs - 1, j2 = j + cs - 1, last = K(i2, j2).b;
    return [own[0] || (i > 0 ? K(i - 1, j).b[2] : null) || grid, last[1] || (j2 + 1 < nc ? K(i2, j2 + 1).b[3] : null) || grid, last[2] || (i2 + 1 < nr ? K(i2 + 1, j).b[0] : null) || grid, own[3] || (j > 0 ? K(i, j - 1).b[1] : null) || grid];
  };
  const total = 46 + L.cw.slice(0, nc).reduce((a, b) => a + b, 0);
  let h = `<div class="pvtbl xlv"><table style="width:${total}px;font-size:${L.fz || 14.7}px"><colgroup><col style="width:46px">${L.cw.slice(0, nc).map(w => `<col style="width:${w}px${w ? '' : ';visibility:collapse'}">`).join('')}</colgroup>`;
  h += `<thead><tr><th class="xc xcorner"></th>${Array.from({ length: nc }, (_, j) => `<th class="xc" data-hc="${j}">${xlColName(j)}</th>`).join('')}</tr></thead><tbody>`;
  for (let i = 0; i < nr; i++) {
    if (L.rh[i] === 0) continue;
    h += `<tr style="height:${L.rh[i] || 20}px"><th class="xr" data-hr="${i}">${i + 1}</th>`;
    for (let j = 0; j < nc; j++) {
      if (skip.has(i + ',' + j)) continue;
      const sp = span[i + ',' + j] || { rs: 1, cs: 1 }, k = K(i, j), v = val(i, j), c = k.c;
      let cs = sp.cs;
      const isNum = /^-?[\d,]+(\.\d+)?%?$/.test(v);
      if (v && !isNum && sp.cs === 1 && sp.rs === 1 && !/pre-wrap|text-align:(center|right)/.test(c)) { // text runs on into the empty cells beside it, as in Excel
        const need = v.length * 7.4 + 8; let w = L.cw[j];
        while (w < need && j + cs < nc && !val(i, j + cs) && !skip.has(i + ',' + (j + cs)) && !span[i + ',' + (j + cs)] && !(L.sty[i] && L.sty[i][j + cs] && K(i, j + cs).c.includes('background'))) { w += L.cw[j + cs]; cs++; }
      }
      const b = bd(i, j, sp.rs, cs), al = isNum && !/text-align/.test(c) ? 'text-align:right;' : '';
      h += `<td data-r="${i}" data-c="${j}"${cs > 1 ? ` colspan="${cs}"` : ''}${sp.rs > 1 ? ` rowspan="${sp.rs}"` : ''} style="${c}${al}border-top:${b[0]};border-right:${b[1]};border-bottom:${b[2]};border-left:${b[3]}">${esc(v)}</td>`;
    }
    h += '</tr>';
  }
  return h + '</tbody></table></div>';
}


// The whole Excel window: green title bar, name box + formula bar, the grid, sheet tabs at the bottom and a status bar
function xlApp(r, cur, fname) {
  const body = r.look ? xlHtml(r) : `<div class="pvtbl"><table>${r.rows.map((row, n) => `<tr><th>${n + 1}</th>${row.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('') || '<tr><td>Empty sheet</td></tr>'}</table></div>`;
  const tabs = r.sheets.map(n => `<button type="button" class="xlt ${n === cur ? 'on' : ''}" data-sh="${esc(n)}" title="${esc(n)}">${esc(n)}</button>`).join('');
  return `<div class="xlapp">
    <div class="xltitle"><span class="xllogo">X</span><b>${esc(fname)}</b><span class="xlsp"></span><small>${r.sheets.length} sheet${r.sheets.length === 1 ? '' : 's'}</small></div>
    <div class="xlfxbar"><div class="xlname">A1</div><span class="xlfxi">fx</span><div class="xlfv"></div></div>
    <div class="xlgrid">${body}</div>
    <div class="xltabbar"><button type="button" class="xlnav" data-nav="-1" title="Previous sheets">${ic('chevL')}</button><button type="button" class="xlnav" data-nav="1" title="Next sheets">${ic('chevR')}</button><div class="xltabs">${tabs}</div></div>
    <div class="xlstatus"><span class="xlready">Ready</span><span class="xlstat"></span><span class="xlsp"></span><span class="xlzm"><button type="button" data-z="-10" title="Zoom out">−</button><input type="range" min="50" max="200" step="10" value="100" class="xlz" aria-label="Zoom"><button type="button" data-z="10" title="Zoom in">+</button><b class="xlzv">100%</b></span></div>
  </div>`;
}
function xlWire(b, load) {
  const app = b.querySelector('.xlapp'); if (!app) return;
  const grid = app.querySelector('.xlgrid'); grid.tabIndex = 0; grid.focus({ preventScroll: true }); const tbl = grid.querySelector('table'), name = app.querySelector('.xlname'), fv = app.querySelector('.xlfv'), stat = app.querySelector('.xlstat'), tabs = app.querySelector('.xltabs');
  app.querySelectorAll('.xlt').forEach(x => x.onclick = () => load(x.dataset.sh));
  const on = tabs.querySelector('.on'); if (on) tabs.scrollLeft = Math.max(0, on.offsetLeft - 60);
  app.querySelectorAll('.xlnav').forEach(x => x.onclick = () => tabs.scrollBy({ left: 160 * +x.dataset.nav, behavior: 'smooth' }));
  // zoom
  const z = app.querySelector('.xlz'), zv = app.querySelector('.xlzv'), zoom = v => { v = Math.max(50, Math.min(200, v)); z.value = v; zv.textContent = v + '%'; if (tbl) tbl.style.zoom = v / 100; };
  z.oninput = () => zoom(+z.value); app.querySelectorAll('[data-z]').forEach(x => x.onclick = () => zoom(+z.value + +x.dataset.z));
  if (!tbl || !tbl.querySelector('td[data-r]')) return;
  // selecting cells: click or drag; the name box, the formula bar, the highlighted headers and the Sum / Average / Count follow
  const cell = (i, j) => tbl.querySelector(`td[data-r="${i}"][data-c="${j}"]`);
  let a = null, e = null, down = false;
  const paint = () => {
    tbl.querySelectorAll('.xin,.xsel').forEach(x => x.classList.remove('xin', 'xsel')); tbl.querySelectorAll('.xhl').forEach(x => x.classList.remove('xhl'));
    if (!a) return; const r1 = Math.min(a[0], e[0]), r2 = Math.max(a[0], e[0]), c1 = Math.min(a[1], e[1]), c2 = Math.max(a[1], e[1]); let nums = [], filled = 0;
    tbl.querySelectorAll('td[data-r]').forEach(td => { const i = +td.dataset.r, j = +td.dataset.c, cs = td.colSpan || 1, rs = td.rowSpan || 1; if (i + rs - 1 >= r1 && i <= r2 && j + cs - 1 >= c1 && j <= c2) { if (r1 !== r2 || c1 !== c2) td.classList.add('xin'); const t = td.textContent.trim(); if (t) { filled++; const n = Number(t.replace(/[,\s]/g, '').replace(/%$/, '')); if (isFinite(n) && /\d/.test(t)) nums.push(n); } } });
    const ac = cell(a[0], a[1]); if (ac) { ac.classList.add('xsel'); fv.textContent = ac.textContent; }
    for (let j = c1; j <= c2; j++) { const h = tbl.querySelector(`th[data-hc="${j}"]`); h && h.classList.add('xhl'); } for (let i = r1; i <= r2; i++) { const h = tbl.querySelector(`th[data-hr="${i}"]`); h && h.classList.add('xhl'); }
    name.textContent = (r1 === r2 && c1 === c2) ? xlColName(a[1]) + (a[0] + 1) : xlColName(c1) + (r1 + 1) + ':' + xlColName(c2) + (r2 + 1);
    const f = v => v.toLocaleString(undefined, { maximumFractionDigits: 2 });
    stat.textContent = nums.length > 1 ? `Average: ${f(nums.reduce((x, y) => x + y, 0) / nums.length)}   Count: ${filled}   Sum: ${f(nums.reduce((x, y) => x + y, 0))}` : filled > 1 ? `Count: ${filled}` : '';
  };
  const at = t => { const td = t.closest && t.closest('td[data-r]'); return td ? [+td.dataset.r, +td.dataset.c] : null; };
  tbl.addEventListener('mousedown', ev => { const p = at(ev.target); if (!p) return; ev.preventDefault(); down = true; a = ev.shiftKey && a ? a : p; e = p; paint(); });
  tbl.addEventListener('mouseover', ev => { if (!down) return; const p = at(ev.target); if (p) { e = p; paint(); } });
  document.addEventListener('mouseup', () => { down = false; });
  a = [0, 0]; e = [0, 0]; paint();
}

// Back / Forward (Alt+←, Alt+→, mouse buttons) step through the mail screens you visited: folder, label, search, mailbox, page
NAVSNAP.mail = {
  get: () => ({ f: S.mail.folder, q: S.mail.q || '', a: S.mail.acc || '', p: S.mail.page || 0 }),
  set: d => {
    if (S.mail.reply && S.mail.reply.flush) S.mail.reply.flush();
    Object.assign(S.mail, { folder: d.f, q: d.q, acc: d.a, page: d.p, sel: null, gmErr: '' }); if (S.mail.chk) S.mail.chk.clear();
    if (d.f === 'archive') archiveLoad(d.q, true); else if (d.q) remoteSearch(true);
  },
  refresh: () => {
    if (!$('#grail')) return renderView();
    const i = $('#mq'); if (i) i.value = S.mail.q; const c = $('#mclr'); if (c) c.hidden = !S.mail.q; const a = $('#macc'); if (a) a.value = S.mail.acc || '';
    gmRender();
  }
};


// Bulk: save the PDF of every selected mail as ONE zip, each PDF named by the PO number written INSIDE it (411147.pdf ...).
// Only ONE window opens (the Save-as window for the zip). In Chrome / Edge it opens in the folder you used last time
// (remembered by the browser under the id "wd-po-pdfs"). In the installed app the Windows Save window is the single window.
async function bulkPoPdfs(ids, btn) {
  if (!ids.length) return;
  const old = btn && btn.innerHTML, done = () => { if (btn) { btn.disabled = false; btn.innerHTML = old; } };
  const inApp = !!(window.DL && window.DL.inApp);
  // Chrome / Edge: the Save-as window must open straight from the click, before any waiting
  let fh = null;
  if (!inApp && typeof window.showSaveFilePicker === 'function' && window.isSecureContext) {
    try { fh = await window.showSaveFilePicker({ id: 'wd-po-pdfs', suggestedName: 'PO PDFs.zip', startIn: 'downloads', types: [{ description: 'ZIP file', accept: { 'application/zip': ['.zip'] } }] }); }
    catch (e) { if (e && e.name === 'AbortError') return; fh = null; }
  }
  if (btn) { btn.disabled = true; btn.textContent = 'Reading PDFs…'; }
  try {
    const resp = await fetch('/api/mailbox/po-pdfs-zip', { method: 'POST', headers: { Authorization: 'Bearer ' + S.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ ids }) });
    if (!resp.ok) { const j = await resp.json().catch(() => ({})); return toast(j.error || 'Could not prepare the PDFs', true); }
    const blob = await resp.blob(); if (!blob.size) return toast('The zip arrived empty. Please try again.', true);
    if (fh) {
      const w = await fh.createWritable(); try { await w.write(blob); await w.close(); } catch (e) { try { await w.abort(); } catch {} throw e; }
      return toast(`PO PDFs saved to “${fh.name}” — unzip it to get the files, each named by PO`);
    }
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'PO PDFs.zip'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 120000);
    toast('One zip with all PDFs, each named by PO — unzip it to get the files');
  } catch (e) { toast(e.message, true); }
  finally { done(); }
}
