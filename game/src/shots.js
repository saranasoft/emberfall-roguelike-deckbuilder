// Screenshot staging: ?shot=cover|map|shop|boss&seed=N loads a real run and
// fast-forwards it with the game's own systems, so every screenshot shows a
// genuine moment — a drafted deck, relics, intents and all.

import { startCombat, gainHeat } from './combat.js';
import { enterNode } from './input.js';
import { openShop } from './rooms.js';
import { makeCard, reachableNodes } from './state.js';

function enrichDeck(run) {
  ['kindleBlade', 'immolate', 'searingArc', 'inflame', 'coalHeart', 'twinFlames', 'brandMark']
    .forEach((id) => run.deck.push(makeCard(id)));
  run.deck[0].upgraded = true;
  run.relics = ['emberCharm', 'ironLantern', 'whetstone'];
  run.potions = ['firePotion', 'energyPotion', 'healPotion'];
  run.gold = 214;
}

function climbTo(run, floor) {
  while (run.floor < floor) {
    const next = reachableNodes(run)[0];
    next.visited = true;
    run.node = next;
    run.floor = next.floor + 1;
  }
}

export function stageShot(run, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  enrichDeck(run);
  if (shot === 'title') {
    run.screen = 'title';
    return true;
  }
  if (shot === 'map') {
    climbTo(run, 7);
    run.hp = 54;
    run.screen = 'map';
    run.message = ''; run.messageTime = 0;
    return true;
  }
  if (shot === 'shop') {
    climbTo(run, 6);
    run.hp = 58;
    openShop(run);
    run.message = ''; run.messageTime = 0;
    return true;
  }
  if (shot === 'boss') {
    climbTo(run, 15);
    run.hp = 63;
    startCombat(run, 'boss');
    gainHeat(run, 7);
    run.combat.enemies[0].burn = 5;
    run.combat.enemies[0].vuln = 2;
    run.message = 'The Cinder King rises from his throne of coals!';
    run.messageTime = 9;
    return true;
  }
  // cover: a mid-spire elite fight, hand full, fire rising.
  climbTo(run, 9);
  run.hp = 57;
  startCombat(run, 'elite');
  gainHeat(run, 6);
  run.combat.block = 11;
  run.combat.strength = 2;
  run.combat.enemies[0].burn = 4;
  run.combat.enemies[0].vuln = 2;
  run.combat.enemies[0].hp = Math.round(run.combat.enemies[0].maxHp * 0.68);
  run.selectedCard = 1;
  run.message = 'IGNITION is close — one more card stokes the fire!';
  run.messageTime = 9;
  return true;
}
