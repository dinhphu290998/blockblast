export type Grid = number[][];

export const GRID_SIZE = 8; // Kept as default for classic modes

export const CELL_DISABLED = -999;

/**
 * Initialize an empty grid of given size.
 */
export function createEmptyGrid(rows: number = GRID_SIZE, cols: number = GRID_SIZE): Grid {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

/**
 * Check if a block can be placed at (row, col).
 * Returns true if all occupied cells are inside bounds and empty (0).
 */
export function isPlacementValid(grid: Grid, shape: number[][], row: number, col: number): boolean {
  const shapeRows = shape.length;
  const shapeCols = shape[0].length;
  const gridRows = grid.length;
  const gridCols = grid[0].length;

  for (let r = 0; r < shapeRows; r++) {
    for (let c = 0; c < shapeCols; c++) {
      if (shape[r][c] === 0) continue;
      const targetR = row + r;
      const targetC = col + c;
      if (targetR < 0 || targetR >= gridRows || targetC < 0 || targetC >= gridCols) return false;
      if (grid[targetR][targetC] !== 0) return false; // cell already occupied or disabled (-999)
    }
  }
  return true;
}

/**
 * Place a block on the grid (mutates grid).
 */
export function placeBlock(grid: Grid, shape: number[][], row: number, col: number, blockId: number): void {
  const shapeRows = shape.length;
  const shapeCols = shape[0].length;
  for (let r = 0; r < shapeRows; r++) {
    for (let c = 0; c < shapeCols; c++) {
      if (shape[r][c] === 0) continue;
      grid[row + r][col + c] = blockId; 
    }
  }
}

/**
 * Detect full rows and columns after a placement.
 * Returns arrays of row indices and column indices that are completely filled with blocks (ignoring disabled cells).
 */
export function findFullLines(grid: Grid): { rows: number[]; cols: number[] } {
  const fullRows: number[] = [];
  const fullCols: number[] = [];
  const gridRows = grid.length;
  const gridCols = grid[0].length;

  for (let r = 0; r < gridRows; r++) {
    let isFull = true;
    let hasPlayableCells = false;
    for (let c = 0; c < gridCols; c++) {
      if (grid[r][c] !== CELL_DISABLED) {
        hasPlayableCells = true;
        if (grid[r][c] === 0) { isFull = false; break; }
      }
    }
    if (isFull && hasPlayableCells) fullRows.push(r);
  }

  for (let c = 0; c < gridCols; c++) {
    let isFull = true;
    let hasPlayableCells = false;
    for (let r = 0; r < gridRows; r++) {
      if (grid[r][c] !== CELL_DISABLED) {
        hasPlayableCells = true;
        if (grid[r][c] === 0) { isFull = false; break; }
      }
    }
    if (isFull && hasPlayableCells) fullCols.push(c);
  }
  return { rows: fullRows, cols: fullCols };
}

/**
 * Clear rows and columns (set to 0) and return the number of cleared cells.
 * Ignores disabled cells (-999).
 */
export function clearLines(grid: Grid, rows: number[], cols: number[]): number {
  let cleared = 0;
  const gridCols = grid[0].length;
  const gridRows = grid.length;

  rows.forEach(r => {
    for (let c = 0; c < gridCols; c++) {
      if (grid[r][c] !== 0 && grid[r][c] !== CELL_DISABLED) {
        cleared++;
        if (grid[r][c] < 0) {
          grid[r][c] += 1; // Rock takes damage
        } else {
          grid[r][c] = 0;
        }
      }
    }
  });

  cols.forEach(c => {
    for (let r = 0; r < gridRows; r++) {
      if (grid[r][c] !== 0 && grid[r][c] !== CELL_DISABLED) {
        if (grid[r][c] > 0) {
            cleared++;
            grid[r][c] = 0;
        } else if (grid[r][c] < 0) {
            cleared++; 
            grid[r][c] += 1;
        }
      }
    }
  });
  return cleared;
}
