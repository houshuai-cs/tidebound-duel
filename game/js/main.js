// Tidebound Duel — entry point and turn flow.
// Title → play cards → Keeper answers her telegraphed intent → clash →
// sweep → next turn, until someone takes two rounds.
// Screenshot states: ?shot=title|table|win|loss pins a deterministic
// tableau (real renders of this same code, dealt by hand in state.js).

import { declareIntent, planTurn } from './ai.js';
import { isMuted, setMuted, sfx } from './audio.js';
import { LANES } from './deck.js';
import { burst, floatDamage, floatEffect, renderOverlay, renderTable, suitIcon } from './render.js';
import {
  RULES, beginNextTurn, grantBoon, lanePower, newMatch, offerBoons, playCard,
  resolveClash, roundWinner, shotTableau, startRound, sweepLanes,
} from './state.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed')) || undefined;

// Meta progression persists locally: keepers unlocked, duels won, tutorial seen.
const meta = (() => {
  try { return JSON.parse(localStorage.getItem('tidebound-meta') || '{}'); } catch { return {}; }
})();
meta.unlocked = meta.unlocked || 0;
meta.wins = meta.wins || 0;
function saveMeta() {
  try { localStorage.setItem('tidebound-meta', JSON.stringify(meta)); } catch { /* private mode */ }
}

let state = newMatch(seed, meta.unlocked);
const ui = {
  screen: 'title', // title | tutorial | table | round | win | loss
  selectedUid: null,
  hoverUid: null,
  openingUid: null,
  banner: '',
  justPlayedUid: null,
  clashingLane: null,
  roundText: '',
  keeperIdx: meta.unlocked,
  unlocked: meta.unlocked,
  tutorialStep: 0,
  metaLine: meta.wins ? `★ ${meta.wins} duels won · ` : '',
  onCard, onLane, onHover, onStart, onNextRound, onBoon, boonOffers: [],
  onDaily, onTutorial, onTutorialNext, onTutorialSkip, onKeeper, onNextKeeper, onMap,
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function draw() {
  renderTable(state, ui);
  renderOverlay(state, ui);
  const status = document.querySelector('#status');
  if (status) {
    status.textContent = `Round ${state.round}, turn ${state.turn}. `
      + `Your life ${state.player.life}, Keeper life ${state.ai.life}. `
      + (state.intent ? `Keeper intent: ${LANES[state.intent.lane].name}.` : '');
  }
}

async function showBanner(text, ms = 900) {
  ui.banner = text;
  draw();
  await wait(ms);
  ui.banner = '';
  draw();
}

function fitStage() {
  const stage = document.querySelector('#stage');
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `scale(${scale})`;
}
addEventListener('resize', fitStage);

function onStart() {
  if (!meta.tutorialSeen && !shot) { ui.screen = 'tutorial'; ui.tutorialStep = 0; draw(); return; }
  startDuel(seed);
}
function startDuel(matchSeed) {
  state = newMatch(matchSeed, ui.keeperIdx);
  ui.screen = 'table';
  ui.selectedUid = null;
  startRound(state);
  declareIntent(state);
  // Preset opening: the rigged combo pair is pre-selected with its aim
  // arc lit — first decision teaches combo + intent in one glance.
  const pair = state.player.hand.filter((c) => c.suit === 'tide' && c.kind === 'crew');
  if (pair.length >= 2) {
    ui.openingUid = pair[0].uid;
    ui.selectedUid = pair[0].uid;
    ui.banner = 'COMBO PAIR — play both Tide crew in the Tide lane (Q)';
    setTimeout(() => { ui.banner = ''; ui.openingUid = null; draw(); }, 4200);
  }
  sfx.turn();
  draw();
}
function onDaily() {
  const d = new Date();
  const dailySeed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  meta.tutorialSeen = true; saveMeta();
  startDuel(dailySeed);
}
function onTutorial() { ui.screen = 'tutorial'; ui.tutorialStep = 0; draw(); }
function onTutorialNext() {
  if (ui.tutorialStep < 2) { ui.tutorialStep++; draw(); return; }
  meta.tutorialSeen = true; saveMeta();
  startDuel(seed);
}
function onTutorialSkip() {
  meta.tutorialSeen = true; saveMeta();
  ui.screen = 'title'; draw();
}
function onKeeper(idx) {
  if (idx <= meta.unlocked) { ui.keeperIdx = idx; draw(); }
}
function onNextKeeper() {
  ui.keeperIdx = Math.min(2, (state.keeperIdx || 0) + 1);
  startDuel(seed);
}
function onMap() { ui.screen = 'title'; ui.unlocked = meta.unlocked; draw(); }

function onBoon(id) {
  grantBoon(state, 'player', id);
  sfx.combo();
  onNextRound();
}

function onNextRound() {
  state.round++;
  ui.screen = 'table';
  ui.selectedUid = null;
  startRound(state);
  declareIntent(state);
  draw();
}

function onHover(uid) {
  if (ui.hoverUid === uid) return;
  ui.hoverUid = uid;
  if (ui.screen === 'table') draw();
}
function onCard(uid) {
  if (state.phase !== 'play' || ui.screen !== 'table') return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (card.cost > state.player.energy) {
    showBanner('NOT ENOUGH ENERGY', 650);
    return;
  }
  ui.selectedUid = ui.selectedUid === uid ? null : uid;
  sfx.select();
  draw();
}

function onLane(laneIndex) {
  if (state.phase !== 'play' || ui.screen !== 'table' || ui.selectedUid == null) return;
  const card = state.player.hand.find((c) => c.uid === ui.selectedUid);
  const result = playCard(state, 'player', ui.selectedUid, laneIndex);
  if (result.error) {
    showBanner(result.error.toUpperCase(), 700);
    return;
  }
  ui.selectedUid = null;
  ui.justPlayedUid = card.uid;
  if (card.kind === 'spell') sfx.spell(card.suit); else sfx.play(card.suit);
  if (lanePower(state, laneIndex, 'player').combo > 0) {
    sfx.combo();
    burst(laneIndex, card.suit, true);
    showBanner('COMBO!', 650);
  }
  draw();
  setTimeout(() => { ui.justPlayedUid = null; }, 500);
}

async function endTurn() {
  if (state.phase !== 'play' || ui.screen !== 'table') return;
  ui.selectedUid = null;
  state.phase = 'ai';
  draw();

  // The Keeper plays her planned turn, one card at a time so you can
  // watch her honour (or break) the intent she telegraphed.
  const plays = planTurn(state);
  for (const play of plays) {
    await wait(620);
    const card = state.ai.hand.find((c) => c.uid === play.uid);
    if (!card) continue;
    playCard(state, 'ai', play.uid, play.lane);
    ui.justPlayedUid = card.uid;
    if (card.kind === 'spell') sfx.spell(card.suit); else sfx.play(card.suit);
    draw();
  }
  ui.justPlayedUid = null;
  await wait(520);

  // Clash, lane by lane.
  state.phase = 'clash';
  sfx.clash();
  await showBanner('CLASH!', 700);
  const results = resolveClash(state);
  for (const r of results) {
    ui.clashingLane = r.lane;
    draw(); // cards lunge (CSS), ghost flips away
    sfx.ladder(r.lane, r.damage); // rising pitch, left → right
    await wait(140); // ladder step + hitstop
    if (r.damageTo) {
      floatDamage(r.lane, r.damageTo, r.damage);
      if (r.effect) floatEffect(r.lane, r.effect);
      burst(r.lane, LANES[r.lane].suit, r.damage >= 4);
      sfx.laneWin(LANES[r.lane].suit);
      if (r.damage >= 5) {
        const stage = document.querySelector('#stage');
        stage.classList.remove('stage-shake');
        void stage.offsetWidth;
        stage.classList.add('stage-shake');
        sfx.heavy();
      }
      if (r.damageTo === 'player') sfx.hurt();
      if (r.damageTo === 'ai') {
        const portrait = document.querySelector('#keeper-portrait');
        portrait.classList.remove('keeper-hit'); void portrait.offsetWidth;
        portrait.classList.add('keeper-hit');
      }
    } else if (r.player.combo > 0 || r.ai.combo > 0) {
      burst(r.lane, LANES[r.lane].suit, false);
    }
    await wait(140);
  }
  ui.clashingLane = null;
  draw();
  await wait(420);
  sweepLanes(state);
  draw();

  const winner = roundWinner(state);
  if (winner) {
    if (winner !== 'draw') state.wins[winner]++;
    state.lastRoundWinner = winner;
    if (state.wins.player >= RULES.roundsToWin || state.wins.ai >= RULES.roundsToWin) {
      state.phase = 'matchEnd';
      const won = state.wins.player > state.wins.ai;
      if (won && !shot) {
        meta.wins++;
        meta.unlocked = Math.max(meta.unlocked, Math.min(2, (state.keeperIdx || 0) + 1));
        ui.unlocked = meta.unlocked;
        ui.metaLine = `★ ${meta.wins} duels won · `;
        saveMeta();
      }
      ui.screen = won ? 'win' : 'loss';
      if (won) sfx.win(); else sfx.lose();
      draw();
      return;
    }
    state.phase = 'roundEnd';
    if (winner === 'player') {
      // Winner drafts by choice; the loser is dealt a boon too, so a
      // round win never snowballs the match shut.
      const aiOffers = offerBoons(state, 'ai');
      if (aiOffers.length) grantBoon(state, 'ai', aiOffers[0].id);
      ui.boonOffers = offerBoons(state, 'player');
      ui.screen = 'boon';
      sfx.combo();
    } else {
      if (winner === 'ai') {
        const offers = offerBoons(state, 'ai');
        if (offers.length) grantBoon(state, 'ai', offers[0].id);
        const mine = offerBoons(state, 'player');
        if (mine.length) grantBoon(state, 'player', mine[0].id);
      }
      ui.roundText = winner === 'draw'
        ? 'BOTH LANTERNS GUTTER — ROUND DRAWN'
        : 'ROUND TO THE KEEPER';
      ui.screen = 'round';
    }
    draw();
    return;
  }

  beginNextTurn(state);
  declareIntent(state);
  sfx.turn();
  draw();
}

function bindControls() {
  document.querySelector('#end-turn').addEventListener('click', endTurn);
  document.querySelector('#mute-btn').addEventListener('click', (ev) => {
    setMuted(!isMuted());
    ev.currentTarget.textContent = isMuted() ? '🔇 Muted' : '🔊 Sound';
  });
  document.querySelector('#help-btn').addEventListener('click', () => {
    ui.screen = 'title';
    draw();
  });
  document.querySelector('#restart-btn').addEventListener('click', onStart);
  addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if (ui.screen === 'title' && (key === 'enter' || key === ' ')) { onStart(); return; }
    if (key === 'm') { setMuted(!isMuted()); return; }
    if (ui.screen === 'boon') {
      const pick = ui.boonOffers[Number(key) - 1];
      if (pick) onBoon(pick.id);
      return;
    }
    if (ui.screen !== 'table') return;
    if (key === 'escape') { ui.selectedUid = null; draw(); return; }
    if (key === 'arrowleft' || key === 'arrowright') {
      ev.preventDefault();
      const hand = state.player.hand;
      if (!hand.length) return;
      const cur = hand.findIndex((c) => c.uid === ui.selectedUid);
      const next = hand[(cur + (key === 'arrowright' ? 1 : -1) + hand.length) % hand.length];
      ui.selectedUid = next.uid; ui.hoverUid = next.uid; sfx.select(); draw(); return;
    }
    if (key === ' ' || key === 'enter') { ev.preventDefault(); endTurn(); return; }
    const laneKeys = { q: 0, w: 1, e: 2 };
    if (key in laneKeys) { onLane(laneKeys[key]); return; }
    const idx = Number(key) - 1;
    if (idx >= 0 && idx < state.player.hand.length) onCard(state.player.hand[idx].uid);
  });
}

// Screenshot tableaux: deterministic, real renders.
function applyShot() {
  if (shot === 'table') {
    shotTableau(state);
    ui.screen = 'table';
    ui.selectedUid = state.player.hand[2].uid; // an affordable card lifted, lanes lit
  } else if (shot === 'title') {
    shotTableau(state);
    ui.screen = 'title';
  } else if (shot === 'win' || shot === 'loss') {
    shotTableau(state);
    state.wins = shot === 'win' ? { player: 2, ai: 1 } : { player: 1, ai: 2 };
    state.stats = { played: 23, combos: 5, damageDealt: 31, damageTaken: 24 };
    state.player.life = shot === 'win' ? 9 : 0;
    state.ai.life = shot === 'win' ? 0 : 7;
    ui.screen = shot;
  } else {
    // A fresh match behind the title, so the table peeks around the panel.
    startRound(state);
    declareIntent(state);
    ui.screen = 'title';
  }
}

bindControls();
fitStage();
applyShot();
draw();
