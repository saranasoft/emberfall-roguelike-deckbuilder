// Combat: turns, energy, Heat and Ignition, intents resolved, damage
// numbers that land. The rules live here; render.js only draws them.

import { RUN } from './config.js';
import { cardDef, draftChoices, RELICS } from './cards.js';
import { encounterFor, rollIntent, spawnEnemy } from './enemies.js';
import { addGold, heal, makeCard, say } from './state.js';
import { sfx } from './audio.js';

export function startCombat(run, kind) {
  const rng = run.rng;
  const foes = encounterFor(rng, run.floor, kind).map((id) => spawnEnemy(rng, id, run.floor));
  const combat = {
    kind,
    enemies: foes,
    drawPile: rng.shuffle(run.deck),
    hand: [],
    discard: [],
    exhaust: [],
    energy: RUN.energy,
    heat: 0,
    ignited: false,
    block: 0,
    strength: 0,
    dex: 0,
    burnAura: 0,
    heatPerTurn: 0,
    igniteBonus: 0,
    turn: 0,
    phase: 'player',
    log: [],
    enemyTimer: 0,
    enemyIndex: 0,
    won: false,
  };
  if (run.relics.includes('emberCharm')) combat.heat += 3;
  if (run.relics.includes('ironLantern')) combat.block += 6;
  if (run.relics.includes('whetstone')) combat.strength += 1;
  if (run.relics.includes('ashCrown')) combat.energy += 1;
  run.combat = combat;
  run.screen = 'combat';
  run.selectedCard = -1;
  foes.forEach((e) => rollIntent(rng, e));
  beginPlayerTurn(run, true);
  const names = foes.map((e) => e.name).join(', ');
  say(run, kind === 'boss' ? 'The Cinder King rises from his throne of coals!'
    : kind === 'elite' ? `An elite blocks the way: ${names}!` : `${names} bar the stair!`);
}

function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
    }
    if (c.hand.length >= 10) return;
    c.hand.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  run.stats.turns += 1;
  c.phase = 'player';
  if (!first) {
    c.block = 0;
    c.energy = RUN.energy + (run.relics.includes('ashCrown') ? 1 : 0);
    if (c.heatPerTurn) gainHeat(run, c.heatPerTurn);
    if (c.burnAura) c.enemies.forEach((e) => { if (!e.dead) e.burn += c.burnAura; });
    if (c.hand.some((card) => card.id === 'coldIron')) c.heat = Math.max(0, c.heat - 1);
  }
  drawCards(run, RUN.handSize);
}

export function gainHeat(run, amount) {
  const c = run.combat;
  c.heat += amount;
  if (c.heat >= RUN.heatMax && !c.ignited) {
    c.ignited = true;
    c.heat = RUN.heatMax;
    run.stats.ignitions += 1;
    c.energy += 2 + c.igniteBonus;
    drawCards(run, 2 + c.igniteBonus + (run.relics.includes('coalSatchel') ? 1 : 0));
    say(run, 'IGNITION! The fire takes you — +2 Energy, draw 2, attacks burn hotter.');
    sfx('ignite');
    burst(run, 300, 430, '#ffb347', 42);
  } else if (c.heat > RUN.heatMax) {
    c.heat = RUN.heatMax;
  }
}

export function floater(run, x, y, text, color = '#f3e2c7', size = 26) {
  run.floaters.push({ x, y, text, color, size, t: 0, life: 1.15 });
}

export function burst(run, x, y, color, count = 18) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 190;
    run.particles.push({
      x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 60,
      t: 0, life: 0.5 + Math.random() * 0.7, color, size: 2 + Math.random() * 4,
    });
  }
}

// Combat juice: slash arcs, fireball projectiles, shockwave rings and
// lunge/cast timers that render.js turns into motion. Purely cosmetic —
// the rules above never read them back.
export function fx(run, kind, x, y, color = '#ffb347', extra = {}) {
  run.fx = run.fx || [];
  run.fx.push({ kind, x, y, color, t: 0, life: kind === 'bolt' ? 0.34 : 0.42, ...extra });
}

function damageEnemy(run, enemy, raw, source = 'card') {
  if (enemy.dead) return 0;
  let dmg = raw;
  if (source === 'card') {
    dmg += run.combat.strength;
    if (run.combat.ignited) dmg = Math.round(dmg * 1.5);
  }
  if (enemy.vuln > 0) dmg = Math.round(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = 0.22;
  enemy.shake = 0.3;
  const pos = enemyPos(run, enemy);
  floater(run, pos.x, pos.y - 118, blocked && !dealt ? 'BLOCKED' : `-${dealt}`,
    dealt >= 18 ? '#ffb347' : '#f3e2c7', dealt >= 18 ? 38 : 27);
  burst(run, pos.x, pos.y - 40, enemy.hue, 12);
  fx(run, 'slash', pos.x, pos.y - 46, dealt >= 18 ? '#ffd98a' : '#fff2df',
    { angle: -0.7 + Math.random() * 0.5, big: dealt >= 18 });
  fx(run, 'ring', pos.x, pos.y - 40, enemy.hue);
  if (source === 'card') fx(run, 'bolt', 368, 300, '#ff9a3d', { tx: pos.x, ty: pos.y - 46 });
  sfx(dealt >= 14 ? 'heavy' : 'hit');
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.deathT = 0;
    run.stats.kills += 1;
    floater(run, pos.x, pos.y - 160, 'SLAIN', '#f2c14e', 30);
    burst(run, pos.x, pos.y - 40, '#ffb347', 34);
    sfx('kill');
  }
  return dealt;
}

export function enemyPos(run, enemy) {
  const foes = run.combat.enemies;
  const i = foes.indexOf(enemy);
  const spread = foes.length === 1 ? [880] : foes.length === 2 ? [770, 1010] : [680, 880, 1080];
  return { x: spread[i] ?? 880, y: 428 };
}

function damagePlayer(run, raw, attacker) {
  const c = run.combat;
  let dmg = raw + (attacker ? attacker.strength : 0);
  if (attacker && attacker.weak > 0) dmg = Math.round(dmg * 0.75);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  run.hp -= dealt;
  run.shake = Math.max(run.shake, dealt > 0 ? 0.35 : 0.12);
  floater(run, 300, 300, blocked && !dealt ? 'BLOCKED' : `-${dealt}`, '#ff8a7a', dealt >= 14 ? 36 : 27);
  if (dealt > 0) { burst(run, 300, 430, '#d64550', 14); sfx('hurt'); }
  else sfx('block');
  if (run.hp <= 0) {
    if (run.relics.includes('phoenixFeather') && !run.phoenixUsed) {
      run.phoenixUsed = true;
      run.hp = Math.max(1, Math.round(run.maxHp * 0.3));
      say(run, 'The Phoenix Feather burns — you rise from your own ashes!');
      burst(run, 300, 430, '#ffb347', 60);
      sfx('ignite');
    } else {
      run.hp = 0;
      run.screen = 'gameover';
      sfx('death');
    }
  }
}

export function canPlay(run, index) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return false;
  const card = c.hand[index];
  if (!card) return false;
  const def = cardDef(card);
  return !def.unplayable && def.cost <= c.energy;
}

export function needsTarget(run, index) {
  const def = cardDef(run.combat.hand[index]);
  return (def.dmg || def.burn) && !def.aoe && !def.random;
}

export function playCard(run, index, target = null) {
  const c = run.combat;
  if (!canPlay(run, index)) return false;
  const card = c.hand[index];
  const def = cardDef(card);
  const alive = c.enemies.filter((e) => !e.dead);
  if (needsTarget(run, index) && !target) target = alive[0];
  c.energy -= def.cost;
  c.hand.splice(index, 1);
  run.selectedCard = -1;
  run.stats.cardsPlayed += 1;
  run.castT = 0.45;
  fx(run, 'ring', 300, 380, def.type === 'attack' ? '#ff9a3d' : '#57c7bd');

  if (def.heat) gainHeat(run, def.heat);
  if (def.block || def.kindleBlock) {
    const gained = (def.block || 0) + (def.kindleBlock ? def.kindleBlock * c.heat : 0) + c.dex;
    c.block += gained;
    floater(run, 300, 330, `+${gained} BLOCK`, '#57c7bd', 22);
    sfx('block');
  }
  if (def.strength) { c.strength += def.strength; floater(run, 300, 300, `+${def.strength} STR`, '#ffb347', 24); }
  if (def.dex) { c.dex += def.dex; floater(run, 300, 300, `+${def.dex} DEX`, '#57c7bd', 24); }
  if (def.burnAura) c.burnAura += def.burnAura;
  if (def.heatPerTurn) c.heatPerTurn += def.heatPerTurn;
  if (def.igniteBonus) c.igniteBonus += def.igniteBonus;
  if (def.energy) c.energy += def.energy;
  if (def.heal) { heal(run, def.heal); floater(run, 300, 280, `+${def.heal} HP`, '#7fb069', 26); sfx('heal'); }
  if (def.selfDmg) damagePlayer(run, def.selfDmg, null);
  if (def.draw) drawCards(run, def.draw);

  const hits = def.hits || 1;
  for (let h = 0; h < hits; h++) {
    const targets = def.aoe ? alive : def.random
      ? [run.rng.pick(c.enemies.filter((e) => !e.dead))] : [target];
    for (const enemy of targets) {
      if (!enemy || enemy.dead) continue;
      if (def.dmg) {
        const bonus = def.kindle ? def.kindle * c.heat : 0;
        damageEnemy(run, enemy, def.dmg + bonus);
      }
      if (def.burn) enemy.burn += def.burn;
      if (def.vuln) enemy.vuln += def.vuln;
      if (def.weak) enemy.weak += def.weak;
    }
  }
  if (def.type === 'power' || def.exhaust) c.exhaust.push(card);
  else c.discard.push(card);
  checkVictory(run);
  return true;
}

export function usePotion(run, index, target = null) {
  const c = run.combat;
  const id = run.potions[index];
  if (!id || !c || c.phase !== 'player') return false;
  const alive = c.enemies.filter((e) => !e.dead);
  if (id === 'firePotion') damageEnemy(run, target || alive[0], 20, 'potion');
  if (id === 'blockPotion') { c.block += 12; floater(run, 300, 330, '+12 BLOCK', '#57c7bd', 22); }
  if (id === 'energyPotion') { c.energy += 2; gainHeat(run, 4); }
  if (id === 'healPotion') { heal(run, 12); floater(run, 300, 280, '+12 HP', '#7fb069', 26); }
  run.potions.splice(index, 1);
  run.targetingPotion = -1;
  sfx('potion');
  checkVictory(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.phase !== 'player') return;
  c.discard.push(...c.hand);
  c.hand = [];
  c.phase = 'enemies';
  c.enemyIndex = 0;
  c.enemyTimer = 0.45;
  sfx('turn');
}

function enemyAct(run, enemy) {
  const c = run.combat;
  const intent = enemy.intent;
  if (enemy.burn > 0) {
    enemy.hp -= enemy.burn;
    const pos = enemyPos(run, enemy);
    floater(run, pos.x, pos.y - 118, `BURN -${enemy.burn}`, '#ff7a2f', 24);
    burst(run, pos.x, pos.y - 40, '#ff7a2f', 10);
    enemy.burn = Math.max(0, enemy.burn - 1);
    if (enemy.hp <= 0) {
      enemy.dead = true; enemy.deathT = 0; run.stats.kills += 1;
      floater(run, pos.x, pos.y - 160, 'SLAIN', '#f2c14e', 30);
      sfx('kill');
      return;
    }
  }
  if (!intent) return;
  enemy.lunge = 0.5;
  if (intent.kind === 'attack') {
    fx(run, 'bolt', enemyPos(run, enemy).x - 40, 330, enemy.hue, { tx: 300, ty: 360 });
    const hits = intent.hits || 1;
    for (let h = 0; h < hits; h++) damagePlayer(run, intent.dmg, enemy);
  } else if (intent.kind === 'defend') {
    enemy.block += intent.block;
    const pos = enemyPos(run, enemy);
    floater(run, pos.x, pos.y - 118, `+${intent.block} BLOCK`, '#57c7bd', 20);
  } else if (intent.kind === 'buff') {
    enemy.strength += intent.strength;
    const pos = enemyPos(run, enemy);
    floater(run, pos.x, pos.y - 118, `+${intent.strength} STR`, '#ffb347', 22);
  } else if (intent.kind === 'debuff') {
    if (intent.weak) c.weakTurns = (c.weakTurns || 0) + intent.weak;
    if (intent.vuln) c.vulnTurns = (c.vulnTurns || 0) + intent.vuln;
    floater(run, 300, 300, 'DEBUFFED', '#c39bf0', 24);
    sfx('debuff');
  }
  if (enemy.vuln > 0) enemy.vuln -= 1;
  if (enemy.weak > 0) enemy.weak -= 1;
}

export function updateCombat(run, dt) {
  const c = run.combat;
  if (!c) return;
  c.enemies.forEach((e) => {
    e.flash = Math.max(0, e.flash - dt);
    e.shake = Math.max(0, e.shake - dt);
    e.lunge = Math.max(0, (e.lunge || 0) - dt);
    if (e.dead) e.deathT += dt;
  });
  run.castT = Math.max(0, (run.castT || 0) - dt);
  if (run.fx) run.fx = run.fx.filter((f) => (f.t += dt) < f.life);
  if (c.phase !== 'enemies' || run.screen !== 'combat') return;
  c.enemyTimer -= dt;
  if (c.enemyTimer > 0) return;
  const alive = c.enemies.filter((e) => !e.dead);
  if (c.enemyIndex < c.enemies.length) {
    const enemy = c.enemies[c.enemyIndex++];
    if (!enemy.dead) enemyAct(run, enemy);
    c.enemyTimer = 0.55;
    if (run.screen !== 'combat') return;
    checkVictory(run);
    return;
  }
  // Enemy phase over: ignited fire bites, then a fresh hand.
  if (c.ignited) {
    damagePlayer(run, 2, null);
    floater(run, 300, 250, 'IGNITION BURNS -2', '#ff7a2f', 20);
    if (run.screen !== 'combat') return;
  }
  alive.forEach((e) => rollIntent(run.rng, e));
  beginPlayerTurn(run);
}

function checkVictory(run) {
  const c = run.combat;
  if (!c || c.won) return;
  if (!c.enemies.every((e) => e.dead)) return;
  c.won = true;
  const kind = c.kind;
  if (run.relics.includes('travelersBoots')) heal(run, 4);
  if (kind === 'boss') {
    run.screen = 'victory';
    sfx('victory');
    return;
  }
  const gold = addGold(run, kind === 'elite' ? run.rng.range(45, 65) : run.rng.range(18, 32));
  const reward = {
    gold,
    cards: draftChoices(run.rng, 3, kind === 'elite' ? 14 : 0),
    relic: null,
    potion: null,
  };
  if (kind === 'elite') {
    const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
    if (unowned.length) reward.relic = run.rng.pick(unowned);
  }
  if (run.rng.chance(0.4) && run.potions.length < RUN.potionSlots) {
    reward.potion = run.rng.pick(['firePotion', 'blockPotion', 'energyPotion', 'healPotion']);
  }
  run.reward = reward;
  run.screen = 'reward';
  sfx('victory');
}

export function claimRewardCard(run, cardId) {
  if (cardId) run.deck.push(makeCard(cardId));
  const reward = run.reward;
  if (reward?.relic) run.relics.push(reward.relic);
  if (reward?.potion && run.potions.length < RUN.potionSlots) run.potions.push(reward.potion);
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
}
