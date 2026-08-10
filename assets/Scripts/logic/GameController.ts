import { Block, generateBlocks, generateRandomBlock, SHAPES } from './BlockManager';
import { Grid, createEmptyGrid, isPlacementValid, placeBlock, findFullLines, clearLines } from './GridManager';
import { missionController } from './MissionController';
import { EventTarget } from 'cc';

/**
 * GameController is a pure TypeScript class (no Cocos component) that holds all game state.
 * It emits events that UI components (Cocos scripts) can listen to.
 */
export class GameController extends EventTarget {
  // ---- State ----
  private gameMode: 'classic' | 'challenge' | 'mission' = 'classic';
  private grid: Grid = createEmptyGrid();
  private score: number = 0;
  private highScore: number = 0;
  private challengeHighScore: number = 0;
  private hearts: number = 3;
  private availableBlocks: (Block | null)[] = [];
  private rotates: number = 1; // power‑up counts
  private rerolls: number = 1;
  private hints: number = 1;
  private comboChain: number = 0;

  // ---- Constants ----
  private readonly SCORE_PER_CLEAR = 100;

  constructor() {
    super();
    if (!this.loadPersisted()) {
      this.refreshBlocks();
    }
  }

  // ---- Persistence ----
  private loadPersisted(): boolean {
    const hs = localStorage.getItem('blockpuzzle_highscore');
    const chs = localStorage.getItem('blockpuzzle_challenge_highscore');
    const ht = localStorage.getItem('blockpuzzle_hearts');
    if (hs) this.highScore = Number(hs);
    if (chs) this.challengeHighScore = Number(chs);
    if (ht) this.hearts = Number(ht);

    let savedState = localStorage.getItem('blockpuzzle_gamestate_' + this.gameMode);
    
    // Migration from old single save state to classic
    if (!savedState && this.gameMode === 'classic') {
        savedState = localStorage.getItem('blockpuzzle_gamestate');
        if (savedState) {
            localStorage.setItem('blockpuzzle_gamestate_classic', savedState);
            localStorage.removeItem('blockpuzzle_gamestate');
        }
    }

    if (savedState) {
      try {
        const state = JSON.parse(savedState);
        this.gameMode = state.gameMode || 'classic';
        this.grid = state.grid || createEmptyGrid();
        this.score = state.score || 0;
        this.comboChain = state.comboChain || 0;
        this.availableBlocks = state.availableBlocks || [];
        
        // Sanitize classic grid (remove rocks if any accidentally migrated)
        if (this.gameMode === 'classic') {
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    if (this.grid[r][c] < 0) this.grid[r][c] = 0;
                }
            }
        }

        // Optional: restore powerups if they were saved in state
        if (state.rotates !== undefined) this.rotates = state.rotates;
        if (state.rerolls !== undefined) this.rerolls = state.rerolls;
        if (state.hints !== undefined) this.hints = state.hints;

        // Check if dead
        const gridRows = this.grid.length;
        const gridCols = this.grid[0].length;
        const canPlace = this.availableBlocks.some(block => {
          if (!block) return false;
          for (let r = 0; r < gridRows; r++) { 
            for (let c = 0; c < gridCols; c++) {
              if (isPlacementValid(this.grid, block.shape, r, c)) return true;
            }
          }
          return false;
        });

        if (!canPlace) {
           this.grid = createEmptyGrid();
           this.score = 0;
           this.comboChain = 0;
           this.rotates = 1;
           this.rerolls = 1;
           this.hints = 1;
           // refreshBlocks is called below if return false, but we return true so we must generate them
           this.availableBlocks = generateBlocks();
        }

        return true;
      } catch (e) {
        console.error("Failed to parse saved game state");
        return false;
      }
    }
    return false;
  }

  private saveGameState() {
    const state = {
      gameMode: this.gameMode,
      grid: this.grid,
      score: this.score,
      comboChain: this.comboChain,
      availableBlocks: this.availableBlocks,
      rotates: this.rotates,
      rerolls: this.rerolls,
      hints: this.hints
    };
    localStorage.setItem('blockpuzzle_gamestate_' + this.gameMode, JSON.stringify(state));
  }
  private saveHighScore() {
    localStorage.setItem('blockpuzzle_highscore', this.highScore.toString());
    localStorage.setItem('blockpuzzle_challenge_highscore', this.challengeHighScore.toString());
  }

  private saveHearts() {
    localStorage.setItem('blockpuzzle_hearts', this.hearts.toString());
  }

  useLife() {
    this.hearts = Math.max(0, this.hearts - 1);
    this.saveHearts();
    // Since UI updates lives via powerup-updated, we can just emit it
    this.emit('powerup-updated', { rotates: this.rotates, rerolls: this.rerolls });
  }

  addLives(num: number) {
    this.hearts += num;
    this.saveHearts();
    this.emit('powerup-updated', { rotates: this.rotates, rerolls: this.rerolls, hints: this.hints });
  }

  // ---- Public getters (UI scripts can read) ----
  getGrid() { return this.grid; }
  public getGameMode() { return this.gameMode; }
  public getScore() { return this.score; }
  public getHighScore() { return this.gameMode === 'challenge' ? this.challengeHighScore : this.highScore; }
  public getHearts() { return this.hearts; }
  getAvailableBlocks() { return this.availableBlocks; }
  getRotates() { return this.rotates; }
  getRerolls() { return this.rerolls; }
  getHints() { return this.hints; }
  getComboChain() { return this.comboChain; }

  // ---- Block management ----
  private refreshBlocks() {
    this.availableBlocks = generateBlocks();
    this.saveGameState();
    this.emit('blocks-updated');
    this.checkGameOver();
  }

  // ---- Core gameplay ----
  public useReroll(): boolean {
    if (this.rerolls <= 0) return false;
    this.rerolls--;
    this.refreshBlocks();
    this.emit('powerups-updated');
    return true;
  }

  public useRotateAll(): boolean {
    if (this.rotates <= 0) return false;
    this.rotates--;
    for (const block of this.availableBlocks) {
      if (!block) continue;
      const R = block.shape.length;
      const C = block.shape[0].length;
      const newShape: number[][] = [];
      for (let c = 0; c < C; c++) {
        newShape[c] = [];
        for (let r = 0; r < R; r++) {
          newShape[c][r] = block.shape[R - 1 - r][c];
        }
      }
      block.shape = newShape;
    }
    this.saveGameState();
    this.emit('blocks-updated');
    this.emit('powerups-updated');
    this.checkGameOver();
    return true;
  }

  public useHint(): boolean {
    if (this.hints <= 0) return false;
    
    // Find an active block slot to replace
    let targetIndex = this.availableBlocks.findIndex(b => b !== null);
    if (targetIndex === -1) return false;

    let bestShape: number[][] | null = null;
    let bestRow = -1;
    let bestCol = -1;
    let maxScore = -1;

    for (const shape of SHAPES) {
      let blockCells = 0;
      for (const row of shape) {
        for (const cell of row) {
          if (cell !== 0) blockCells++;
        }
      }

      const gridRows = this.grid.length;
      const gridCols = this.grid[0].length;
      for (let r = 0; r < gridRows; r++) { 
        for (let c = 0; c < gridCols; c++) {
          if (isPlacementValid(this.grid, shape, r, c)) {
            const tempGrid = this.grid.map(row => [...row]);
            placeBlock(tempGrid, shape, r, c, 1);
            const lines = findFullLines(tempGrid);
            const clearedCount = lines.rows.length + lines.cols.length;
            
            let adjacentFilled = 0;
            const R = shape.length;
            const C = shape[0].length;
            for (let sr = 0; sr < R; sr++) {
              for (let sc = 0; sc < C; sc++) {
                if (shape[sr][sc] !== 0) {
                  const tr = r + sr;
                  const tc = c + sc;
                  if (tr - 1 < 0 || this.grid[tr - 1][tc] !== 0) adjacentFilled++;
                  if (tr + 1 >= gridRows || this.grid[tr + 1][tc] !== 0) adjacentFilled++;
                  if (tc - 1 < 0 || this.grid[tr][tc - 1] !== 0) adjacentFilled++;
                  if (tc + 1 >= gridCols || this.grid[tr][tc + 1] !== 0) adjacentFilled++;
                }
              }
            }

            const score = clearedCount * 10000 + blockCells * 100 + adjacentFilled;
            
            if (score > maxScore) {
              maxScore = score;
              bestShape = shape;
              bestRow = r;
              bestCol = c;
            }
          }
        }
      }
    }

    if (bestShape && bestRow !== -1 && bestCol !== -1) {
      this.hints--;
      const newBlock: Block = {
        id: Math.random().toString(36).substr(2, 9),
        shape: bestShape,
        colorId: Math.floor(Math.random() * 8) + 1
      };
      this.availableBlocks[targetIndex] = newBlock;
      this.saveGameState();
      this.emit('blocks-updated');
      this.emit('powerups-updated');
      
      this.emit('hint-triggered', {
        blockIndex: targetIndex,
        shape: bestShape,
        row: bestRow,
        col: bestCol,
        colorId: newBlock.colorId
      });
      return true;
    }
    return false;
  }

  public switchMode(mode: 'classic' | 'challenge' | 'mission') {
    if (this.gameMode !== mode) {
      this.saveGameState(); // save current
      this.gameMode = mode;
      if (mode === 'mission') {
        this.restartGame(); // Mission mode always restarts to current level state
      } else if (!this.loadPersisted()) {
        this.restartGame();
      }
    }
  }

  public startChallengeMode() {
    this.switchMode('challenge');
    this.restartGame(); // Force a fresh restart if requested explicitly
  }

  public restartGame() {
    if (this.gameMode === 'mission') {
        this.generateMissionGrid();
    } else {
        this.grid = createEmptyGrid();
    }
    
    if (this.gameMode === 'challenge') {
      this.generateChallengeRocks();
    }
    this.score = 0;
    this.comboChain = 0;
    this.rotates = 1;
    this.rerolls = 1;
    this.hints = 1;
    this.refreshBlocks(); // refreshBlocks saves state
    this.syncState();
  }

  private generateMissionGrid() {
    const lvl = missionController.getCurrentLevel();
    this.grid = createEmptyGrid(lvl.rows, lvl.cols);
    if (lvl.layout) {
        for(let r=0; r<lvl.rows; r++) {
            for(let c=0; c<lvl.cols; c++) {
                this.grid[r][c] = lvl.layout[r][c];
            }
        }
    }
  }

  private generateChallengeRocks() {
    // Generate 6 random rocks of random levels (1-3)
    let rocksPlaced = 0;
    while (rocksPlaced < 6) {
      const r = Math.floor(Math.random() * 8);
      const c = Math.floor(Math.random() * 8);
      if (this.grid[r][c] === 0) {
        // -3: Level 3, -2: Level 2, -1: Level 1
        const level = Math.floor(Math.random() * 3) + 1;
        this.grid[r][c] = -level;
        rocksPlaced++;
      }
    }
  }

  syncState() {
    this.emit('grid-updated');
    this.emit('score-updated', { score: this.score, combo: this.comboChain });
    this.emit('blocks-updated');
    this.emit('powerups-updated');
    this.checkGameOver();
  }

  /**
   * Attempt to place a block at (row, col). Returns true if successful.
   */
  placeBlock(blockId: string, row: number, col: number): boolean {
    // clear hint event handled visually by GameView, but state-wise if a block is placed, we can let UI know.
    // GameView can clear it on 'grid-updated' or we can emit 'clear-hint'
    this.emit('clear-hint');

    const block = this.availableBlocks.find(b => b && b.id === blockId) as Block | undefined;
    if (!block) return false;
    if (!isPlacementValid(this.grid, block.shape, row, col)) return false;

    // Deduct life when placing the FIRST block on an empty board
    if (this.isBoardEmpty()) {
        this.useLife();
    }

    placeBlock(this.grid, block.shape, row, col, block.colorId);

    // Remove used block and generate a new one at that slot
    const idx = this.availableBlocks.findIndex(b => b && b.id === blockId);
    this.availableBlocks[idx] = generateRandomBlock();

    // Check and clear lines
    const { rows, cols } = findFullLines(this.grid);
    if (rows.length || cols.length) {
      const linesCleared = rows.length + cols.length;
      this.comboChain += 1;
      this.emit('lines-clearing', { rows, cols, comboChain: this.comboChain, linesCleared });
      const cleared = clearLines(this.grid, rows, cols);
      const added = (this.SCORE_PER_CLEAR * linesCleared) + (this.comboChain > 1 ? this.SCORE_PER_CLEAR * this.comboChain : 0);
      this.score += added;
      this.emit('score-updated', { score: this.score, combo: this.comboChain });
      this.emit('grid-updated');

      // Check Mission Win Condition
      if (this.gameMode === 'mission') {
          const lvl = missionController.getCurrentLevel();
          if (this.score >= lvl.targetScore) {
              const unlockedNew = missionController.completeCurrentLevel();
              this.emit('mission-complete', { levelId: lvl.levelId, unlockedNew });
              return true; // Stop here, game won
          }
      }

    } else {
      this.comboChain = 0;
      this.emit('grid-updated');
    }

    // Update high score
    if (this.gameMode === 'challenge') {
        if (this.score > this.challengeHighScore) {
            this.challengeHighScore = this.score;
        }
    } else {
        if (this.score > this.highScore) {
            this.highScore = this.score;
        }
    }
    this.saveHighScore();
    this.emit('highscore-updated', { highScore: this.getHighScore() });
    
    // Save state after a valid placement
    this.saveGameState();
    this.emit('blocks-updated');
    this.checkGameOver();
    return true;
  }

  // ---- Power‑up handling ----
  public purchasePowerUp(type: 'rotate' | 'reroll'): boolean {
    const cost = type === 'rotate' ? 500 : 1000;
    if (this.score < cost) return false;
    this.score -= cost;
    if (type === 'rotate') this.rotates++;
    else this.rerolls++;
    this.saveGameState();
    this.emit('score-updated', { score: this.score });
    this.emit('blocks-updated');
    this.emit('powerups-updated');
    return true;
  }

  public isBoardEmpty(): boolean {
    return this.grid.every(row => row.every(cell => cell === 0));
  }

  checkGameOver() {
    if (this.gameMode === 'mission') {
        const lvl = missionController.getCurrentLevel();
        if (this.score >= lvl.targetScore) return; // already won
    }

    // If no block can be placed on current grid, game over (unless they have powerups)
    const gridRows = this.grid.length;
    const gridCols = this.grid[0].length;
    const canPlace = this.availableBlocks.some(block => {
      if (!block) return false;
      for (let r = 0; r < gridRows; r++) { 
        for (let c = 0; c < gridCols; c++) {
          if (isPlacementValid(this.grid, block.shape, r, c)) return true;
        }
      }
      return false;
    });
    
    // Include hints in the powerup check
    const canUsePower = this.rotates > 0 || this.rerolls > 0 || this.hints > 0;

    if (!canPlace) {
      if (canUsePower) {
        // Do not emit game-over. The user has to use a powerup to proceed.
        // We could emit a 'must-use-powerup' event to shake UI, but for now we just wait.
      } else {
        if (this.hearts > 0) {
          this.emit('game-over', { lives: this.hearts, outOfLives: false });
        } else {
          this.emit('game-over', { lives: 0, outOfLives: true });
        }
      }
    }
  }


  // ---- Reset game (used after Game Over) ----
  resetGame() {
    this.grid = createEmptyGrid();
    this.score = 0;
    this.comboChain = 0;
    this.rotates = 1;
    this.rerolls = 1;
    this.hints = 1;
    this.refreshBlocks();
    this.emit('reset');
  }
}

// Export a singleton for easy access in Cocos scripts
export const gameController = new GameController();
