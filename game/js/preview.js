// Tidebound Duel — deterministic clash forecasting.
// One pure preview model shared by lane badges, HP-bar flashes and
// KILL / BREAK markers, so what the table promises is what resolves.

import { LANES } from './deck.js';
import { RULES, hasBoon, lanePower } from './state.js';

export function intentEstimate(state, laneIndex) {
  if (state.phase !== 'play') return 0;
  let est = 0;
  for (const intent of [state.intent, state.intent2]) {
    if (intent && !intent.used && intent.lane === laneIndex) est += intent.heavy ? 7 : 4;
  }
  return est;
}

function netFromTotals(state, laneIndex, playerTotal, aiTotal) {
  const cap = RULES.damageCap + (hasBoon(state, playerTotal > aiTotal ? 'player' : 'ai', 'brand') ? 2 : 0);
  const burn = LANES[laneIndex].suit === 'ember' && playerTotal !== aiTotal ? 3 : 0;
  return Math.sign(playerTotal - aiTotal) * Math.min(cap + burn, Math.abs(playerTotal - aiTotal));
}

export function laneNet(state, laneIndex) {
  const p = lanePower(state, laneIndex, 'player').total;
  const a = lanePower(state, laneIndex, 'ai').total + intentEstimate(state, laneIndex);
  return netFromTotals(state, laneIndex, p, a);
}

// Spell power swing used only for preview; resolveClash stays authoritative.
const SPELL_SWING = {
  boost1: 1, boost2: 2, boost3: 3, boost4: 4,
  zap1: 1, zap2: 2, zap3: 3, zap4: 4, gale: 3, surge: 3,
};

export function forecastLane(state, laneIndex, card = null) {
  const before = laneNet(state, laneIndex);
  let pushed = false;
  let modDelta = 0;
  if (card?.kind === 'crew') {
    state.lanes[laneIndex].player.push(card);
    pushed = true;
  } else if (card?.kind === 'spell') {
    modDelta = SPELL_SWING[card.effect] || 0;
    state.lanes[laneIndex].mod.player += modDelta;
  }
  const p = lanePower(state, laneIndex, 'player');
  const aTotal = lanePower(state, laneIndex, 'ai').total + intentEstimate(state, laneIndex);
  if (pushed) state.lanes[laneIndex].player.pop();
  if (modDelta) state.lanes[laneIndex].mod.player -= modDelta;
  const net = netFromTotals(state, laneIndex, p.total, aTotal);
  const combo = !!card && state.lanes[laneIndex].player.some((c) => c.suit === card.suit);
  return {
    before,
    net,
    playerTotal: p.total,
    aiTotal: aTotal,
    combo,
    comboBonus: combo ? p.combo : 0,
    breaksIntent: before < 0 && net >= 0,
    kill: net > 0 && net >= state.ai.life,
    lethal: net < 0 && -net >= state.player.life,
  };
}

export function forecastMatch(state, card = null) {
  const homeLane = card ? LANES.findIndex((l) => l.suit === card.suit) : -1;
  const lanes = [0, 1, 2].map((i) => forecastLane(state, i, i === homeLane ? card : null));
  return {
    lanes,
    homeLane,
    damageToKeeper: lanes.reduce((s, f) => s + Math.max(0, f.net), 0),
    damageToPlayer: lanes.reduce((s, f) => s + Math.max(0, -f.net), 0),
    anyCombo: lanes.some((f) => f.combo),
    anyKill: lanes.some((f) => f.kill),
  };
}

export function counterHint(state) {
  const intent = [state.intent, state.intent2].filter((i) => i && !i.used);
  if (!intent.length || state.phase !== 'play') return '';
  return intent.map((it) => {
    const lane = LANES[it.lane];
    const incoming = it.heavy ? '6–8' : '3–4';
    const mine = lanePower(state, it.lane, 'player').total;
    const need = Math.max(0, (it.heavy ? 8 : 4) - mine + 1);
    const key = 'QWE'[it.lane];
    return need > 0
      ? `⚔ ${lane.name.toUpperCase()} ${incoming} incoming — counter +${need} (${key}) or concede`
      : `🛡 ${lane.name.toUpperCase()} ${incoming} covered — press the other lanes`;
  }).join('   ·   ');
}
