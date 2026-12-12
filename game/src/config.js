// Emberfall — shared layout, palette and tuning constants.

export const VIEW = { w: 1280, h: 800 };

export const PALETTE = {
  ink: '#1a0f14',
  bgDeep: '#120a0e',
  bgMid: '#241019',
  panel: '#2e1620',
  panelEdge: '#5a2c3a',
  parchment: '#f3e2c7',
  parchmentDim: '#cdb28f',
  ember: '#ff7a2f',
  emberHot: '#ffb347',
  emberDeep: '#c63d1e',
  gold: '#f2c14e',
  teal: '#3fa7a0',
  violet: '#9b6dd6',
  blood: '#d64550',
  leaf: '#7fb069',
  steel: '#9fb4c7',
  smoke: '#8d7d8a',
};

export const CARD_COLORS = {
  attack: { face: '#4a1f1f', edge: '#e0654a', gem: '#ff7a2f', label: 'ATTACK' },
  skill: { face: '#17383a', edge: '#3fa7a0', gem: '#57c7bd', label: 'SKILL' },
  power: { face: '#33204d', edge: '#9b6dd6', gem: '#c39bf0', label: 'POWER' },
  curse: { face: '#26202a', edge: '#6b5b73', gem: '#8d7d8a', label: 'CURSE' },
};

export const RARITY_COLORS = {
  starter: '#cdb28f',
  common: '#e8e3d8',
  uncommon: '#57c7bd',
  rare: '#f2c14e',
  curse: '#8d7d8a',
};

export const RUN = {
  floors: 15,
  maxHp: 72,
  startGold: 99,
  handSize: 5,
  energy: 3,
  heatMax: 10,
  potionSlots: 3,
};

export const FONTS = {
  title: '700 92px Georgia, "Times New Roman", serif',
  heading: '700 34px Georgia, "Times New Roman", serif',
  sub: '600 20px Georgia, serif',
  body: '16px Georgia, serif',
  small: '13px Georgia, serif',
  cardName: '700 16px Georgia, serif',
  cardText: '14px Georgia, serif',
  number: '700 22px Georgia, serif',
  bigNumber: '700 40px Georgia, serif',
};
