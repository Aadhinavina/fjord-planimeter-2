(() => {
  /**
   * Calving Iceberg Manager:
   * Creates faceted iceberg obstacle sprites positioned in the narrow fjord
   * channels, renders calving shard particles, and prepares Level 2 obstacles.
   */
  const LEVEL_1_BERGS = [
    {
      nx: 0.68,
      ny: 0.48,
      r: 20,
      phase: 0.0,
      pattern: "vertical",
      ampX: 0.0,
      ampY: 0.09,
      speed: 0.9,
      active: true,
    },
  ];

  const LEVEL_2_BERGS = [
    {
      nx: 0.30,
      ny: 0.46,
      r: 19,
      phase: 0.4,
      pattern: "vertical",
      ampX: 0.0,
      ampY: 0.08,
      speed: 1.05,
      active: true,
    },
    {
      nx: 0.50,
      ny: 0.36,
      r: 17,
      phase: 1.5,
      pattern: "horizontal",
      ampX: 0.07,
      ampY: 0.015,
      speed: 0.95,
      active: true,
    },
    {
      nx: 0.52,
      ny: 0.60,
      r: 18,
      phase: 2.7,
      pattern: "horizontal",
      ampX: 0.08,
      ampY: 0.015,
      speed: 1.15,
      active: true,
    },
    {
      nx: 0.72,
      ny: 0.47,
      r: 21,
      phase: 3.9,
      pattern: "orbit",
      ampX: 0.045,
      ampY: 0.065,
      speed: 1.0,
      active: true,
    },
  ];

  function getBergPosition(b, w, h, time) {
    const t = time * (b.speed || 0.9) + b.phase;
    let dx = 0;
    let dy = 0;
    if (b.pattern === "vertical") {
      dx = Math.sin(t * 0.5) * 0.008;
      dy = Math.sin(t) * (b.ampY || 0.08);
    } else if (b.pattern === "horizontal") {
      dx = Math.sin(t) * (b.ampX || 0.07);
      dy = Math.cos(t * 0.8) * (b.ampY || 0.015);
    } else if (b.pattern === "orbit") {
      dx = Math.cos(t) * (b.ampX || 0.045);
      dy = Math.sin(t) * (b.ampY || 0.06);
    } else {
      dx = Math.sin(t) * 0.01;
      dy = Math.cos(t * 0.8) * 0.01;
    }
    return {
      x: (b.nx + dx) * w,
      y: (b.ny + dy) * h,
    };
  }

  const state = {
    level: 1,
    bergs: LEVEL_1_BERGS.filter((b) => b.active).map((b) => ({ ...b })),
    shards: [],
    calveTimer: 0,
  };

  function setLevel(level) {
    state.level = level >= 2 ? 2 : 1;
    const template = state.level >= 2 ? LEVEL_2_BERGS : LEVEL_1_BERGS;
    state.bergs = template.filter((b) => b.active).map((b) => ({ ...b }));
    state.shards = [];
  }

  function spawnCalveBurst(x, y, r) {
    for (let i = 0; i < 6; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const spd = 18 + Math.random() * 28;
      state.shards.push({
        x: x + Math.cos(a) * (r * 0.75),
        y: y + Math.sin(a) * (r * 0.75),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 2 + Math.random() * 3.5,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.5,
      });
    }
  }

  function update(dt, w, h, time = 0) {
    state.calveTimer += dt;
    if (state.calveTimer >= 2.2 && state.bergs.length > 0) {
      state.calveTimer = 0;
      const b = state.bergs[Math.floor(Math.random() * state.bergs.length)];
      const pos = getBergPosition(b, w, h, time);
      spawnCalveBurst(pos.x, pos.y, b.r);
    }

    for (let i = state.shards.length - 1; i >= 0; i -= 1) {
      const s = state.shards[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.96;
      s.vy *= 0.96;
      if (s.life >= s.maxLife) {
        state.shards.splice(i, 1);
      }
    }
  }

  function getObstacles(w, h, time) {
    return state.bergs.map((b) => {
      const pos = getBergPosition(b, w, h, time);
      return { x: pos.x, y: pos.y, r: b.r };
    });
  }

  function drawIceberg(ctx, x, y, r, time, phase) {
    ctx.save();
    ctx.translate(x, y);

    // Submerged glacial halo
    ctx.fillStyle = "rgba(82, 209, 198, 0.14)";
    ctx.beginPath();
    ctx.arc(0, 2, r + 8 + Math.sin(time * 1.6 + phase) * 2, 0, Math.PI * 2);
    ctx.fill();

    // Water shadow
    ctx.fillStyle = "rgba(3, 14, 22, 0.45)";
    ctx.beginPath();
    ctx.ellipse(2, 6, r * 1.05, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Jagged iceberg body
    ctx.beginPath();
    ctx.moveTo(-r, -2);
    ctx.lineTo(-r * 0.55, -r * 0.95);
    ctx.lineTo(r * 0.25, -r * 1.05);
    ctx.lineTo(r * 0.95, -r * 0.35);
    ctx.lineTo(r * 0.8, r * 0.72);
    ctx.lineTo(-r * 0.15, r * 0.9);
    ctx.lineTo(-r * 0.85, r * 0.45);
    ctx.closePath();

    const grad = ctx.createLinearGradient(-r, -r, r, r);
    grad.addColorStop(0, "#e6f7fc");
    grad.addColorStop(0.55, "#8ec5d9");
    grad.addColorStop(1, "#35667d");
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = 2;
    ctx.strokeStyle = "#d9f6ff";
    ctx.stroke();

    // Calving fracture line
    ctx.strokeStyle = "rgba(14, 48, 66, 0.55)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.35, -r * 0.6);
    ctx.lineTo(0, 0);
    ctx.lineTo(r * 0.45, r * 0.25);
    ctx.stroke();

    ctx.restore();
  }

  function render(ctx, w, h, time) {
    state.bergs.forEach((b) => {
      const pos = getBergPosition(b, w, h, time);
      drawIceberg(ctx, pos.x, pos.y, b.r, time, b.phase);
    });

    // Calving ice shard particles
    ctx.save();
    state.shards.forEach((s) => {
      const alpha = Math.max(0, 1 - s.life / s.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#d8f5ff";
      ctx.fillRect(s.x - s.size * 0.5, s.y - s.size * 0.5, s.size, s.size);
    });
    ctx.restore();
  }

  window.IcebergManager = {
    state,
    setLevel,
    update,
    getObstacles,
    render,
  };
})();
