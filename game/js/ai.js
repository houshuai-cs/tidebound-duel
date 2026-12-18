// Tidebound Duel — Keeper Maren, the lighthouse AI.
// She is readable on purpose: at the start of your turn she declares an
// intent (a lane and a suit she means to push, worth +1 power if she
// follows through). Mostly she keeps her word; if you leave a lane wide
// open she will punish it instead, and if she is about to lose a lane by
// a little she will spend a spell to flip it. Beatable, never random mush.

import { LANES } from './deck.js';
import { canPlay, keeperOf, lanePower, playCard } from './state.js';

function affordable(state) {
  return state.ai.hand.filter((c) => c.cost <= state.ai.energy);
}

// Choose the intent from what she actually holds: the lane where her
// strongest affordable suit wants to live.
export function declareIntent(state) {
  const hand = affordable(state);
  let best = null;
  for (const card of hand) {
    for (let lane = 0; lane < LANES.length; lane++) {
      let score = card.power + card.cost;
      if (LANES[lane].suit === card.suit) score += 2; // home tide
      // Prefer pushing where you are already invested — she contests you.
      score += lanePower(state, lane, 'player').total * 0.35;
      score -= lanePower(state, lane, 'ai').total * 0.2;
      if (!best || score > best.score) best = { lane, suit: card.suit, score };
    }
  }
  if (!best) best = { lane: 0, suit: 'tide', score: 0 };
  // Beam strength is part of the telegraph: HEAVY means she can commit
  // 5+ power to the promised lane, light means a probe you may ignore.
  const commit = affordable(state)
    .filter((c) => c.suit === best.suit)
    .reduce((sum, c) => sum + c.power, 0);
  // Lantern flaring: at half life her telegraphs turn HEAVY sooner.
  const heavy = commit >= keeperOf(state).aggr || (state.ai.life <= 12 && commit >= 3);
  state.intent = { lane: best.lane, suit: best.suit, used: false, heavy };
  // Lantern flaring: at half life she telegraphs a second strike —
  // the WAKE (est. 3-4) in another lane. Two fires, one bucket.
  state.intent2 = null;
  if (state.ai.life <= 12) {
    let second = null;
    for (const card of hand) {
      for (let lane = 0; lane < LANES.length; lane++) {
        if (lane === best.lane) continue;
        let score = card.power + (LANES[lane].suit === card.suit ? 2 : 0)
          + lanePower(state, lane, 'player').total * 0.3;
        if (!second || score > second.score) second = { lane, suit: card.suit, score };
      }
    }
    if (second) state.intent2 = { lane: second.lane, suit: second.suit, used: false, heavy: false, wake: true };
  }
  return state.intent;
}

// Value of playing `card` into `lane` right now, from the Keeper's seat:
// how much it swings the lane margin, discounted by cost, with a bonus
// for honouring the declared intent and for completing a suit combo.
function playValue(state, card, lane) {
  const before = lanePower(state, lane, 'ai').total - lanePower(state, lane, 'player').total;
  let swing = card.power;
  if (card.suit === LANES[lane].suit && card.kind === 'crew') swing += 1;
  const suitsInLane = state.lanes[lane].ai.map((c) => c.suit);
  if (card.kind === 'crew' && suitsInLane.includes(card.suit) && new Set(suitsInLane).size === suitsInLane.length) {
    swing += 2; // completes the combo
  }
  switch (card.effect) {
    case 'zap2': swing += 2; break;
    case 'zap4': swing += 4; break;
    case 'gale': swing += 3; break;
    case 'boost1': swing += 1; break;
    case 'boost3': swing += 3; break;
    case 'boost4': swing += 4; break;
    case 'heal2': swing += state.ai.life <= 8 ? 2.5 : 0.6; break;
    case 'draw1': swing += 0.8; break;
    case 'draw2': swing += 1.4; break;
    case 'energy2': swing += 1.2; break;
    case 'heal3': swing += state.ai.life <= 10 ? 3.2 : 0.9; break;
    case 'echo': swing += 1.5; break;
    case 'boost2': swing += 2; break;
    case 'zap3': swing += 3; break;
    case 'surge': swing += 3; break;
    case 'zap1': swing += 1; break;
    case 'boost1': swing += 1; break;
    default: break;
  }
  const after = before + swing;
  // Crossing from losing to winning a lane is worth more than piling on.
  let value = swing * 1.0;
  if (before <= 0 && after > 0) value += 2.2;
  if (before > 3) value -= (before - 3) * 0.45; // already won: don't overcommit
  for (const intent of [state.intent, state.intent2]) {
    if (intent && lane === intent.lane && card.suit === intent.suit && !intent.used) value += 1.6;
  }
  // Lane prizes: ember burn and tide mend swing life totals, storm
  // locks the challenger's priciest card. Fight where it pays.
  if (after > 0) value += { tide: 0.9, storm: 0.8, ember: 1.1 }[LANES[lane].suit];
  value -= card.cost * 0.55;
  return value;
}

// Play her whole turn greedily, one card at a time, re-scoring after each.
// Returns the list of plays so the UI can animate them in sequence — the
// state is NOT mutated here; main.js applies each play with a delay.
// To score honestly we simulate on a lightweight clone of the lane mods
// and hands via structuredClone of the relevant slices.
export function planTurn(state) {
  const sim = structuredClone({
    ai: state.ai, player: state.player, lanes: state.lanes,
    intent: state.intent, intent2: state.intent2, bonusEnergy: state.bonusEnergy,
    turn: state.turn, log: [], stats: state.stats, boons: state.boons,
    keeperIdx: state.keeperIdx || 0,
  });
  sim.rng = state.rng;
  const plays = [];
  for (let step = 0; step < 6; step++) {
    let best = null;
    // The telegraph is a contract: her first play must be a card of the
    // promised suit into the promised lane, if she holds one she can pay
    // for. Breaking her word would read as a bug, not as cunning.
    const pending = [sim.intent, sim.intent2].filter((it) => it && !it.used
      && sim.ai.hand.some((c) => c.suit === it.suit && !canPlay(sim, 'ai', c, it.lane)));
    const mustHonour = step < 2 && pending.length ? pending[0] : null;
    for (const card of sim.ai.hand) {
      if (mustHonour && card.suit !== mustHonour.suit) continue;
      for (let lane = 0; lane < LANES.length; lane++) {
        if (mustHonour && lane !== mustHonour.lane) continue;
        if (canPlay(sim, 'ai', card, lane)) continue;
        const value = playValue(sim, card, lane) + state.rng() * 0.9; // she is good, not perfect
        if (!best || value > best.value) best = { card, lane, value };
      }
    }
    // She keeps a card back rather than dumping a weak play for nothing,
    // unless it is the last turn energy would otherwise be wasted.
    if (!best || best.value < 0.9) break;
    const result = playCard(sim, 'ai', best.card.uid, best.lane);
    if (result.error) break;
    plays.push({ uid: best.card.uid, lane: best.lane, name: best.card.name });
  }
  return plays;
}
