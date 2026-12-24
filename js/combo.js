(() => {
  /**
   * Combo Chain Mechanics:
   * Tracks consecutive exact territory captures, awards escalating score
   * multipliers, and renders animated floating feedback callouts.
   */
  const state = {
    combo: 0,
    bestCombo: 0,
    score: 0,
    popups: [], // { x, y, text, color, life, maxLife }
  };

  function spawnPopup(x, y, text, color = "#52d1c6") {
    state.popups.push({
      x,
      y,
      text,
      color,
      life: 0,
      maxLife: 1.25,
    });
  }

  function registerSuccess(x, y, cleanBonus = false) {
    state.combo += 1;
    if (state.combo > state.bestCombo) {
      state.bestCombo = state.combo;
    }
    const basePoints = cleanBonus ? 150 : 100;
    const earned = basePoints * state.combo;
    state.score += earned;

    const label =
      state.combo > 1
        ? `${state.combo}x COMBO! +${earned}`
        : `EXACT! +${earned}`;
    spawnPopup(x, y, label, state.combo > 1 ? "#f0cb78" : "#52d1c6");
    return { earned, combo: state.combo };
  }

  function registerMiss(x, y) {
    if (state.combo > 0) {
      spawnPopup(x, y, "COMBO BROKEN", "#f07c7c");
    }
    state.combo = 0;
  }

  function reset() {
    state.combo = 0;
    state.bestCombo = 0;
    state.score = 0;
    state.popups = [];
  }

  function update(dt) {
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      const p = state.popups[i];
      p.life += dt;
      p.y -= 36 * dt;
      if (p.life >= p.maxLife) {
        state.popups.splice(i, 1);
      }
    }
  }

  function render(ctx) {
    if (state.popups.length === 0) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    state.popups.forEach((p) => {
      const t = p.life / p.maxLife;
      const alpha = Math.max(0, 1 - t);
      const scale = t < 0.15 ? 0.8 + (t / 0.15) * 0.35 : 1.15 - (t - 0.15) * 0.18;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.scale(scale, scale);

      ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
      ctx.strokeStyle = "rgba(5, 16, 24, 0.85)";
      ctx.lineWidth = 4;
      ctx.strokeText(p.text, 0, 0);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, 0, 0);
      ctx.restore();
    });

    ctx.restore();
  }

  window.ComboChain = {
    state,
    registerSuccess,
    registerMiss,
    spawnPopup,
    reset,
    update,
    render,
  };
})();
