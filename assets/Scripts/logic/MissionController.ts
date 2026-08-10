import { CELL_DISABLED } from './GridManager';

export interface LevelConfig {
    levelId: number;
    targetScore: number;
    rows: number;
    cols: number;
    layout?: number[][];
}

const L = CELL_DISABLED;

function parseLayout(lines: string[]): number[][] {
    const layout: number[][] = [];
    for (let r = 0; r < 8; r++) {
        const row: number[] = [];
        for (let c = 0; c < 8; c++) {
            if (lines[r] && lines[r][c] === 'X') {
                row.push(0);
            } else {
                row.push(L);
            }
        }
        layout.push(row);
    }
    return layout;
}

// LIBRARY OF 50 SHAPES (8x8)
const SHAPES = [
    // 0: FULL
    [
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX"
    ],
    // 1: HEART
    [
        ".XX..XX.",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        "...XX...",
        "........"
    ],
    // 2: SWORD
    [
        "...X....",
        "...X....",
        "...X....",
        "...X....",
        "...X....",
        "..XXX...",
        "...X....",
        "...X...."
    ],
    // 3: BEAR
    [
        "X......X",
        "XX....XX",
        ".XXXXXX.",
        "XXXXXXXX",
        "XX.XX.XX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX.."
    ],
    // 4: DIAMOND
    [
        "...XX...",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        "...XX..."
    ],
    // 5: DONUT
    [
        ".XXXXXX.",
        "XXXXXXXX",
        "XX....XX",
        "XX....XX",
        "XX....XX",
        "XX....XX",
        "XXXXXXXX",
        ".XXXXXX."
    ],
    // 6: CROSS
    [
        "..XXXX..",
        "..XXXX..",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "..XXXX..",
        "..XXXX.."
    ],
    // 7: FOUR_CORNERS
    [
        "XXX..XXX",
        "XXX..XXX",
        "XX....XX",
        "........",
        "........",
        "XX....XX",
        "XXX..XXX",
        "XXX..XXX"
    ],
    // 8: SHIELD
    [
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        "...XX..."
    ],
    // 9: STAR (approx)
    [
        "...XX...",
        "...XX...",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        ".XXXXXX.",
        "XX....XX",
        "X......X"
    ],
    // 10: SMILE
    [
        "........",
        "..X..X..",
        "..X..X..",
        "........",
        "X......X",
        ".X....X.",
        "..XXXX..",
        "........"
    ],
    // 11: TREE
    [
        "...XX...",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "..XXXX..",
        "...XX...",
        "...XX...",
        "...XX..."
    ],
    // 12: HOUSE
    [
        "...XX...",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "XXXXXXXX",
        "XX.XX.XX",
        "XX.XX.XX",
        "XX.XX.XX"
    ],
    // 13: HOURGLASS
    [
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "XXXXXXXX"
    ],
    // 14: CHECKMARK
    [
        ".......X",
        "......XX",
        ".....XX.",
        "X...XX..",
        "XX.XX...",
        ".XXX....",
        "..X.....",
        "........"
    ],
    // 15: X_SHAPE
    [
        "XX....XX",
        ".XX..XX.",
        "..XXXX..",
        "...XX...",
        "...XX...",
        "..XXXX..",
        ".XX..XX.",
        "XX....XX"
    ],
    // 16: CHESSBOARD (checker)
    [
        "X.X.X.X.",
        ".X.X.X.X",
        "X.X.X.X.",
        ".X.X.X.X",
        "X.X.X.X.",
        ".X.X.X.X",
        "X.X.X.X.",
        ".X.X.X.X"
    ],
    // 17: CIRCLE
    [
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX.."
    ],
    // 18: ARROW_UP
    [
        "...XX...",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "...XX...",
        "...XX...",
        "...XX...",
        "...XX..."
    ],
    // 19: ARROW_DOWN
    [
        "...XX...",
        "...XX...",
        "...XX...",
        "...XX...",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        "...XX..."
    ],
    // 20: PYRAMID
    [
        "........",
        "........",
        "...XX...",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "XXXXXXXX",
        "........"
    ],
    // 21: INVERTED_PYRAMID
    [
        "........",
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        "...XX...",
        "........",
        "........"
    ],
    // 22: STEPS
    [
        "X.......",
        "XX......",
        "XXX.....",
        "XXXX....",
        "XXXXX...",
        "XXXXXX..",
        "XXXXXXX.",
        "XXXXXXXX"
    ],
    // 23: ZIGZAG
    [
        "XXXX....",
        ".XXXX...",
        "..XXXX..",
        "...XXXX.",
        "....XXXX",
        "...XXXX.",
        "..XXXX..",
        ".XXXX..."
    ],
    // 24: MUSHROOM
    [
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "XXXXXXXX",
        "...XX...",
        "...XX...",
        "..XXXX..",
        "........"
    ],
    // 25: FISH
    [
        "........",
        "X...X...",
        "XX.XXX..",
        "XXXXXXX.",
        "XXXXXXX.",
        "XX.XXX..",
        "X...X...",
        "........"
    ],
    // 26: U_SHAPE
    [
        "XX....XX",
        "XX....XX",
        "XX....XX",
        "XX....XX",
        "XX....XX",
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX."
    ],
    // 27: H_SHAPE
    [
        "XX....XX",
        "XX....XX",
        "XX....XX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XX....XX",
        "XX....XX",
        "XX....XX"
    ],
    // 28: C_SHAPE
    [
        ".XXXXXX.",
        "XXXXXXXX",
        "XX......",
        "XX......",
        "XX......",
        "XX......",
        "XXXXXXXX",
        ".XXXXXX."
    ],
    // 29: E_SHAPE
    [
        "XXXXXXXX",
        "XXXXXXXX",
        "XX......",
        "XXXXXX..",
        "XXXXXX..",
        "XX......",
        "XXXXXXXX",
        "XXXXXXXX"
    ],
    // 30: PLUS
    [
        "...XX...",
        "...XX...",
        "...XX...",
        "XXXXXXXX",
        "XXXXXXXX",
        "...XX...",
        "...XX...",
        "...XX..."
    ],
    // 31: MINUS
    [
        "........",
        "........",
        "........",
        "XXXXXXXX",
        "XXXXXXXX",
        "........",
        "........",
        "........"
    ],
    // 32: EQUALS
    [
        "........",
        "XXXXXXXX",
        "XXXXXXXX",
        "........",
        "........",
        "XXXXXXXX",
        "XXXXXXXX",
        "........"
    ],
    // 33: WRENCH
    [
        "XX....XX",
        "XXX..XXX",
        ".XXXXXX.",
        "...XX...",
        "...XX...",
        "...XX...",
        "...XX...",
        "...XX..."
    ],
    // 34: KEY
    [
        "..XXXX..",
        ".XXXXXX.",
        ".XX..XX.",
        ".XXXXXX.",
        "...XX...",
        "..XXX...",
        "...XX...",
        "..XXX..."
    ],
    // 35: LOCK
    [
        "...XX...",
        "..X..X..",
        ".X....X.",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX"
    ],
    // 36: MOON
    [
        "...XXXX.",
        "..XXXXX.",
        ".XXXX...",
        "XXXX....",
        "XXXX....",
        ".XXXX...",
        "..XXXXX.",
        "...XXXX."
    ],
    // 37: SUN
    [
        "X..XX..X",
        ".X.XX.X.",
        "..XXXX..",
        "XXXXXXXX",
        "XXXXXXXX",
        "..XXXX..",
        ".X.XX.X.",
        "X..XX..X"
    ],
    // 38: CLOUD
    [
        "........",
        "...XXX..",
        "..XXXXX.",
        ".XXXXXXX",
        "XXXXXXXX",
        "XXXXXXXX",
        "........",
        "........"
    ],
    // 39: LIGHTNING
    [
        "...XXX..",
        "..XXX...",
        ".XXX....",
        "XXXXX...",
        "..XXX...",
        "...XXX..",
        "....XX..",
        ".....X.."
    ],
    // 40: DROP
    [
        "...XX...",
        "...XX...",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX.."
    ],
    // 41: FLOWER
    [
        "..XXXX..",
        ".XXXXXX.",
        "XX.XX.XX",
        "XXXXXXXX",
        "XX.XX.XX",
        ".XXXXXX.",
        "..XXXX..",
        "........"
    ],
    // 42: BUTTERFLY
    [
        "XX....XX",
        "XXX..XXX",
        "XXXXXXXX",
        ".XXXXXX.",
        ".XXXXXX.",
        "XXXXXXXX",
        "XX....XX",
        "........"
    ],
    // 43: SPIDER
    [
        "X......X",
        "XX....XX",
        ".XXXXXX.",
        "..XXXX..",
        ".XXXXXX.",
        "XX....XX",
        "X......X",
        "........"
    ],
    // 44: SKULL
    [
        ".XXXXXX.",
        "XXXXXXXX",
        "XX....XX",
        "XXXXXXXX",
        "XXXXXXXX",
        ".X.XX.X.",
        ".X.XX.X.",
        "........"
    ],
    // 45: ALIEN
    [
        "........",
        "..XXXX..",
        ".XXXXXX.",
        "XX....XX",
        "XXXXXXXX",
        "XXXXXXXX",
        "..XXXX..",
        "...XX..."
    ],
    // 46: ROBOT
    [
        "...XX...",
        ".XXXXXX.",
        ".X.XX.X.",
        ".XXXXXX.",
        "XXXXXXXX",
        "X.XXXX.X",
        "X.X..X.X",
        "..X..X.."
    ],
    // 47: GEM
    [
        "........",
        "..XXXX..",
        ".XXXXXX.",
        "XXXXXXXX",
        ".XXXXXX.",
        "..XXXX..",
        "...XX...",
        "........"
    ],
    // 48: BOMB
    [
        "......X.",
        ".....X..",
        "...XX...",
        "..XXXX..",
        ".XXXXXX.",
        ".XXXXXX.",
        "..XXXX..",
        "...XX..."
    ],
    // 49: PACMAN
    [
        "..XXXX..",
        ".XXXXXX.",
        "XXXXX...",
        "XXXX....",
        "XXXXX...",
        ".XXXXXX.",
        "..XXXX..",
        "........"
    ]
];


class MissionController {
    private levels: LevelConfig[] = [];
    private currentLevelId: number = 1;
    private maxUnlockedLevel: number = 1;
    private totalLevels = 100;

    constructor() {
        this.generateLevels();
        this.loadProgress();
    }

    private generateLevels() {
        // Pre-parse and sort shapes by playable area (descending)
        // so that full/easy boards appear early and thin/hard shapes appear later.
        const parsedShapes = SHAPES.map(shapeStr => {
            const layout = parseLayout(shapeStr);
            let playableCount = 0;
            for(let r=0; r<8; r++) {
                for(let c=0; c<8; c++) {
                    if(layout[r][c] === 0) playableCount++;
                }
            }
            return { layout, playableCount };
        });

        parsedShapes.sort((a, b) => b.playableCount - a.playableCount);

        for (let i = 1; i <= this.totalLevels; i++) {
            // We want to map 100 levels smoothly across the 50 sorted shapes.
            // Level 1 gets shape 0, Level 2 gets shape 0 or 1, Level 100 gets shape 49.
            // A simple way is to use linear interpolation.
            const progress = (i - 1) / (this.totalLevels - 1); // 0.0 to 1.0
            const shapeIdx = Math.min(parsedShapes.length - 1, Math.floor(progress * parsedShapes.length));
            
            const shapeData = parsedShapes[shapeIdx];
            const layout = shapeData.layout;
            const playableCount = shapeData.playableCount;
            
            const baseScore = 500 + ((i-1) * 300); // Scale up score based on level number
            
            // Adjust target score based on playable area (fewer cells = harder to score high)
            // But don't let it go below a reasonable threshold.
            let targetScore = Math.floor(baseScore * (playableCount / 64));
            if (targetScore < 300) targetScore = 300;

            this.levels.push({
                levelId: i,
                targetScore: targetScore, 
                rows: 8,
                cols: 8,
                layout: layout
            });
        }
    }

    private loadProgress() {
        const saved = localStorage.getItem('blockpuzzle_mission_progress');
        if (saved) {
            this.maxUnlockedLevel = parseInt(saved, 10) || 1;
        }
    }

    public saveProgress() {
        localStorage.setItem('blockpuzzle_mission_progress', this.maxUnlockedLevel.toString());
    }

    public getLevel(levelId: number): LevelConfig {
        if (levelId < 1 || levelId > this.totalLevels) {
            return this.levels[this.levels.length - 1];
        }
        return this.levels[levelId - 1];
    }

    public getTotalLevels(): number {
        return this.totalLevels;
    }

    public getCurrentLevel(): LevelConfig {
        return this.getLevel(this.currentLevelId);
    }

    public setCurrentLevel(levelId: number) {
        if (levelId <= this.maxUnlockedLevel) {
            this.currentLevelId = levelId;
        }
    }

    public getMaxUnlockedLevel(): number {
        return this.maxUnlockedLevel;
    }

    public completeCurrentLevel(): boolean {
        if (this.currentLevelId === this.maxUnlockedLevel && this.maxUnlockedLevel < this.totalLevels) {
            this.maxUnlockedLevel++;
            this.saveProgress();
            return true;
        }
        return false;
    }
}

export const missionController = new MissionController();
