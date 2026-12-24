(() => {
  /**
   * Procedural Web Audio SFX (zero external audio assets required).
   * Automatically unlocks on the first user interaction and supports muting.
   */
  let ctx = null;
  const state = { muted: false };

  function ensureContext() {
    if (state.muted) return null;
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, slideTo = null) {
    const audio = ensureContext();
    if (!audio) return;
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(audio.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  window.SoundFX = {
    state,
    toggleMute() {
      state.muted = !state.muted;
      return state.muted;
    },
    traceStart() {
      playTone(440, 0.08, "triangle", 0.05, 520);
    },
    exactMatch(combo = 1) {
      const base = 440 + Math.min(combo, 6) * 55;
      playTone(base, 0.14, "sine", 0.09);
      setTimeout(() => playTone(base * 1.25, 0.18, "sine", 0.08), 80);
    },
    miss() {
      playTone(220, 0.18, "sawtooth", 0.05, 165);
    },
    collision() {
      playTone(125, 0.14, "square", 0.06, 70);
    },
    levelClear() {
      [523, 659, 784].forEach((f, idx) => {
        setTimeout(() => playTone(f, 0.22, "triangle", 0.08), idx * 95);
      });
    },
    victory() {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => playTone(f, 0.28, "triangle", 0.09), idx * 100);
      });
    },
    defeat() {
      [330, 277, 220].forEach((f, idx) => {
        setTimeout(() => playTone(f, 0.24, "sine", 0.07), idx * 130);
      });
    },
  };
})();
