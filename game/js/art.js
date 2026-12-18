// Tidebound Duel — hand-drawn inline SVG card art.
// Every card gets its own silhouette (no image files, no network):
// a judge should tell a Leviathan from a Gull at thumbnail size.
// Scenes are painted in the suit palette over a dusk gradient window.

import { SUITS } from './deck.js';

const INK = '#12283f';
const PAPER = '#fff6df';

// Each entry paints inside a 100x80 window. c = suit colour, d = deep suit.
const SCENES = {
  kelp: (c, d) => `
    <path d="M30 78 C26 58 36 50 30 34 C26 24 32 14 30 6" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M70 78 C74 58 64 50 70 34 C74 24 68 14 70 6" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M50 78 C46 62 56 54 50 40" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="30" r="14" fill="${c}"/><circle cx="45" cy="28" r="2.6" fill="${INK}"/>
    <circle cx="55" cy="28" r="2.6" fill="${INK}"/>
    <path d="M44 35 q6 5 12 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M38 18 q12-10 24 0" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  tidepool: (c, d) => `
    <ellipse cx="50" cy="52" rx="38" ry="20" fill="${d}"/>
    <ellipse cx="50" cy="50" rx="30" ry="15" fill="${c}"/>
    <ellipse cx="50" cy="50" rx="19" ry="9" fill="#bdf0ff"/>
    <ellipse cx="50" cy="50" rx="9" ry="4.5" fill="${PAPER}"/>
    <path d="M50 8 l3 9 9 1 -7 6 2 9 -7-5 -7 5 2-9 -7-6 9-1 Z" fill="#ffd970"/>
    <circle cx="24" cy="34" r="3" fill="${PAPER}"/><circle cx="78" cy="30" r="2.4" fill="${PAPER}"/>`,
  shell: (c, d) => `
    <path d="M14 62 a36 30 0 0 1 72 0 Z" fill="${d}"/>
    <path d="M24 62 a26 21 0 0 1 52 0 Z" fill="${c}"/>
    <path d="M50 34 v28 M32 42 l8 20 M68 42 l-8 20" stroke="${INK}" stroke-width="3" opacity=".45"/>
    <circle cx="50" cy="52" r="8" fill="#bdf0ff"/>
    <circle cx="88" cy="56" r="8" fill="${c}"/><circle cx="90" cy="54" r="1.8" fill="${INK}"/>
    <path d="M20 68 h64" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 74 h14 M58 74 h14" stroke="${d}" stroke-width="5" stroke-linecap="round"/>`,
  current: (c, d) => `
    <path d="M6 26 q16-14 32 0 t32 0 t24 0" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M6 46 q16-14 32 0 t32 0 t24 0" stroke="${PAPER}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".85"/>
    <path d="M6 66 q16-14 32 0 t32 0 t24 0" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M74 14 l14 8 -14 8 Z" fill="#ffd970"/><path d="M30 54 l12 7 -12 7 Z" fill="#ffd970" opacity=".8"/>`,
  siren: (c, d) => `
    <path d="M50 6 C30 10 26 34 34 52 C28 44 22 46 18 54 C30 62 38 58 42 66 L46 78 h8 L58 66 C62 58 70 62 82 54 C78 46 72 44 66 52 C74 34 70 10 50 6Z" fill="${d}"/>
    <circle cx="50" cy="30" r="13" fill="#f2c49b"/>
    <path d="M37 28 a13 13 0 0 1 26 0 l0-6 a13 10 0 0 0-26 0 Z" fill="${c}"/>
    <circle cx="45" cy="30" r="2" fill="${INK}"/><circle cx="55" cy="30" r="2" fill="${INK}"/>
    <ellipse cx="50" cy="38" rx="3.4" ry="4.4" fill="#a11f2a"/>
    <path d="M30 74 q10-8 20 0 t20 0" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  wave: (c, d) => `
    <path d="M4 78 C10 40 34 12 66 10 C88 9 98 26 92 42 C87 54 72 56 66 46 C61 38 68 28 78 30 C66 22 46 30 38 48 C32 62 36 72 44 78 Z" fill="${c}"/>
    <path d="M4 78 C14 52 34 34 58 32 C44 44 40 62 46 78 Z" fill="${d}" opacity=".75"/>
    <circle cx="84" cy="16" r="4" fill="${PAPER}"/><circle cx="70" cy="8" r="3" fill="${PAPER}"/>
    <circle cx="94" cy="34" r="3.4" fill="${PAPER}"/><circle cx="56" cy="14" r="2.6" fill="#bdf0ff"/>`,
  leviathan: (c, d) => `
    <path d="M6 66 C22 40 40 66 54 44 C64 28 78 30 88 16 L96 26 C86 44 72 44 64 58 C52 78 30 60 16 74 Z" fill="${d}"/>
    <path d="M84 12 L98 6 L94 22 Z" fill="${c}"/>
    <circle cx="88" cy="24" r="3" fill="#ffd970"/>
    <path d="M92 32 l-8 3 M90 38 l-8 1" stroke="${PAPER}" stroke-width="3" stroke-linecap="round"/>
    <path d="M34 44 l6-14 6 12 M52 50 l6-12 5 11" fill="${c}"/>
    <path d="M4 78 q12-8 24 0 t24 0 t24 0 t20 0" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  gull: (c, d) => `
    <path d="M8 30 C26 12 42 16 50 30 C58 16 74 12 92 30 C76 30 64 36 56 46 L50 60 L44 46 C36 36 24 30 8 30Z" fill="${PAPER}"/>
    <circle cx="50" cy="34" r="9" fill="${PAPER}"/>
    <path d="M58 34 l14 4 -13 5 Z" fill="#ffb84d"/>
    <circle cx="52" cy="32" r="2" fill="${INK}"/>
    <path d="M42 58 l-4 14 M58 58 l4 14" stroke="#ffb84d" stroke-width="4" stroke-linecap="round"/>
    <path d="M20 12 l6 10 M80 12 l-6 10" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
  spark: (c) => `
    <path d="M56 2 L24 46 h20 L36 78 L76 30 H54 Z" fill="#ffd970" stroke="${INK}" stroke-width="2"/>
    <circle cx="22" cy="18" r="3" fill="${c}"/><circle cx="82" cy="52" r="3.4" fill="${c}"/>
    <circle cx="76" cy="14" r="2.4" fill="${PAPER}"/><circle cx="16" cy="58" r="2.6" fill="${PAPER}"/>
    <path d="M14 38 h10 M78 70 h10 M84 30 l7-7" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
  kite: (c, d) => `
    <path d="M50 4 L78 34 L50 66 L22 34 Z" fill="${c}"/>
    <path d="M50 4 L78 34 L50 34 Z" fill="${PAPER}" opacity=".8"/>
    <path d="M50 66 L22 34 L50 34 Z" fill="${d}" opacity=".8"/>
    <path d="M50 66 C44 74 58 76 50 80" stroke="${PAPER}" stroke-width="3" fill="none"/>
    <path d="M46 72 l-8-3 3 8 Z M54 76 l8-3-3 8 Z" fill="#ffd970"/>
    <circle cx="50" cy="34" r="4" fill="${INK}"/>`,
  gale: (c, d) => `
    <path d="M6 24 h52 a12 12 0 1 0-12-12" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M6 46 h66 a12 12 0 1 1-12 12" stroke="${PAPER}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M6 68 h44 a10 10 0 1 0-10-10" stroke="${d}" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M84 18 l8 6 -9 3 Z" fill="#ffd970"/>`,
  witch: (c, d) => `
    <path d="M50 2 L66 34 H34 Z" fill="${d}"/>
    <ellipse cx="50" cy="36" rx="26" ry="6" fill="${d}"/>
    <circle cx="50" cy="46" r="11" fill="#e8c39a"/>
    <circle cx="46" cy="45" r="1.8" fill="${INK}"/><circle cx="54" cy="45" r="1.8" fill="${INK}"/>
    <path d="M45 52 q5 3 10 0" stroke="#a11f2a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M36 78 L44 56 h12 L64 78 Z" fill="${c}"/>
    <path d="M72 78 L82 40" stroke="#8a5a3b" stroke-width="5" stroke-linecap="round"/>
    <path d="M82 40 l8-12 M82 40 l13-4 M82 40 l4-14" stroke="#ffd970" stroke-width="4" stroke-linecap="round"/>`,
  thunder: (c, d) => `
    <ellipse cx="38" cy="26" rx="26" ry="16" fill="${d}"/>
    <ellipse cx="62" cy="22" rx="24" ry="15" fill="${d}"/>
    <ellipse cx="50" cy="32" rx="30" ry="14" fill="${c}" opacity=".55"/>
    <path d="M54 34 L34 62 h14 L42 80 L68 48 H52 Z" fill="#ffd970" stroke="${INK}" stroke-width="2"/>
    <path d="M18 52 l-4 10 M84 48 l4 10" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`,
  roc: (c, d) => `
    <path d="M50 34 C34 10 14 6 2 14 C16 22 22 34 24 48 C32 40 42 38 50 42 C58 38 68 40 76 48 C78 34 84 22 98 14 C86 6 66 10 50 34Z" fill="${d}"/>
    <ellipse cx="50" cy="52" rx="13" ry="18" fill="${c}"/>
    <circle cx="50" cy="34" r="10" fill="${PAPER}"/>
    <path d="M58 34 l16 5 -15 6 Z" fill="#ffb84d"/>
    <circle cx="52" cy="32" r="2.2" fill="${INK}"/>
    <path d="M42 68 l-6 10 M58 68 l6 10" stroke="#ffb84d" stroke-width="4" stroke-linecap="round"/>`,
  imp: (c, d) => `
    <path d="M34 22 C26 8 16 8 12 14 C20 16 24 24 26 32 Z M66 22 C74 8 84 8 88 14 C80 16 76 24 74 32 Z" fill="${d}"/>
    <circle cx="50" cy="42" r="22" fill="${c}"/>
    <circle cx="42" cy="40" r="3.4" fill="${INK}"/><circle cx="58" cy="40" r="3.4" fill="${INK}"/>
    <path d="M38 52 q12 10 24 0 l-4 8 h-16 Z" fill="${PAPER}"/>
    <path d="M50 14 c4 6 6 8 6 12 a6 6 0 1 1-12 0 c0-4 2-6 6-12Z" fill="#ffd970"/>
    <path d="M30 76 q20-10 40 0" stroke="${d}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  flare: (c, d) => `
    <path d="M50 78 L44 44 h12 Z" fill="${d}"/>
    <circle cx="50" cy="30" r="17" fill="${c}"/>
    <circle cx="50" cy="30" r="10" fill="#ffd970"/>
    <circle cx="50" cy="30" r="4.5" fill="${PAPER}"/>
    <path d="M50 4 v8 M22 12 l6 6 M78 12 l-6 6 M12 34 h9 M79 34 h9" stroke="#ffd970" stroke-width="5" stroke-linecap="round"/>
    <path d="M28 78 q22-12 44 0" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  smith: (c, d) => `
    <circle cx="50" cy="26" r="13" fill="#e8c39a"/>
    <path d="M37 24 a13 13 0 0 1 26 0 l0-4 a13 9 0 0 0-26 0 Z" fill="${INK}"/>
    <path d="M42 36 q8 8 16 0 l-2 10 h-12 Z" fill="#5b4632"/>
    <circle cx="45" cy="26" r="2" fill="${INK}"/><circle cx="55" cy="26" r="2" fill="${INK}"/>
    <path d="M32 78 L40 46 h20 L68 78 Z" fill="${d}"/>
    <rect x="70" y="34" width="16" height="22" rx="3" fill="${INK}"/>
    <circle cx="78" cy="45" r="6" fill="#ffd970"/>
    <path d="M66 40 L58 52" stroke="#e8c39a" stroke-width="6" stroke-linecap="round"/>`,
  hound: (c, d) => `
    <path d="M16 58 C14 44 28 36 44 38 L66 34 C80 32 90 40 90 50 L84 58 L70 56 L68 74 h-8 L58 58 L36 60 L32 74 h-8 L26 60 Z" fill="${INK}"/>
    <path d="M78 36 L94 26 L92 44 Z" fill="${INK}"/>
    <circle cx="84" cy="42" r="3" fill="#ffd970"/>
    <path d="M16 52 C6 46 4 34 10 26 C12 38 18 42 24 44 Z" fill="${c}"/>
    <path d="M40 30 c3 5 5 7 5 10 a5 5 0 1 1-10 0 c0-3 2-5 5-10Z" fill="${c}"/>
    <path d="M58 28 c3 5 5 7 5 10 a5 5 0 1 1-10 0 c0-3 2-5 5-10Z" fill="#ffd970"/>`,
  beacon: (c, d) => `
    <polygon points="50,22 98,6 98,38" fill="#ffd970" opacity=".5"/>
    <polygon points="50,22 2,6 2,38" fill="#ffd970" opacity=".32"/>
    <path d="M40 80 L45 30 h10 L60 80 Z" fill="${PAPER}"/>
    <path d="M43 52 h14 l1 12 H42 Z M45 34 h10 l.7 9 H44.3 Z" fill="#c94f42"/>
    <rect x="42" y="18" width="16" height="13" rx="2" fill="${INK}"/>
    <circle cx="50" cy="24" r="5" fill="#ffd970"/>
    <path d="M38 18 h24 l-4-9 H42 Z" fill="${INK}"/>
    <path d="M20 80 q15-8 30 0 t30 0" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  phoenix: (c, d) => `
    <path d="M50 44 C36 20 16 12 4 20 C16 26 20 38 20 50 C30 42 40 42 46 48 Z" fill="${d}"/>
    <path d="M50 44 C64 20 84 12 96 20 C84 26 80 38 80 50 C70 42 60 42 54 48 Z" fill="${d}"/>
    <ellipse cx="50" cy="54" rx="11" ry="17" fill="${c}"/>
    <circle cx="50" cy="36" r="9" fill="#ffd970"/>
    <path d="M57 36 l13 4 -12 5 Z" fill="#ff7a59"/>
    <circle cx="52" cy="34" r="2" fill="${INK}"/>
    <path d="M42 68 C38 76 30 78 24 80 C34 80 44 78 48 72 M58 68 C62 76 70 78 76 80 C66 80 56 78 52 72" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  forge: (c, d) => `
    <path d="M28 80 L32 44 L22 30 L36 22 L44 34 h12 L64 22 L78 30 L68 44 L72 80 Z" fill="${INK}"/>
    <rect x="40" y="50" width="20" height="18" rx="4" fill="${d}"/>
    <path d="M50 54 c4 5 6 7 6 10 a6 6 0 1 1-12 0 c0-3 2-5 6-10Z" fill="#ffd970"/>
    <circle cx="44" cy="40" r="3" fill="#ffd970"/><circle cx="56" cy="40" r="3" fill="#ffd970"/>
    <path d="M36 22 L30 8 M64 22 L70 8" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="28" cy="6" r="3.4" fill="${c}"/><circle cx="72" cy="6" r="3.4" fill="${c}"/>`,
  medic: (c, d) => `<circle cx="50" cy="34" r="20" fill="${PAPER}"/><path d="M44 20 h12 v10 h10 v12 H56 v10 H44 V42 H34 V30 h10 Z" fill="#e5484d"/><path d="M18 74 q16-10 32 0 t32 0" stroke="${c}" stroke-width="6" fill="none" stroke-linecap="round"/>`,
  reef: (c, d) => `<path d="M14 78 L30 34 L44 58 L56 26 L72 52 L86 78 Z" fill="${d}"/><circle cx="56" cy="40" r="4" fill="#ffd970"/><path d="M8 78 q14-8 28 0 t28 0 t28 0" stroke="${c}" stroke-width="5" fill="none"/>`,
  undertow: (c, d) => `<path d="M50 8 a34 30 0 1 1-24 52" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M50 24 a18 15 0 1 1-12 26" stroke="${PAPER}" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="50" cy="42" r="6" fill="${d}"/>`,
  falcon: (c, d) => `<path d="M50 30 C34 8 14 6 4 16 C18 20 26 30 30 42 L50 54 L70 42 C74 30 82 20 96 16 C86 6 66 8 50 30Z" fill="${d}"/><ellipse cx="50" cy="54" rx="10" ry="15" fill="${c}"/><circle cx="50" cy="38" r="8" fill="${PAPER}"/><path d="M57 38 l13 4 -12 5Z" fill="#ffb84d"/>`,
  oracle: (c, d) => `<circle cx="50" cy="38" r="24" fill="${d}"/><circle cx="50" cy="38" r="15" fill="${c}"/><circle cx="50" cy="38" r="6" fill="${PAPER}"/><path d="M20 78 h60 M32 66 h36" stroke="#ffd970" stroke-width="5" stroke-linecap="round"/>`,
  tempest: (c, d) => `<ellipse cx="50" cy="24" rx="34" ry="15" fill="${d}"/><path d="M56 30 L32 64 h16 L40 80 L72 44 H54Z" fill="#ffd970"/><path d="M14 58 l-5 12 M88 54 l5 12" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`,
  pyre: (c, d) => `<path d="M50 6 c10 16 22 22 22 40 a22 20 0 1 1-44 0 c0-18 12-24 22-40Z" fill="${c}"/><path d="M50 34 c6 8 10 11 10 18 a10 9 0 1 1-20 0 c0-7 4-10 10-18Z" fill="#ffd970"/><path d="M24 80 h52" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>`,
  magma: (c, d) => `<path d="M8 80 L36 30 L50 48 L64 22 L92 80Z" fill="${INK}"/><path d="M50 48 C44 60 56 64 50 80" stroke="#ff7a59" stroke-width="7" fill="none"/><circle cx="64" cy="14" r="5" fill="${c}"/>`,
  ashlord: (c, d) => `<path d="M30 80 L38 40 L24 24 L42 18 L50 32 L58 18 L76 24 L62 40 L70 80Z" fill="${INK}"/><circle cx="43" cy="46" r="3.4" fill="#ffd970"/><circle cx="57" cy="46" r="3.4" fill="#ffd970"/><path d="M38 66 h24" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`,
};

export function rarityOf(card) {
  if (card.cost >= 5) return 'legendary';
  if (card.cost === 4) return 'epic';
  if (card.cost === 3) return 'rare';
  return 'common';
}

export function cardArtSvg(card) {
  const suit = SUITS[card.suit];
  const scene = SCENES[card.id] || SCENES.kelp;
  return `<svg viewBox="0 0 100 80" class="art-svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
    <rect width="100" height="80" fill="url(#sky-${card.suit})"/>
    <circle cx="82" cy="14" r="7" fill="#ffe9a8" opacity=".9"/>
    ${scene(suit.color, suit.deep)}
  </svg>`;
}

export function artDefs() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="sky-tide" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0b3d63"/><stop offset=".62" stop-color="#1283b8"/>
      <stop offset="1" stop-color="#7fd8ff"/></linearGradient>
    <linearGradient id="sky-storm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#24104d"/><stop offset=".62" stop-color="#4b2a8f"/>
      <stop offset="1" stop-color="#a678ff"/></linearGradient>
    <linearGradient id="sky-ember" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#4d1a04"/><stop offset=".62" stop-color="#a34a0d"/>
      <stop offset="1" stop-color="#ffb84d"/></linearGradient>
  </defs></svg>`;
}
