// The rooms between fights: merchants, shrines and strange events.
// Each is a choice with a price, so the route up the spire matters.

import { draftChoices, POTIONS, RELICS } from './cards.js';
import { addGold, heal, makeCard, say } from './state.js';
import { sfx } from './audio.js';

export function openShop(run) {
  const rng = run.rng;
  const cards = draftChoices(rng, 5, 8).map((id) => ({
    id, price: rng.range(45, 95), sold: false,
  }));
  const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  run.shop = {
    cards,
    relic: unowned.length ? { id: rng.pick(unowned), price: rng.range(130, 180), sold: false } : null,
    potion: { id: rng.pick(Object.keys(POTIONS)), price: rng.range(35, 55), sold: false },
    removePrice: 75,
    removed: false,
  };
  run.screen = 'shop';
  say(run, 'A merchant of coals grins from behind her stall. "Warmth for gold, climber."');
}

export function buyShopCard(run, index) {
  const item = run.shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(makeCard(item.id));
  sfx('coin');
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.relics.push(item.id);
  sfx('coin');
  say(run, `${RELICS[item.id].name} is yours.`);
  return true;
}

export function buyShopPotion(run) {
  const item = run.shop.potion;
  if (!item || item.sold || run.gold < item.price || run.potions.length >= 3) return false;
  run.gold -= item.price;
  item.sold = true;
  run.potions.push(item.id);
  sfx('coin');
  return true;
}

export function removeCardAtShop(run, deckIndex) {
  if (run.shop.removed || run.gold < run.shop.removePrice) return false;
  run.gold -= run.shop.removePrice;
  run.shop.removed = true;
  const [gone] = run.deck.splice(deckIndex, 1);
  say(run, 'The merchant feeds it to her brazier. The deck feels lighter.');
  sfx('ignite');
  return !!gone;
}

export function openRest(run) {
  run.screen = 'rest';
  run.restChoice = null;
  say(run, 'A shrine of banked coals. Rest, or hone a card in the heat.');
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3);
  heal(run, amount);
  say(run, `You rest. +${amount} HP.`);
  sfx('heal');
  run.screen = 'map';
}

export function restUpgrade(run, deckIndex) {
  const card = run.deck[deckIndex];
  if (!card || card.upgraded) return false;
  card.upgraded = true;
  sfx('ignite');
  say(run, 'The card comes out of the coals brighter than it went in.');
  run.screen = 'map';
  return true;
}

const EVENTS = [
  {
    id: 'fountain',
    title: 'The Ember Fountain',
    body: 'A fountain of liquid fire bubbles in a stone basin. It smells of cinnamon and danger. The old climbers swear a drink mends anything — for a price.',
    choices: [
      { label: 'Drink deep', detail: 'Heal 18 HP. Gain a curse: Wet Ash.', apply(run) { heal(run, 18); run.deck.push(makeCard('wetAsh')); return 'It burns all the way down, then blooms warm. Something grey settles in your pack.'; } },
      { label: 'Bottle some', detail: 'Gain a random potion.', apply(run) { if (run.potions.length < 3) run.potions.push(run.rng.pick(Object.keys(POTIONS))); return 'You cork a vial of liquid fire. It ticks faintly, like a clock.'; } },
      { label: 'Walk away', detail: 'Nothing happens.', apply() { return 'You climb on, thirsty and wise.'; } },
    ],
  },
  {
    id: 'gambler',
    title: 'The Ash Gambler',
    body: 'A one-eyed gambler shuffles cards made of pressed ash. "Double or nothing, climber. The spire loves a wager."',
    choices: [
      { label: 'Wager 50 gold', detail: '50% chance to gain 110 gold.', apply(run) { if (run.gold < 50) return 'You cannot cover the bet. He shrugs and shuffles on.'; run.gold -= 50; if (run.rng.chance(0.5)) { addGold(run, 110); return 'The ash card flips: a phoenix. He pays out, cackling.'; } return 'The ash card flips: a grave. He pockets your gold.'; } },
      { label: 'Trade a card', detail: 'Lose a random card, gain a rare card.', apply(run) { const i = run.rng.range(0, run.deck.length - 1); run.deck.splice(i, 1); const rare = draftChoices(run.rng, 1, 400)[0]; run.deck.push(makeCard(rare)); return 'He burns your card and deals you something far stranger.'; } },
      { label: 'Refuse', detail: 'Nothing happens.', apply() { return '"Suit yourself." The shuffling follows you up the stair.'; } },
    ],
  },
  {
    id: 'statue',
    title: 'Statue of the First Climber',
    body: 'A bronze climber kneels here, hands cupped around a coal that has burned for a hundred years. Offerings of gold and blood ring the plinth.',
    choices: [
      { label: 'Offer 40 gold', detail: 'Gain a random relic.', apply(run) { if (run.gold < 40) return 'Your purse is too light for the First Climber.'; run.gold -= 40; const unowned = Object.keys(RELICS).filter((id) => !run.relics.includes(id)); if (unowned.length) run.relics.push(run.rng.pick(unowned)); return 'The coal flares. Something warm and heavy settles into your hand.'; } },
      { label: 'Offer blood', detail: 'Lose 8 HP. Upgrade a random card.', apply(run) { run.hp = Math.max(1, run.hp - 8); const plain = run.deck.filter((c) => !c.upgraded); if (plain.length) run.rng.pick(plain).upgraded = true; return 'The coal drinks, and one of your cards glows from within.'; } },
      { label: 'Bow and leave', detail: 'Heal 6 HP.', apply(run) { heal(run, 6); return 'A quiet moment. The spire lets you have it.'; } },
    ],
  },
  {
    id: 'library',
    title: 'The Burned Library',
    body: 'Shelves of books that smoulder but never quite burn away. Every page is a card someone once played. Take one, and the library takes one back.',
    choices: [
      { label: 'Study the shelves', detail: 'Add 2 random cards to your deck.', apply(run) { draftChoices(run.rng, 2, 10).forEach((id) => run.deck.push(makeCard(id))); return 'Two pages come away in your hands, still warm.'; } },
      { label: 'Burn a page', detail: 'Remove a random starter card. Gain 30 gold.', apply(run) { const i = run.deck.findIndex((c) => ['strike', 'guard'].includes(c.id)); if (i >= 0) run.deck.splice(i, 1); addGold(run, 30); return 'The page burns gold, then is gold. Libraries are strange here.'; } },
      { label: 'Leave it be', detail: 'Nothing happens.', apply() { return 'Some books are better unread. You climb on.'; } },
    ],
  },
];

export function openEvent(run) {
  run.event = { ...run.rng.pick(EVENTS), resolved: null };
  run.screen = 'event';
}

export function chooseEvent(run, index) {
  const choice = run.event.choices[index];
  run.event.resolved = choice.apply(run);
  sfx('card');
}
