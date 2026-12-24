(() => {
  /**
   * Boundary Tracing Mechanics:
   * Tracks the path traced by either the player's boundary wheel (keyboard)
   * or direct mouse dragging, displays the live path, and detects starting,
   * ending, and closed-loop points.
   */
  const MIN_POINT_DIST = 6;
  const CLOSE_RADIUS = 26;
  const MIN_CLOSE_POINTS = 10;

  const state = {
    tracing: false,
    closed: false,
    mode: null, // "keyboard" | "mouse" | null
    points: [],
    startPoint: null,
    endPoint: null,
    length: 0,
    areaPx: 0,
  };

  function computeArea(points) {
    if (points.length < 3) return 0;
    let sum = 0;
    for (let i = 0; i < points.length; i += 1) {
      const p1 = points[i];
      const p2 = points[(i + 1) % points.length];
      sum += p1.x * p2.y - p2.x * p1.y;
    }
    return Math.abs(sum) * 0.5;
  }

  function reset() {
    state.tracing = false;
    state.closed = false;
    state.mode = null;
    state.points = [];
    state.startPoint = null;
    state.endPoint = null;
    state.length = 0;
    state.areaPx = 0;
  }

  function startTrace(x, y, mode) {
    reset();
    state.tracing = true;
    state.mode = mode;
    const pt = { x, y };
    state.startPoint = pt;
    state.points.push(pt);
  }

  function addPoint(x, y) {
    if (!state.tracing || state.points.length === 0) return;

    const last = state.points[state.points.length - 1];
    const dist = Math.hypot(x - last.x, y - last.y);
    if (dist < MIN_POINT_DIST) return;

    state.points.push({ x, y });
    state.length += dist;

    // Auto-detect loop closure back to the starting point
    if (state.points.length >= MIN_CLOSE_POINTS && state.startPoint) {
      const toStart = Math.hypot(x - state.startPoint.x, y - state.startPoint.y);
      if (toStart <= CLOSE_RADIUS) {
        finishTrace(true);
      }
    }
  }

  function finishTrace(autoClosed = false) {
    if (!state.tracing) return;
    state.tracing = false;
    state.closed = autoClosed;
    state.endPoint =
      state.points.length > 0 ? state.points[state.points.length - 1] : null;
    if (autoClosed && state.startPoint && state.points.length >= 3) {
      state.areaPx = computeArea(state.points);
    } else if (state.points.length >= 3) {
      // Allow manual close estimate if stopped with enough points
      state.areaPx = computeArea(state.points);
    }
  }

  function getStatusText() {
    if (state.tracing) {
      return `Tracing (${state.points.length} pts)`;
    }
    if (state.closed) {
      const areaUnits = (state.areaPx / (48 * 48)).toFixed(1);
      return `Closed • ${areaUnits} sq`;
    }
    if (state.endPoint) {
      return `Stopped (${state.points.length} pts)`;
    }
    return "Space / Drag to trace";
  }

  function drawMarker(ctx, pt, color, radius, label, pulse) {
    if (!pt) return;
    ctx.save();
    if (pulse) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, radius + 5 + pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = "#081822";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (label) {
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = color;
      ctx.fillText(label, pt.x + radius + 6, pt.y - radius - 2);
    }
    ctx.restore();
  }

  function render(ctx, time) {
    const pts = state.points;
    if (pts.length === 0) return;

    ctx.save();

    // Translucent fill when closed
    if (state.closed && pts.length >= 3) {
      ctx.fillStyle = "rgba(82, 209, 198, 0.16)";
      ctx.beginPath();
      pts.forEach((p, idx) => {
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
      ctx.fill();
    }

    // Main tracing path
    ctx.strokeStyle = state.closed ? "#52d1c6" : "#f0cb78";
    ctx.lineWidth = state.closed ? 3 : 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    pts.forEach((p, idx) => {
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    if (state.closed) {
      ctx.closePath();
    }
    ctx.stroke();

    // Snap-to-close preview line while tracing near start
    if (state.tracing && state.startPoint && pts.length >= MIN_CLOSE_POINTS) {
      const last = pts[pts.length - 1];
      const toStart = Math.hypot(
        last.x - state.startPoint.x,
        last.y - state.startPoint.y
      );
      if (toStart <= CLOSE_RADIUS * 2.2) {
        ctx.strokeStyle = "rgba(82, 209, 198, 0.65)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(last.x, last.y);
        ctx.lineTo(state.startPoint.x, state.startPoint.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore();

    // Starting point marker
    const pulse = state.tracing ? Math.sin(time * 5) * 2.5 : 0;
    drawMarker(
      ctx,
      state.startPoint,
      "#52d1c6",
      6,
      state.closed ? "START / END" : "START",
      pulse
    );

    // Separate ending point marker if stopped before closing
    if (!state.closed && state.endPoint && pts.length > 1) {
      drawMarker(ctx, state.endPoint, "#f0cb78", 5.5, "END", 0);
    }
  }

  window.BoundaryTracer = {
    state,
    reset,
    startTrace,
    addPoint,
    finishTrace,
    getStatusText,
    render,
  };
})();
