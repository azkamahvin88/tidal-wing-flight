// TIDAL WING — procedural WebAudio: engine hum that follows the throttle,
// ring chimes, splashes, stall warnings and a little fanfare. No files,
// no network; the context only starts after a real user gesture.

export function createAudioEngine() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windSource = null;
  let windGain = null;
  let muted = false;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    ctx = new AudioCtor();
    // Engine: two detuned saws through a lowpass, pitch tracks throttle.
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.value = 31;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.7;
    engineOsc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(ctx.destination);
    engineOsc.start();
    sub.start();
    engineOsc._sub = sub;
    engineOsc._filter = filter;
    // Wind: looping filtered noise, gain follows airspeed.
    const noiseLength = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) data[i] = Math.random() * 2 - 1;
    windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 900;
    windFilter.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(ctx.destination);
    windSource.start();
    return true;
  }

  function tone(freq, startOffset, duration, type = 'sine', volume = 0.16) {
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + startOffset;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
  }

  function noiseBurst(duration, volume, filterFreq) {
    if (!ctx || muted) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
      return muted;
    },
    updateEngine(throttle, speedKt, flying) {
      if (!ctx || !engineOsc) return;
      const now = ctx.currentTime;
      const rpm = 58 + throttle * 118;
      engineOsc.frequency.setTargetAtTime(rpm, now, 0.08);
      engineOsc._sub.frequency.setTargetAtTime(rpm / 2, now, 0.08);
      engineOsc._filter.frequency.setTargetAtTime(380 + throttle * 900, now, 0.1);
      const target = muted || !flying ? 0 : 0.028 + throttle * 0.075;
      engineGain.gain.setTargetAtTime(target, now, 0.12);
      const windTarget = muted || !flying ? 0 : Math.min(0.09, Math.max(0, (speedKt - 45) / 1600));
      windGain.gain.setTargetAtTime(windTarget, now, 0.2);
    },
    chime() {
      tone(880, 0, 0.32, 'sine', 0.18);
      tone(1318, 0.09, 0.42, 'sine', 0.16);
      tone(1760, 0.18, 0.5, 'triangle', 0.1);
    },
    drop() {
      tone(520, 0, 0.16, 'triangle', 0.12);
      tone(340, 0.1, 0.22, 'triangle', 0.1);
    },
    splash() {
      noiseBurst(0.55, 0.24, 1400);
    },
    thud() {
      noiseBurst(0.28, 0.3, 320);
      tone(64, 0, 0.3, 'sine', 0.24);
    },
    warn() {
      tone(1175, 0, 0.14, 'square', 0.055);
      tone(1175, 0.18, 0.14, 'square', 0.055);
    },
    crash() {
      noiseBurst(1.1, 0.4, 700);
      tone(48, 0, 1.0, 'sine', 0.3);
    },
    click() {
      tone(660, 0, 0.09, 'triangle', 0.1);
    },
    fanfare() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((freq, i) => tone(freq, i * 0.14, 0.42, 'triangle', 0.17));
    },
  };
}
