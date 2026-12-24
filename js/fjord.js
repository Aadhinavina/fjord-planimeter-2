(() => {
  /**
   * Single-screen frozen fjord environment using normalized coordinates [0..1]
   * so the narrow channels and glacier formations scale cleanly to any canvas.
   */
  const NORTH_BANK = [
    [0.0, 0.0],
    [1.0, 0.0],
    [1.0, 0.24],
    [0.9, 0.29],
    [0.79, 0.22],
    [0.68, 0.34],
    [0.57, 0.27],
    [0.46, 0.39],
    [0.34, 0.3],
    [0.24, 0.41],
    [0.14, 0.28],
    [0.05, 0.36],
    [0.0, 0.29],
  ];

  const SOUTH_BANK = [
    [0.0, 1.0],
    [0.0, 0.72],
    [0.09, 0.65],
    [0.21, 0.74],
    [0.31, 0.61],
    [0.43, 0.69],
    [0.54, 0.56],
    [0.65, 0.68],
    [0.76, 0.53],
    [0.88, 0.63],
    [0.95, 0.54],
    [1.0, 0.59],
    [1.0, 1.0],
  ];

  // Central glacier islet splitting the fjord into two narrow channels
  const CENTER_GLACIER = [
    [0.39, 0.49],
    [0.45, 0.45],
    [0.53, 0.44],
    [0.58, 0.49],
    [0.55, 0.54],
    [0.46, 0.55],
    [0.41, 0.52],
  ];

  const ICE_FLOES = [
    { x: 0.14, y: 0.47, rx: 22, ry: 9, angle: -0.18, speed: 0.5 },
    { x: 0.28, y: 0.53, rx: 16, ry: 7, angle: 0.22, speed: 0.35 },
    { x: 0.36, y: 0.41, rx: 13, ry: 6, angle: -0.1, speed: 0.45 },
    { x: 0.63, y: 0.42, rx: 19, ry: 8, angle: 0.15, speed: 0.3 },
    { x: 0.73, y: 0.46, rx: 15, ry: 6, angle: -0.25, speed: 0.42 },
    { x: 0.86, y: 0.41, rx: 24, ry: 10, angle: 0.1, speed: 0.28 },
    { x: 0.92, y: 0.49, rx: 12, ry: 5, angle: -0.14, speed: 0.52 },
  ];

  // Subtle drifting snow particles
  const SNOW = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 73) % 100) / 100,
    y: ((i * 41) % 100) / 100,
    r: 0.8 + (i % 3) * 0.6,
    speed: 0.012 + (i % 5) * 0.004,
    drift: 0.008 + (i % 4) * 0.003,
  }));

  function toPixel(pt, w, h) {
    return [pt[0] * w, pt[1] * h];
  }

  function tracePolygon(ctx, points, w, h) {
    ctx.beginPath();
    points.forEach((pt, idx) => {
      const [x, y] = toPixel(pt, w, h);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
  }

  function drawIcyWater(ctx, w, h, time, palette) {
    // Base glacial water gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, palette.waterDeep);
    grad.addColorStop(0.5, palette.waterShallow);
    grad.addColorStop(1, palette.waterDeep);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal current shimmer lines inside the fjord
    ctx.save();
    ctx.strokeStyle = palette.waterCrest;
    ctx.lineWidth = 1.25;
    for (let i = 0; i < 12; i += 1) {
      const y = h * (0.31 + (i / 11) * 0.36);
      const offset = ((time * (14 + (i % 3) * 6) + i * 97) % (w + 180)) - 90;
      const len = 55 + (i % 4) * 28;
      ctx.beginPath();
      ctx.moveTo(offset, y);
      ctx.quadraticCurveTo(
        offset + len * 0.5,
        y + Math.sin(time * 1.4 + i) * 3,
        offset + len,
        y
      );
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawChannelCenterline(ctx, w, h, palette) {
    ctx.save();
    ctx.strokeStyle = palette.channelGuide;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 10]);

    // Upper narrow channel path
    ctx.beginPath();
    ctx.moveTo(0, h * 0.48);
    ctx.bezierCurveTo(w * 0.25, h * 0.52, w * 0.36, h * 0.38, w * 0.5, h * 0.37);
    ctx.bezierCurveTo(w * 0.64, h * 0.36, w * 0.78, h * 0.44, w, h * 0.4);
    ctx.stroke();

    // Lower narrow channel path
    ctx.beginPath();
    ctx.moveTo(0, h * 0.52);
    ctx.bezierCurveTo(w * 0.28, h * 0.57, w * 0.39, h * 0.61, w * 0.52, h * 0.59);
    ctx.bezierCurveTo(w * 0.68, h * 0.57, w * 0.82, h * 0.46, w, h * 0.43);
    ctx.stroke();

    ctx.restore();
  }

  function drawGlacierMass(ctx, points, w, h, palette, snowOffsetY) {
    // Drop shadow into icy water
    ctx.save();
    ctx.translate(0, 6);
    tracePolygon(ctx, points, w, h);
    ctx.fillStyle = palette.floeShadow;
    ctx.fill();
    ctx.restore();

    // Base cliff rock/glacier body
    tracePolygon(ctx, points, w, h);
    const bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
    bodyGrad.addColorStop(0, palette.glacierDark);
    bodyGrad.addColorStop(0.5, palette.glacierMid);
    bodyGrad.addColorStop(1, palette.glacierDark);
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Crisp icy shoreline edge
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = palette.iceEdge;
    ctx.stroke();

    // Inner snow-cap facet
    ctx.save();
    ctx.translate(0, snowOffsetY);
    tracePolygon(ctx, points, w, h);
    ctx.fillStyle = palette.snowCap;
    ctx.globalAlpha = 0.18;
    ctx.fill();
    ctx.restore();

    // Faceted glacier ridge lines
    ctx.save();
    ctx.strokeStyle = "rgba(214, 238, 245, 0.22)";
    ctx.lineWidth = 1.2;
    for (let i = 2; i < points.length - 2; i += 1) {
      const [px, py] = toPixel(points[i], w, h);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (i % 2 === 0 ? -18 : 22), py + (snowOffsetY > 0 ? 44 : -44));
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawIceFloes(ctx, w, h, time, palette) {
    ctx.save();
    ICE_FLOES.forEach((floe, idx) => {
      const bobX = Math.sin(time * floe.speed + idx * 1.7) * 6;
      const bobY = Math.cos(time * floe.speed * 0.8 + idx) * 2.5;
      const x = floe.x * w + bobX;
      const y = floe.y * h + bobY;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(floe.angle);

      // Shadow
      ctx.fillStyle = palette.floeShadow;
      ctx.beginPath();
      ctx.ellipse(2, 4, floe.rx, floe.ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ice floe polygon
      ctx.fillStyle = palette.floeFill;
      ctx.strokeStyle = "#eaf9ff";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-floe.rx, 0);
      ctx.lineTo(-floe.rx * 0.45, -floe.ry);
      ctx.lineTo(floe.rx * 0.55, -floe.ry * 0.78);
      ctx.lineTo(floe.rx, floe.ry * 0.12);
      ctx.lineTo(floe.rx * 0.35, floe.ry);
      ctx.lineTo(-floe.rx * 0.6, floe.ry * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    });
    ctx.restore();
  }

  function drawSnowfall(ctx, w, h, time) {
    ctx.save();
    ctx.fillStyle = "rgba(232, 248, 255, 0.48)";
    SNOW.forEach((flake, idx) => {
      const x = ((flake.x + time * flake.drift + Math.sin(time + idx) * 0.01) % 1) * w;
      const y = ((flake.y + time * flake.speed) % 1) * h;
      ctx.beginPath();
      ctx.arc(x < 0 ? x + w : x, y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function renderLevelAtmosphere(ctx, w, h, level) {
    if (level < 2) return;
    // Cooler high-pressure Arctic twilight vignette for Level 2 finale
    ctx.save();
    const vig = ctx.createRadialGradient(
      w * 0.5,
      h * 0.5,
      Math.min(w, h) * 0.25,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.72
    );
    vig.addColorStop(0, "rgba(10, 32, 48, 0)");
    vig.addColorStop(1, "rgba(3, 12, 22, 0.42)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  window.FjordEnvironment = {
    getObstacles(w, h, time) {
      return {
        glacier: CENTER_GLACIER.map((pt) => toPixel(pt, w, h)),
        floes: ICE_FLOES.map((floe, idx) => ({
          x: floe.x * w + Math.sin(time * floe.speed + idx * 1.7) * 6,
          y: floe.y * h + Math.cos(time * floe.speed * 0.8 + idx) * 2.5,
          r: (floe.rx + floe.ry) * 0.48,
        })),
      };
    },
    render(ctx, w, h, time, palette, level = 1) {
      const speedScale = level >= 2 ? 1.65 : 1;
      drawIcyWater(ctx, w, h, time * speedScale, palette);
      drawChannelCenterline(ctx, w, h, palette);
      drawIceFloes(ctx, w, h, time * speedScale, palette);
      drawGlacierMass(ctx, NORTH_BANK, w, h, palette, -14);
      drawGlacierMass(ctx, SOUTH_BANK, w, h, palette, 14);
      drawGlacierMass(ctx, CENTER_GLACIER, w, h, palette, -4);
      drawSnowfall(ctx, w, h, time * speedScale);
      renderLevelAtmosphere(ctx, w, h, level);
    },
  };
})();
