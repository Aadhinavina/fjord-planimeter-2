(() => {
  /**
   * Countdown Timer System:
   * Tracks remaining gameplay time, formats display text, and signals
   * when time expires to trigger Game Over.
   */
  // Balanced for medium difficulty
  const DEFAULT_DURATION = 45;
  const MAX_TIME = 90;

  const state = {
    duration: DEFAULT_DURATION,
    maxTime: MAX_TIME,
    remaining: DEFAULT_DURATION,
    running: false,
    expired: false,
    bonusFlash: 0, // seconds remaining for HUD bonus highlight
    lastBonus: 0,
  };

  function reset(duration = DEFAULT_DURATION) {
    state.duration = duration;
    state.remaining = duration;
    state.running = false;
    state.expired = false;
    state.bonusFlash = 0;
    state.lastBonus = 0;
  }

  function addBonus(seconds) {
    if (seconds <= 0 || state.expired) return 0;
    const before = state.remaining;
    state.remaining = Math.min(state.maxTime, state.remaining + seconds);
    const actual = Math.round(state.remaining - before);
    state.lastBonus = actual;
    state.bonusFlash = 1.4;
    return actual;
  }

  function start() {
    if (state.remaining <= 0) {
      reset(state.duration);
    }
    state.running = true;
    state.expired = false;
  }

  function stop() {
    state.running = false;
  }

  function update(dt) {
    if (state.bonusFlash > 0) {
      state.bonusFlash = Math.max(0, state.bonusFlash - dt);
    }
    if (!state.running || state.expired) return false;
    state.remaining = Math.max(0, state.remaining - dt);
    if (state.remaining <= 0) {
      state.running = false;
      state.expired = true;
      return true; // Just expired this frame
    }
    return false;
  }

  function formatTime() {
    const secs = Math.max(0, state.remaining);
    const whole = Math.floor(secs);
    const tenths = Math.floor((secs - whole) * 10);
    return `${String(whole).padStart(2, "0")}.${tenths}s`;
  }

  window.CountdownTimer = {
    state,
    reset,
    start,
    stop,
    addBonus,
    update,
    formatTime,
  };
})();
