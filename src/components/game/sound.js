// Tiny Web Audio synth for the game. Every sound is generated, so there are no audio files to load.
let ctx = null;
let master = null;
const KEY = "shipit-sound";

export function readSoundOn() {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

let enabled = readSoundOn();

export function setSoundOn(on) {
  enabled = on;
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* storage unavailable: the choice lasts this visit only */
  }
}

// Browsers only allow audio after a user gesture, so the Play button calls this.
export function unlockAudio() {
  if (!ctx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.16; // quiet: people may be browsing at work
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") ctx.resume();
}

function tone(freq, { at = 0, dur = 0.12, type = "sine", gain = 0.6, slideTo } = {}) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

// Filtered noise sweeping upward: the "whoosh" of a request leaving.
function whoosh(dur = 0.5) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 1.2;
  filter.frequency.setValueAtTime(300, t);
  filter.frequency.exponentialRampToValueAtTime(4000, t + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(0.35, t + dur * 0.4);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(env).connect(master);
  src.start(t);
  src.stop(t + dur);
}

// C major notes: each layer a request passes plays one step higher.
const STEPS = [523.25, 659.25, 783.99, 1046.5];

export const sfx = {
  pick: () => tone(880, { dur: 0.05, type: "triangle", gain: 0.3 }),
  snap: () => {
    tone(660, { dur: 0.06, type: "triangle", gain: 0.4 });
    tone(990, { at: 0.05, dur: 0.08, type: "triangle", gain: 0.4 });
  },
  remove: () => tone(500, { dur: 0.09, type: "triangle", gain: 0.3, slideTo: 300 }),
  ship: () => whoosh(),
  pass: (step) => tone(STEPS[step % STEPS.length], { dur: 0.22, gain: 0.5 }),
  fail: () => tone(170, { dur: 0.35, type: "square", gain: 0.22, slideTo: 70 }),
  win: () =>
    [784, 988, 1318.5].forEach((f, i) => tone(f, { at: i * 0.11, dur: i === 2 ? 0.4 : 0.14, type: "triangle", gain: 0.45 })),
  finish: () =>
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) =>
      tone(f, { at: i * 0.09, dur: i === 4 ? 0.7 : 0.16, type: "triangle", gain: 0.45 }),
    ),
};
