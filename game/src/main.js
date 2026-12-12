// Emberfall — main loop. Canvas fitted to the window at a fixed 1280×800
// stage; the run updates, combat resolves, particles drift, render draws.

import { VIEW } from './config.js';
import { newRun } from './state.js';
import { render } from './render.js';
import { handleAction, handleKey } from './input.js';
import { updateCombat } from './combat.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 900000) + 100000;

let run = newRun(seed);
stageShot(run, params);

const hooks = {
  startRun() {
    const fresh = newRun(seed);
    fresh.screen = 'map';
    run = fresh;
  },
  restart() {
    const fresh = newRun(Math.floor(Math.random() * 900000) + 100000);
    fresh.screen = 'map';
    run = fresh;
  },
};

function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.w, innerHeight / VIEW.h);
  canvas.width = Math.round(VIEW.w * scale * devicePixelRatio);
  canvas.height = Math.round(VIEW.h * scale * devicePixelRatio);
  canvas.style.width = `${Math.round(VIEW.w * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.h * scale)}px`;
  canvas.style.left = `${Math.round((innerWidth - VIEW.w * scale) / 2)}px`;
  canvas.style.top = `${Math.round((innerHeight - VIEW.h * scale) / 2)}px`;
  canvas.style.position = 'fixed';
}
addEventListener('resize', fitCanvas);
fitCanvas();

function toStage(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW.w,
    y: ((event.clientY - rect.top) / rect.height) * VIEW.h,
  };
}

canvas.addEventListener('pointermove', (event) => { run.hover = toStage(event); });
canvas.addEventListener('pointerdown', (event) => {
  const point = toStage(event);
  const regions = run.regions || [];
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (point.x >= r.x && point.x <= r.x + r.w && point.y >= r.y && point.y <= r.y + r.h) {
      handleAction(run, r.action, r.data, hooks);
      return;
    }
  }
});
addEventListener('keydown', (event) => {
  if ([' ', 'ArrowUp', 'ArrowDown'].includes(event.key)) event.preventDefault();
  handleKey(run, event.key, hooks);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!run.paused) {
    run.time += dt;
    run.messageTime = Math.max(0, run.messageTime - dt);
    run.shake = Math.max(0, run.shake - dt);
    updateCombat(run, dt);
    run.particles = run.particles.filter((p) => (p.t += dt) < p.life);
    run.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= 130 * dt;
    });
    run.floaters = run.floaters.filter((f) => (f.t += dt) < f.life);
  }
  const scale = canvas.width / VIEW.w;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  render(ctx, run);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
