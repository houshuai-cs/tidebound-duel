// Tidebound Duel — card definitions and deck building.
// Three suits, told apart by colour AND shape AND icon:
//   tide  = blue circle   (the sea, healing and drawing)
//   storm = violet triangle (lightning, zaps and tempo)
//   ember = orange diamond  (fire, raw power and burn)
// A card played into the lane of its own suit gains +1 power ("home tide").
// Two or more cards of one suit in a lane trigger a +2 combo for that lane.

export const SUITS = {
  tide:  { name: 'Tide',  shape: 'circle',   color: '#2fb7e8', deep: '#0b5f86', glyph: '●' },
  storm: { name: 'Storm', shape: 'triangle', color: '#a678ff', deep: '#4b2a8f', glyph: '▲' },
  ember: { name: 'Ember', shape: 'diamond',  color: '#ff9a3d', deep: '#8f3d0b', glyph: '◆' },
};

// Lane-win effects break the three-lane equivalence: each lane is a
// different prize, so where you fight matters as much as how hard.
//   Tide win  -> mend +3 life        Storm win -> surge / lock
//   Ember win -> burn +3 extra
export const LANES = [
  { suit: 'tide',  name: 'Tide',  motto: 'Mend +3 ♥' },
  { suit: 'storm', name: 'Storm', motto: 'Surge ⚡ · Lock 🔒' },
  { suit: 'ember', name: 'Ember', motto: 'Burn +3 🔥' },
];

// kind: 'crew' stays in a lane until the wave sweeps it away.
// kind: 'spell' resolves at once into the chosen lane, then is spent.
// effect codes are interpreted in state.js (applyEffect).
export const CARDS = [
  // ---- Tide (blue circle): sustain, draw, anchor ----
  { id: 'kelp',     suit: 'tide',  kind: 'crew',  name: 'Kelp Sprite',     cost: 1, power: 2,  text: 'A giggle in the shallows.', effect: null },
  { id: 'tidepool', suit: 'tide',  kind: 'spell', name: 'Tidepool Blessing', cost: 1, power: 0, text: 'Heal 2 life.', effect: 'heal2' },
  { id: 'shell',    suit: 'tide',  kind: 'crew',  name: 'Shellback Guard', cost: 2, power: 3,  text: 'Anchor: survives the sweep.', effect: 'anchor' },
  { id: 'current',  suit: 'tide',  kind: 'spell', name: 'Fair Current',    cost: 2, power: 0, text: 'Draw 2 cards.', effect: 'draw2' },
  { id: 'siren',    suit: 'tide',  kind: 'crew',  name: 'Harbour Siren',   cost: 3, power: 4,  text: 'On play: draw 1 card.', effect: 'draw1' },
  { id: 'wave',     suit: 'tide',  kind: 'spell', name: 'Rogue Wave',      cost: 3, power: 0, text: 'This lane: your side +3 power.', effect: 'boost3' },
  { id: 'leviathan',suit: 'tide',  kind: 'crew',  name: 'Old Leviathan',   cost: 6, power: 9, text: 'The deep itself, briefly awake.', effect: null },
  // ---- Storm (violet triangle): zaps, tempo, surprise ----
  { id: 'gull',     suit: 'storm', kind: 'crew',  name: 'Storm Gull',      cost: 1, power: 2,  text: 'Screams before the thunder.', effect: null },
  { id: 'spark',    suit: 'storm', kind: 'spell', name: 'Static Spark',    cost: 1, power: 0, text: 'This lane: foe side −2 power.', effect: 'zap2' },
  { id: 'kite',     suit: 'storm', kind: 'crew',  name: 'Kite Runner',     cost: 2, power: 4,  text: 'Fast, fragile, fearless.', effect: null },
  { id: 'gale',     suit: 'storm', kind: 'spell', name: 'Crosswind Gale',  cost: 2, power: 0, text: 'This lane: your side +2, foe −1.', effect: 'gale' },
  { id: 'witch',    suit: 'storm', kind: 'crew',  name: 'Tempest Witch',   cost: 4, power: 5,  text: 'On play: foe side −2 in this lane.', effect: 'zap2' },
  { id: 'thunder',  suit: 'storm', kind: 'spell', name: 'Thunderclap',     cost: 4, power: 0, text: 'This lane: foe side −4 power.', effect: 'zap4' },
  { id: 'roc',      suit: 'storm', kind: 'crew',  name: 'Sky Roc',         cost: 5, power: 7,  text: 'Its shadow is a weather event.', effect: null },
  // ---- Ember (orange diamond): raw power, burn, sacrifice ----
  { id: 'imp',      suit: 'ember', kind: 'crew',  name: 'Cinder Imp',      cost: 1, power: 2,  text: 'On play: foe side −1 in this lane.', effect: 'zap1' },
  { id: 'flare',    suit: 'ember', kind: 'spell', name: 'Signal Flare',    cost: 1, power: 0, text: 'Gain 2 energy this turn.', effect: 'energy2' },
  { id: 'smith',    suit: 'ember', kind: 'crew',  name: 'Lantern Smith',   cost: 2, power: 3,  text: 'On play: your side +1 in this lane.', effect: 'boost1' },
  { id: 'hound',    suit: 'ember', kind: 'crew',  name: 'Coal Hound',      cost: 3, power: 5,  text: 'It fetches burning sticks.', effect: null },
  { id: 'beacon',   suit: 'ember', kind: 'spell', name: 'Beacon Blaze',    cost: 3, power: 0, text: 'This lane: your side +4 power.', effect: 'boost4' },
  { id: 'phoenix',  suit: 'ember', kind: 'crew',  name: 'Ember Phoenix',   cost: 4, power: 6,  text: 'Anchor: survives the sweep.', effect: 'anchor' },
  { id: 'forge',    suit: 'ember', kind: 'crew',  name: 'Forge Colossus',  cost: 6, power: 10, text: 'The lighthouse envies its glow.', effect: null },
  // ---- v4 expansion: keywords Mend / Zap / Surge / Anchor / Echo ----
  { id: 'medic',    suit: 'tide',  kind: 'crew',  name: 'Brine Medic',     cost: 2, power: 2,  text: 'Mend: heal 3 life.', effect: 'heal3' },
  { id: 'reef',     suit: 'tide',  kind: 'crew',  name: 'Reef Warden',     cost: 4, power: 5,  text: 'Anchor. On play: your side +2 here.', effect: 'boost2' },
  { id: 'undertow', suit: 'tide',  kind: 'spell', name: 'Undertow',        cost: 2, power: 0,  text: 'Echo: draw 1, gain 1 energy.', effect: 'echo' },
  { id: 'falcon',   suit: 'storm', kind: 'crew',  name: 'Gale Falcon',     cost: 2, power: 3,  text: 'Zap: foe side −1 in this lane.', effect: 'zap1' },
  { id: 'oracle',   suit: 'storm', kind: 'crew',  name: 'Static Oracle',   cost: 3, power: 3,  text: 'Echo: draw 1, gain 1 energy.', effect: 'echo' },
  { id: 'tempest',  suit: 'storm', kind: 'spell', name: 'Tempest Lash',    cost: 3, power: 0,  text: 'Zap: foe side −3 in this lane.', effect: 'zap3' },
  { id: 'pyre',     suit: 'ember', kind: 'crew',  name: 'Pyre Dancer',     cost: 2, power: 3,  text: 'Surge: your side +1 in this lane.', effect: 'boost1' },
  { id: 'magma',    suit: 'ember', kind: 'spell', name: 'Magma Surge',     cost: 2, power: 0,  text: 'Surge +2 here, Zap foe −1.', effect: 'surge' },
  { id: 'ashlord',  suit: 'ember', kind: 'crew',  name: 'Ashen Warlord',   cost: 5, power: 8,  text: 'Anchor: survives the sweep.', effect: 'anchor' },
];

// One duelist's deck: 30 cards, every suit represented so any hand can
// chase a combo, with the curve centred on 2–4 cost.
const RECIPE = [
  ['kelp', 2], ['tidepool', 1], ['shell', 2], ['current', 1], ['siren', 2], ['wave', 1], ['leviathan', 1],
  ['medic', 1], ['reef', 1], ['undertow', 1],
  ['gull', 2], ['spark', 1], ['kite', 2], ['gale', 1], ['witch', 1], ['thunder', 1], ['roc', 1],
  ['falcon', 1], ['oracle', 1], ['tempest', 1],
  ['imp', 2], ['flare', 1], ['smith', 2], ['hound', 2], ['beacon', 1], ['phoenix', 1], ['forge', 1],
  ['pyre', 1], ['magma', 1], ['ashlord', 1],
];

let uid = 0;
export function makeCard(id) {
  const def = CARDS.find((c) => c.id === id);
  return { ...def, uid: ++uid };
}

export function buildDeck(rng) {
  const deck = [];
  for (const [id, n] of RECIPE) for (let i = 0; i < n; i++) deck.push(makeCard(id));
  shuffle(deck, rng);
  return deck;
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Small seeded RNG so ?shot= states and tests are deterministic.
export function seededRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
