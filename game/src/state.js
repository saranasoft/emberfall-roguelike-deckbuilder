// Run state: the map of the burning spire, the deck you carry up it, and
// everything a single climb remembers. One seed builds the whole run.

import { RUN } from './config.js';
import { STARTER_DECK } from './cards.js';
import { makeRng } from './random.js';

let uidCounter = 1;
export function makeCard(id, upgraded = false) {
  return { uid: uidCounter++, id, upgraded };
}

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: 'title',
    floor: 0,
    hp: RUN.maxHp,
    maxHp: RUN.maxHp,
    gold: RUN.startGold,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    potions: ['firePotion'],
    map: buildMap(rng),
    node: null,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    message: '',
    messageTime: 0,
    stats: { kills: 0, cardsPlayed: 0, goldEarned: 0, turns: 0, ignitions: 0 },
    phoenixUsed: false,
    time: 0,
    shake: 0,
    particles: [],
    floaters: [],
    hover: null,
    selectedCard: -1,
    targetingPotion: -1,
    deckView: false,
    helpView: false,
    paused: false,
  };
}

// A branching lattice of rooms: 15 floors, the last a boss. Every node
// links upward to one or two neighbours, so each climb is a route you chose.
export function buildMap(rng) {
  const floors = [];
  for (let f = 0; f < RUN.floors; f++) {
    const width = f === RUN.floors - 1 ? 1 : rng.range(3, 4);
    const row = [];
    for (let i = 0; i < width; i++) {
      row.push({ floor: f, index: i, kind: 'fight', next: [], x: 0, y: 0, visited: false });
    }
    floors.push(row);
  }
  for (let f = 0; f < RUN.floors - 1; f++) {
    const row = floors[f];
    const above = floors[f + 1];
    row.forEach((node, i) => {
      const centre = Math.round((i / Math.max(1, row.length - 1)) * (above.length - 1));
      const targets = new Set([centre]);
      if (rng.chance(0.55)) targets.add(Math.max(0, Math.min(above.length - 1, centre + rng.pick([-1, 1]))));
      node.next = [...targets].sort((a, b) => a - b);
    });
    // Guarantee every room above is reachable from somewhere.
    above.forEach((node, j) => {
      if (!row.some((n) => n.next.includes(j))) {
        const from = row[Math.min(row.length - 1, j)];
        from.next = [...new Set([...from.next, j])].sort((a, b) => a - b);
      }
    });
  }
  // Room kinds by floor band: shrines before the boss, elites mid-spire.
  for (let f = 1; f < RUN.floors - 1; f++) {
    for (const node of floors[f]) {
      node.kind = rng.weighted([
        ['fight', 52], ['elite', f >= 5 ? 13 : 0], ['shop', 10],
        ['rest', 12], ['event', 13],
      ]);
    }
  }
  floors[RUN.floors - 2].forEach((n) => { n.kind = 'rest'; });
  floors[RUN.floors - 1][0].kind = 'boss';
  // Layout coordinates for the map screen (bottom floor first).
  floors.forEach((row, f) => {
    row.forEach((node, i) => {
      node.x = 640 + (i - (row.length - 1) / 2) * 190 + (f % 2 ? 26 : -26);
      node.y = 716 - f * 40;
    });
  });
  return floors;
}

export function reachableNodes(run) {
  if (!run.node) return run.map[0];
  return run.node.next.map((j) => run.map[run.node.floor + 1][j]);
}

export function addGold(run, amount) {
  const bonus = run.relics.includes('goldenBell') ? 1.25 : 1;
  const gained = Math.round(amount * bonus);
  run.gold += gained;
  run.stats.goldEarned += gained;
  return gained;
}

export function heal(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

export function say(run, text, seconds = 3.2) {
  run.message = text;
  run.messageTime = seconds;
}
