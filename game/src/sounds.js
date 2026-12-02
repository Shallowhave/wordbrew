// Wordbrew's sound: tiny synthesized blips, no audio files. The context
// is created on the first user gesture (browsers demand it) and a mute
// toggle in the header silences it.
let context = null;
let muted = false;

function audio() {
  if (muted) return null;
  try {
    if (!context) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function blip(freq, seconds, type, gain) {
  const ctx = audio();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish; a failure must never break the game.
  }
}

export function soundPick() {
  blip(520, 0.07, 'triangle', 0.08);
}

export function soundBrew() {
  blip(392, 0.12, 'sine', 0.1);
  setTimeout(() => blip(587, 0.16, 'sine', 0.1), 70);
  setTimeout(() => blip(784, 0.2, 'sine', 0.08), 140);
}

export function soundDud() {
  blip(160, 0.18, 'sawtooth', 0.05);
}

export function soundRecipe() {
  blip(659, 0.1, 'triangle', 0.09);
  setTimeout(() => blip(880, 0.18, 'triangle', 0.09), 90);
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
