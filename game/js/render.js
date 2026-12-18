// Tidebound Duel — DOM rendering. Everything is drawn with CSS and inline
// SVG (no image files): suit shapes, the lighthouse, portraits, card art.
// The whole table is designed at 1280x720 and scaled to fit the window,
// so the composition the screenshots show is the composition players get.

import { artDefs, cardArtSvg, rarityOf } from './art.js';
import { LANES, SUITS, makeCard } from './deck.js';
import { BOONS, RULES, hasBoon, lanePower } from './state.js';

const $ = (sel) => document.querySelector(sel);

export function suitIcon(suit, size = 22) {
  const c = SUITS[suit].color;
  if (suit === 'tide') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="${c}"/>
      <path d="M4 14c2.5-2.5 5-2.5 8 0s5.5 2.5 8 0" stroke="#06283d" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M6 9.5c2-2 4-2 6 0s4 2 6 0" stroke="#eaf7ff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
  }
  if (suit === 'storm') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2 L22 21 L2 21 Z" fill="${c}"/>
      <path d="M13 8 L9.5 15 h3 L11 20 L16 12.5 h-3.2 Z" fill="#fff7d6"/></svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 1 L23 12 L12 23 L1 12 Z" fill="${c}"/>
    <path d="M12 6c2.2 2.6 3.4 4.4 3.4 6.4a3.4 3.4 0 1 1-6.8 0C8.6 10.4 9.8 8.6 12 6Z" fill="#fff3d6"/></svg>`;
}

function keeperPortrait() {
  return `<svg viewBox="0 0 96 96" class="portrait-svg" aria-hidden="true">
    <defs><linearGradient id="beam" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ffe9a8" stop-opacity=".95"/>
      <stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient></defs>
    <polygon points="48,26 96,10 96,44" fill="url(#beam)" opacity=".55"/>
    <polygon points="48,26 0,10 0,44" fill="url(#beam)" opacity=".35"/>
    <path d="M38 96 L43 34 h10 L58 96 Z" fill="#e8e2d4"/>
    <path d="M41.5 62 h13 l1.2 12 h-15.4 Z M43 40 h10 l.8 10 H42.2 Z" fill="#c94f42"/>
    <rect x="40" y="24" width="16" height="12" rx="2" fill="#2b3448"/>
    <circle cx="48" cy="30" r="4.6" fill="#ffd970"/>
    <path d="M36 24 h24 l-4-8 H40 Z" fill="#2b3448"/>
    <circle cx="48" cy="78" r="9" fill="#f2c49b"/>
    <path d="M39 76 a9 9 0 0 1 18 0 l0-3 a9 7 0 0 0-18 0 Z" fill="#5b4632"/>
    <circle cx="44.8" cy="78" r="1.3" fill="#26303f"/><circle cx="51.2" cy="78" r="1.3" fill="#26303f"/>
    <path d="M45 83 q3 2 6 0" stroke="#8a5a3b" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  </svg>`;
}

function cardArt(card) {
  // Each card paints its own silhouette scene (art.js).
  return `<div class="card-art">${cardArtSvg(card)}</div>`;
}

export function boonChips(state, side) {
  const owned = state.boons?.[side] || [];
  if (!owned.length) return '';
  return `<span class="boon-chips">${owned.map((id) => {
    const b = BOONS.find((x) => x.id === id);
    return `<span class="boon-chip" title="${b.name}: ${b.text}">${b.icon} ${b.name}</span>`;
  }).join('')}</span>`;
}

export function cardEl(card, opts = {}) {
  const el = document.createElement('div');
  el.className = `card suit-${card.suit} kind-${card.kind} rarity-${rarityOf(card)}`
    + (opts.selected ? ' selected' : '')
    + (opts.playable === false ? ' unplayable' : '')
    + (opts.justPlayed ? ' just-played' : '')
    + (opts.inLane ? ' in-lane' : '');
  el.dataset.uid = card.uid;
  el.title = `${card.name} — cost ${card.cost}, power ${card.power}. ${card.text}`;
  const home = opts.homeBonus ? '<span class="home-tag" title="Home tide: +1 in its own lane">+1</span>' : '';
  el.innerHTML = `
    <div class="card-cost" title="Energy cost">${card.cost}</div>
    <div class="card-power" title="Power">${card.kind === 'spell' ? '✦' : card.power}${home}</div>
    <div class="card-name">${card.name}</div>
    ${cardArt(card)}
    <div class="card-suit">${suitIcon(card.suit, 15)}<span>${SUITS[card.suit].name} ${card.kind === 'spell' ? 'Spell' : 'Crew'}</span></div>
    <div class="card-text">${card.text}</div>`;
  return el;
}

function cardBackEl() {
  const el = document.createElement('div');
  el.className = 'card-back';
  el.innerHTML = `<div class="back-compass">${suitIcon('tide', 30)}</div>`;
  return el;
}

function lifeBar(life) {
  const pct = Math.max(0, Math.min(100, (life / RULES.life) * 100));
  const danger = life <= 6 ? ' danger' : '';
  return `<div class="life-bar${danger}"><div class="life-fill" style="width:${pct}%"></div>
    <span class="life-num">♥ ${life} / ${RULES.life}</span></div>`;
}

function roundPips(wins, side) {
  let out = '';
  for (let i = 0; i < RULES.roundsToWin; i++) {
    out += `<span class="pip${wins[side] > i ? ' won' : ''}"></span>`;
  }
  return `<span class="pips" title="Rounds won">${out}</span>`;
}

function energyOrbs(energy, maxEnergy) {
  let out = '';
  for (let i = 0; i < RULES.energyMax; i++) {
    const cls = i < energy ? 'full' : (i < maxEnergy ? 'spent' : 'locked');
    out += `<span class="orb ${cls}"></span>`;
  }
  return `<span class="energy-label">ENERGY</span><span class="orbs" title="Energy ${energy}/${maxEnergy}">${out}</span>
    <span class="energy-num">${energy}/${maxEnergy}</span>`;
}

// The tug capsule on each lane's centre line: both totals and the damage
// currently headed someone's way. This is the table's key readout.
function tugCapsule(state, laneIndex) {
  const p = lanePower(state, laneIndex, 'player');
  const a = lanePower(state, laneIndex, 'ai');
  // One format on every lane: Keeper total, damage arrow, your total.
  // ▲ = damage headed up to the Keeper, ▼ = damage headed down to you.
  let verdict = 'TIED';
  let cls = 'even';
  if (p.total > a.total) { verdict = `↑ HIT ${Math.min(RULES.damageCap + (hasBoon(state,'player','brand')?2:0), p.total - a.total)}`; cls = 'ahead'; }
  if (a.total > p.total) { verdict = `↓ TAKE ${Math.min(RULES.damageCap + (hasBoon(state,'ai','brand')?2:0), a.total - p.total)}`; cls = 'behind'; }
  const comboMark = (side) => (side.combo > 0 ? `<span class="combo-mark">COMBO +${side.combo}</span>` : '');
  return `<div class="tug ${cls}">
      <span class="tug-side ai-side"><small>FOE</small>${a.total}${comboMark(a)}</span>
      <span class="tug-verdict">${verdict}</span>
      <span class="tug-side player-side"><small>YOU</small>${p.total}${comboMark(p)}</span>
    </div>`;
}

export function renderTable(state, ui) {
  if (!document.querySelector('#art-defs')) {
    const holder = document.createElement('div');
    holder.id = 'art-defs';
    holder.innerHTML = artDefs();
    document.body.appendChild(holder);
  }
  // --- Keeper bar ---
  $('#keeper-life').innerHTML = lifeBar(state.ai.life);
  $('#keeper-pips').innerHTML = roundPips(state.wins, 'ai');
  $('#keeper-deck').innerHTML = `Deck ${state.ai.deck.length}` + boonChips(state, 'ai');
  document.querySelector('.keeper-sub').innerHTML = state.ai.life <= 12
    ? '<b class="enrage">⚠ LANTERN FLARING — she hits harder</b>'
    : 'Lighthouse keeper · she shows her intent';
  const backs = $('#keeper-hand');
  backs.innerHTML = '';
  state.ai.hand.forEach(() => backs.appendChild(cardBackEl()));

  const intent = state.intent;
  const intentEl = $('#intent');
  if (intent && state.phase === 'play') {
    intentEl.className = `intent show suit-${intent.suit}${intent.heavy ? ' heavy' : ''}`;
    intentEl.innerHTML = `${suitIcon(intent.suit, 26)}
      <span>Keeper intent: <b>${intent.heavy ? 'HEAVY strike' : 'light play'} → ${LANES[intent.lane].name.toUpperCase()}</b>
     </span>`;
  } else {
    intentEl.className = 'intent';
    intentEl.innerHTML = '';
  }

  // The lighthouse beam itself, thrown onto the promised lane.
  const beam = document.querySelector('#intent-beam');
  if (beam) {
    if (intent && state.phase === 'play') {
      const centers = [228, 640, 1052];
      const cx = centers[intent.lane];
      const color = SUITS[intent.suit].color;
      beam.innerHTML = `<svg width="1280" height="720" viewBox="0 0 1280 720">
        <defs><linearGradient id="beamgrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${color}" stop-opacity=".34"/>
          <stop offset="1" stop-color="${color}" stop-opacity=".05"/>
        </linearGradient></defs>
        <polygon points="66,44 ${cx - 155},512 ${cx + 155},512" fill="url(#beamgrad)"/>
      </svg>`;
      beam.className = 'show';
    } else {
      beam.className = '';
      beam.innerHTML = '';
    }
  }

  // --- Lanes ---
  const lanesEl = $('#lanes');
  lanesEl.innerHTML = '';
  LANES.forEach((laneDef, i) => {
    const lane = document.createElement('section');
    const targeted = ui.selectedUid != null && state.phase === 'play';
    lane.className = `lane suit-${laneDef.suit}`
      + (targeted ? ' targetable' : '')
      + (intent && intent.lane === i && state.phase === 'play' ? ' intent-lane' : '')
      + (ui.clashingLane === i ? ' clashing' : '');
    lane.dataset.lane = i;
    lane.innerHTML = `
      <header class="lane-head">${suitIcon(laneDef.suit, 24)}
        <div><div class="lane-name">${laneDef.name}</div>
        <div class="lane-motto">${laneDef.motto}</div></div>
        <span class="spell-tokens">${(state.lanes[i].spells || []).map((t) =>
          `<span class="spell-token ${t.side}" title="${t.name}">${suitIcon(t.suit, 14)}</span>`).join('')}</span>
        <span class="lane-key">${'QWE'[i]}</span>
      </header>
      <div class="lane-side ai-cards"></div>
      ${tugCapsule(state, i)}
      <div class="lane-side player-cards"></div>`;
    const aiCards = lane.querySelector('.ai-cards');
    const playerCards = lane.querySelector('.player-cards');
    // Cards forming a same-suit combo glow together, so the pair reads
    // as one threat at thumbnail size.
    const comboSuits = (side) => {
      const counts = {};
      for (const c of state.lanes[i][side]) counts[c.suit] = (counts[c.suit] || 0) + 1;
      return new Set(Object.keys(counts).filter((suit) => counts[suit] >= 2));
    };
    const aiCombo = comboSuits('ai');
    const playerCombo = comboSuits('player');
    for (const card of state.lanes[i].ai) {
      const el = cardEl(card, { inLane: true, homeBonus: card.suit === laneDef.suit, justPlayed: ui.justPlayedUid === card.uid });
      if (aiCombo.has(card.suit)) el.classList.add('combo-glow');
      aiCards.appendChild(el);
    }
    for (const card of state.lanes[i].player) {
      const el = cardEl(card, { inLane: true, homeBonus: card.suit === laneDef.suit, justPlayed: ui.justPlayedUid === card.uid });
      if (playerCombo.has(card.suit)) el.classList.add('combo-glow');
      playerCards.appendChild(el);
    }
    if (state.lanes[i].ai.length === 0) {
      // The intent lane shows a ghost of the promised play, so the threat
      // (and the counter-play it invites) reads in a still frame.
      aiCards.innerHTML = (intent && intent.lane === i && state.phase === 'play')
        ? `<div class="ghost-card suit-${intent.suit}">${suitIcon(intent.suit, 40)}
             <b>INCOMING</b><span>${intent.heavy ? 'HEAVY · est. 6–8 PWR' : 'light · est. 2–4 PWR'}</span></div>`
        : '<div class="empty-slot">— open water —</div>';
    }
    if (state.lanes[i].player.length === 0) playerCards.innerHTML = '<div class="empty-slot">— your move —</div>';
    // Decision preview: with a card selected, each lane states the clash
    // outcome that play would produce right now (real lanePower maths).
    const sel = state.player.hand.find((c) => c.uid === ui.selectedUid);
    if (sel && state.phase === 'play' && sel.kind === 'crew') {
      state.lanes[i].player.push(sel);
      const np = lanePower(state, i, 'player').total;
      const na = lanePower(state, i, 'ai').total;
      state.lanes[i].player.pop();
      const combo = state.lanes[i].player.some((c) => c.suit === sel.suit);
      const outcome = np > na ? `↑ HIT ${Math.min(RULES.damageCap, np - na)}`
        : na > np ? `↓ TAKE ${Math.min(RULES.damageCap, na - np)}` : 'TIED';
      const tag = document.createElement('div');
      tag.className = 'preview-tag' + (combo ? ' combo' : '') + (intent && intent.lane === i ? ' counter' : '');
      tag.textContent = `${intent && intent.lane === i ? '🛡 COUNTER' : combo ? '✨ COMBO' : 'play here'} → ${outcome} DMG`;
      lane.appendChild(tag);
    }
    lane.addEventListener('click', () => ui.onLane(i));
    lanesEl.appendChild(lane);
  });

  // --- Player bar ---
  $('#player-life').innerHTML = lifeBar(state.player.life);
  $('#player-pips').innerHTML = roundPips(state.wins, 'player');
  $('#player-energy').innerHTML = energyOrbs(state.player.energy, state.player.maxEnergy);
  $('#player-deck').textContent = `Deck ${state.player.deck.length} · Discard ${state.player.discard.length}`;
  $('#turn-label').innerHTML = `Round ${state.round} · Turn ${state.turn}` + boonChips(state, 'player');

  const hand = $('#hand');
  hand.innerHTML = '';
  const n = state.player.hand.length;
  state.player.hand.forEach((card, idx) => {
    const playable = state.phase === 'play' && card.cost <= state.player.energy;
    const el = cardEl(card, { playable, selected: ui.selectedUid === card.uid });
    const tilt = (idx - (n - 1) / 2) * 3.2;
    el.style.transform = `rotate(${tilt}deg) translateY(${Math.abs(idx - (n - 1) / 2) * 3}px)`;
    el.style.zIndex = idx + 1;
    el.addEventListener('click', (ev) => { ev.stopPropagation(); ui.onCard(card.uid); });
    hand.appendChild(el);
  });

  const endBtn = $('#end-turn');
  endBtn.disabled = state.phase !== 'play';
  endBtn.textContent = state.phase === 'play' ? 'CLASH! ⚔' : (state.phase === 'ai' ? 'Keeper plays…' : 'Clashing…');

  $('#banner').textContent = ui.banner || '';
  $('#banner').className = ui.banner ? 'show' : '';
  const logEl = $('#log');
  logEl.innerHTML = state.log.slice(-4).map((l) => `<div>${l}</div>`).join('');
}

export function renderOverlay(state, ui) {
  const overlay = $('#overlay');
  if (ui.screen === 'table') { overlay.className = 'hidden'; overlay.innerHTML = ''; return; }
  overlay.className = `show screen-${ui.screen}`;
  if (ui.screen === 'title') {
    overlay.innerHTML = `
      <div class="panel title-panel">
        <div class="title-lighthouse">${keeperPortrait()}</div>
        <h1>TIDEBOUND<br>DUEL</h1>
        <div class="title-fan">${['leviathan', 'phoenix', 'roc'].map((id) => {
          const el = cardEl(makeCard(id), {});
          return `<div class="fan-card">${el.outerHTML}</div>`;
        }).join('')}</div>
        <p class="tagline">Out-play Keeper Maren across three lanes of tide, storm and ember.
        She shows her intent — answer it, or bleed.</p>
        <div class="how">
          <div>${suitIcon('tide', 20)}<span><b>Play cards</b> into lanes. Same-suit pairs combo +2 (+3 at home).</span></div>
          <div>${suitIcon('storm', 20)}<span><b>Read the intent</b> beam: she must open there — plan around it.</span></div>
          <div>${suitIcon('ember', 20)}<span><b>Clash:</b> each lane's excess power wounds the loser. Win 2 rounds.</span></div>
          <div><span class="how-boon">✦</span><span><b>Draft a boon</b> after every round you win — build your edge.</span></div>
        </div>
        <button id="start-btn" class="big-btn">⚓ Start the Duel</button>
        <p class="keys">Mouse or keys: 1–7 select card · Q W E choose lane · Space clash · M mute</p>
      </div>`;
    $('#start-btn').addEventListener('click', ui.onStart);
  } else if (ui.screen === 'win' || ui.screen === 'loss') {
    const won = ui.screen === 'win';
    overlay.innerHTML = `
      <div class="panel end-panel ${won ? 'win' : 'loss'}">
        <div class="end-emblem">${suitIcon(won ? 'ember' : 'tide', 84)}</div>
        <div class="end-eyebrow">${won ? '★ VICTORY ★' : 'DEFEAT'}</div>
        <h1>${won ? 'THE LIGHT IS YOURS' : 'THE TIDE TAKES YOU'}</h1>
        <p class="tagline">${won
          ? 'Keeper Maren lowers her lantern. “Again tomorrow, challenger.”'
          : 'Maren trims the wick. “The sea keeps what it catches.”'}</p>
        <div class="end-stats">
          <div><b>${state.wins.player}–${state.wins.ai}</b><span>rounds</span></div>
          <div><b>${state.stats.damageDealt}</b><span>damage dealt</span></div>
          <div><b>${state.stats.combos}</b><span>combos landed</span></div>
          <div><b>${state.stats.played}</b><span>cards played</span></div>
        </div>
        <button id="again-btn" class="big-btn">${won ? '⚓ Duel Again' : '↻ Challenge Again'}</button>
      </div>`;
    $('#again-btn').addEventListener('click', ui.onStart);
  } else if (ui.screen === 'boon') {
    overlay.innerHTML = `
      <div class="panel boon-panel">
        <div class="end-eyebrow">★ ROUND TO YOU ★</div>
        <h1>DRAFT A BOON</h1>
        <p class="tagline">The Keeper's light bends toward you. Choose one upgrade for the rest of the duel.</p>
        <div class="boon-choices">${(ui.boonOffers || []).map((b, i) => `
          <button class="boon-card" data-boon="${b.id}">
            <span class="boon-icon">${b.icon}</span>
            <b>${b.name}</b><span>${b.text}</span>
            <small>press ${i + 1}</small>
          </button>`).join('')}
        </div>
      </div>`;
    overlay.querySelectorAll('.boon-card').forEach((btn) =>
      btn.addEventListener('click', () => ui.onBoon(btn.dataset.boon)));
  } else if (ui.screen === 'round') {
    overlay.innerHTML = `
      <div class="panel round-panel">
        <h1>${ui.roundText}</h1>
        <p class="tagline">Rounds: you ${state.wins.player} — ${state.wins.ai} Keeper</p>
        <button id="next-btn" class="big-btn">Next Round →</button>
      </div>`;
    $('#next-btn').addEventListener('click', ui.onNextRound);
  }
}

export function burst(laneIndex, suit, big = false) {
  const lane = document.querySelector(`.lane[data-lane="${laneIndex}"]`);
  if (!lane) return;
  const colors = { tide: '#7fd8ff', storm: '#cdb1ff', ember: '#ffc38a' };
  for (let i = 0; i < (big ? 26 : 14); i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    const ang = (i / (big ? 26 : 14)) * Math.PI * 2;
    const dist = 46 + (i % 5) * 16;
    p.style.left = '50%'; p.style.top = '46%';
    p.style.background = i % 3 ? colors[suit] : '#ffe9a8';
    p.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(ang) * dist * 0.72}px`);
    lane.appendChild(p);
    setTimeout(() => p.remove(), 850);
  }
  const ring = document.createElement('div');
  ring.className = 'burst-ring';
  ring.style.borderColor = colors[suit];
  lane.appendChild(ring);
  setTimeout(() => ring.remove(), 700);
}

export function floatDamage(laneIndex, side, amount) {
  const lane = document.querySelector(`.lane[data-lane="${laneIndex}"]`);
  if (!lane || amount <= 0) return;
  const el = document.createElement('div');
  el.className = `float-dmg ${side}`;
  el.textContent = `−${amount} ♥`;
  lane.appendChild(el);
  setTimeout(() => el.remove(), 1400);
}
