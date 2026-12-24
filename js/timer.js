(() => {
  /**
   * Countdown Timer System:
   * Tracks remaining gameplay time, formats display text, and signals
   * when time expires to trigger Game Over.
   */
  const DEFAULT_DURATION = 60;

  const state = {
    duration: DEFAULT_DURATION,
    remaining: DEFAULT_DURATION,
    running: false,
    expired: false,
  };

  function reset(duration = DEFAULT_DURATION) {
    state.duration = duration;
    state.remaining = duration;
    state.running = false;
    state.expired = false;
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
    update,
    formatTime,
  };
})();
