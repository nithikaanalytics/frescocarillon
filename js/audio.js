(function (global) {
  "use strict";

  let audioCtx = null;
  let masterGain = null;
  let volume = 0.6;
  let muted = false;

  function ensureContext() {
    if (audioCtx) {
      if (audioCtx.state === "suspended" && typeof audioCtx.resume === "function") {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    }

    const AudioCtor = global.AudioContext || global.webkitAudioContext;
    if (!AudioCtor) return null;

    try {
      audioCtx = new AudioCtor();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = muted ? 0 : volume;
      masterGain.connect(audioCtx.destination);
      return audioCtx;
    } catch (_err) {
      return null;
    }
  }

  function setVolume(val) {
    volume = Math.max(0, Math.min(1, Number(val) || 0));
    if (masterGain && audioCtx) {
      masterGain.gain.setValueAtTime(muted ? 0 : volume, audioCtx.currentTime);
    }
    return volume;
  }

  function setMuted(isMuted) {
    muted = Boolean(isMuted);
    if (masterGain && audioCtx) {
      masterGain.gain.setValueAtTime(muted ? 0 : volume, audioCtx.currentTime);
    }
    return muted;
  }

  function playTone(freq, startOffset, duration, type, peakGain) {
    const ctx = ensureContext();
    if (!ctx || !masterGain || muted || volume <= 0) return;

    const now = ctx.currentTime + (startOffset || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain || 0.35, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playBell(frequency) {
    const f = frequency || 329.63;
    playTone(f, 0, 1.15, "sine", 0.38);
    playTone(f * 2.0, 0, 0.7, "triangle", 0.14);
    playTone(f * 3.0, 0, 0.38, "sine", 0.07);
  }

  function playChord() {
    playTone(261.63, 0.0, 0.9, "triangle", 0.24);
    playTone(329.63, 0.08, 0.95, "triangle", 0.24);
    playTone(392.0, 0.16, 1.05, "triangle", 0.26);
    playTone(523.25, 0.24, 1.25, "sine", 0.22);
  }

  function playGateOpen() {
    playTone(146.83, 0.0, 0.65, "sawtooth", 0.12);
    playTone(220.0, 0.1, 0.75, "triangle", 0.18);
  }

  function playTileCrumble() {
    const ctx = ensureContext();
    if (!ctx || !masterGain || muted || volume <= 0) return;

    const duration = 0.28;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 520;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    noise.start(ctx.currentTime);
    noise.stop(ctx.currentTime + duration);
  }

  function playVictory() {
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((freq, idx) => {
      playTone(freq, idx * 0.09, 1.1, "triangle", 0.22);
    });
  }

  global.FrescoAudio = {
    getVolume: () => volume,
    isMuted: () => muted,
    setVolume,
    setMuted,
    playBell,
    playChord,
    playGateOpen,
    playTileCrumble,
    playVictory,
  };
})(window);
