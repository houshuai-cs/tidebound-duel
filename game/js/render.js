// Tidebound Duel — DOM rendering. Everything is drawn with CSS and inline
// SVG (no image files): suit shapes, the lighthouse, portraits, card art.
// The whole table is designed at 1280x720 and scaled to fit the window,
// so the composition the screenshots show is the composition players get.

import { artDefs, cardArtSvg, rarityOf } from './art.js';
import { LANES, SUITS, makeCard } from './deck.js';
import { BOONS, KEEPERS, RULES, keeperOf, lanePower } from './state.js';
import { counterHint, forecastLane, forecastMatch, intentEstimate, laneNet } from './preview.js';
export { intentEstimate, laneNet };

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

export function keeperPortrait(enraged = false) {
  const glow = enraged ? '#ff5a3d' : '#ffd970';
  return `<svg viewBox="0 0 120 120" class="portrait-svg" aria-hidden="true">
    <defs><radialGradient id="lampglow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${glow}" stop-opacity=".85"/>
      <stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient></defs>
    <circle cx="60" cy="58" r="52" fill="url(#lampglow)" opacity=".55"/>
    <path d="M60 6 C38 6 28 26 30 46 L24 112 L96 112 L90 46 C92 26 82 6 60 6Z" fill="#1d2c47"/>
    <path d="M60 14 C44 14 37 29 38 44 L34 112 L86 112 L82 44 C83 29 76 14 60 14Z" fill="#2b4066"/>
    <ellipse cx="60" cy="46" rx="17" ry="20" fill="#f2c49b"/>
    <path d="M43 42 a17 16 0 0 1 34 0 l0-6 a17 13 0 0 0-34 0Z" fill="#3d2c1e"/>
    <circle class="pupil" cx="53.5" cy="47" r="2.1" fill="#1c1410"/><circle class="pupil" cx="66.5" cy="47" r="2.1" fill="#1c1410"/>
    <path d="M50 41 q3.5-2 7 0 M63 41 q3.5-2 7 0" stroke="#3d2c1e" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="${enraged ? 'M53 60 q7-4 14 0' : 'M54 59 q6 3 12 0'}" stroke="#8a5a3b" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path d="M38 78 q22 10 44 0 l3 34 L35 112Z" fill="#16263f"/>
    <g class="lantern-swing">
      <line x1="92" y1="66" x2="100" y2="84" stroke="#d4af37" stroke-width="2.4"/>
      <rect x="92" y="84" width="16" height="20" rx="3" fill="#2b3448" stroke="#d4af37" stroke-width="2"/>
      <circle cx="100" cy="94" r="5.5" fill="${glow}"/>
      <circle cx="100" cy="94" r="11" fill="url(#lampglow)"/>
    </g>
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
  const keyHint = opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : '';
  const lock = card.locked ? '<span class="lock-tag" title="Locked by the Keeper: +1 cost">🔒</span>' : '';
  el.innerHTML = `
    <div class="card-cost${card.locked ? ' locked' : ''}" title="Energy cost">${card.cost}${lock}</div>
    <div class="card-power" title="Power">${card.kind === 'spell' ? '✦' : card.power}${home}</div>
    <div class="card-name">${card.name}</div>
    ${cardArt(card)}
    <div class="card-suit">${suitIcon(card.suit, 15)}<span>${SUITS[card.suit].name} ${card.kind === 'spell' ? 'Spell' : 'Crew'}</span></div>
    <div class="card-text">${card.text}</div>${keyHint}`;
  return el;
}

function cardBackEl() {
  const el = document.createElement('div');
  el.className = 'card-back';
  el.innerHTML = `<div class="back-compass">${suitIcon('tide', 30)}</div>`;
  return el;
}

function lifeBar(life, max = RULES.life, forecastDamage = 0) {
  const pct = Math.max(0, Math.min(100, (life / max) * 100));
  const danger = life <= 6 ? ' danger' : '';
  const seg = Math.min(pct, (forecastDamage / max) * 100);
  const segHtml = seg > 0
    ? `<div class="life-forecast" style="left:${pct - seg}%;width:${seg}%"></div>
       <span class="life-forecast-num">−${forecastDamage}</span>` : '';
  return `<div class="life-bar${danger}"><div class="life-fill" style="width:${pct}%"></div>${segHtml}
    <span class="life-num">♥ ${life} / ${max}</span></div>`;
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
  const net = laneNet(state, laneIndex);
  const badge = net > 0 ? `▲+${net}` : net < 0 ? `▼${net}` : '═0';
  const cls = net > 0 ? 'ahead' : net < 0 ? 'behind' : 'even';
  const comboMark = (side) => (side.combo > 0 ? `<span class="combo-mark">⚡+${side.combo}</span>` : '');
  return `<div class="tug ${cls}">
      <span class="tug-side ai-side">${a.total}${comboMark(a)}</span>
      <span class="tug-badge ${cls}">${badge}</span>
      <span class="tug-side player-side">${p.total}${comboMark(p)}</span>
    </div>`;
}

export function renderTable(state, ui) {
  if (!document.querySelector('#art-defs')) {
    const holder = document.createElement('div');
    holder.id = 'art-defs';
    holder.innerHTML = artDefs();
    document.body.appendChild(holder);
  }
  const focusCard = state.player.hand.find((c) => c.uid === (ui.hoverUid ?? ui.selectedUid));
  const forecast = state.phase === 'play' ? forecastMatch(state, focusCard) : null;
  // --- Keeper bar ---
  $('#keeper-life').innerHTML = lifeBar(state.ai.life, keeperOf(state).life, forecast?.damageToKeeper || 0);
  document.querySelector('.keeper-name').innerHTML =
    `${keeperOf(state).name} <span class="keeper-title">${keeperOf(state).title}</span> <span id="keeper-pips">${roundPips(state.wins, 'ai')}</span>`;
  $('#keeper-deck').innerHTML = `Deck ${state.ai.deck.length} · Discard ${state.ai.discard.length}` + boonChips(state, 'ai');
  const enraged = state.ai.life <= 12;
  document.querySelector('.keeper-sub').innerHTML = enraged
    ? '<b class="enrage">🔥 LANTERN FLARING</b>' : '';
  $('#keeper-portrait').innerHTML = keeperPortrait(enraged || state.intent?.heavy);
  $('#keeper-portrait').classList.toggle('enraged', enraged);
  const taunt = $('#keeper-taunt');
  if (taunt) {
    const line = state.phase !== 'play' ? ''
      : enraged ? '“Two fires now, challenger.”'
      : state.intent?.heavy ? '“Answer that, or bleed.”'
      : state.ai.life <= 6 ? '“The light… hold…”' : '';
    taunt.textContent = line;
    taunt.className = line ? 'show' : '';
  }
  document.querySelector('#stage').classList.toggle('enraged', enraged && state.phase === 'play');
  const backs = $('#keeper-hand');
  backs.innerHTML = '';
  state.ai.hand.forEach(() => backs.appendChild(cardBackEl()));

  const intent = state.intent;
  const intentEl = $('#intent');
  const hint = counterHint(state);
  intentEl.className = 'intent' + (hint ? ' show' : '') + (intent?.heavy ? ' heavy' : '');
  intentEl.textContent = hint;

  // The lighthouse beam itself, thrown onto the promised lane.
  const beam = document.querySelector('#intent-beam');
  if (beam) {
    if (intent && state.phase === 'play') {
      const centers = [228, 640, 1052];
      const cx = centers[intent.lane];
      const color = intent.heavy ? '#ff5a3d' : SUITS[intent.suit].color;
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
      + ([intent, state.intent2].some((it) => it && it.lane === i) && state.phase === 'play' ? ' intent-lane' : '')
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
      const ghost = [intent, state.intent2].find((it) => it && it.lane === i && !it.used);
      aiCards.innerHTML = (ghost && state.phase === 'play')
        ? `<div class="ghost-card suit-${ghost.suit}${ghost.heavy ? ' heavy' : ''}">
             <svg class="ghost-sword" viewBox="0 0 64 64" aria-hidden="true">
               <g stroke="#ffe9a8" stroke-width="5" stroke-linecap="round">
                 <line x1="14" y1="8" x2="44" y2="42"/><line x1="50" y1="8" x2="20" y2="42"/>
               </g>
               <g stroke="#d4af37" stroke-width="6" stroke-linecap="round">
                 <line x1="38" y1="38" x2="50" y2="50"/><line x1="26" y1="38" x2="14" y2="50"/>
               </g>
               <circle cx="52" cy="54" r="4" fill="#ffe9a8"/><circle cx="12" cy="54" r="4" fill="#ffe9a8"/>
             </svg>
             <b>${ghost.heavy ? '6–8' : '3–4'}</b></div>`
        : '<div class="empty-slot">·</div>';
    }
    if (state.lanes[i].player.length === 0) playerCards.innerHTML = '<div class="empty-slot">·</div>';
    // Deterministic preview on every lane: hover/select shows the exact
    // net, combo and KILL/BREAK outcome before committing the card.
    const sel = focusCard;
    if (sel && state.phase === 'play') {
      const f = forecastLane(state, i, LANES[i].suit === sel.suit ? sel : null);
      const tag = document.createElement('div');
      tag.className = 'preview-tag' + (f.combo ? ' combo' : '') + (f.net < 0 ? ' danger' : '') + (f.kill ? ' kill' : '');
      tag.textContent = (f.net > 0 ? `▲+${f.net}` : f.net < 0 ? `▼${f.net}` : '═0')
        + (f.kill ? ' ☠ KILL' : f.lethal ? ' ☠ LETHAL' : f.breaksIntent ? ' 🛡 BREAK' : '')
        + (f.combo ? ` ⚡+${f.comboBonus}` : '');
      lane.appendChild(tag);
    }
    lane.addEventListener('click', () => ui.onLane(i));
    lanesEl.appendChild(lane);
  });

  // --- Player bar ---
  $('#player-life').innerHTML = lifeBar(state.player.life, RULES.life, forecast?.damageToPlayer || 0);
  $('#player-pips').innerHTML = roundPips(state.wins, 'player');
  $('#player-energy').innerHTML = energyOrbs(state.player.energy, state.player.maxEnergy);
  $('#player-deck').textContent = `Deck ${state.player.deck.length} · Discard ${state.player.discard.length}`;
  $('#turn-label').innerHTML = `Round ${state.round} · Turn ${state.turn}` + boonChips(state, 'player');

  const hand = $('#hand');
  hand.innerHTML = '';
  const n = state.player.hand.length;
  state.player.hand.forEach((card, idx) => {
    const playable = state.phase === 'play' && card.cost <= state.player.energy;
    const el = cardEl(card, { playable, selected: ui.selectedUid === card.uid, keyHint: idx + 1 });
    if (ui.openingUid === card.uid) el.classList.add('opening-glow');
    const tilt = (idx - (n - 1) / 2) * 3.2;
    el.style.transform = `rotate(${tilt}deg) translateY(${Math.abs(idx - (n - 1) / 2) * 3}px)`;
    el.style.zIndex = idx + 1;
    el.addEventListener('click', (ev) => { ev.stopPropagation(); ui.onCard(card.uid); });
    el.addEventListener('mouseenter', () => ui.onHover?.(card.uid));
    el.addEventListener('mouseleave', () => ui.onHover?.(null));
    hand.appendChild(el);
  });

  const endBtn = $('#end-turn');
  endBtn.disabled = state.phase !== 'play';
  const netAll = [0, 1, 2].reduce((sum, i) => sum + laneNet(state, i), 0);
  endBtn.textContent = state.phase === 'play'
    ? `CLASH! ${netAll > 0 ? '▲+' + netAll : netAll < 0 ? '▼' + netAll : '═0'} ␣`
    : (state.phase === 'ai' ? 'Keeper…' : '⚔⚔⚔');

  const arc = document.querySelector('#aim-arc');
  if (arc) {
    const selCard = focusCard;
    if (selCard && state.phase === 'play') {
      const laneCx = [228, 640, 1052][LANES.findIndex((l) => l.suit === selCard.suit)];
      arc.innerHTML = `<svg width="1280" height="720" viewBox="0 0 1280 720">
        <path d="M 640 612 Q ${(640 + laneCx) / 2} 380 ${laneCx} 452" fill="none"
          stroke="#ffe9a8" stroke-width="4" stroke-dasharray="10 9" stroke-linecap="round" opacity=".9"/>
        <circle cx="${laneCx}" cy="452" r="13" fill="none" stroke="#ffe9a8" stroke-width="4"/>
        <circle cx="${laneCx}" cy="452" r="4.5" fill="#ffe9a8"/>
        ${forecast?.anyCombo ? `<g><rect x="${laneCx - 62}" y="398" width="124" height="30" rx="15" fill="#ffb84d"/><text x="${laneCx}" y="419" text-anchor="middle" font-size="17" font-weight="900" fill="#3a2403">⚡ COMBO</text></g>` : ''}</svg>`;
      arc.className = 'show';
    } else { arc.className = ''; arc.innerHTML = ''; }
  }
  $('#banner').textContent = ui.banner || '';
  $('#banner').className = ui.banner ? 'show' : '';
  const logEl = $('#log');
  logEl.innerHTML = '<b>DUEL LOG</b>' + state.log.slice(-4).map((l) => `<div>${l}</div>`).join('');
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
          <div>${suitIcon('ember', 20)}<span><b>Lane prizes:</b> Tide mends +3 ♥ · Storm surges ⚡/locks 🔒 · Ember burns +3 🔥. At half life she strikes <b>two lanes</b>.</span></div>
        </div>
        <div class="campaign-map" aria-label="Campaign: three keepers">
          ${KEEPERS.map((k, i) => {
            const unlocked = i <= (ui.unlocked || 0);
            const beaten = i < (ui.unlocked || 0);
            return `<button class="keeper-node${unlocked ? '' : ' locked'}${i === (ui.keeperIdx || 0) ? ' current' : ''}"
              data-keeper="${i}" ${unlocked ? '' : 'disabled'}>
              <span class="node-lamp">${beaten ? '★' : unlocked ? '⚓' : '🔒'}</span>
              <b>${k.name}</b><small>${k.title} · ♥${k.life}</small>
            </button>${i < 2 ? '<span class="map-path">···</span>' : ''}`;
          }).join('')}
        </div>
        <div class="title-actions">
          <button id="start-btn" class="big-btn">⚓ Start the Duel</button>
          <button id="daily-btn" class="big-btn daily">☀ Daily Challenge</button>
          <button id="tutorial-btn" class="big-btn ghost">? How to Play</button>
        </div>
        <p class="keys">${ui.metaLine || ''} Mouse or keys: 1–7 select · Q W E lane · Space clash · M mute</p>
      </div>`;
    $('#start-btn').addEventListener('click', ui.onStart);
    $('#daily-btn').addEventListener('click', ui.onDaily);
    $('#tutorial-btn').addEventListener('click', ui.onTutorial);
    overlay.querySelectorAll('.keeper-node').forEach((btn) =>
      btn.addEventListener('click', () => ui.onKeeper(Number(btn.dataset.keeper))));
  } else if (ui.screen === 'tutorial') {
    const steps = [
      ['1 · READ THE BEAM', 'The Keeper telegraphs her strike: a ghost card shows where 6–8 power lands. She must honour it — plan your whole turn around it.'],
      ['2 · PLAY & COMBO', 'Click a card, then a lane (or keys 1–7, Q W E). Same-suit pairs combo +2, +3 in their home lane. Lane prizes: Tide mends ♥, Storm surges ⚡, Ember burns 🔥.'],
      ['3 · CLASH & DRAFT', 'Hit CLASH: each lane\'s excess power wounds the loser. Win a round, draft a boon. At half life she strikes two lanes — win 2 rounds, then face the next keeper.'],
    ];
    const step = Math.min(ui.tutorialStep || 0, 2);
    overlay.innerHTML = `
      <div class="panel tutorial-panel">
        <div class="end-eyebrow">HOW TO PLAY</div>
        <h1>${steps[step][0]}</h1>
        <p class="tagline">${steps[step][1]}</p>
        <div class="tutorial-dots">${steps.map((_, i) => `<span class="${i === step ? 'on' : ''}"></span>`).join('')}</div>
        <div class="title-actions">
          <button id="tut-next" class="big-btn">${step < 2 ? 'Next →' : '⚓ Start the Duel'}</button>
          <button id="tut-skip" class="big-btn ghost">Skip</button>
        </div>
      </div>`;
    $('#tut-next').addEventListener('click', ui.onTutorialNext);
    $('#tut-skip').addEventListener('click', ui.onTutorialSkip);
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
        <div class="title-actions">
          <button id="again-btn" class="big-btn">${won ? '⚓ Duel Again' : '↻ Challenge Again'}</button>
          ${won && (state.keeperIdx || 0) < 2 ? '<button id="next-keeper-btn" class="big-btn daily">Next Keeper →</button>' : ''}
          <button id="map-btn" class="big-btn ghost">Campaign Map</button>
        </div>
      </div>`;
    $('#again-btn').addEventListener('click', ui.onStart);
    const nk = $('#next-keeper-btn'); if (nk) nk.addEventListener('click', ui.onNextKeeper);
    $('#map-btn').addEventListener('click', ui.onMap);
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

export function floatEffect(laneIndex, text) {
  const lane = document.querySelector(`.lane[data-lane="${laneIndex}"]`);
  if (!lane || !text) return;
  const el = document.createElement('div');
  el.className = 'float-effect';
  el.textContent = text;
  lane.appendChild(el);
  setTimeout(() => el.remove(), 1500);
}
