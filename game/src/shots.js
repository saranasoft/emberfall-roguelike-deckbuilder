// Screenshot staging: ?shot=cover|map|shop|boss&seed=N loads a real run and
// fast-forwards it with the game's own systems, so every screenshot shows a
// genuine moment — a drafted deck, relics, intents and all.

import { burst, floater, fx, startCombat, gainHeat } from './combat.js';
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
    gainHeat(run, 5);
    run.combat.hand = ['supernova', 'phoenixStrike', 'kindleBlade', 'coalHeart', 'wildfire']
      .map((id) => makeCard(id));
    run.combat.enemies[0].burn = 5;
    run.combat.enemies[0].vuln = 2;
    run.message = 'The Cinder King rises from his throne of coals!';
    run.messageTime = 9;
    return true;
  }
  // cover: a mid-spire elite fight at the moment of IGNITION — hand full of
  // drafted cards, fireball mid-flight, damage number popping.
  climbTo(run, 9);
  run.hp = 57;
  startCombat(run, 'elite');
  gainHeat(run, 10);
  run.combat.hand = ['cometFall', 'kindleBlade', 'immolate', 'coalHeart', 'crownOfCoals']
    .map((id) => makeCard(id));
  run.combat.hand[1].upgraded = true;
  run.combat.block = 11;
  run.combat.strength = 2;
  run.combat.enemies[0].burn = 4;
  run.combat.enemies[0].vuln = 2;
  run.combat.enemies[0].hp = Math.round(run.combat.enemies[0].maxHp * 0.62);
  run.combat.enemies[0].flash = 0.18;
  run.selectedCard = 0;
  run.castT = 0.3;
  fx(run, 'bolt', 368, 300, '#ff9a3d', { tx: 880, ty: 382 });
  fx(run, 'slash', 880, 382, '#ffd98a', { angle: -0.55, big: true });
  burst(run, 880, 388, '#c39bf0', 22);
  burst(run, 300, 380, '#ffb347', 30);
  floater(run, 748, 330, '-27', '#ffb347', 40);
  // Freeze the staged instant so the screenshot catches it mid-flight.
  run.fx.forEach((f) => { f.t = (f.kind === 'bolt' ? 0.47 : 0.29) * 999; f.life = 999; });
  run.floaters.forEach((f) => { f.t = 0.2; f.life = 999; });
  run.particles.forEach((p) => { p.life = 999; p.vx = 0; p.vy = 0; });
  run.message = 'IGNITION! Attacks burn half again as hot!';
  run.messageTime = 9;
  return true;
}
