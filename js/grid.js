(() => {
  /**
   * Territory Grid:
   * Divides the single-screen playing area into square cells,
   * draws grid coordinates, and highlights active territory cells.
   */
  const state = {
    cellSize: 48,
    cols: 0,
    rows: 0,
    activeCell: null, // cell under the player
    hoverCell: null, // cell under the pointer
    visited: new Set(), // "col,row" keys for visited cells
  };

  function colToLabel(col) {
    let n = col;
    let label = "";
    do {
      label = String.fromCharCode(65 + (n % 26)) + label;
      n = Math.floor(n / 26) - 1;
    } while (n >= 0);
    return label;
  }

  function configure(w, h, cellSize) {
    state.cellSize = cellSize || 48;
    state.cols = Math.ceil(w / state.cellSize);
    state.rows = Math.ceil(h / state.cellSize);
  }

  function getCellAt(x, y) {
    if (x < 0 || y < 0) return null;
    const col = Math.floor(x / state.cellSize);
    const row = Math.floor(y / state.cellSize);
    if (col < 0 || row < 0 || col >= state.cols || row >= state.rows) {
      return null;
    }
    return {
      col,
      row,
      key: `${col},${row}`,
      label: `${colToLabel(col)}${row + 1}`,
      x: col * state.cellSize,
      y: row * state.cellSize,
    };
  }

  function update(playerX, playerY, pointer, trackVisited) {
    const cell = getCellAt(playerX, playerY);
    state.activeCell = cell;
    if (trackVisited && cell) {
      state.visited.add(cell.key);
    }
    state.hoverCell = pointer && pointer.active ? getCellAt(pointer.x, pointer.y) : null;
  }

  function drawCellHighlight(ctx, cell, fill, stroke, lineWidth) {
    const s = state.cellSize;
    ctx.save();
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.fillRect(cell.x + 1, cell.y + 1, s - 2, s - 2);
    ctx.strokeRect(cell.x + 0.5, cell.y + 0.5, s - 1, s - 1);
    ctx.restore();
  }

  function render(ctx, w, h, palette) {
    const s = state.cellSize;

    // Subtle fill on previously visited territory cells
    if (state.visited.size > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(82, 209, 198, 0.10)";
      ctx.strokeStyle = "rgba(82, 209, 198, 0.22)";
      ctx.lineWidth = 1;
      state.visited.forEach((key) => {
        const [colStr, rowStr] = key.split(",");
        const x = Number(colStr) * s;
        const y = Number(rowStr) * s;
        ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
        ctx.strokeRect(x + 0.5, y + 0.5, s - 1, s - 1);
      });
      ctx.restore();
    }

    // Square territory grid lines
    ctx.save();
    ctx.lineWidth = 1;
    for (let c = 0; c <= state.cols; c += 1) {
      const x = c * s + 0.5;
      ctx.strokeStyle = c % 4 === 0 ? palette.gridMajor : palette.gridLine;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let r = 0; r <= state.rows; r += 1) {
      const y = r * s + 0.5;
      ctx.strokeStyle = r % 4 === 0 ? palette.gridMajor : palette.gridLine;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Subtle coordinate labels along top row & left column
    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
    ctx.fillStyle = "rgba(176, 214, 228, 0.45)";
    ctx.textBaseline = "top";
    for (let c = 0; c < state.cols; c += 1) {
      if (c % 2 === 0) {
        ctx.fillText(colToLabel(c), c * s + 5, 4);
      }
    }
    for (let r = 1; r < state.rows; r += 1) {
      if (r % 2 === 0) {
        ctx.fillText(String(r + 1), 5, r * s + 4);
      }
    }
    ctx.restore();

    // Hover cell highlight (pointer)
    if (
      state.hoverCell &&
      (!state.activeCell || state.hoverCell.key !== state.activeCell.key)
    ) {
      drawCellHighlight(
        ctx,
        state.hoverCell,
        "rgba(230, 244, 247, 0.08)",
        "rgba(230, 244, 247, 0.35)",
        1.25
      );
    }

    // Active territory cell highlight (player)
    if (state.activeCell) {
      drawCellHighlight(
        ctx,
        state.activeCell,
        "rgba(82, 209, 198, 0.22)",
        "rgba(82, 209, 198, 0.85)",
        2
      );
      ctx.save();
      ctx.font = 'bold 11px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
      ctx.fillStyle = "#e6f4f7";
      ctx.textBaseline = "bottom";
      ctx.fillText(
        state.activeCell.label,
        state.activeCell.x + 5,
        state.activeCell.y + s - 4
      );
      ctx.restore();
    }
  }

  window.TerritoryGrid = {
    state,
    configure,
    getCellAt,
    update,
    render,
  };
})();
