(() => {
  /**
   * Level Manager (Level 1: Tutorial Room / Level 2: Calving Fjord):
   * Guides new players through alignment, boundary tracing, and exact-area
   * capture in a calm obstacle-free tutorial before unlocking Level 2.
   */
  const state = {
    current: 1,
    hasMoved: false,
    hasTraced: false,
    hasCapturedExact: false,
  };

  function setLevel(level) {
    state.current = level >= 2 ? 2 : 1;
    if (window.IcebergManager) {
      window.IcebergManager.setLevel(state.current);
    }
    if (state.current === 1) {
      state.hasMoved = false;
      state.hasTraced = false;
      state.hasCapturedExact = false;
    }
  }

  function markMoved() {
    state.hasMoved = true;
  }

  function markTraced() {
    state.hasTraced = true;
  }

  function markExactCapture() {
    state.hasCapturedExact = true;
  }

  function getTutorialHint() {
    if (state.current !== 1) {
      return "Level 2: Calving icebergs active! Navigate carefully & match exact target.";
    }
    if (!state.hasMoved) {
      return "Step 1: Move with WASD / Arrows (hold Shift for precision, G for grid snap).";
    }
    if (!state.hasTraced) {
      return "Step 2: Press Space or drag mouse to trace the highlighted 4×3 guide box (12 cells).";
    }
    if (!state.hasCapturedExact) {
      return "Step 3: Close the loop near START (or press C) to capture exactly 12 cells.";
    }
    return "Tutorial complete! Press N to advance to Level 2 (Calving Icebergs).";
  }

  function renderGuideBox(ctx, cellSize) {
    if (state.current !== 1 || state.hasCapturedExact) return;
    // Highlight a clean 4×3 = 12-cell tutorial zone in the open west fjord
    const x = 3 * cellSize;
    const y = 4 * cellSize;
    const w = 4 * cellSize;
    const h = 3 * cellSize;

    ctx.save();
    ctx.fillStyle = "rgba(82, 209, 198, 0.06)";
    ctx.strokeStyle = "rgba(82, 209, 198, 0.55)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);

    ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = "rgba(176, 238, 232, 0.85)";
    ctx.fillText("GUIDE: 4×3 = 12 cells", x + 8, y - 8);
    ctx.restore();
  }

  function renderBanner(ctx, w) {
    const text = getTutorialHint();
    ctx.save();
    ctx.font = '500 12.5px "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    const boxW = tw + 28;
    const boxH = 30;
    const x = (w - boxW) * 0.5;
    const y = 14;

    ctx.fillStyle = "rgba(9, 24, 33, 0.84)";
    ctx.strokeStyle =
      state.current === 1
        ? "rgba(82, 209, 198, 0.45)"
        : "rgba(240, 203, 120, 0.55)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, boxW, boxH, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#e6f4f7";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w * 0.5, y + boxH * 0.5);
    ctx.restore();
  }

  window.LevelManager = {
    state,
    setLevel,
    markMoved,
    markTraced,
    markExactCapture,
    renderGuideBox,
    renderBanner,
  };
})();
