// The ember deck: every card in Emberfall. Effects are plain data; combat.js
// interprets them. `up` is merged over the base card when it is upgraded at
// a shrine. Heat is the game's heartbeat: playing cards stokes the meter,
// Kindle cards burn brighter the hotter you run, and at full Heat you Ignite.

export const CARDS = {
  // ---- starter -----------------------------------------------------------
  strike:      { name: 'Ember Strike', type: 'attack', rarity: 'starter', cost: 1, icon: 'flame', dmg: 6, heat: 1, text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' } },
  guard:       { name: 'Ash Guard', type: 'skill', rarity: 'starter', cost: 1, icon: 'shield', block: 5, heat: 1, text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  stoke:       { name: 'Stoke', type: 'skill', rarity: 'starter', cost: 0, icon: 'spark', heat: 3, draw: 1, text: 'Gain 3 Heat. Draw 1 card.', up: { heat: 4, draw: 1, text: 'Gain 4 Heat. Draw 1 card.' } },
  // ---- common attacks ----------------------------------------------------
  cinderJab:   { name: 'Cinder Jab', type: 'attack', rarity: 'common', cost: 0, icon: 'flame', dmg: 4, heat: 1, text: 'Deal 4 damage.', up: { dmg: 6, text: 'Deal 6 damage.' } },
  twinFlames:  { name: 'Twin Flames', type: 'attack', rarity: 'common', cost: 1, icon: 'flame', dmg: 4, hits: 2, heat: 1, text: 'Deal 4 damage twice.', up: { dmg: 5, text: 'Deal 5 damage twice.' } },
  heavyBrand:  { name: 'Heavy Brand', type: 'attack', rarity: 'common', cost: 2, icon: 'hammer', dmg: 14, heat: 2, text: 'Deal 14 damage.', up: { dmg: 18, text: 'Deal 18 damage.' } },
  searingArc:  { name: 'Searing Arc', type: 'attack', rarity: 'common', cost: 1, icon: 'arc', dmg: 7, aoe: true, heat: 1, text: 'Deal 7 damage to ALL enemies.', up: { dmg: 10, text: 'Deal 10 damage to ALL enemies.' } },
  kindleBlade: { name: 'Kindle Blade', type: 'attack', rarity: 'common', cost: 1, icon: 'blade', dmg: 5, kindle: 1, heat: 1, text: 'Deal 5 damage, +1 per Heat.', up: { dmg: 7, text: 'Deal 7 damage, +1 per Heat.' } },
  ashKick:     { name: 'Ash Kick', type: 'attack', rarity: 'common', cost: 1, icon: 'boot', dmg: 8, weak: 1, heat: 1, text: 'Deal 8 damage. Apply 1 Weak.', up: { dmg: 10, weak: 2, text: 'Deal 10 damage. Apply 2 Weak.' } },
  brandMark:   { name: 'Brand Mark', type: 'attack', rarity: 'common', cost: 1, icon: 'brand', dmg: 6, vuln: 2, heat: 1, text: 'Deal 6 damage. Apply 2 Vulnerable.', up: { dmg: 8, vuln: 3, text: 'Deal 8 damage. Apply 3 Vulnerable.' } },
  emberToss:   { name: 'Ember Toss', type: 'attack', rarity: 'common', cost: 1, icon: 'spark', dmg: 3, hits: 3, random: true, heat: 2, text: 'Deal 3 damage to a random enemy 3 times.', up: { dmg: 4, text: 'Deal 4 damage to a random enemy 3 times.' } },
  // ---- common skills -----------------------------------------------------
  smokeVeil:   { name: 'Smoke Veil', type: 'skill', rarity: 'common', cost: 1, icon: 'smoke', block: 7, heat: 1, text: 'Gain 7 Block.', up: { block: 10, text: 'Gain 10 Block.' } },
  deepBreath:  { name: 'Deep Breath', type: 'skill', rarity: 'common', cost: 1, icon: 'wind', draw: 2, heat: 1, text: 'Draw 2 cards.', up: { draw: 3, text: 'Draw 3 cards.' } },
  coalHeart:   { name: 'Coal Heart', type: 'skill', rarity: 'common', cost: 1, icon: 'heart', block: 4, heat: 4, text: 'Gain 4 Block and 4 Heat.', up: { block: 6, heat: 5, text: 'Gain 6 Block and 5 Heat.' } },
  flareUp:     { name: 'Flare Up', type: 'skill', rarity: 'common', cost: 0, icon: 'spark', energy: 1, heat: 2, exhaust: true, text: 'Gain 1 Energy and 2 Heat. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy and 2 Heat. Exhaust.' } },
  kindleWard:  { name: 'Kindle Ward', type: 'skill', rarity: 'common', cost: 1, icon: 'shield', block: 4, kindleBlock: 1, heat: 1, text: 'Gain 4 Block, +1 per Heat.', up: { block: 6, text: 'Gain 6 Block, +1 per Heat.' } },
  siftAshes:   { name: 'Sift the Ashes', type: 'skill', rarity: 'common', cost: 1, icon: 'eye', draw: 1, block: 3, heat: 1, text: 'Draw 1 card. Gain 3 Block.', up: { draw: 2, text: 'Draw 2 cards. Gain 3 Block.' } },
  // ---- uncommon ----------------------------------------------------------
  immolate:    { name: 'Immolate', type: 'attack', rarity: 'uncommon', cost: 2, icon: 'flame', dmg: 10, burn: 4, heat: 2, text: 'Deal 10 damage. Apply 4 Burn.', up: { dmg: 13, burn: 6, text: 'Deal 13 damage. Apply 6 Burn.' } },
  pyreDance:   { name: 'Pyre Dance', type: 'attack', rarity: 'uncommon', cost: 1, icon: 'arc', dmg: 3, hits: 4, random: true, heat: 2, text: 'Deal 3 damage to a random enemy 4 times.', up: { dmg: 4, text: 'Deal 4 damage to a random enemy 4 times.' } },
  moltenFist:  { name: 'Molten Fist', type: 'attack', rarity: 'uncommon', cost: 2, icon: 'hammer', dmg: 12, kindle: 1, heat: 2, text: 'Deal 12 damage, +1 per Heat.', up: { dmg: 15, text: 'Deal 15 damage, +1 per Heat.' } },
  backdraft:   { name: 'Backdraft', type: 'attack', rarity: 'uncommon', cost: 1, icon: 'wind', dmg: 9, draw: 1, heat: 1, text: 'Deal 9 damage. Draw 1 card.', up: { dmg: 12, text: 'Deal 12 damage. Draw 1 card.' } },
  emberRain:   { name: 'Ember Rain', type: 'attack', rarity: 'uncommon', cost: 2, icon: 'rain', dmg: 6, aoe: true, burn: 2, heat: 2, text: 'Deal 6 damage and apply 2 Burn to ALL enemies.', up: { dmg: 8, burn: 3, text: 'Deal 8 damage and apply 3 Burn to ALL enemies.' } },
  ironSkin:    { name: 'Iron Skin', type: 'skill', rarity: 'uncommon', cost: 2, icon: 'shield', block: 14, heat: 1, text: 'Gain 14 Block.', up: { block: 18, text: 'Gain 18 Block.' } },
  secondWind:  { name: 'Second Wind', type: 'skill', rarity: 'uncommon', cost: 1, icon: 'wind', heal: 5, exhaust: true, heat: 1, text: 'Heal 5 HP. Exhaust.', up: { heal: 8, text: 'Heal 8 HP. Exhaust.' } },
  battleTrance:{ name: 'Battle Trance', type: 'skill', rarity: 'uncommon', cost: 0, icon: 'eye', draw: 3, heat: 2, text: 'Draw 3 cards.', up: { draw: 4, text: 'Draw 4 cards.' } },
  inflame:     { name: 'Inflame', type: 'power', rarity: 'uncommon', cost: 1, icon: 'flame', strength: 2, heat: 2, text: 'Gain 2 Strength.', up: { strength: 3, text: 'Gain 3 Strength.' } },
  emberArmor:  { name: 'Ember Armor', type: 'power', rarity: 'uncommon', cost: 1, icon: 'shield', dex: 2, heat: 1, text: 'Gain 2 Dexterity.', up: { dex: 3, text: 'Gain 3 Dexterity.' } },
  slowBurn:    { name: 'Slow Burn', type: 'power', rarity: 'uncommon', cost: 1, icon: 'heart', burnAura: 2, heat: 2, text: 'At the start of your turn, apply 2 Burn to ALL enemies.', up: { burnAura: 3, text: 'At the start of your turn, apply 3 Burn to ALL enemies.' } },
  bloodKindling:{ name: 'Blood Kindling', type: 'skill', rarity: 'uncommon', cost: 0, icon: 'drop', selfDmg: 3, energy: 2, heat: 3, text: 'Lose 3 HP. Gain 2 Energy and 3 Heat.', up: { energy: 3, text: 'Lose 3 HP. Gain 3 Energy and 3 Heat.' } },
  // ---- rare --------------------------------------------------------------
  supernova:   { name: 'Supernova', type: 'attack', rarity: 'rare', cost: 3, icon: 'sun', dmg: 18, aoe: true, burn: 3, heat: 3, exhaust: true, text: 'Deal 18 damage and apply 3 Burn to ALL enemies. Exhaust.', up: { dmg: 24, text: 'Deal 24 damage and apply 3 Burn to ALL enemies. Exhaust.' } },
  phoenixStrike:{ name: 'Phoenix Strike', type: 'attack', rarity: 'rare', cost: 2, icon: 'phoenix', dmg: 16, heal: 6, heat: 2, text: 'Deal 16 damage. Heal 6 HP.', up: { dmg: 20, heal: 9, text: 'Deal 20 damage. Heal 9 HP.' } },
  heartOfFire: { name: 'Heart of Fire', type: 'power', rarity: 'rare', cost: 2, icon: 'heart', strength: 3, heatPerTurn: 2, heat: 3, text: 'Gain 3 Strength. Gain 2 Heat each turn.', up: { strength: 4, text: 'Gain 4 Strength. Gain 2 Heat each turn.' } },
  infernoForm: { name: 'Inferno Form', type: 'power', rarity: 'rare', cost: 3, icon: 'flame', igniteBonus: 1, heat: 4, text: 'Igniting also grants +1 Energy and draws 1 extra card.', up: { cost: 2, text: 'Igniting also grants +1 Energy and draws 1 extra card.' } },
  rebirth:     { name: 'Rebirth', type: 'skill', rarity: 'rare', cost: 2, icon: 'phoenix', heal: 14, exhaust: true, heat: 2, text: 'Heal 14 HP. Exhaust.', up: { heal: 20, text: 'Heal 20 HP. Exhaust.' } },
  wildfire:    { name: 'Wildfire', type: 'attack', rarity: 'rare', cost: 1, icon: 'flame', dmg: 8, burn: 6, heat: 2, text: 'Deal 8 damage. Apply 6 Burn.', up: { dmg: 10, burn: 9, text: 'Deal 10 damage. Apply 9 Burn.' } },
  // ---- second draft wave -------------------------------------------------
  glassDagger: { name: 'Glass Dagger', type: 'attack', rarity: 'common', cost: 0, icon: 'blade', dmg: 5, vuln: 1, heat: 1, text: 'Deal 5 damage. Apply 1 Vulnerable.', up: { dmg: 7, vuln: 2, text: 'Deal 7 damage. Apply 2 Vulnerable.' } },
  bellows:     { name: 'Bellows', type: 'skill', rarity: 'common', cost: 1, icon: 'wind', heat: 5, exhaust: true, text: 'Gain 5 Heat. Exhaust.', up: { heat: 7, text: 'Gain 7 Heat. Exhaust.' } },
  cinderStep:  { name: 'Cinder Step', type: 'skill', rarity: 'common', cost: 1, icon: 'boot', block: 6, draw: 1, heat: 1, text: 'Gain 6 Block. Draw 1 card.', up: { block: 9, text: 'Gain 9 Block. Draw 1 card.' } },
  magmaSlam:   { name: 'Magma Slam', type: 'attack', rarity: 'uncommon', cost: 2, icon: 'hammer', dmg: 11, aoe: true, heat: 2, text: 'Deal 11 damage to ALL enemies.', up: { dmg: 15, text: 'Deal 15 damage to ALL enemies.' } },
  ashPhoenix:  { name: 'Ash Phoenix', type: 'skill', rarity: 'uncommon', cost: 1, icon: 'phoenix', heal: 4, draw: 2, exhaust: true, heat: 2, text: 'Heal 4 HP. Draw 2 cards. Exhaust.', up: { heal: 7, text: 'Heal 7 HP. Draw 2 cards. Exhaust.' } },
  kilnMaster:  { name: 'Kiln Master', type: 'power', rarity: 'uncommon', cost: 1, icon: 'bell', dex: 1, heatPerTurn: 1, heat: 2, text: 'Gain 1 Dexterity. Gain 1 Heat each turn.', up: { dex: 2, text: 'Gain 2 Dexterity. Gain 1 Heat each turn.' } },
  cometFall:   { name: 'Comet Fall', type: 'attack', rarity: 'rare', cost: 2, icon: 'sun', dmg: 9, hits: 3, heat: 3, text: 'Deal 9 damage 3 times.', up: { dmg: 12, text: 'Deal 12 damage 3 times.' } },
  crownOfCoals:{ name: 'Crown of Coals', type: 'power', rarity: 'rare', cost: 2, icon: 'crown', strength: 2, burnAura: 1, heat: 3, text: 'Gain 2 Strength. At turn start, apply 1 Burn to ALL enemies.', up: { strength: 3, burnAura: 2, text: 'Gain 3 Strength. At turn start, apply 2 Burn to ALL enemies.' } },
  // ---- curses ------------------------------------------------------------
  wetAsh:      { name: 'Wet Ash', type: 'curse', rarity: 'curse', cost: 99, icon: 'smoke', unplayable: true, text: 'Unplayable. It only weighs the deck down.', up: {} },
  coldIron:    { name: 'Cold Iron', type: 'curse', rarity: 'curse', cost: 99, icon: 'hammer', unplayable: true, text: 'Unplayable. While in hand, lose 1 Heat each turn.', up: {} },
};

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard',
  'stoke', 'stoke',
];

export const DRAFT_POOL = Object.keys(CARDS).filter(
  (id) => !['starter', 'curse'].includes(CARDS[id].rarity),
);

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.upgraded || !base.up) return base;
  return { ...base, ...base.up, name: `${base.name}+` };
}

export function draftChoices(rng, count, bonusRare = 0) {
  const choices = [];
  const used = new Set();
  while (choices.length < count) {
    const rarity = rng.weighted([
      ['common', 55], ['uncommon', 33], ['rare', 12 + bonusRare],
    ]);
    const pool = DRAFT_POOL.filter((id) => CARDS[id].rarity === rarity && !used.has(id));
    if (!pool.length) continue;
    const id = rng.pick(pool);
    used.add(id);
    choices.push(id);
  }
  return choices;
}

export const RELICS = {
  emberCharm:  { name: 'Ember Charm', icon: 'spark', text: 'Start each combat with 3 Heat.' },
  ironLantern: { name: 'Iron Lantern', icon: 'shield', text: 'Start each combat with 6 Block.' },
  phoenixFeather:{ name: 'Phoenix Feather', icon: 'phoenix', text: 'The first time you would die, revive at 30% HP.' },
  coalSatchel: { name: 'Coal Satchel', icon: 'heart', text: 'Igniting draws 1 extra card.' },
  whetstone:   { name: 'Whetstone', icon: 'blade', text: 'Start each combat with 1 Strength.' },
  travelersBoots:{ name: "Traveler's Boots", icon: 'boot', text: 'Heal 4 HP after each combat.' },
  goldenBell:  { name: 'Golden Bell', icon: 'bell', text: 'Gain 25% more gold.' },
  ashCrown:    { name: 'Ash Crown', icon: 'crown', text: 'Start each combat with 1 extra Energy.' },
};

export const POTIONS = {
  firePotion:  { name: 'Fire Potion', icon: 'flame', text: 'Deal 20 damage to an enemy.' },
  blockPotion: { name: 'Stone Potion', icon: 'shield', text: 'Gain 12 Block.' },
  energyPotion:{ name: 'Spark Potion', icon: 'spark', text: 'Gain 2 Energy and 4 Heat.' },
  healPotion:  { name: 'Ember Tonic', icon: 'heart', text: 'Heal 12 HP.' },
};
