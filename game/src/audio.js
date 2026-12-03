// Synthesised WebAudio only — zero audio files. An engine hum that
// follows the speed, a skid of filtered noise, and short blips for the
// gates, the lap, the void and the finish fanfare. M mutes everything.

export function createSynthEngineAudio() {
  return {
    ctx: null,
    master: null,
    engine: null,
    engineFilter: null,
    engineGain: null,
    muted: false,
    started: false,
  };
}

function ensureWebAudioContext(audio) {
  if (audio.ctx) return true;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.5;
    audio.master.connect(audio.ctx.destination);
    audio.engine = audio.ctx.createOscillator();
    audio.engine.type = 'sawtooth';
    audio.engine.frequency.value = 60;
    audio.engineFilter = audio.ctx.createBiquadFilter();
    audio.engineFilter.type = 'lowpass';
    audio.engineFilter.frequency.value = 400;
    audio.engineGain = audio.ctx.createGain();
    audio.engineGain.gain.value = 0;
    audio.engine.connect(audio.engineFilter);
    audio.engineFilter.connect(audio.engineGain);
    audio.engineGain.connect(audio.master);
    audio.engine.start();
    audio.started = true;
    return true;
  } catch {
    return false;
  }
}

export function unlockAudio(audio) {
  if (ensureWebAudioContext(audio) && audio.ctx.state === 'suspended') {
    audio.ctx.resume().catch(() => {});
  }
}

export function setEngineSound(audio, speedNorm, racing) {
  if (!audio.ctx || !audio.started) return;
  const t = audio.ctx.currentTime;
  audio.engine.frequency.setTargetAtTime(60 + speedNorm * 160, t, 0.08);
  audio.engineFilter.frequency.setTargetAtTime(300 + speedNorm * 1400, t, 0.1);
  audio.engineGain.gain.setTargetAtTime(racing ? 0.05 + speedNorm * 0.06 : 0, t, 0.1);
}

function playSynthBlip(audio, freq, when, dur, type, vol) {
  if (!audio.ctx || !audio.started) return;
  try {
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, audio.ctx.currentTime + when);
    gain.gain.linearRampToValueAtTime(vol || 0.2, audio.ctx.currentTime + when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + when + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(audio.ctx.currentTime + when);
    osc.stop(audio.ctx.currentTime + when + dur + 0.05);
  } catch {
    // Headless or locked-down audio: the game plays on silently.
  }
}

export function playGateChime(audio) {
  unlockAudio(audio);
  playSynthBlip(audio, 660, 0, 0.12, 'sine', 0.22);
  playSynthBlip(audio, 880, 0.09, 0.18, 'sine', 0.22);
}

export function playLapArpeggio(audio) {
  unlockAudio(audio);
  [523, 659, 784, 1047].forEach((f, i) => playSynthBlip(audio, f, i * 0.09, 0.16, 'triangle', 0.2));
}

export function playVoidBuzz(audio) {
  unlockAudio(audio);
  playSynthBlip(audio, 110, 0, 0.35, 'square', 0.16);
  playSynthBlip(audio, 98, 0.12, 0.35, 'square', 0.14);
}

export function playFinishFanfare(audio) {
  unlockAudio(audio);
  [523, 659, 784, 1047, 1319].forEach((f, i) => playSynthBlip(audio, f, i * 0.11, 0.3, 'triangle', 0.22));
}

export function playBoostSweep(audio) {
  unlockAudio(audio);
  if (!audio.ctx || !audio.started) return;
  try {
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, audio.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, audio.ctx.currentTime + 0.4);
    gain.gain.setValueAtTime(0.18, audio.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start();
    osc.stop(audio.ctx.currentTime + 0.5);
  } catch {
    // Silent is fine.
  }
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master) audio.master.gain.value = muted ? 0 : 0.5;
}
