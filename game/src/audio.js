// Synthesized sound: no audio files, just WebAudio embers — card snaps,
// hits, ignition roars and a low spire drone under it all.

let ctx = null;
let master = null;
let droneStarted = false;

function ensure() {
  if (ctx) return true;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  } catch { return false; }
  return true;
}

function tone(freq, dur, type = 'sine', gain = 0.5, slideTo = null, delay = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain = 0.4, freq = 900, delay = 0) {
  if (!ensure()) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

export function startDrone() {
  if (droneStarted || !ensure()) return;
  droneStarted = true;
  const osc = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'triangle'; osc.frequency.value = 55;
  osc2.type = 'sine'; osc2.frequency.value = 82.5;
  g.gain.value = 0.045;
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(g.gain);
  osc.connect(g); osc2.connect(g); g.connect(master);
  osc.start(); osc2.start(); lfo.start();
}

export function sfx(name) {
  if (!ensure()) return;
  if (ctx.state === 'suspended') ctx.resume();
  switch (name) {
    case 'card': noise(0.09, 0.25, 2400); tone(520, 0.08, 'triangle', 0.18, 760); break;
    case 'hit': noise(0.14, 0.5, 700); tone(160, 0.16, 'square', 0.22, 70); break;
    case 'heavy': noise(0.28, 0.65, 420); tone(110, 0.3, 'square', 0.3, 45); break;
    case 'block': tone(340, 0.14, 'triangle', 0.3, 260); noise(0.08, 0.2, 1800); break;
    case 'hurt': tone(220, 0.22, 'sawtooth', 0.26, 110); noise(0.16, 0.35, 500); break;
    case 'kill': tone(660, 0.16, 'triangle', 0.3, 990); tone(990, 0.24, 'triangle', 0.26, 1320, 0.09); noise(0.3, 0.3, 600); break;
    case 'ignite': noise(0.7, 0.55, 500); tone(90, 0.7, 'sawtooth', 0.22, 320); tone(440, 0.4, 'triangle', 0.2, 880, 0.1); break;
    case 'heal': tone(523, 0.25, 'sine', 0.24); tone(784, 0.35, 'sine', 0.22, null, 0.12); break;
    case 'potion': tone(400, 0.18, 'sine', 0.26, 800); noise(0.12, 0.18, 1500); break;
    case 'debuff': tone(300, 0.3, 'sawtooth', 0.16, 150); break;
    case 'turn': tone(392, 0.12, 'triangle', 0.2); break;
    case 'coin': tone(988, 0.1, 'square', 0.14); tone(1319, 0.18, 'square', 0.14, null, 0.07); break;
    case 'victory': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.26, null, i * 0.13)); break;
    case 'death': tone(220, 1.1, 'sawtooth', 0.24, 55); noise(0.8, 0.3, 300); break;
    case 'click': tone(700, 0.06, 'triangle', 0.16, 900); break;
    default: break;
  }
}
