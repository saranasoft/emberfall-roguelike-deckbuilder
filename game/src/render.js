// Rendering: the whole spire drawn in canvas — arched halls, drifting
// embers, foes with readable intents, a hand of cards that lifts under the
// cursor, and every screen of the climb. Hit regions are registered here
// each frame; input.js simply asks what was clicked.

import { CARD_COLORS, FONTS, PALETTE, RARITY_COLORS, RUN, VIEW } from './config.js';
import { cardDef, POTIONS, RELICS } from './cards.js';
import { intentLabel } from './enemies.js';
import { enemyPos } from './combat.js';
import { reachableNodes } from './state.js';

const P = PALETTE;

export function render(ctx, run) {
  run.regions = [];
  ctx.save();
  if (run.shake > 0) {
    const s = run.shake * 14;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackdrop(ctx, run);
  switch (run.screen) {
    case 'title': drawTitle(ctx, run); break;
    case 'map': drawMap(ctx, run); break;
    case 'combat': drawCombat(ctx, run); break;
    case 'reward': drawReward(ctx, run); break;
    case 'shop': drawShop(ctx, run); break;
    case 'rest': drawRest(ctx, run); break;
    case 'event': drawEvent(ctx, run); break;
    case 'gameover': drawEnd(ctx, run, false); break;
    case 'victory': drawEnd(ctx, run, true); break;
    default: drawTitle(ctx, run);
  }
  if (run.screen !== 'title') drawHud(ctx, run);
  if (run.deckView) drawDeckView(ctx, run);
  if (run.helpView) drawHelp(ctx, run);
  if (run.paused) drawPause(ctx, run);
  drawParticles(ctx, run);
  drawFloaters(ctx, run);
  if (run.messageTime > 0 && run.screen !== 'title') drawMessage(ctx, run);
  ctx.restore();
}

function region(run, x, y, w, h, action, data = null) {
  run.regions.push({ x, y, w, h, action, data });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, font, color, align = 'center') {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function wrapText(ctx, str, x, y, maxWidth, lineHeight, font, color) {
  ctx.font = font;
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      text(ctx, line, x, cy, font, color);
      line = word;
      cy += lineHeight;
    } else line = trial;
  }
  if (line) text(ctx, line, x, cy, font, color);
  return cy;
}

function drawBackdrop(ctx, run) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#1d0d16');
  grad.addColorStop(0.55, P.bgMid);
  grad.addColorStop(1, '#0d060a');
  ctx.fillStyle = grad;
  ctx.fillRect(-30, -30, VIEW.w + 60, VIEW.h + 60);
  // Arched windows with firelight behind them.
  for (let i = 0; i < 5; i++) {
    const x = 90 + i * 275;
    const flicker = 0.75 + Math.sin(run.time * 2.1 + i * 1.7) * 0.12;
    const g = ctx.createRadialGradient(x, 300, 10, x, 300, 190);
    g.addColorStop(0, `rgba(255,140,60,${0.34 * flicker})`);
    g.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - 62, 520);
    ctx.lineTo(x - 62, 210);
    ctx.quadraticCurveTo(x, 96, x + 62, 210);
    ctx.lineTo(x + 62, 520);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,44,58,0.8)';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  // Stone floor.
  ctx.fillStyle = '#180b11';
  ctx.fillRect(-30, 540, VIEW.w + 60, 290);
  ctx.strokeStyle = 'rgba(120,70,80,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 165 - 60, 800);
    ctx.lineTo(i * 165 + 30, 540);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(-30, 542); ctx.lineTo(VIEW.w + 30, 542); ctx.stroke();
  // Ambient drifting embers.
  for (let i = 0; i < 46; i++) {
    const seed = i * 137.5;
    const x = (seed * 7.3 + run.time * (6 + (i % 5) * 3)) % (VIEW.w + 40) - 20;
    const y = VIEW.h - ((seed + run.time * (14 + (i % 7) * 5)) % (VIEW.h + 40));
    const glow = 0.25 + 0.55 * Math.abs(Math.sin(run.time * 1.6 + seed));
    ctx.fillStyle = `rgba(255,${150 + (i % 4) * 22},70,${glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHud(ctx, run) {
  ctx.fillStyle = 'rgba(14,7,11,0.88)';
  ctx.fillRect(0, 0, VIEW.w, 54);
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(VIEW.w, 54); ctx.stroke();
  // HP bar
  text(ctx, '♥', 34, 27, FONTS.number, P.blood);
  roundRect(ctx, 56, 16, 190, 22, 6);
  ctx.fillStyle = '#3a1520'; ctx.fill();
  const frac = Math.max(0, run.hp / run.maxHp);
  roundRect(ctx, 56, 16, 190 * frac, 22, 6);
  ctx.fillStyle = frac > 0.35 ? P.blood : '#ff5040'; ctx.fill();
  text(ctx, `${run.hp} / ${run.maxHp}`, 151, 28, FONTS.small, '#fff');
  text(ctx, `◉ ${run.gold}`, 300, 27, FONTS.number, P.gold, 'left');
  text(ctx, `Floor ${Math.max(1, run.floor)} / ${RUN.floors}`, 640, 27, FONTS.sub, P.parchment);
  // Relics
  run.relics.forEach((id, i) => {
    const x = 430 + i * 40;
    roundRect(ctx, x, 9, 36, 36, 8);
    ctx.fillStyle = P.panel; ctx.fill();
    ctx.strokeStyle = P.gold; ctx.lineWidth = 1.5; ctx.stroke();
    drawIcon(ctx, RELICS[id].icon, x + 18, 27, 11, P.gold);
    region(run, x, 9, 36, 36, 'relicInfo', id);
  });
  // Potions
  for (let i = 0; i < RUN.potionSlots; i++) {
    const x = 1010 + i * 46;
    roundRect(ctx, x, 8, 40, 38, 9);
    ctx.fillStyle = run.targetingPotion === i ? '#5a2c3a' : P.panel; ctx.fill();
    ctx.strokeStyle = run.potions[i] ? P.teal : P.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
    if (run.potions[i]) {
      drawIcon(ctx, POTIONS[run.potions[i]].icon, x + 20, 27, 12, '#57c7bd');
      region(run, x, 8, 40, 38, 'potion', i);
    }
  }
  // Deck + help buttons
  button(ctx, run, 1160, 9, 52, 36, `Deck ${run.deck.length}`, 'deckView', FONTS.small);
  button(ctx, run, 1220, 9, 44, 36, '?', 'help', FONTS.sub);
}

function button(ctx, run, x, y, w, h, label, action, font = FONTS.sub, data = null, accent = P.ember) {
  const hovered = run.hover && run.hover.x >= x && run.hover.x <= x + w && run.hover.y >= y && run.hover.y <= y + h;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = hovered ? '#4a2030' : P.panel;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = hovered ? 3 : 2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, font, P.parchment);
  region(run, x, y, w, h, action, data);
}

function drawMessage(ctx, run) {
  const alpha = Math.min(1, run.messageTime);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = FONTS.sub;
  const w = Math.min(980, ctx.measureText(run.message).width + 56);
  roundRect(ctx, 640 - w / 2, 66, w, 42, 12);
  ctx.fillStyle = 'rgba(20,10,16,0.92)';
  ctx.fill();
  ctx.strokeStyle = P.ember;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, run.message, 640, 88, FONTS.sub, P.parchment);
  ctx.restore();
}

// ---- icons ---------------------------------------------------------------
export function drawIcon(ctx, icon, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, s / 5);
  ctx.lineCap = 'round';
  const path = (pts, close = true) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px * s, py * s) : ctx.moveTo(px * s, py * s)));
    if (close) ctx.closePath();
    ctx.fill();
  };
  switch (icon) {
    case 'flame':
      path([[0, -1.15], [0.42, -0.35], [0.72, 0.25], [0.45, 0.85], [0, 1.05], [-0.45, 0.85], [-0.72, 0.25], [-0.4, -0.3], [-0.12, -0.62]]);
      break;
    case 'shield':
      path([[0, -1.05], [0.8, -0.75], [0.8, 0.15], [0, 1.1], [-0.8, 0.15], [-0.8, -0.75]]);
      break;
    case 'spark':
      path([[0.15, -1.15], [0.75, -0.1], [0.2, -0.05], [0.55, 1.1], [-0.65, 0.15], [-0.1, 0.1]]);
      break;
    case 'hammer':
      path([[-0.75, -0.95], [0.75, -0.95], [0.75, -0.25], [0.18, -0.25], [0.18, 1.05], [-0.18, 1.05], [-0.18, -0.25], [-0.75, -0.25]]);
      break;
    case 'arc':
      ctx.beginPath(); ctx.arc(0, 0.25 * s, 0.85 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
      path([[0.78, -0.62], [1.05, -0.05], [0.42, -0.12]]);
      break;
    case 'blade':
      path([[0.75, -1.1], [0.95, -0.9], [-0.35, 0.55], [-0.6, 0.3]]);
      path([[-0.75, 0.55], [-0.35, 0.95], [-0.95, 1.05]]);
      break;
    case 'boot':
      path([[-0.35, -1.05], [0.25, -1.05], [0.25, 0.45], [0.85, 0.7], [0.85, 1.0], [-0.35, 1.0]]);
      break;
    case 'brand':
      ctx.beginPath(); ctx.arc(0, 0, 0.8 * s, 0, Math.PI * 2); ctx.stroke();
      path([[0, -0.55], [0.3, 0.1], [0, 0.55], [-0.3, 0.1]]);
      break;
    case 'smoke':
      [[-0.35, 0.35, 0.5], [0.3, 0.45, 0.42], [0, -0.15, 0.55], [-0.15, -0.7, 0.34]].forEach(([cx, cy, r]) => {
        ctx.beginPath(); ctx.arc(cx * s, cy * s, r * s, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'wind':
      [-0.5, 0, 0.5].forEach((yy, i) => {
        ctx.beginPath();
        ctx.moveTo(-0.9 * s, yy * s);
        ctx.quadraticCurveTo(0.2 * s, (yy - 0.35) * s, (0.55 + i * 0.15) * s, yy * s);
        ctx.stroke();
      });
      break;
    case 'heart':
      path([[0, 1.0], [-0.95, 0.05], [-0.7, -0.75], [0, -0.3], [0.7, -0.75], [0.95, 0.05]]);
      break;
    case 'eye':
      ctx.beginPath(); ctx.ellipse(0, 0, 0.95 * s, 0.55 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 0.3 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'rain':
      [[-0.55, -0.4], [0, -0.75], [0.55, -0.4], [-0.3, 0.25], [0.3, 0.25]].forEach(([cx, cy]) => {
        ctx.beginPath(); ctx.arc(cx * s, cy * s, 0.22 * s, 0, Math.PI * 2); ctx.fill();
      });
      break;
    case 'sun':
      ctx.beginPath(); ctx.arc(0, 0, 0.5 * s, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 0.68 * s, Math.sin(a) * 0.68 * s);
        ctx.lineTo(Math.cos(a) * 1.05 * s, Math.sin(a) * 1.05 * s);
        ctx.stroke();
      }
      break;
    case 'phoenix':
      path([[0, -1.05], [0.3, -0.4], [1.0, -0.75], [0.55, -0.05], [0.9, 0.35], [0.25, 0.3], [0.35, 1.05], [0, 0.6], [-0.35, 1.05], [-0.25, 0.3], [-0.9, 0.35], [-0.55, -0.05], [-1.0, -0.75], [-0.3, -0.4]]);
      break;
    case 'drop':
      path([[0, -1.1], [0.62, 0.15], [0.45, 0.8], [0, 1.0], [-0.45, 0.8], [-0.62, 0.15]]);
      break;
    case 'bell':
      path([[0, -1.0], [0.55, -0.55], [0.7, 0.55], [0.9, 0.8], [-0.9, 0.8], [-0.7, 0.55], [-0.55, -0.55]]);
      ctx.beginPath(); ctx.arc(0, 1.0 * s, 0.18 * s, 0, Math.PI * 2); ctx.fill();
      break;
    case 'crown':
      path([[-0.95, 0.75], [-0.95, -0.55], [-0.4, 0.05], [0, -0.85], [0.4, 0.05], [0.95, -0.55], [0.95, 0.75]]);
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 0.6 * s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// ---- cards ---------------------------------------------------------------
export function drawCard(ctx, run, instance, x, y, w, h, opts = {}) {
  const def = cardDef(instance);
  const colors = CARD_COLORS[def.type];
  const lift = opts.lift || 0;
  ctx.save();
  ctx.translate(x, y - lift);
  if (opts.angle) ctx.rotate(opts.angle);
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, -w / 2, -h / 2, w, h, 14);
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, colors.face);
  grad.addColorStop(1, '#170b12');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? P.gold : colors.edge;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  ctx.stroke();
  roundRect(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 10);
  ctx.strokeStyle = 'rgba(243,226,199,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Cost gem
  ctx.beginPath();
  ctx.arc(-w / 2 + 24, -h / 2 + 24, 17, 0, Math.PI * 2);
  ctx.fillStyle = def.cost > 90 ? '#4a4048' : P.emberDeep;
  ctx.fill();
  ctx.strokeStyle = P.emberHot;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, def.cost > 90 ? '—' : `${def.cost}`, -w / 2 + 24, -h / 2 + 25, FONTS.number, '#fff');
  // Name + rarity
  text(ctx, def.name, 16, -h / 2 + 25, FONTS.cardName, RARITY_COLORS[def.rarity]);
  // Art window
  roundRect(ctx, -w / 2 + 14, -h / 2 + 48, w - 28, h * 0.34, 8);
  const art = ctx.createRadialGradient(0, -h / 2 + 48 + h * 0.17, 6, 0, -h / 2 + 48 + h * 0.17, w * 0.62);
  art.addColorStop(0, colors.edge);
  art.addColorStop(1, '#170b12');
  ctx.fillStyle = art;
  ctx.fill();
  ctx.strokeStyle = 'rgba(243,226,199,0.35)';
  ctx.stroke();
  drawIcon(ctx, def.icon, 0, -h / 2 + 48 + h * 0.17, h * 0.13, '#fff2df');
  text(ctx, colors.label, 0, -h / 2 + 58 + h * 0.34, '700 12px Georgia, serif', colors.gem);
  wrapText(ctx, def.text, 0, -h / 2 + 82 + h * 0.34, w - 30, 18, FONTS.cardText, P.parchment);
  if (opts.dim) {
    roundRect(ctx, -w / 2, -h / 2, w, h, 14);
    ctx.fillStyle = 'rgba(8,4,8,0.55)';
    ctx.fill();
  }
  ctx.restore();
  if (opts.action) region(run, x - w / 2, y - lift - h / 2, w, h, opts.action, opts.data);
}

// ---- title ---------------------------------------------------------------
function drawTitle(ctx, run) {
  // The spire silhouette
  ctx.fillStyle = '#170b12';
  ctx.beginPath();
  ctx.moveTo(520, 800); ctx.lineTo(585, 300); ctx.lineTo(640, 120); ctx.lineTo(695, 300); ctx.lineTo(760, 800);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,122,47,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const y = 700 - i * 62;
    const wHalf = 118 - i * 9;
    ctx.fillStyle = `rgba(255,${140 + i * 8},60,${0.5 + 0.4 * Math.abs(Math.sin(run.time * 2 + i))})`;
    ctx.fillRect(640 - wHalf * 0.32, y, 13, 20);
    ctx.fillRect(640 + wHalf * 0.32 - 13, y - 18, 13, 20);
  }
  const flame = 1 + Math.sin(run.time * 3.2) * 0.08;
  drawIcon(ctx, 'flame', 640, 96, 44 * flame, P.ember);
  drawIcon(ctx, 'flame', 640, 104, 26 * flame, P.emberHot);
  ctx.save();
  ctx.shadowColor = 'rgba(255,110,40,0.65)';
  ctx.shadowBlur = 34;
  text(ctx, 'EMBERFALL', 640, 196, FONTS.title, P.parchment);
  ctx.restore();
  text(ctx, 'a roguelike deckbuilder — climb the burning spire, one card at a time', 640, 256, FONTS.sub, P.parchmentDim);
  wrapText(ctx, 'Every card you play stokes your Heat. At full Heat you IGNITE: bonus energy, fresh cards, attacks that burn half again as hot — but the fire bites back each turn. Read enemy intents, draft a deck that sings, and dethrone the Cinder King on floor 15.',
    640, 310, 760, 26, FONTS.body, P.parchment);
  button(ctx, run, 490, 420, 300, 64, 'Begin the Climb', 'startRun', FONTS.heading, null, P.gold);
  button(ctx, run, 490, 502, 300, 52, 'How to Play', 'help', FONTS.sub);
  text(ctx, `seed ${run.seed} · keyboard: 1–5 play cards · E end turn · D deck · Esc pause`, 640, 610, FONTS.small, P.smoke);
  // Showcase cards, bobbing in the firelight.
  drawCard(ctx, run, { uid: -1, id: 'kindleBlade', upgraded: false }, 190, 520 + Math.sin(run.time * 1.4) * 7, 168, 236, { angle: -0.07 });
  drawCard(ctx, run, { uid: -2, id: 'supernova', upgraded: true }, 1090, 520 + Math.sin(run.time * 1.4 + 2.1) * 7, 168, 236, { angle: 0.07 });
}

// ---- map -----------------------------------------------------------------
const NODE_STYLE = {
  fight: { icon: 'blade', color: '#e0654a', label: 'Fight' },
  elite: { icon: 'crown', color: '#d64550', label: 'Elite' },
  shop: { icon: 'bell', color: '#f2c14e', label: 'Shop' },
  rest: { icon: 'heart', color: '#7fb069', label: 'Shrine' },
  event: { icon: 'eye', color: '#9b6dd6', label: 'Event' },
  boss: { icon: 'flame', color: '#ffb347', label: 'Cinder King' },
};

function drawMap(ctx, run) {
  text(ctx, 'The Burning Spire', 640, 92, FONTS.heading, P.parchment);
  text(ctx, run.node ? 'Choose your next room — the fire waits for no one.'
    : 'Choose a door. Every route climbs; not every route survives.', 640, 126, FONTS.body, P.parchmentDim);
  const reachable = new Set(reachableNodes(run));
  // Paths
  run.map.forEach((row, f) => {
    if (f >= RUN.floors - 1) return;
    row.forEach((node) => {
      node.next.forEach((j) => {
        const above = run.map[f + 1][j];
        const active = run.node === node && reachable.has(above);
        ctx.strokeStyle = active ? 'rgba(255,179,71,0.95)' : node.visited && above.visited
          ? 'rgba(255,122,47,0.75)' : 'rgba(141,125,138,0.4)';
        ctx.lineWidth = active ? 4 : 2;
        ctx.setLineDash(active ? [] : [5, 6]);
        ctx.beginPath();
        ctx.moveTo(node.x, node.y - 14);
        ctx.quadraticCurveTo((node.x + above.x) / 2, (node.y + above.y) / 2, above.x, above.y + 14);
        ctx.stroke();
        ctx.setLineDash([]);
      });
    });
  });
  run.map.forEach((row) => {
    row.forEach((node) => {
      const style = NODE_STYLE[node.kind];
      const isReachable = reachable.has(node);
      const isHere = run.node === node;
      const r = node.kind === 'boss' ? 30 : 21;
      const pulse = isReachable ? Math.sin(run.time * 4) * 3 : 0;
      ctx.beginPath();
      ctx.arc(node.x, node.y, r + pulse, 0, Math.PI * 2);
      ctx.fillStyle = node.visited ? '#3d1c26' : '#241019';
      ctx.fill();
      ctx.strokeStyle = isHere ? P.gold : isReachable ? P.emberHot : style.color;
      ctx.lineWidth = isHere || isReachable ? 3.5 : 2;
      ctx.stroke();
      drawIcon(ctx, style.icon, node.x, node.y, r * 0.55, node.visited && !isHere ? P.smoke : style.color);
      if (isReachable) {
        text(ctx, style.label, node.x, node.y + r + 16, FONTS.small, P.parchment);
        region(run, node.x - 34, node.y - 34, 68, 78, 'node', node);
      }
      if (node.kind === 'boss') text(ctx, 'THE CINDER KING', node.x, node.y - 48, FONTS.sub, P.emberHot);
    });
  });
  // Legend
  const kinds = ['fight', 'elite', 'shop', 'rest', 'event'];
  kinds.forEach((kind, i) => {
    const x = 120 + i * 118;
    drawIcon(ctx, NODE_STYLE[kind].icon, x, 772, 11, NODE_STYLE[kind].color);
    text(ctx, NODE_STYLE[kind].label, x + 16, 772, FONTS.small, P.parchmentDim, 'left');
  });
  text(ctx, `Deck ${run.deck.length} cards · ${run.stats.kills} slain · ${run.stats.ignitions} ignitions`, 1160, 772, FONTS.small, P.smoke, 'right');
}

// ---- combat --------------------------------------------------------------
function drawCombat(ctx, run) {
  const c = run.combat;
  // Player: the ash-witch
  drawWitch(ctx, run, 300, 428);
  drawCombatantBar(ctx, run, 300, 488, run.hp, run.maxHp, c.block, 'You — the Ash-Witch');
  const buffs = [];
  if (c.strength) buffs.push(`STR +${c.strength}`);
  if (c.dex) buffs.push(`DEX +${c.dex}`);
  if (c.burnAura) buffs.push(`Burn aura ${c.burnAura}`);
  if (c.ignited) buffs.push('IGNITED');
  if (buffs.length) text(ctx, buffs.join(' · '), 300, 528, FONTS.small, P.emberHot);
  // Enemies
  c.enemies.forEach((enemy) => {
    const pos = enemyPos(run, enemy);
    if (enemy.dead && enemy.deathT > 0.9) return;
    ctx.save();
    if (enemy.dead) ctx.globalAlpha = Math.max(0, 1 - enemy.deathT);
    const shakeX = enemy.shake > 0 ? (Math.random() - 0.5) * enemy.shake * 26 : 0;
    drawEnemyShape(ctx, enemy, pos.x + shakeX, pos.y, run.time);
    ctx.restore();
    if (!enemy.dead) {
      drawIntent(ctx, run, enemy, pos.x, pos.y - (enemy.boss ? 268 : enemy.elite ? 215 : 178));
      drawCombatantBar(ctx, run, pos.x, pos.y + 60, enemy.hp, enemy.maxHp, enemy.block, enemy.name);
      const tags = [];
      if (enemy.burn) tags.push(`Burn ${enemy.burn}`);
      if (enemy.vuln) tags.push(`Vuln ${enemy.vuln}`);
      if (enemy.weak) tags.push(`Weak ${enemy.weak}`);
      if (enemy.strength) tags.push(`STR +${enemy.strength}`);
      if (tags.length) text(ctx, tags.join(' · '), pos.x, pos.y + 100, FONTS.small, P.emberHot);
      region(run, pos.x - 85, pos.y - 165, 170, 240, 'enemy', enemy);
    }
  });
  drawHeatMeter(ctx, run);
  drawEnergy(ctx, run);
  // Piles
  pile(ctx, run, 92, 668, c.drawPile.length, 'Draw', P.teal);
  pile(ctx, run, 1188, 668, c.discard.length, 'Discard', P.smoke);
  if (c.exhaust.length) pile(ctx, run, 1188, 560, c.exhaust.length, 'Exhaust', P.violet);
  // Hand
  const hand = c.hand;
  const cardW = 150;
  const cardH = 210;
  const spread = Math.min(158, 900 / Math.max(1, hand.length));
  const startX = 640 - ((hand.length - 1) * spread) / 2;
  hand.forEach((card, i) => {
    const def = cardDef(card);
    const affordable = def.cost <= c.energy && !def.unplayable && c.phase === 'player';
    const x = startX + i * spread;
    const hovered = run.hover && Math.abs(run.hover.x - x) < cardW / 2 && run.hover.y > 800 - cardH - 40;
    const lift = run.selectedCard === i ? 46 : hovered && affordable ? 30 : 0;
    drawCard(ctx, run, card, x, 800 - cardH / 2 + 26, cardW, cardH, {
      lift, dim: !affordable, selected: run.selectedCard === i,
      angle: (i - (hand.length - 1) / 2) * 0.035,
      action: 'card', data: i,
    });
    text(ctx, `${i + 1}`, x - cardW / 2 + 14, 782, FONTS.small, P.smoke);
  });
  if (run.selectedCard >= 0) {
    text(ctx, 'Choose a target — click an enemy (Esc to cancel)', 640, 548, FONTS.sub, P.gold);
  } else if (run.targetingPotion >= 0) {
    text(ctx, 'Choose a target for the potion (Esc to cancel)', 640, 548, FONTS.sub, P.gold);
  }
  button(ctx, run, 1078, 452, 150, 56, c.phase === 'player' ? 'End Turn ▸' : 'Enemy Turn…',
    'endTurn', FONTS.sub, null, c.phase === 'player' ? P.gold : P.smoke);
  text(ctx, `Turn ${c.turn}`, 1153, 432, FONTS.small, P.parchmentDim);
}

function drawCombatantBar(ctx, run, x, y, hp, maxHp, block, name) {
  text(ctx, name, x, y - 16, FONTS.sub, P.parchment);
  roundRect(ctx, x - 90, y, 180, 20, 6);
  ctx.fillStyle = '#3a1520'; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  roundRect(ctx, x - 90, y, 180 * frac, 20, 6);
  ctx.fillStyle = frac > 0.35 ? P.blood : '#ff5040'; ctx.fill();
  ctx.strokeStyle = 'rgba(243,226,199,0.4)';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 90, y, 180, 20, 6);
  ctx.stroke();
  text(ctx, `${Math.max(0, hp)} / ${maxHp}`, x, y + 11, FONTS.small, '#fff');
  if (block > 0) {
    ctx.beginPath();
    ctx.arc(x - 112, y + 10, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#17383a'; ctx.fill();
    ctx.strokeStyle = '#57c7bd'; ctx.lineWidth = 2; ctx.stroke();
    drawIcon(ctx, 'shield', x - 112, y + 6, 9, '#57c7bd');
    text(ctx, `${block}`, x - 112, y + 24, FONTS.small, '#fff');
  }
}

function drawIntent(ctx, run, enemy, x, y) {
  const intent = enemy.intent;
  if (!intent) return;
  const bob = Math.sin(run.time * 3 + x) * 3;
  roundRect(ctx, x - 52, y + bob - 22, 104, 44, 12);
  ctx.fillStyle = 'rgba(20,10,16,0.92)';
  ctx.fill();
  const color = intent.kind === 'attack' ? '#ff8a7a' : intent.kind === 'defend' ? '#57c7bd'
    : intent.kind === 'buff' ? P.emberHot : P.violet;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  const icon = intent.kind === 'attack' ? 'blade' : intent.kind === 'defend' ? 'shield'
    : intent.kind === 'buff' ? 'flame' : 'smoke';
  drawIcon(ctx, icon, x - 30, y + bob, 13, color);
  text(ctx, intentLabel(enemy), x + 14, y + bob + 1, FONTS.number, color);
}

function drawHeatMeter(ctx, run) {
  const c = run.combat;
  const x = 92;
  const y = 478;
  text(ctx, 'HEAT', x, y - 248, '700 15px Georgia, serif', P.emberHot);
  for (let i = 0; i < RUN.heatMax; i++) {
    const yy = y - i * 23;
    const filled = i < c.heat;
    roundRect(ctx, x - 17, yy - 9, 34, 17, 5);
    ctx.fillStyle = filled ? (c.ignited ? P.emberHot : P.ember) : '#2e1620';
    ctx.fill();
    ctx.strokeStyle = filled ? P.gold : P.panelEdge;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  if (c.ignited) {
    const pulse = 1 + Math.sin(run.time * 6) * 0.12;
    drawIcon(ctx, 'flame', x, y - RUN.heatMax * 23 - 34, 20 * pulse, P.emberHot);
    text(ctx, 'IGNITED', x, y + 34, '700 15px Georgia, serif', P.emberHot);
  } else {
    text(ctx, `${c.heat}/${RUN.heatMax}`, x, y + 34, FONTS.small, P.parchmentDim);
  }
}

function drawEnergy(ctx, run) {
  const c = run.combat;
  const x = 205;
  const y = 668;
  const glow = ctx.createRadialGradient(x, y, 6, x, y, 58);
  glow.addColorStop(0, 'rgba(255,170,70,0.85)');
  glow.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, 58, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x, y, 40, 0, Math.PI * 2);
  ctx.fillStyle = P.emberDeep; ctx.fill();
  ctx.strokeStyle = P.emberHot; ctx.lineWidth = 3; ctx.stroke();
  drawIcon(ctx, 'flame', x, y - 8, 17, '#fff2df');
  text(ctx, `${c.energy}`, x, y + 22, FONTS.bigNumber, '#fff');
  text(ctx, 'ENERGY', x, y + 62, '700 13px Georgia, serif', P.parchmentDim);
}

function pile(ctx, run, x, y, count, label, color) {
  roundRect(ctx, x - 34, y - 46, 68, 92, 9);
  ctx.fillStyle = P.panel; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
  drawIcon(ctx, 'flame', x, y - 12, 15, color);
  text(ctx, `${count}`, x, y + 22, FONTS.number, P.parchment);
  text(ctx, label, x, y + 62, FONTS.small, P.parchmentDim);
}

function drawWitch(ctx, run, x, y) {
  const bob = Math.sin(run.time * 2.2) * 5;
  const ignited = run.combat?.ignited;
  ctx.save();
  ctx.translate(x, y + bob);
  if (ignited) {
    const g = ctx.createRadialGradient(0, -60, 8, 0, -60, 150);
    g.addColorStop(0, 'rgba(255,160,60,0.55)');
    g.addColorStop(1, 'rgba(255,110,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, -60, 150, 0, Math.PI * 2); ctx.fill();
  }
  // Robe
  ctx.beginPath();
  ctx.moveTo(-52, 92);
  ctx.quadraticCurveTo(-40, -30, -18, -78);
  ctx.lineTo(18, -78);
  ctx.quadraticCurveTo(40, -30, 52, 92);
  ctx.quadraticCurveTo(0, 108, -52, 92);
  ctx.closePath();
  const robe = ctx.createLinearGradient(0, -80, 0, 100);
  robe.addColorStop(0, '#4a2038');
  robe.addColorStop(1, '#241019');
  ctx.fillStyle = robe;
  ctx.fill();
  ctx.strokeStyle = P.ember;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Sash + ember trim
  ctx.strokeStyle = P.gold;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-30, 6); ctx.quadraticCurveTo(0, 20, 30, 6); ctx.stroke();
  // Head + hair
  ctx.beginPath(); ctx.arc(0, -102, 27, 0, Math.PI * 2);
  ctx.fillStyle = '#f0c8a8'; ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -112, 30, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(38, -52, 26, -38);
  ctx.quadraticCurveTo(12, -84, 0, -86);
  ctx.quadraticCurveTo(-12, -84, -26, -38);
  ctx.quadraticCurveTo(-38, -52, -30, -112);
  ctx.closePath();
  ctx.fillStyle = '#7a2c1e';
  ctx.fill();
  // Eyes
  ctx.fillStyle = '#2a1408';
  ctx.beginPath(); ctx.arc(-9, -100, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(9, -100, 3, 0, Math.PI * 2); ctx.fill();
  // Staff with ember orb
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(56, 92); ctx.lineTo(66, -118); ctx.stroke();
  const pulse = 1 + Math.sin(run.time * 4) * 0.15;
  const orb = ctx.createRadialGradient(67, -132, 2, 67, -132, 30 * pulse);
  orb.addColorStop(0, '#fff2df');
  orb.addColorStop(0.4, P.emberHot);
  orb.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = orb;
  ctx.beginPath(); ctx.arc(67, -132, 30 * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawEnemyShape(ctx, enemy, x, y, time) {
  const s = enemy.boss ? 1.5 : enemy.elite ? 1.28 : 1;
  const bob = Math.sin(time * 2 + x * 0.01) * 5;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(s, s);
  const body = enemy.flash > 0 ? '#fff2df' : enemy.hue;
  const dark = '#241019';
  const blob = (w, h, cy = 0) => {
    ctx.beginPath();
    ctx.ellipse(0, cy, w, h, 0, 0, Math.PI * 2);
    ctx.fillStyle = body;
    ctx.fill();
    ctx.strokeStyle = dark;
    ctx.lineWidth = 3;
    ctx.stroke();
  };
  const eyes = (dy = -18, gap = 17, r = 5.5) => {
    ctx.fillStyle = '#fff8e8';
    ctx.beginPath(); ctx.arc(-gap, dy, r + 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gap, dy, r + 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a0f14';
    ctx.beginPath(); ctx.arc(-gap, dy + 1, r, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(gap, dy + 1, r, 0, Math.PI * 2); ctx.fill();
  };
  const horns = (spread = 34, len = 42) => {
    ctx.fillStyle = dark;
    [[-1], [1]].forEach(([dir]) => {
      ctx.beginPath();
      ctx.moveTo(dir * spread * 0.55, -52);
      ctx.quadraticCurveTo(dir * spread, -52 - len, dir * (spread + 16), -46 - len);
      ctx.quadraticCurveTo(dir * spread * 0.8, -40, dir * spread * 0.3, -38);
      ctx.closePath(); ctx.fill();
    });
  };
  switch (enemy.shape) {
    case 'imp':
      horns(30, 34); blob(46, 56, 6); eyes(-14, 15); drawIcon(ctx, 'flame', 0, 30, 15, '#fff2df');
      break;
    case 'hound':
      blob(62, 42, 14);
      ctx.beginPath(); ctx.ellipse(-52, -22, 30, 25, 0, 0, Math.PI * 2);
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.stroke();
      horns(20, 22); eyes(-26, 12, 4.5);
      ctx.strokeStyle = body; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(56, 2); ctx.quadraticCurveTo(88, -26, 80, -58); ctx.stroke();
      drawIcon(ctx, 'flame', 80, -70, 13, P.emberHot);
      break;
    case 'wraith':
      ctx.beginPath();
      ctx.moveTo(-46, 74);
      ctx.quadraticCurveTo(-52, -50, 0, -72);
      ctx.quadraticCurveTo(52, -50, 46, 74);
      ctx.lineTo(30, 52); ctx.lineTo(14, 74); ctx.lineTo(0, 52); ctx.lineTo(-14, 74); ctx.lineTo(-30, 52);
      ctx.closePath();
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      eyes(-26, 16, 6);
      ctx.beginPath(); ctx.ellipse(0, 6, 10, 16, 0, 0, Math.PI * 2);
      ctx.fillStyle = dark; ctx.fill();
      break;
    case 'golem':
      roundRect(ctx, -54, -66, 108, 138, 20);
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      roundRect(ctx, -34, -104, 68, 52, 12);
      ctx.fillStyle = body; ctx.fill(); ctx.stroke();
      eyes(-80, 15, 5);
      ctx.strokeStyle = P.ember; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-40, -20); ctx.lineTo(-8, 14); ctx.lineTo(-30, 46); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(38, -34); ctx.lineTo(12, 4); ctx.lineTo(34, 38); ctx.stroke();
      drawIcon(ctx, 'flame', 0, 24, 16, P.emberHot);
      break;
    case 'cultist':
      ctx.beginPath();
      ctx.moveTo(-48, 80); ctx.quadraticCurveTo(-38, -44, 0, -84);
      ctx.quadraticCurveTo(38, -44, 48, 80); ctx.closePath();
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -48, 24, 0, Math.PI * 2);
      ctx.fillStyle = dark; ctx.fill();
      eyes(-50, 9, 4);
      drawIcon(ctx, 'flame', 0, 22, 20, '#fff2df');
      break;
    case 'spider':
      ctx.strokeStyle = body; ctx.lineWidth = 7; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const yy = -18 + i * 26;
        ctx.beginPath(); ctx.moveTo(-30, yy); ctx.lineTo(-78, yy - 26); ctx.lineTo(-92, yy + 34); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(30, yy); ctx.lineTo(78, yy - 26); ctx.lineTo(92, yy + 34); ctx.stroke();
      }
      blob(44, 52, 4); eyes(-22, 14, 5); eyes(-4, 20, 3.5);
      break;
    case 'knight':
      roundRect(ctx, -46, -58, 92, 132, 16);
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      roundRect(ctx, -30, -108, 60, 62, 14);
      ctx.fillStyle = body; ctx.fill(); ctx.stroke();
      ctx.fillStyle = dark;
      ctx.fillRect(-22, -84, 44, 9);
      drawIcon(ctx, 'flame', 0, -118, 15, P.ember);
      drawIcon(ctx, 'shield', 0, 16, 26, '#fff2df');
      ctx.strokeStyle = '#e8e3d8'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(58, 60); ctx.lineTo(88, -52); ctx.stroke();
      break;
    case 'serpent':
      ctx.strokeStyle = body; ctx.lineWidth = 30; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-64, 66);
      ctx.bezierCurveTo(50, 66, -60, -6, 6, -34);
      ctx.stroke();
      ctx.beginPath(); ctx.ellipse(24, -52, 34, 26, -0.4, 0, Math.PI * 2);
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      eyes(-60, 12, 4.5);
      ctx.strokeStyle = P.blood; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-6, -42); ctx.lineTo(-30, -34); ctx.stroke();
      break;
    case 'tyrant':
      horns(46, 56); blob(64, 78, 2); eyes(-30, 22, 7);
      ctx.strokeStyle = dark; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 16, 26, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      drawIcon(ctx, 'crown', 0, -96, 24, P.gold);
      drawIcon(ctx, 'flame', 0, 44, 20, '#fff2df');
      break;
    case 'matriarch':
      ctx.beginPath();
      ctx.moveTo(-58, 88); ctx.quadraticCurveTo(-48, -60, 0, -96);
      ctx.quadraticCurveTo(48, -60, 58, 88); ctx.closePath();
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -62, 28, 0, Math.PI * 2);
      ctx.fillStyle = '#f0e6f5'; ctx.fill(); ctx.stroke();
      eyes(-66, 11, 4.5);
      drawIcon(ctx, 'eye', 0, 6, 22, '#fff2df');
      drawIcon(ctx, 'crown', 0, -108, 20, P.gold);
      break;
    case 'king':
      ctx.beginPath();
      ctx.moveTo(-72, 96); ctx.quadraticCurveTo(-58, -50, -24, -88);
      ctx.lineTo(24, -88); ctx.quadraticCurveTo(58, -50, 72, 96);
      ctx.quadraticCurveTo(0, 112, -72, 96); ctx.closePath();
      const robe = ctx.createLinearGradient(0, -90, 0, 100);
      robe.addColorStop(0, '#6b2418'); robe.addColorStop(1, '#2a0f0c');
      ctx.fillStyle = enemy.flash > 0 ? '#fff2df' : robe;
      ctx.fill(); ctx.strokeStyle = P.gold; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -116, 32, 0, Math.PI * 2);
      ctx.fillStyle = '#3a1c14'; ctx.fill(); ctx.stroke();
      eyes(-120, 12, 5);
      drawIcon(ctx, 'crown', 0, -162, 34, P.gold);
      drawIcon(ctx, 'flame', 0, -160, 16, P.emberHot);
      drawIcon(ctx, 'flame', 0, 6, 30, P.emberHot);
      ctx.strokeStyle = P.gold; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(76, 90); ctx.lineTo(92, -92); ctx.stroke();
      drawIcon(ctx, 'sun', 94, -112, 20, P.gold);
      break;
    default:
      blob(50, 60, 0); eyes();
  }
  ctx.restore();
}

// ---- reward / shop / rest / event ---------------------------------------
function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 18);
  ctx.fillStyle = 'rgba(30,15,24,0.94)';
  ctx.fill();
  ctx.strokeStyle = P.panelEdge;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawReward(ctx, run) {
  const reward = run.reward;
  panel(ctx, 240, 120, 800, 560);
  text(ctx, 'Victory!', 640, 176, FONTS.heading, P.gold);
  text(ctx, `Spoils: ◉ ${reward.gold} gold${reward.relic ? ` · Relic: ${RELICS[reward.relic].name}` : ''}${reward.potion ? ` · Potion: ${POTIONS[reward.potion].name}` : ''}`,
    640, 222, FONTS.sub, P.parchment);
  text(ctx, 'Choose a card for your deck:', 640, 266, FONTS.body, P.parchmentDim);
  reward.cards.forEach((id, i) => {
    const x = 420 + i * 220;
    const hovered = run.hover && Math.abs(run.hover.x - x) < 88 && run.hover.y > 300 && run.hover.y < 560;
    drawCard(ctx, run, { uid: -10 - i, id, upgraded: false }, x, 438, 176, 246,
      { lift: hovered ? 14 : 0, action: 'rewardCard', data: id });
  });
  button(ctx, run, 540, 592, 200, 50, 'Skip card', 'rewardCard', FONTS.sub, null, P.smoke);
}

function drawShop(ctx, run) {
  const shop = run.shop;
  panel(ctx, 130, 96, 1020, 620);
  text(ctx, 'The Coal Merchant', 640, 140, FONTS.heading, P.gold);
  text(ctx, `"Warmth for gold, climber."   Your gold: ◉ ${run.gold}`, 640, 180, FONTS.body, P.parchmentDim);
  shop.cards.forEach((item, i) => {
    const x = 268 + i * 186;
    if (item.sold) {
      text(ctx, 'SOLD', x, 350, FONTS.sub, P.smoke);
    } else {
      drawCard(ctx, run, { uid: -20 - i, id: item.id, upgraded: false }, x, 350, 158, 220,
        { dim: run.gold < item.price, action: 'shopCard', data: i });
      text(ctx, `◉ ${item.price}`, x, 486, FONTS.sub, run.gold >= item.price ? P.gold : P.blood);
    }
  });
  // Relic + potion + removal row
  const rowY = 560;
  if (shop.relic && !shop.relic.sold) {
    button(ctx, run, 200, rowY, 300, 64, `${RELICS[shop.relic.id].name} — ◉ ${shop.relic.price}`,
      'shopRelic', FONTS.body, null, run.gold >= shop.relic.price ? P.gold : P.smoke);
    text(ctx, RELICS[shop.relic.id].text, 350, rowY + 86, FONTS.small, P.parchmentDim);
  }
  if (!shop.potion.sold) {
    button(ctx, run, 530, rowY, 260, 64, `${POTIONS[shop.potion.id].name} — ◉ ${shop.potion.price}`,
      'shopPotion', FONTS.body, null, run.gold >= shop.potion.price ? P.teal : P.smoke);
    text(ctx, POTIONS[shop.potion.id].text, 660, rowY + 86, FONTS.small, P.parchmentDim);
  }
  if (!shop.removed) {
    button(ctx, run, 820, rowY, 280, 64, `Burn a card — ◉ ${shop.removePrice}`,
      'shopRemoveMode', FONTS.body, null, run.gold >= shop.removePrice ? P.ember : P.smoke);
    text(ctx, 'Remove one card from your deck', 960, rowY + 86, FONTS.small, P.parchmentDim);
  }
  button(ctx, run, 1086, 130, 120, 48, 'Leave ▸', 'leaveRoom', FONTS.sub, null, P.gold);
  if (run.shopRemoving) drawDeckPicker(ctx, run, 'Choose a card to burn away', 'shopRemove');
}

function drawRest(ctx, run) {
  panel(ctx, 290, 130, 700, 500);
  drawIcon(ctx, 'flame', 640, 230, 46, P.ember);
  drawIcon(ctx, 'flame', 640, 242, 28, P.emberHot);
  text(ctx, 'Shrine of Banked Coals', 640, 330, FONTS.heading, P.parchment);
  text(ctx, 'The coals remember every climber who rested here.', 640, 372, FONTS.body, P.parchmentDim);
  button(ctx, run, 380, 430, 240, 76, `Rest — heal ${Math.round(run.maxHp * 0.3)} HP`, 'restHeal', FONTS.sub, null, '#7fb069');
  button(ctx, run, 660, 430, 240, 76, 'Hone a card (upgrade)', 'restUpgradeMode', FONTS.sub, null, P.gold);
  if (run.restUpgrading) drawDeckPicker(ctx, run, 'Choose a card to upgrade', 'restUpgrade');
}

function drawEvent(ctx, run) {
  const event = run.event;
  panel(ctx, 290, 120, 700, 560);
  drawIcon(ctx, 'eye', 640, 196, 30, P.violet);
  text(ctx, event.title, 640, 258, FONTS.heading, P.parchment);
  wrapText(ctx, event.body, 640, 316, 600, 27, FONTS.body, P.parchmentDim);
  if (event.resolved) {
    wrapText(ctx, event.resolved, 640, 440, 600, 27, FONTS.sub, P.emberHot);
    button(ctx, run, 540, 560, 200, 56, 'Climb on ▸', 'leaveRoom', FONTS.sub, null, P.gold);
  } else {
    event.choices.forEach((choice, i) => {
      const y = 428 + i * 76;
      button(ctx, run, 390, y, 500, 62, choice.label, 'eventChoice', FONTS.sub, i, P.violet);
      text(ctx, choice.detail, 640, y + 46, FONTS.small, P.smoke);
    });
  }
}

function drawDeckPicker(ctx, run, title, action) {
  ctx.fillStyle = 'rgba(8,4,8,0.88)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, title, 640, 96, FONTS.heading, P.parchment);
  const perRow = 7;
  run.deck.forEach((card, i) => {
    const x = 150 + (i % perRow) * 164;
    const y = 240 + Math.floor(i / perRow) * 232;
    if (y > 720) return;
    const disabled = action === 'restUpgrade' && card.upgraded;
    drawCard(ctx, run, card, x, y, 140, 196,
      { dim: disabled, action: disabled ? null : action, data: i });
  });
  button(ctx, run, 1160, 70, 90, 44, 'Cancel', 'cancelPicker', FONTS.small, null, P.smoke);
}

function drawDeckView(ctx, run) {
  ctx.fillStyle = 'rgba(8,4,8,0.92)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, `Your Deck — ${run.deck.length} cards`, 640, 92, FONTS.heading, P.parchment);
  const sorted = run.deck.slice().sort((a, b) => cardDef(a).name.localeCompare(cardDef(b).name));
  const perRow = 7;
  sorted.forEach((card, i) => {
    const x = 150 + (i % perRow) * 164;
    const y = 238 + Math.floor(i / perRow) * 232;
    if (y > 720) return;
    drawCard(ctx, run, card, x, y, 140, 196, {});
  });
  button(ctx, run, 1160, 66, 90, 44, 'Close', 'deckView', FONTS.small, null, P.smoke);
}

function drawHelp(ctx, run) {
  ctx.fillStyle = 'rgba(8,4,8,0.9)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  panel(ctx, 290, 90, 700, 620);
  text(ctx, 'How to Play', 640, 146, FONTS.heading, P.gold);
  const lines = [
    'Climb 15 floors of the burning spire. Each floor, pick a room on the map:',
    'fights, elites (relics!), shops, shrines and strange events.',
    '',
    'In combat you draw 5 cards and get 3 Energy each turn.',
    'Click a card, then click an enemy to strike it. Cards without a',
    'target play immediately. Enemy intents show what they will do next —',
    'block the big hits, race the buffs, punish the debuffs.',
    '',
    'HEAT: playing cards stokes the meter on the left. Kindle cards',
    'grow stronger with your Heat. At 10 Heat you IGNITE: +2 Energy,',
    'draw 2, attacks deal +50% — but you take 2 damage each turn end.',
    '',
    'Burn ticks down at the enemy\'s turn. Vulnerable takes +50% damage.',
    'Weak deals -25%. After each fight, draft 1 of 3 new cards.',
    'Rest at shrines to heal or upgrade a card. Kill the Cinder King.',
    '',
    'Keys: 1–5 play cards · E end turn · D deck · Esc pause/close',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, 640, 196 + i * 27, FONTS.body, P.parchment);
  });
  button(ctx, run, 560, 636, 160, 50, 'Close', 'help', FONTS.sub, null, P.gold);
}

function drawPause(ctx, run) {
  ctx.fillStyle = 'rgba(8,4,8,0.82)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  text(ctx, 'Paused', 640, 300, FONTS.heading, P.parchment);
  button(ctx, run, 490, 370, 300, 58, 'Resume', 'pause', FONTS.sub, null, P.gold);
  button(ctx, run, 490, 448, 300, 58, 'Restart Run', 'restart', FONTS.sub, null, P.ember);
  button(ctx, run, 490, 526, 300, 58, 'Title Screen', 'toTitle', FONTS.sub, null, P.smoke);
}

function drawEnd(ctx, run, won) {
  drawIcon(ctx, won ? 'crown' : 'smoke', 640, 210, 54, won ? P.gold : P.smoke);
  text(ctx, won ? 'THE SPIRE IS YOURS' : 'THE FIRE TAKES YOU', 640, 310,
    '700 58px Georgia, serif', won ? P.gold : P.blood);
  text(ctx, won
    ? 'The Cinder King is ash on the wind. Dawn breaks over a cold, quiet spire — and every ember in it knows your name.'
    : `You fell on floor ${Math.max(1, run.floor)} of ${RUN.floors}. The spire keeps your cards. It always does.`,
  640, 372, FONTS.sub, P.parchment);
  const s = run.stats;
  const score = s.kills * 100 + run.floor * 250 + s.ignitions * 75 + run.gold + (won ? 2000 : 0);
  const rows = [
    ['Floors climbed', `${Math.max(1, run.floor)} / ${RUN.floors}`],
    ['Enemies slain', `${s.kills}`],
    ['Cards played', `${s.cardsPlayed}`],
    ['Ignitions', `${s.ignitions}`],
    ['Deck size', `${run.deck.length}`],
    ['Relics held', `${run.relics.length}`],
    ['Score', `${score}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 520, 440 + i * 34, FONTS.body, P.parchmentDim, 'right');
    text(ctx, value, 760, 440 + i * 34, FONTS.sub, P.parchment, 'left');
  });
  button(ctx, run, 490, 692, 300, 58, 'Climb Again', 'restart', FONTS.sub, null, P.gold);
}

function drawParticles(ctx, run) {
  run.particles.forEach((p) => {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, run) {
  run.floaters.forEach((f) => {
    const alpha = Math.max(0, 1 - f.t / f.life);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 6;
    text(ctx, f.text, f.x, f.y - f.t * 56, `700 ${f.size}px Georgia, serif`, f.color);
    ctx.restore();
  });
}
