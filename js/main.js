(() => {
  const config = window.GAME_CONFIG;
  const canvas = document.getElementById("game-canvas");
  const stage = canvas.parentElement;
  const ctx = canvas.getContext("2d");

  const sizeLabel = document.getElementById("canvas-size-label");
  const levelLabel = document.getElementById("level-label");
  const statusLabel = document.getElementById("status-label");
  const scoreLabel = document.getElementById("score-label");
  const comboLabel = document.getElementById("combo-label");
  const timerLabel = document.getElementById("timer-label");
  const snapLabel = document.getElementById("snap-label");
  const audioLabel = document.getElementById("audio-label");
  const targetLabel = document.getElementById("target-label");
  const captureLabel = document.getElementById("capture-label");
  const cellLabel = document.getElementById("cell-label");
  const traceLabel = document.getElementById("trace-label");
  const fpsLabel = document.getElementById("fps-label");
  const titleOverlay = document.getElementById("title-overlay");
  const startBtn = document.getElementById("start-btn");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const gameoverEyebrow = document.getElementById("gameover-eyebrow");
  const gameoverTitle = document.getElementById("gameover-title");
  const gameoverSummary = document.getElementById("gameover-summary");
  const restartBtn = document.getElementById("restart-btn");
  const levelClearOverlay = document.getElementById("levelclear-overlay");
  const nextLevelBtn = document.getElementById("next-level-btn");

  const state = {
    started: false,
    paused: false,
    gameOver: false,
    victory: false,
    level2Clears: 0,
    width: 0,
    height: 0,
    dpr: 1,
    elapsed: 0,
    lastTime: 0,
    fpsSamples: 0,
    fpsTimer: 0,
    pointer: { x: 0, y: 0, active: false },
    lastCapturedTrace: null,
  };

  /**
   * Configure canvas backing-store dimensions for crisp HiDPI rendering
   * while keeping drawing coordinates in CSS pixels.
   */
  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    const cssWidth = Math.max(1, Math.floor(rect.width));
    const cssHeight = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, config.maxDevicePixelRatio);

    state.width = cssWidth;
    state.height = cssHeight;
    state.dpr = dpr;

    canvas.width = Math.floor(cssWidth * dpr);
    canvas.height = Math.floor(cssHeight * dpr);

    // Reset transform so 1 unit = 1 CSS pixel
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;

    sizeLabel.textContent = `${cssWidth} × ${cssHeight} @${dpr}x`;
    if (window.TerritoryGrid) {
      window.TerritoryGrid.configure(cssWidth, cssHeight, config.gridSpacing);
    }
    if (window.PlayerRig) {
      window.PlayerRig.syncBounds(cssWidth, cssHeight);
    }
  }

  function drawBackground(w, h) {
    const { palette } = config;
    const gradient = ctx.createRadialGradient(
      w * 0.5,
      h * 0.48,
      Math.min(w, h) * 0.05,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    gradient.addColorStop(0, palette.waterShallow);
    gradient.addColorStop(0.55, palette.waterMid);
    gradient.addColorStop(1, palette.waterDeep);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }

  function drawGrid(w, h) {
    const step = config.gridSpacing;
    const { gridLine, gridMajor } = config.palette;

    ctx.save();
    ctx.lineWidth = 1;

    for (let x = 0, i = 0; x <= w; x += step, i += 1) {
      ctx.strokeStyle = i % 4 === 0 ? gridMajor : gridLine;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }

    for (let y = 0, i = 0; y <= h; y += step, i += 1) {
      ctx.strokeStyle = i % 4 === 0 ? gridMajor : gridLine;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawFjordPreview(w, h, time) {
    const { palette } = config;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const rx = Math.min(w, h) * 0.34;
    const ry = Math.min(w, h) * 0.24;

    // Subtle animated contour rings representing fjord bathymetry
    ctx.save();
    ctx.strokeStyle = palette.contourLine;
    ctx.lineWidth = 1.25;

    for (let ring = 1; ring <= 4; ring += 1) {
      const scale = 0.55 + ring * 0.22;
      const pulse = Math.sin(time * 0.9 - ring * 0.6) * 4;
      ctx.beginPath();
      const segments = 72;
      for (let i = 0; i <= segments; i += 1) {
        const theta = (i / segments) * Math.PI * 2;
        const wobble =
          Math.sin(theta * 3 + ring * 0.5) * 14 +
          Math.cos(theta * 5 - time * 0.35) * 6;
        const px = cx + Math.cos(theta) * (rx * scale + wobble + pulse);
        const py = cy + Math.sin(theta) * (ry * scale + wobble * 0.65);
        if (i === 0) {
          ctx.moveTo(px, py);
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Center fjord basin silhouette
    ctx.beginPath();
    const segments = 72;
    for (let i = 0; i <= segments; i += 1) {
      const theta = (i / segments) * Math.PI * 2;
      const wobble = Math.sin(theta * 3) * 16 + Math.cos(theta * 2) * 10;
      const px = cx + Math.cos(theta) * (rx * 0.48 + wobble);
      const py = cy + Math.sin(theta) * (ry * 0.48 + wobble * 0.7);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.fillStyle = palette.landFill;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = palette.landStroke;
    ctx.stroke();

    ctx.restore();
  }

  function drawPointerCrosshair(w, h) {
    if (!state.started || !state.pointer.active) {
      return;
    }
    const { x, y } = state.pointer;
    ctx.save();
    ctx.strokeStyle = config.palette.crosshair;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);

    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = config.palette.textMuted;
    ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillText(`${Math.round(x)}, ${Math.round(y)}`, x + 10, y - 10);
    ctx.restore();
  }

  function getWheelPosition() {
    return window.PlayerRig.getAlignedWheelPosition(config.gridSpacing);
  }

  function renderAlignmentReticle(ctx) {
    if (!state.started) return;
    const wheel = getWheelPosition();
    const snapped = window.PlayerRig.state.gridSnap;
    const valid = window.PlayerRig.state.alignmentValid;
    if (!snapped && valid) return;

    ctx.save();
    ctx.strokeStyle = valid ? "rgba(82, 209, 198, 0.75)" : "rgba(240, 124, 124, 0.9)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(wheel.x, wheel.y, 12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(wheel.x - 16, wheel.y);
    ctx.lineTo(wheel.x + 16, wheel.y);
    ctx.moveTo(wheel.x, wheel.y - 16);
    ctx.lineTo(wheel.x, wheel.y + 16);
    ctx.stroke();
    ctx.restore();
  }

  function render() {
    const { width, height, elapsed } = state;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    window.CollisionSystem.applyShake(ctx);
    window.FjordEnvironment.render(
      ctx,
      width,
      height,
      elapsed,
      config.palette,
      window.LevelManager.state.current
    );
    window.IcebergManager.render(ctx, width, height, elapsed);
    window.TerritoryGrid.render(ctx, width, height, config.palette);
    window.LevelManager.renderGuideBox(ctx, config.gridSpacing);
    window.BoundaryTracer.render(ctx, elapsed);
    window.PlayerRig.render(ctx);
    window.CollisionSystem.renderFeedback(ctx, window.PlayerRig.state);
    renderAlignmentReticle(ctx);
    window.ComboChain.render(ctx);
    drawPointerCrosshair(width, height);
    ctx.restore();
    if (state.started) {
      window.LevelManager.renderBanner(ctx, width);
    }
    window.AreaValidator.renderResultBanner(ctx, width, height);
  }

  function frame(timestamp) {
    if (!state.lastTime) {
      state.lastTime = timestamp;
    }
    const dt = Math.min((timestamp - state.lastTime) / 1000, 0.1);
    state.lastTime = timestamp;
    state.elapsed += dt;

    if (state.started && !state.gameOver && !state.paused) {
      const justExpired = window.CountdownTimer.update(dt);
      if (justExpired) {
        state.gameOver = true;
        state.victory = false;
        window.BoundaryTracer.finishTrace(false);
        const cap = window.TerritoryGrid.state.captured.size;
        const tgt = window.AreaValidator.state.targetCells;
        gameoverEyebrow.textContent = "Time Expired";
        gameoverTitle.textContent = "Defeat";
        gameoverSummary.textContent = `Captured ${cap} of ${tgt} target cells. Final Score: ${window.ComboChain.state.score} • Best Combo: ${window.ComboChain.state.bestCombo}x.`;
        window.SoundFX.defeat();
        gameoverOverlay.classList.remove("is-hidden");
      }
    }

    const tState = window.CountdownTimer.state;
    timerLabel.textContent =
      tState.bonusFlash > 0 && tState.lastBonus > 0
        ? `Time: ${window.CountdownTimer.formatTime()} (+${tState.lastBonus}s)`
        : `Time: ${window.CountdownTimer.formatTime()}`;
    timerLabel.classList.toggle("is-exact", tState.bonusFlash > 0);
    timerLabel.classList.toggle(
      "is-inaccurate",
      tState.bonusFlash <= 0 && tState.remaining <= 10 && state.started
    );

    window.PlayerRig.update(dt, state.width, state.height, state.started && !state.gameOver && !state.paused);
    if (state.started && window.PlayerRig.state.distance > 12) {
      window.LevelManager.markMoved();
    }
    window.IcebergManager.update(dt, state.width, state.height, state.elapsed);
    const obstacles = window.FjordEnvironment.getObstacles(
      state.width,
      state.height,
      state.elapsed
    );
    const bergObstacles = window.IcebergManager.getObstacles(
      state.width,
      state.height,
      state.elapsed
    );
    obstacles.floes.push(...bergObstacles);
    const hitObstacle = window.CollisionSystem.resolve(
      window.PlayerRig.state,
      obstacles,
      dt
    );
    if (hitObstacle && state.started) {
      window.SoundFX.collision();
      window.ComboChain.spawnPopup(
        window.PlayerRig.state.x,
        window.PlayerRig.state.y - 30,
        "OBSTACLE!",
        "#f07c7c"
      );
    }
    if (window.BoundaryTracer.state.tracing) {
      window.LevelManager.markTraced();
    }
    if (window.BoundaryTracer.state.tracing && window.BoundaryTracer.state.mode === "keyboard") {
      const wheel = getWheelPosition();
      window.BoundaryTracer.addPoint(wheel.x, wheel.y);
    }

    // Automatically capture enclosed grid cells once a boundary closes
    const tracerState = window.BoundaryTracer.state;
    if (tracerState.closed && tracerState.points !== state.lastCapturedTrace) {
      window.TerritoryGrid.capturePolygon(tracerState.points);
      state.lastCapturedTrace = tracerState.points;

      const evalStatus = window.AreaValidator.evaluate(
        window.TerritoryGrid.state.captured.size
      );
      const px = window.PlayerRig.state.x;
      const py = window.PlayerRig.state.y - 28;
      if (evalStatus === "exact") {
        window.LevelManager.markExactCapture();
        const result = window.ComboChain.registerSuccess(px, py, true);
        window.SoundFX.exactMatch(result.combo);
        const bonusSecs = 5 + Math.min(result.combo - 1, 4) * 2;
        const added = window.CountdownTimer.addBonus(bonusSecs);
        window.ComboChain.spawnPopup(
          px,
          py - 24,
          `+${added}s BONUS`,
          "#b8ffea"
        );
        if (window.LevelManager.state.current === 1) {
          state.paused = true;
          window.SoundFX.levelClear();
          levelClearOverlay.classList.remove("is-hidden");
        } else {
          state.level2Clears += 1;
          if (state.level2Clears >= 3) {
            state.gameOver = true;
            state.victory = true;
            window.CountdownTimer.stop();
            window.SoundFX.victory();
            gameoverEyebrow.textContent = "Fjord Mastered";
            gameoverTitle.textContent = "Victory!";
            gameoverSummary.textContent = `Final Score: ${window.ComboChain.state.score} • Best Combo: ${window.ComboChain.state.bestCombo}x • Time Left: ${window.CountdownTimer.formatTime()}.`;
            gameoverOverlay.classList.remove("is-hidden");
          }
        }
      } else if (evalStatus === "over" || evalStatus === "under") {
        window.SoundFX.miss();
        window.ComboChain.registerMiss(px, py);
      }
    }

    window.ComboChain.update(dt);
    scoreLabel.textContent = `Score: ${window.ComboChain.state.score}`;
    comboLabel.textContent = `Combo: ${window.ComboChain.state.combo}x`;
    comboLabel.classList.toggle("is-exact", window.ComboChain.state.combo > 0);

    window.TerritoryGrid.update(
      window.PlayerRig.state.x,
      window.PlayerRig.state.y,
      state.pointer,
      state.started
    );
    const activeCell = window.TerritoryGrid.state.activeCell;
    if (activeCell) {
      cellLabel.textContent = `Cell ${activeCell.label}`;
    }
    const capturedCount = window.TerritoryGrid.state.captured.size;
    const status = window.AreaValidator.evaluate(capturedCount);
    targetLabel.textContent = `Target: ${window.AreaValidator.state.targetCells}`;
    captureLabel.textContent = `Captured: ${capturedCount}`;
    captureLabel.classList.toggle("is-exact", status === "exact");
    captureLabel.classList.toggle(
      "is-inaccurate",
      status === "under" || status === "over"
    );
    traceLabel.textContent = window.BoundaryTracer.getStatusText();

    // Update live player status indicator
    const pState = window.PlayerRig.state;
    const isMoving = Math.hypot(pState.vx, pState.vy) > 12;
    let statusText = "Ready";
    let statusKind = "normal";
    if (state.gameOver) {
      statusText = "Game Over";
      statusKind = "warn";
    } else if (!pState.alignmentValid || window.CollisionSystem.state.flashTimer > 0) {
      statusText = "Blocked";
      statusKind = "warn";
    } else if (window.BoundaryTracer.state.tracing) {
      statusText = pState.precisionMode ? "Tracing (Precision)" : "Tracing";
      statusKind = "good";
    } else if (pState.precisionMode) {
      statusText = "Precision";
      statusKind = "good";
    } else if (isMoving) {
      statusText = "Moving";
    }
    statusLabel.textContent = `Status: ${statusText}`;
    statusLabel.classList.toggle("is-exact", statusKind === "good");
    statusLabel.classList.toggle("is-inaccurate", statusKind === "warn");

    // Update FPS readout ~twice per second
    state.fpsSamples += 1;
    state.fpsTimer += dt;
    if (state.fpsTimer >= 0.5) {
      const fps = Math.round(state.fpsSamples / state.fpsTimer);
      fpsLabel.textContent = `${fps} FPS`;
      state.fpsSamples = 0;
      state.fpsTimer = 0;
    }

    render();
    requestAnimationFrame(frame);
  }

  // Events
  window.addEventListener("resize", resizeCanvas);

  function startLevel2() {
    state.paused = false;
    state.level2Clears = 0;
    levelClearOverlay.classList.add("is-hidden");
    window.TerritoryGrid.clearCaptured();
    window.BoundaryTracer.reset();
    state.lastCapturedTrace = null;
    window.AreaValidator.nextTarget();
    window.LevelManager.setLevel(2);
    levelLabel.textContent = "L2: Finale";
    levelLabel.classList.add("is-inaccurate");
    window.CountdownTimer.reset(38);
    window.CountdownTimer.start();
    window.ComboChain.spawnPopup(
      state.width * 0.5,
      state.height * 0.35,
      "LEVEL 2: HIGH-PRESSURE FINALE",
      "#f0cb78"
    );
    canvas.focus();
  }

  function restartGame() {
    state.gameOver = false;
    state.victory = false;
    state.paused = false;
    state.level2Clears = 0;
    state.lastCapturedTrace = null;
    window.TerritoryGrid.clearCaptured();
    window.BoundaryTracer.reset();
    window.ComboChain.reset();
    window.AreaValidator.state.levelIndex = 0;
    window.AreaValidator.state.targetCells = 12;
    window.AreaValidator.evaluate(0);
    window.LevelManager.setLevel(1);
    window.PlayerRig.reset(state.width, state.height);
    levelLabel.textContent = "L1: Tutorial";
    levelLabel.classList.remove("is-inaccurate");
    window.CountdownTimer.reset();
    window.CountdownTimer.start();
    gameoverOverlay.classList.add("is-hidden");
    levelClearOverlay.classList.add("is-hidden");
    canvas.focus();
  }

  startBtn.addEventListener("click", () => {
    state.started = true;
    restartGame();
    titleOverlay.classList.add("is-hidden");
  });

  nextLevelBtn.addEventListener("click", startLevel2);
  restartBtn.addEventListener("click", restartGame);

  window.addEventListener("keydown", (event) => {
    if (!state.started || state.paused || state.gameOver) return;
    if (event.code === "Space") {
      event.preventDefault();
      if (window.BoundaryTracer.state.tracing) {
      window.LevelManager.markTraced();
    }
    if (window.BoundaryTracer.state.tracing && window.BoundaryTracer.state.mode === "keyboard") {
        window.BoundaryTracer.finishTrace(false);
      } else {
        const wheel = getWheelPosition();
        window.BoundaryTracer.startTrace(wheel.x, wheel.y, "keyboard");
      }
    } else if (event.code === "KeyR") {
      window.BoundaryTracer.reset();
      state.lastCapturedTrace = null;
    } else if (event.code === "KeyC") {
      if (window.BoundaryTracer.state.points.length >= 3) {
        window.BoundaryTracer.finishTrace(true);
      }
    } else if (event.code === "KeyX") {
      window.TerritoryGrid.clearCaptured();
      window.BoundaryTracer.reset();
      state.lastCapturedTrace = null;
    } else if (event.code === "KeyG") {
      const enabled = window.PlayerRig.toggleGridSnap();
      snapLabel.textContent = enabled ? "Snap: ON (G)" : "Snap: OFF (G)";
      snapLabel.classList.toggle("is-exact", enabled);
    } else if (event.code === "KeyM") {
      const muted = window.SoundFX.toggleMute();
      audioLabel.textContent = muted ? "Audio: OFF (M)" : "Audio: ON (M)";
    } else if (event.code === "KeyN") {
      window.TerritoryGrid.clearCaptured();
      window.BoundaryTracer.reset();
      state.lastCapturedTrace = null;
      window.AreaValidator.nextTarget();
      if (window.LevelManager.state.current === 1) {
        window.LevelManager.setLevel(2);
        levelLabel.textContent = "L2: Finale";
        levelLabel.classList.add("is-inaccurate");
        window.CountdownTimer.reset(38);
        window.CountdownTimer.start();
        window.ComboChain.spawnPopup(
          state.width * 0.5,
          state.height * 0.35,
          "LEVEL 2: HIGH-PRESSURE FINALE",
          "#f0cb78"
        );
      }
    }
  });

  canvas.addEventListener("pointerdown", (event) => {
    if (!state.started) return;
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    window.BoundaryTracer.startTrace(x, y, "mouse");
  });

  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    state.pointer.x = event.clientX - rect.left;
    state.pointer.y = event.clientY - rect.top;
    state.pointer.active = true;
    if (window.BoundaryTracer.state.tracing && window.BoundaryTracer.state.mode === "mouse") {
      window.BoundaryTracer.addPoint(state.pointer.x, state.pointer.y);
    }
  });

  window.addEventListener("pointerup", () => {
    if (window.BoundaryTracer.state.tracing && window.BoundaryTracer.state.mode === "mouse") {
      window.BoundaryTracer.finishTrace(false);
    }
  });

  canvas.addEventListener("pointerleave", () => {
    state.pointer.active = false;
  });

  // Boot
  resizeCanvas();
  requestAnimationFrame(frame);
})();
