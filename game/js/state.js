// Tidebound Duel — game state and rules. Pure logic, no DOM.
// A round: both duelists at 24 life, three lanes, waves of cards.
// Each turn: you play cards into lanes, the Keeper answers (her intent
// was telegraphed at the start of your turn), then every lane clashes:
// the stronger side deals the excess power (capped) to the loser's life,
// and the wave sweeps the lane clean except Anchored cards.
// First to win 2 rounds takes the duel.

import { LANES, buildDeck, makeCard, seededRng, shuffle } from './deck.js';

export const RULES = {
  life: 24,
  handStart: 5,
  handMax: 7,
  drawPerTurn: 2,
  energyStart: 3,
  energyMax: 6,
  laneSlots: 3,
  comboBonus: 2,
  homeBonus: 1,
  damageCap: 5,
  roundsToWin: 2,
};

// Round-win boons: win a round, draft 1 of 3 permanent upgrades.
// They make round 2/3 play differently from round 1 — the Keeper
// drafts too when she takes a round, so comebacks cut both ways.
export const BOONS = [
  { id: 'heart', icon: '♥', name: 'Brass Heart', text: 'Start each round with +4 life.' },
  { id: 'oil', icon: '✦', name: 'Lantern Oil', text: '+1 energy every turn.' },
  { id: 'charm', icon: '✧', name: 'Combo Charm', text: 'Your combos deal +1 more power.' },
  { id: 'brand', icon: '◆', name: 'Ember Brand', text: 'Lane damage cap raised by 2.' },
  { id: 'tide', icon: '●', name: 'Swift Tide', text: 'Draw +1 card each turn.' },
  { id: 'anchor', icon: '⚓', name: 'Deep Anchor', text: 'Your Anchored crew survives every sweep.' },
];

// Campaign: three keepers guard the light in turn. Each is tougher and
// more aggressive; beating one unlocks the next (meta progression).
export const KEEPERS = [
  { name: 'Keeper Maren', title: 'The Lantern Keeper', life: 24, aggr: 5, taunt: 'Answer that, or bleed.' },
  { name: 'Captain Brine', title: 'The Drowned Corsair', life: 28, aggr: 4, taunt: 'The reef takes its toll.' },
  { name: 'Herald Vex', title: 'Voice of the Maelstrom', life: 32, aggr: 3, taunt: 'Two fires now, challenger.' },
];
export function keeperOf(state) { return KEEPERS[state.keeperIdx || 0]; }

export function hasBoon(state, side, id) {
  return (state.boons?.[side] || []).includes(id);
}

export function offerBoons(state, side) {
  const owned = new Set(state.boons[side]);
  const pool = BOONS.filter((b) => !owned.has(b.id));
  shuffle(pool, state.rng);
  return pool.slice(0, 3);
}

export function grantBoon(state, side, id) {
  if (!state.boons[side].includes(id)) state.boons[side].push(id);
  const boon = BOONS.find((b) => b.id === id);
  log(state, `${side === 'player' ? 'You draft' : 'Keeper drafts'} ${boon.name}.`);
  return boon;
}

function duelist(rng) {
  return {
    life: RULES.life,
    deck: buildDeck(rng),
    hand: [],
    discard: [],
    energy: RULES.energyStart,
    maxEnergy: RULES.energyStart,
  };
}

export function newMatch(seed = Math.floor(Math.random() * 1e9), keeperIdx = 0) {
  const rng = seededRng(seed);
  const state = {
    rng,
    keeperIdx,
    seed,
    phase: 'title', // title | play | ai | clash | roundEnd | matchEnd
    turn: 1,
    round: 1,
    wins: { player: 0, ai: 0 },
    player: duelist(rng),
    ai: duelist(rng),
    // lanes[i] = { player: [cards], ai: [cards], mod: {player: n, ai: n} }
    lanes: LANES.map(() => ({ player: [], ai: [], mod: { player: 0, ai: 0 }, spells: [] })),
    intent: null, // { lane, suit, heavy } telegraphed by the Keeper
    intent2: null, // WAKE strike: second telegraph once she is at half life
    bonusEnergy: { player: 0, ai: 0 }, // Storm-lane surge, paid next turn
    boons: { player: [], ai: [] }, // drafted round-win upgrades
    log: [],
    lastClash: null,
    winner: null,
    stats: { played: 0, combos: 0, damageDealt: 0, damageTaken: 0 },
  };
  return state;
}

export function startRound(state) {
  for (const side of ['player', 'ai']) {
    const d = state[side];
    d.life = (side === 'ai' ? keeperOf(state).life : RULES.life) + (hasBoon(state, side, 'heart') ? 4 : 0);
    d.deck = buildDeck(state.rng);
    d.hand = [];
    d.discard = [];
    d.maxEnergy = RULES.energyStart + (hasBoon(state, side, 'oil') ? 1 : 0);
    d.energy = d.maxEnergy;
    drawCards(state, side, side === 'player' ? RULES.handStart : RULES.handStart - 1); // Keeper starts a card down: she moves second, with full information
  }
  state.lanes = LANES.map(() => ({ player: [], ai: [], mod: { player: 0, ai: 0 }, spells: [] }));
  state.turn = 1;
  state.lastClash = null;
  state.intent2 = null;
  state.bonusEnergy = { player: 0, ai: 0 };
  state.phase = 'play';
  state.player.energy += 1; // challenger's initiative on turn 1
  if (state.round === 1) rigOpeningHand(state);
  // Catch-up: whoever lost the previous round starts with +1 energy,
  // so a best-of-3 rarely snowballs off one bad opening hand.
  if (state.lastRoundWinner === 'player') state.ai.energy += 1;
  if (state.lastRoundWinner === 'ai') state.player.energy += 1;
  log(state, `Round ${state.round} — the tide rises.`);
}

// First-turn teaching hand: guarantee an affordable same-suit crew pair
// (Kelp Sprite + Shellback Guard, 3 energy) so turn 1 always offers the
// combo decision. Cards are swapped with the deck, never created.
function rigOpeningHand(state) {
  const d = state.player;
  for (const id of ['kelp', 'shell']) {
    if (d.hand.some((c) => c.id === id)) continue;
    const at = d.deck.findIndex((c) => c.id === id);
    if (at === -1) continue;
    const [card] = d.deck.splice(at, 1);
    const swapAt = d.hand.findIndex((c) => c.suit !== 'tide' || c.kind !== 'crew');
    if (swapAt === -1) { d.hand.push(card); } else { d.deck.push(d.hand[swapAt]); d.hand[swapAt] = card; }
  }
  const rank = (c) => (c.id === 'kelp' ? 0 : c.id === 'shell' ? 1 : c.suit === 'tide' && c.kind === 'crew' ? 2 : 3);
  d.hand.sort((a, b) => rank(a) - rank(b));
}

export function drawCards(state, side, n) {
  const d = state[side];
  for (let i = 0; i < n; i++) {
    if (d.hand.length >= RULES.handMax) break;
    if (d.deck.length === 0) {
      d.deck = shuffle(d.discard.splice(0), state.rng);
      if (d.deck.length === 0) break;
    }
    d.hand.push(d.deck.pop());
  }
}

export function log(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

// Power of one side in one lane, with every bonus spelled out so the
// table can show its working: base + home tide + combo + spell modifiers.
export function lanePower(state, laneIndex, side) {
  const lane = state.lanes[laneIndex];
  const cards = lane[side];
  let base = 0;
  let home = 0;
  const suitCounts = {};
  for (const card of cards) {
    base += card.power;
    if (card.suit === LANES[laneIndex].suit) home += RULES.homeBonus;
    suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
  }
  // Same-suit pair = combo +2; a pair in its home lane resonates for +3.
  let combo = 0;
  for (const [suit, n] of Object.entries(suitCounts)) {
    if (n >= 2) {
      // Lantern flaring: at half life the Keeper's home combos resonate
      // for +5 instead of +3 — her pairs become must-answer threats.
      const homeCombo = side === 'ai' && state.ai.life <= 12 ? 5 : 3;
      combo = Math.max(combo, (suit === LANES[laneIndex].suit ? homeCombo : RULES.comboBonus) + (hasBoon(state, side, 'charm') ? 1 : 0));
    }
  }
  const mod = lane.mod[side];
  return { base, home, combo, mod, total: Math.max(0, base + home + combo + mod), suitCounts };
}

export function canPlay(state, side, card, laneIndex) {
  const d = state[side];
  if (d.energy < card.cost) return 'Not enough energy';
  if (card.kind === 'crew' && state.lanes[laneIndex][side].length >= RULES.laneSlots) {
    return 'That lane is full';
  }
  return null;
}

// Play a card from hand into a lane. Returns an event list for animation.
export function playCard(state, side, cardUid, laneIndex) {
  const d = state[side];
  const foe = side === 'player' ? 'ai' : 'player';
  const idx = d.hand.findIndex((c) => c.uid === cardUid);
  if (idx === -1) return { error: 'Card not in hand' };
  const card = d.hand[idx];
  const problem = canPlay(state, side, card, laneIndex);
  if (problem) return { error: problem };

  d.hand.splice(idx, 1);
  d.energy -= card.cost;
  const events = [{ type: 'play', side, card, lane: laneIndex }];

  if (card.kind === 'crew') {
    state.lanes[laneIndex][side].push(card);
  } else {
    d.discard.push(card);
    // A spent spell leaves a suit token on the lane until the sweep, so
    // the table (and a screenshot) shows where the energy went.
    state.lanes[laneIndex].spells.push({ side, suit: card.suit, name: card.name });
  }
  applyEffect(state, side, foe, card, laneIndex, events);

  // The Keeper's telegraph is a contract, not a buff: she must open with
  // the promised suit in the promised lane (ai.js enforces it), and in
  // exchange you get to plan your whole turn around knowing it. A power
  // bonus on top made her win ~55% of simulated rounds; without it the
  // challenger who reads the beam is rewarded instead.
  for (const intent of [state.intent, state.intent2]) {
    if (side === 'ai' && intent && !intent.used
        && laneIndex === intent.lane && card.suit === intent.suit) {
      intent.used = true;
      events.push({ type: 'intentHonoured', lane: laneIndex });
    }
  }
  if (side === 'player') state.stats.played++;
  log(state, `${side === 'player' ? 'You play' : 'Keeper plays'} ${card.name} → ${LANES[laneIndex].name}.`);
  return { events };
}

function applyEffect(state, side, foe, card, laneIndex, events) {
  const lane = state.lanes[laneIndex];
  const d = state[side];
  switch (card.effect) {
    case 'heal2':
    case 'heal3': {
      const amt = card.effect === 'heal3' ? 3 : 2;
      const cap = side === 'ai' ? keeperOf(state).life : RULES.life;
      d.life = Math.min(cap, d.life + amt);
      events.push({ type: 'heal', side, amount: amt });
      break;
    }
    case 'echo': drawCards(state, side, 1); d.energy += 1; break;
    case 'boost2': lane.mod[side] += 2; break;
    case 'zap3': lane.mod[foe] -= 3; break;
    case 'surge': lane.mod[side] += 2; lane.mod[foe] -= 1; break;
    case 'draw1': drawCards(state, side, 1); break;
    case 'draw2': drawCards(state, side, 2); break;
    case 'energy2': d.energy += 2; break;
    case 'boost1': lane.mod[side] += 1; break;
    case 'boost3': lane.mod[side] += 3; break;
    case 'boost4': lane.mod[side] += 4; break;
    case 'zap1': lane.mod[foe] -= 1; break;
    case 'zap2': lane.mod[foe] -= 2; break;
    case 'zap4': lane.mod[foe] -= 4; break;
    case 'gale': lane.mod[side] += 2; lane.mod[foe] -= 1; break;
    default: break; // 'anchor' and null need no immediate effect
  }
}

// Resolve all three lanes. Returns per-lane results for the clash animation,
// then sweeps non-anchored cards to their owners' discard piles.
export function resolveClash(state) {
  const results = [];
  for (let i = 0; i < LANES.length; i++) {
    const p = lanePower(state, i, 'player');
    const a = lanePower(state, i, 'ai');
    let damageTo = null;
    let damage = 0;
    if (p.total > a.total) { damageTo = 'ai'; damage = Math.min(RULES.damageCap + (hasBoon(state,'player','brand')?2:0), p.total - a.total); }
    if (a.total > p.total) { damageTo = 'player'; damage = Math.min(RULES.damageCap + (hasBoon(state,'ai','brand')?2:0), a.total - p.total); }
    if (p.combo > 0) state.stats.combos++;
    // Lane-win effects: the prize depends on which lane you took.
    let effect = null;
    const winner = damageTo === 'ai' ? 'player' : damageTo === 'player' ? 'ai' : null;
    if (winner && LANES[i].suit === 'ember') {
      damage += 3; effect = '🔥 BURN +3';
    }
    if (winner && LANES[i].suit === 'tide') {
      const cap = RULES.life + (hasBoon(state, winner, 'heart') ? 4 : 0);
      const healed = Math.min(3, Math.max(0, cap - state[winner].life));
      state[winner].life += healed;
      effect = `♥ MEND +${healed}`;
    }
    if (winner === 'player' && LANES[i].suit === 'storm') {
      state.bonusEnergy.player += 1; effect = '⚡ SURGE +1';
    }
    if (winner === 'ai' && LANES[i].suit === 'storm' && state.player.hand.length) {
      // She locks your priciest card: +1 cost until it is played.
      const target = [...state.player.hand].sort((x, y) => y.cost - x.cost)[0];
      target.cost += 1; target.locked = true;
      effect = `🔒 ${target.name} +1`;
    }
    if (damageTo) {
      state[damageTo].life -= damage;
      if (damageTo === 'ai') state.stats.damageDealt += damage;
      else state.stats.damageTaken += damage;
      log(state, `${LANES[i].name}: ${p.total} vs ${a.total} — ${damage} damage to ${damageTo === 'ai' ? 'the Keeper' : 'you'}.`);
    } else {
      log(state, `${LANES[i].name}: ${p.total} vs ${a.total} — held.`);
    }
    results.push({ lane: i, player: p, ai: a, damageTo, damage, effect });
  }
  state.lastClash = results;
  return results;
}

export function sweepLanes(state) {
  for (const lane of state.lanes) {
    for (const side of ['player', 'ai']) {
      const staying = [];
      for (const card of lane[side]) {
        // Anchor survives one sweep only; after that the tide takes it.
        if (card.effect === 'anchor' && (!card.anchorSpent || hasBoon(state, side, 'anchor'))) {
          card.anchorSpent = true;
          staying.push(card);
        } else state[side].discard.push(card);
      }
      lane[side] = staying;
    }
    lane.mod = { player: 0, ai: 0 };
    lane.spells = [];
  }
}

// After a clash: is the round (or match) over? Returns 'player' | 'ai' | null
// for the round winner. A double knockout goes to whoever is less deep
// below zero; an exact tie replays the round with no win awarded.
export function roundWinner(state) {
  const p = state.player.life;
  const a = state.ai.life;
  if (p > 0 && a > 0) return null;
  if (p === a) return 'draw';
  return p > a ? 'player' : 'ai';
}

export function beginNextTurn(state) {
  state.turn++;
  for (const side of ['player', 'ai']) {
    const d = state[side];
    d.maxEnergy = Math.min(RULES.energyMax + (hasBoon(state, side, 'oil') ? 1 : 0), d.maxEnergy + 1);
    d.energy = d.maxEnergy + (state.bonusEnergy?.[side] || 0);
    if (state.bonusEnergy) state.bonusEnergy[side] = 0;
    drawCards(state, side, RULES.drawPerTurn + (hasBoon(state, side, 'tide') ? 1 : 0));
  }
  state.phase = 'play';
  log(state, `Turn ${state.turn} — energy ${state.player.maxEnergy}.`);
}

// Deterministic mid-game tableau for the cover screenshot (?shot=table).
// It is built with the real rules objects, just dealt by hand so the
// composition is stable: a combo glowing in the Tide lane, the Keeper's
// intent declared on Storm, both lives dented, a full fan in hand.
export function shotTableau(state) {
  startRound(state);
  state.round = 2;
  state.wins = { player: 1, ai: 0 };
  state.turn = 4;
  state.player.life = 14;
  state.ai.life = 11;
  state.player.maxEnergy = 5;
  state.player.energy = 2;
  state.ai.maxEnergy = 5;
  state.ai.energy = 5;

  const put = (side, lane, id) => state.lanes[lane][side].push(makeCard(id));
  // A plausible mid-turn board: the Keeper's Anchored survivors from last
  // wave (Shellback, Phoenix), your fresh plays this turn, and her HEAVY
  // intent pointed at the empty Storm lane she is about to push.
  put('ai', 0, 'shell');
  put('player', 0, 'siren'); put('player', 0, 'kelp'); // tide pair → combo ▲
  // Storm lane left open under her HEAVY ghost: the red ▼ decision.
  put('ai', 2, 'phoenix');
  put('player', 2, 'hound');
  state.lanes[0].mod.player = 0;

  state.player.hand = ['hound', 'wave', 'imp', 'roc', 'current'].map(makeCard);
  state.ai.hand = ['gull', 'smith', 'thunder', 'kelp'].map(makeCard);
  state.boons = { player: ['charm'], ai: ['heart'] };
  state.intent = { lane: 1, suit: 'storm', used: false, heavy: true };
  state.intent2 = { lane: 2, suit: 'ember', used: false, heavy: false, wake: true };
  state.phase = 'play';
  state.log = [
    'Round 2 — the tide rises.',
    'You play Harbour Siren → Tide.',
    'Keeper plays Ember Phoenix → Ember.',
    'Tide: 12 vs 4 — 8 damage to the Keeper.',
  ];
  return state;
}
