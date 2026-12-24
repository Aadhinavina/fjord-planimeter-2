(() => {
  /**
   * Sprite Collision Detection:
   * Checks circle-vs-polygon (glacier islet) and circle-vs-circle (ice floes)
   * collisions, pushes the player rig back to a valid position, and triggers
   * brief visual collision feedback.
   */
  const state = {
    flashTimer: 0,
    shakeTimer: 0,
    cooldown: 0,
    hitCount: 0,
  };

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq > 0 ? ((px - x1) * dx + (py - y1) * dy) / lenSq : 0;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    return { x: cx, y: cy, dist: Math.hypot(px - cx, py - cy) };
  }

  function pointInPolygon(px, py, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i, i += 1) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      const hit =
        yi > py !== yj > py &&
        px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi;
      if (hit) inside = !inside;
    }
    return inside;
  }

  function resolve(player, obstacles, dt) {
    if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.cooldown > 0) state.cooldown = Math.max(0, state.cooldown - dt);

    let collided = false;
    const r = player.radius * 0.85;

    // 1) Central glacier islet polygon collision
    if (obstacles.glacier) {
      const poly = obstacles.glacier;
      let closest = null;
      for (let i = 0; i < poly.length; i += 1) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const d = distToSegment(player.x, player.y, a[0], a[1], b[0], b[1]);
        if (!closest || d.dist < closest.dist) {
          closest = d;
        }
      }
      const inside = pointInPolygon(player.x, player.y, poly);
      if (closest && (inside || closest.dist < r)) {
        const nx = player.x - closest.x;
        const ny = player.y - closest.y;
        const len = Math.hypot(nx, ny) || 1;
        const push = inside ? r + closest.dist : r - closest.dist;
        const dir = inside ? -1 : 1;
        player.x += (nx / len) * push * dir;
        player.y += (ny / len) * push * dir;
        player.vx *= -0.35;
        player.vy *= -0.35;
        collided = true;
      }
    }

    // 2) Drifting ice floe circle collisions
    if (obstacles.floes) {
      obstacles.floes.forEach((f) => {
        const dx = player.x - f.x;
        const dy = player.y - f.y;
        const minDist = r + f.r;
        const dist = Math.hypot(dx, dy);
        if (dist < minDist && dist > 0.001) {
          const push = minDist - dist;
          player.x += (dx / dist) * push;
          player.y += (dy / dist) * push;
          player.vx *= 0.25;
          player.vy *= 0.25;
          collided = true;
        }
      });
    }

    if (collided) {
      player.alignmentValid = false;
      if (state.cooldown <= 0) {
        state.flashTimer = 0.35;
        state.shakeTimer = 0.2;
        state.cooldown = 0.45;
        state.hitCount += 1;
        return true; // Newly collided this frame
      }
    }
    return false;
  }

  function applyShake(ctx) {
    if (state.shakeTimer <= 0) return;
    const strength = state.shakeTimer * 22;
    const sx = (Math.random() - 0.5) * strength;
    const sy = (Math.random() - 0.5) * strength;
    ctx.translate(sx, sy);
  }

  function renderFeedback(ctx, player) {
    if (state.flashTimer <= 0) return;
    ctx.save();
    ctx.strokeStyle = `rgba(240, 124, 124, ${state.flashTimer * 2.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  window.CollisionSystem = {
    state,
    resolve,
    applyShake,
    renderFeedback,
  };
})();
