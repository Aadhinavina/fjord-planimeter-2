(() => {
  /**
   * Player Planimeter Rig:
   * A glacier-floe sled equipped with an articulated planimeter arm
   * and a rotating boundary wheel that tracks distance as it moves.
   */
  const keys = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  const player = {
    // Normalized starting position in the open west fjord entrance
    nx: 0.16,
    ny: 0.5,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 22,
    speed: 220,
    precisionMultiplier: 0.4,
    accel: 1200,
    friction: 7.5,
    angle: 0,
    wheelRotation: 0,
    distance: 0,
    gridSnap: false,
    precisionMode: false,
    alignmentValid: true,
    initialized: false,
  };

  function setKey(code, isDown) {
    switch (code) {
      case "ArrowUp":
      case "KeyW":
        keys.up = isDown;
        return true;
      case "ArrowDown":
      case "KeyS":
        keys.down = isDown;
        return true;
      case "ArrowLeft":
      case "KeyA":
        keys.left = isDown;
        return true;
      case "ArrowRight":
      case "KeyD":
        keys.right = isDown;
        return true;
      case "ShiftLeft":
      case "ShiftRight":
        player.precisionMode = isDown;
        return true;
      default:
        return false;
    }
  }

  function bindInput() {
    window.addEventListener("keydown", (e) => {
      if (setKey(e.code, true)) {
        e.preventDefault();
      }
    });
    window.addEventListener("keyup", (e) => {
      setKey(e.code, false);
    });
    window.addEventListener("blur", () => {
      keys.up = keys.down = keys.left = keys.right = false;
    });
  }

  function syncBounds(w, h) {
    if (!player.initialized) {
      player.x = player.nx * w;
      player.y = player.ny * h;
      player.initialized = true;
      return;
    }
    const pad = player.radius + 6;
    player.x = Math.max(pad, Math.min(w - pad, player.nx * w));
    player.y = Math.max(pad, Math.min(h - pad, player.ny * h));
  }

  function update(dt, w, h, enabled) {
    if (!player.initialized) {
      syncBounds(w, h);
    }

    let ix = 0;
    let iy = 0;
    if (enabled) {
      if (keys.left) ix -= 1;
      if (keys.right) ix += 1;
      if (keys.up) iy -= 1;
      if (keys.down) iy += 1;
    }

    // Normalize diagonal input
    const mag = Math.hypot(ix, iy);
    if (mag > 0) {
      ix /= mag;
      iy /= mag;
      player.vx += ix * player.accel * dt;
      player.vy += iy * player.accel * dt;
    } else {
      const damping = Math.exp(-player.friction * dt);
      player.vx *= damping;
      player.vy *= damping;
    }

    // Clamp max speed (slower when holding Shift for precision alignment)
    const maxSpeed = player.precisionMode
      ? player.speed * player.precisionMultiplier
      : player.speed;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > maxSpeed) {
      const scale = maxSpeed / speed;
      player.vx *= scale;
      player.vy *= scale;
    }

    // Integrate position and keep inside canvas
    const prevX = player.x;
    const prevY = player.y;
    const pad = player.radius + 6;
    const rawX = player.x + player.vx * dt;
    const rawY = player.y + player.vy * dt;
    player.alignmentValid =
      rawX >= pad && rawX <= w - pad && rawY >= pad && rawY <= h - pad;
    player.x = Math.max(pad, Math.min(w - pad, rawX));
    player.y = Math.max(pad, Math.min(h - pad, rawY));

    // Store normalized position for responsive resizing
    if (w > 0 && h > 0) {
      player.nx = player.x / w;
      player.ny = player.y / h;
    }

    // Update heading and boundary wheel spin based on actual displacement
    const step = Math.hypot(player.x - prevX, player.y - prevY);
    if (step > 0.01) {
      player.distance += step;
      player.wheelRotation += step * 0.14;
      const targetAngle = Math.atan2(player.y - prevY, player.x - prevX);
      let diff = targetAngle - player.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      player.angle += diff * Math.min(1, dt * 10);
    }
  }

  function drawBoundaryWheel(ctx, x, y, radius, rotation) {
    ctx.save();
    ctx.translate(x, y);

    // Subtle glowing contact ring
    ctx.strokeStyle = "rgba(82, 209, 198, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 3, 0, Math.PI * 2);
    ctx.stroke();

    // Outer wheel tire
    ctx.fillStyle = "#122634";
    ctx.strokeStyle = "#e8c47a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating spokes and rim ticks
    ctx.rotate(rotation);
    ctx.strokeStyle = "#52d1c6";
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * (radius - 1), Math.sin(a) * (radius - 1));
      ctx.stroke();
    }

    // Center hub pin
    ctx.fillStyle = "#f2f8fa";
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function render(ctx) {
    ctx.save();
    ctx.translate(player.x, player.y);

    // Soft water wake shadow
    ctx.fillStyle = "rgba(3, 14, 22, 0.45)";
    ctx.beginPath();
    ctx.ellipse(0, 6, 26, 17, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.rotate(player.angle);

    // Glacier-floe chassis
    ctx.fillStyle = "rgba(210, 240, 250, 0.92)";
    ctx.strokeStyle = "#7cc7d9";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(24, 0);
    ctx.lineTo(10, -15);
    ctx.lineTo(-14, -14);
    ctx.lineTo(-22, -4);
    ctx.lineTo(-18, 12);
    ctx.lineTo(8, 15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner ice facet highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.beginPath();
    ctx.moveTo(16, -2);
    ctx.lineTo(6, -10);
    ctx.lineTo(-10, -8);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();

    // Planimeter arm leading forward to the boundary wheel
    ctx.strokeStyle = "#d9b166";
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(22, 0);
    ctx.stroke();

    // Pivot mount on the floe
    ctx.fillStyle = "#183747";
    ctx.strokeStyle = "#e8c47a";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-6, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating boundary wheel at the tip of the planimeter arm
    drawBoundaryWheel(ctx, 22, 0, 8.5, player.wheelRotation);

    ctx.restore();
  }

  function toggleGridSnap() {
    player.gridSnap = !player.gridSnap;
    return player.gridSnap;
  }

  function getAlignedWheelPosition(cellSize) {
    const armLen = 22;
    const wx = player.x + Math.cos(player.angle) * armLen;
    const wy = player.y + Math.sin(player.angle) * armLen;
    if (!player.gridSnap) {
      return { x: wx, y: wy };
    }
    const s = cellSize || 48;
    return {
      x: Math.round(wx / s) * s,
      y: Math.round(wy / s) * s,
    };
  }

  function reset(w, h) {
    player.nx = 0.16;
    player.ny = 0.5;
    player.vx = 0;
    player.vy = 0;
    player.angle = 0;
    player.distance = 0;
    player.alignmentValid = true;
    player.initialized = false;
    syncBounds(w, h);
  }

  bindInput();

  window.PlayerRig = {
    state: player,
    syncBounds,
    reset,
    toggleGridSnap,
    getAlignedWheelPosition,
    update,
    render,
  };
})();
