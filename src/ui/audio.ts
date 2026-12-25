// Tiny Web Audio synth: every sound is generated, no audio files.
// Off by default; the preference is stored locally.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = localStorage.getItem('ns-sound') === 'on';

function ensure() {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.18;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, dur = 0.08, type: OscillatorType = 'triangle', gain = 0.5, slideTo?: number, delay = 0) {
  if (!enabled) return;
  const c = ensure();
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  get enabled() { return enabled; },
  set(on: boolean) {
    enabled = on;
    localStorage.setItem('ns-sound', on ? 'on' : 'off');
    if (on) { ensure(); tone(660, 0.12, 'sine', 0.4, 990); }
  },
  hover() { tone(1400, 0.03, 'sine', 0.12); },
  click() { tone(520, 0.06, 'square', 0.12, 380); },
  open() { tone(330, 0.16, 'triangle', 0.35, 660); },
  close() { tone(660, 0.14, 'triangle', 0.3, 330); },
};
