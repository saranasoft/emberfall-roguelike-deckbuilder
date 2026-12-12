// Input: clicks land on the regions render.js registered; keys play cards,
// end the turn, and open the deck. One dispatcher for every screen.

import { canPlay, claimRewardCard, endTurn, needsTarget, playCard, startCombat, usePotion } from './combat.js';
import { buyShopCard, buyShopPotion, buyShopRelic, chooseEvent, openEvent, openRest, openShop, removeCardAtShop, restHeal, restUpgrade } from './rooms.js';
import { RELICS } from './cards.js';
import { say } from './state.js';
import { sfx, startDrone } from './audio.js';

export function enterNode(run, node) {
  node.visited = true;
  run.node = node;
  run.floor = node.floor + 1;
  if (node.kind === 'fight' || node.kind === 'elite' || node.kind === 'boss') {
    startCombat(run, node.kind);
  } else if (node.kind === 'shop') openShop(run);
  else if (node.kind === 'rest') openRest(run);
  else if (node.kind === 'event') openEvent(run);
}

export function handleAction(run, action, data, hooks) {
  startDrone();
  switch (action) {
    case 'startRun': sfx('ignite'); hooks.startRun(); break;
    case 'restart': sfx('click'); hooks.restart(); break;
    case 'toTitle': run.paused = false; run.screen = 'title'; break;
    case 'help': run.helpView = !run.helpView; sfx('click'); break;
    case 'deckView': run.deckView = !run.deckView; sfx('card'); break;
    case 'pause': run.paused = !run.paused; break;
    case 'relicInfo': say(run, `${RELICS[data].name}: ${RELICS[data].text}`, 3.6); break;
    case 'node': sfx('click'); enterNode(run, data); break;
    case 'card': {
      const index = data;
      if (!canPlay(run, index)) { sfx('debuff'); break; }
      if (needsTarget(run, index) && run.combat.enemies.filter((e) => !e.dead).length > 1) {
        run.selectedCard = run.selectedCard === index ? -1 : index;
        sfx('card');
      } else {
        sfx('card');
        playCard(run, index);
      }
      break;
    }
    case 'enemy': {
      if (run.targetingPotion >= 0) usePotion(run, run.targetingPotion, data);
      else if (run.selectedCard >= 0) { sfx('card'); playCard(run, run.selectedCard, data); }
      break;
    }
    case 'potion': {
      if (run.screen !== 'combat') { say(run, 'Potions are for combat, climber.'); break; }
      if (run.potions[data] === 'firePotion'
        && run.combat.enemies.filter((e) => !e.dead).length > 1) {
        run.targetingPotion = run.targetingPotion === data ? -1 : data;
      } else usePotion(run, data);
      break;
    }
    case 'endTurn': endTurn(run); break;
    case 'rewardCard': sfx('card'); claimRewardCard(run, data); break;
    case 'shopCard': if (!buyShopCard(run, data)) say(run, 'Not enough gold.'); break;
    case 'shopRelic': if (!buyShopRelic(run)) say(run, 'Not enough gold.'); break;
    case 'shopPotion': if (!buyShopPotion(run)) say(run, run.potions.length >= 3 ? 'Potion belt is full.' : 'Not enough gold.'); break;
    case 'shopRemoveMode':
      if (run.gold < run.shop.removePrice) say(run, 'Not enough gold.');
      else run.shopRemoving = true;
      break;
    case 'shopRemove': run.shopRemoving = false; removeCardAtShop(run, data); break;
    case 'restHeal': restHeal(run); break;
    case 'restUpgradeMode': run.restUpgrading = true; break;
    case 'restUpgrade': run.restUpgrading = false; restUpgrade(run, data); break;
    case 'cancelPicker': run.shopRemoving = false; run.restUpgrading = false; break;
    case 'eventChoice': chooseEvent(run, data); break;
    case 'leaveRoom': run.screen = 'map'; run.shop = null; run.event = null; sfx('click'); break;
    default: break;
  }
}

export function handleKey(run, key, hooks) {
  if (key === 'Escape') {
    if (run.deckView) run.deckView = false;
    else if (run.helpView) run.helpView = false;
    else if (run.shopRemoving || run.restUpgrading) { run.shopRemoving = false; run.restUpgrading = false; }
    else if (run.selectedCard >= 0) run.selectedCard = -1;
    else if (run.targetingPotion >= 0) run.targetingPotion = -1;
    else if (run.screen !== 'title') run.paused = !run.paused;
    return;
  }
  if (run.paused || run.deckView || run.helpView) return;
  const lower = key.toLowerCase();
  if (lower === 'd') { run.deckView = true; return; }
  if (run.screen === 'title' && (key === 'Enter' || key === ' ')) { handleAction(run, 'startRun', null, hooks); return; }
  if (run.screen !== 'combat') return;
  if (lower === 'e') { endTurn(run); return; }
  const index = Number(key) - 1;
  if (index >= 0 && index < run.combat.hand.length) handleAction(run, 'card', index, hooks);
}
