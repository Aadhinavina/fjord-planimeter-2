(() => {
  /**
   * Exact Area Validator:
   * Compares captured territory grid cell count against the current target value,
   * validates exact matches, and provides clear accurate/inaccurate feedback.
   */
  const TARGETS = [12, 20, 28, 36];

  const state = {
    levelIndex: 0,
    targetCells: TARGETS[0],
    capturedCells: 0,
    diff: -TARGETS[0],
    status: "pending", // "pending" | "exact" | "under" | "over"
    message: "",
  };

  function evaluate(capturedCount) {
    state.capturedCells = capturedCount;
    state.diff = capturedCount - state.targetCells;

    if (capturedCount === 0) {
      state.status = "pending";
      state.message = `Target: ${state.targetCells} cells`;
    } else if (capturedCount === state.targetCells) {
      state.status = "exact";
      state.message = `EXACT MATCH! (${capturedCount}/${state.targetCells}) — Press N for next`;
    } else if (capturedCount < state.targetCells) {
      state.status = "under";
      state.message = `Inaccurate: ${Math.abs(state.diff)} under (${capturedCount}/${state.targetCells})`;
    } else {
      state.status = "over";
      state.message = `Inaccurate: ${state.diff} over (${capturedCount}/${state.targetCells}) — Press X to clear`;
    }

    return state.status;
  }

  function nextTarget() {
    state.levelIndex = (state.levelIndex + 1) % TARGETS.length;
    state.targetCells = TARGETS[state.levelIndex];
    return evaluate(0);
  }

  function renderResultBanner(ctx, w, h) {
    if (state.status === "pending") return;

    const isExact = state.status === "exact";
    const bg = isExact
      ? "rgba(18, 66, 56, 0.9)"
      : "rgba(74, 28, 32, 0.9)";
    const border = isExact ? "#52d1c6" : "#f07c7c";
    const textColor = isExact ? "#c8fff0" : "#ffd6d6";

    ctx.save();
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    const textWidth = ctx.measureText(state.message).width;
    const padX = 18;
    const boxW = textWidth + padX * 2;
    const boxH = 34;
    const x = (w - boxW) * 0.5;
    const y = h - boxH - 18;

    ctx.fillStyle = bg;
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.message, w * 0.5, y + boxH * 0.5);
    ctx.restore();
  }

  window.AreaValidator = {
    state,
    evaluate,
    nextTarget,
    renderResultBanner,
  };
})();
