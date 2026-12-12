// The spire's denizens. Each foe telegraphs its intent — attack, defend,
// buff or debuff — so every turn is a plan, not a guess. Moves are weighted
// and scale gently with the floor you meet them on.

export const ENEMIES = {
  ashImp:     { name: 'Ash Imp', hp: [18, 24], shape: 'imp', hue: '#e0654a', moves: [
    { kind: 'attack', dmg: 6, w: 3 }, { kind: 'attack', dmg: 4, hits: 2, w: 2 }, { kind: 'buff', strength: 2, w: 1 }] },
  cinderHound:{ name: 'Cinder Hound', hp: [24, 32], shape: 'hound', hue: '#c63d1e', moves: [
    { kind: 'attack', dmg: 8, w: 3 }, { kind: 'attack', dmg: 5, hits: 2, w: 2 }, { kind: 'debuff', weak: 1, w: 1 }] },
  sootWraith: { name: 'Soot Wraith', hp: [20, 27], shape: 'wraith', hue: '#9b6dd6', moves: [
    { kind: 'attack', dmg: 7, w: 2 }, { kind: 'debuff', vuln: 2, w: 2 }, { kind: 'defend', block: 8, w: 1 }] },
  slagGolem:  { name: 'Slag Golem', hp: [42, 54], shape: 'golem', hue: '#8d7d8a', moves: [
    { kind: 'attack', dmg: 11, w: 3 }, { kind: 'defend', block: 12, w: 2 }, { kind: 'buff', strength: 3, w: 1 }] },
  emberCultist:{ name: 'Ember Cultist', hp: [26, 34], shape: 'cultist', hue: '#ff7a2f', moves: [
    { kind: 'buff', strength: 3, w: 2 }, { kind: 'attack', dmg: 9, w: 3 }, { kind: 'attack', dmg: 6, hits: 2, w: 1 }] },
  glassSpider:{ name: 'Glass Spider', hp: [22, 30], shape: 'spider', hue: '#3fa7a0', moves: [
    { kind: 'attack', dmg: 5, hits: 3, w: 2 }, { kind: 'debuff', weak: 2, w: 1 }, { kind: 'attack', dmg: 10, w: 2 }] },
  furnaceKnight:{ name: 'Furnace Knight', hp: [48, 60], shape: 'knight', hue: '#f2c14e', moves: [
    { kind: 'attack', dmg: 13, w: 3 }, { kind: 'defend', block: 14, w: 2 }, { kind: 'attack', dmg: 8, hits: 2, w: 1 }] },
  smokeSerpent:{ name: 'Smoke Serpent', hp: [34, 44], shape: 'serpent', hue: '#57c7bd', moves: [
    { kind: 'attack', dmg: 9, w: 3 }, { kind: 'debuff', vuln: 2, w: 1 }, { kind: 'buff', strength: 2, w: 1 }] },
  // ---- elites ------------------------------------------------------------
  pyreTyrant: { name: 'Pyre Tyrant', hp: [95, 110], shape: 'tyrant', hue: '#d64550', elite: true, moves: [
    { kind: 'attack', dmg: 16, w: 3 }, { kind: 'attack', dmg: 9, hits: 2, w: 2 }, { kind: 'buff', strength: 3, w: 1 }, { kind: 'defend', block: 16, w: 1 }] },
  ashMatriarch:{ name: 'Ash Matriarch', hp: [85, 100], shape: 'matriarch', hue: '#c39bf0', elite: true, moves: [
    { kind: 'debuff', weak: 2, vuln: 1, w: 2 }, { kind: 'attack', dmg: 14, w: 3 }, { kind: 'attack', dmg: 7, hits: 3, w: 2 }] },
  // ---- boss --------------------------------------------------------------
  cinderKing: { name: 'The Cinder King', hp: [185, 185], shape: 'king', hue: '#ffb347', boss: true, moves: [
    { kind: 'attack', dmg: 18, w: 3 }, { kind: 'attack', dmg: 10, hits: 2, w: 2 },
    { kind: 'buff', strength: 3, w: 1 }, { kind: 'defend', block: 20, w: 1 },
    { kind: 'debuff', weak: 2, vuln: 2, w: 1 }] },
};

const EARLY = ['ashImp', 'cinderHound', 'sootWraith', 'emberCultist'];
const MID = ['cinderHound', 'sootWraith', 'slagGolem', 'glassSpider', 'smokeSerpent', 'emberCultist'];
const LATE = ['slagGolem', 'furnaceKnight', 'smokeSerpent', 'glassSpider', 'emberCultist'];

export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['cinderKing'];
  if (kind === 'elite') return [rng.pick(['pyreTyrant', 'ashMatriarch'])];
  const pool = floor <= 4 ? EARLY : floor <= 9 ? MID : LATE;
  const count = floor <= 2 ? 1 : rng.weighted([[1, 3], [2, 5], [3, 2]]);
  const foes = [];
  for (let i = 0; i < count; i++) foes.push(rng.pick(pool));
  return foes;
}

export function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const scale = def.boss ? 1 : 1 + Math.max(0, floor - 1) * (def.elite ? 0.02 : 0.045);
  const hp = Math.round(rng.range(def.hp[0], def.hp[1]) * scale);
  return {
    id, name: def.name, shape: def.shape, hue: def.hue,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, strength: 0,
    burn: 0, vuln: 0, weak: 0,
    intent: null, flash: 0, shake: 0, dead: false, deathT: 0,
    floorScale: scale,
  };
}

export function rollIntent(rng, enemy) {
  const def = ENEMIES[enemy.id];
  const move = rng.weighted(def.moves.map((m) => [m, m.w]));
  const intent = { ...move };
  if (intent.dmg) intent.dmg = Math.round(intent.dmg * enemy.floorScale);
  if (intent.block) intent.block = Math.round(intent.block * enemy.floorScale);
  enemy.intent = intent;
  return intent;
}

export function intentLabel(enemy) {
  const i = enemy.intent;
  if (!i) return '';
  if (i.kind === 'attack') {
    const total = i.dmg + enemy.strength;
    return i.hits > 1 ? `${total}×${i.hits}` : `${total}`;
  }
  if (i.kind === 'defend') return `${i.block}`;
  if (i.kind === 'buff') return `+${i.strength} STR`;
  return 'DEBUFF';
}
