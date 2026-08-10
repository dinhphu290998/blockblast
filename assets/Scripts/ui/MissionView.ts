import { _decorator, Component, Node, UITransform, Color, Vec3, EventTouch, tween, Tween, Label, UIOpacity, Layers, Sprite, LabelOutline, Graphics, BlockInputEvents, view, Layout } from 'cc';
import { gameController } from '../logic/GameController';
import { missionController } from '../logic/MissionController';
import { Block } from '../logic/BlockManager';
import { GRID_SIZE, isPlacementValid, placeBlock, findFullLines, CELL_DISABLED } from '../logic/GridManager';
import { UIAssets, UIFonts, CustomFont, GameState, GameSettings, FAIcons, createFAIcon, globalRainbowHue, hslToRgb } from './UIUtils';
import { audioManager } from '../AudioManager';

const { ccclass } = _decorator;

const CELL_SIZE = 70;
const CELL_GAP = 6;
const DEFAULT_COLORS = [
    new Color(0, 0, 0, 0), 
    new Color(168, 85, 247), // Purple
    new Color(236, 72, 153), // Pink
    new Color(14, 165, 233), // Cyan
    new Color(234, 179, 8),  // Yellow
    new Color(239, 68, 68),  // Red
    new Color(16, 185, 129), // Emerald
    new Color(59, 130, 246)  // Blue
];

function getThemeColors() {
    const theme = GameSettings.theme;
    if (theme === 'JELLY' || theme === 'GEM') return DEFAULT_COLORS;
    
    if (theme === 'RAINBOW') {
        const colors = [new Color(0,0,0,0)];
        for (let i = 1; i <= 7; i++) {
            // Offset hue per color index so it forms a full rainbow spectrum
            const hue = (globalRainbowHue + (i / 7.0)) % 1.0;
            colors.push(hslToRgb(hue, 1.0, 0.6));
        }
        return colors;
    }

    let baseColor = new Color(255, 255, 255);
    if (theme === 'WOOD') baseColor = new Color(160, 100, 60);
    else if (theme === 'STONE') baseColor = new Color(130, 140, 150);
    else if (theme === 'GOLD') baseColor = new Color(255, 190, 0);
    else if (theme === 'SILVER') baseColor = new Color(220, 230, 240);
    else if (theme === 'DIAMOND') baseColor = new Color(80, 200, 255);
    else if (theme === 'RUBY') baseColor = new Color(255, 60, 80);

    const colors = [new Color(0, 0, 0, 0)];
    for (let i = 1; i <= 7; i++) {
        // Vary lightness to distinguish shapes in monochromatic themes
        const factor = 0.5 + (i * 0.12);
        colors.push(new Color(
            Math.min(255, Math.floor(baseColor.r * factor)),
            Math.min(255, Math.floor(baseColor.g * factor)),
            Math.min(255, Math.floor(baseColor.b * factor)),
            255
        ));
    }
    return colors;
}

@ccclass('MissionView')
export class MissionView extends Component {
    private boardNode: Node = null!;
    private cells: Graphics[][] = [];
    private originalPos: Vec3 = new Vec3();
    private shadowGraphics: Graphics = null!;
    private highlightGraphics: Graphics = null!;
    private lastDragGridPos = { row: -1, col: -1 };
    
    private rerollLbl: Label = null!;
    private rotateLbl: Label = null!;
    private paletteNode: Node = null!;
    private scoreLabel: Label = null!;
    private livesLbl: Label = null!;
    private gameOverNode: Node = null!;
    private gameOverPanel: Node = null!
    private goBtnNode: Node = null!;
    private draggingNode: Node | null = null;
    private draggingBlockIdx: number = -1;
    private onReturnToMenu: Function | null = null;

    private goTitleLbl: Label = null!;
    private goBtnLbl: Label = null!;
    private goCancelBtn: Node = null!;
    private outOfLivesState: boolean = false;
    private sparkleTimer: number = 0;
    
    private hintLbl: Label = null!;
    private currentHint: { shape: number[][], row: number, col: number, colorId: number } | null = null;
    private hintNode: Node = null!;

    public init(onReturn: Function) {
        this.onReturnToMenu = onReturn;
        if (!this.node.getComponent(UIOpacity)) this.node.addComponent(UIOpacity);
        this.node.getComponent(UIOpacity)!.opacity = 0; this.node.active = false;
        this.buildUI(); this.registerEvents();
    }

    public show() {
        this.node.active = true; this.node.getComponent(UIOpacity)!.opacity = 0;
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 255 }).start();
        gameController.syncState();
    }

    public hide(onComplete?: Function) {
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 0 }).call(() => {
            this.node.active = false; if (onComplete) onComplete();
        }).start();
    }

    private createLabel(node: Node, str: string, size: number, color: Color, outlineColor?: Color) {
        const lbl = node.addComponent(Label);
        lbl.string = str; lbl.fontSize = size; lbl.lineHeight = size + 10; lbl.color = color;
        lbl.isBold = true; lbl.useSystemFont = true;
        lbl.fontFamily = '"Arial Rounded MT Bold", "Segoe UI", system-ui, sans-serif';
        const targetFont = UIFonts['Cinzel-Bold'] || UIFonts['Outfit-Bold'] || CustomFont;
        if (targetFont) lbl.font = targetFont;
        if (outlineColor) {
            const outline = node.addComponent(LabelOutline); outline.color = outlineColor; outline.width = 4;
        }
        return lbl;
    }

    private buildUI() {
        const visSize = view.getVisibleSize();
        let t = this.node.getComponent(UITransform);
        if (!t) t = this.node.addComponent(UITransform);
        t.setContentSize(visSize.width * 2, visSize.height * 2);
        
        const bgNode = new Node('Bg'); bgNode.layer = Layers.Enum.UI_2D; this.node.addChild(bgNode);
        bgNode.addComponent(UITransform).setContentSize(visSize.width * 2, visSize.height * 2);
        const bgG = bgNode.addComponent(Graphics);
        bgG.rect(-visSize.width, -visSize.height, visSize.width * 2, visSize.height * 2);
        bgG.fillColor = new Color(86, 59, 42); bgG.fill();
        
        for (let x = -visSize.width; x < visSize.width; x += 60) {
            bgG.rect(x, -visSize.height, 30, visSize.height * 2);
            bgG.fillColor = new Color(79, 53, 37); bgG.fill();
        }

        const topBar = new Node('TopBar'); topBar.layer = Layers.Enum.UI_2D; this.node.addChild(topBar);
        topBar.setPosition(0, visSize.height / 2 - 90, 0);
        const tg = topBar.addComponent(Graphics);
        tg.roundRect(-340, -60, 680, 120, 30); tg.fillColor = new Color(74, 50, 36, 255); tg.fill();
        tg.roundRect(-340, -54, 680, 108, 26); tg.fillColor = new Color(97, 65, 46, 255); tg.fill();
        tg.roundRect(-90, -30, 180, 60, 16); tg.fillColor = new Color(48, 30, 20, 255); tg.fill();
        
        const backBtn = new Node('BackBtn'); backBtn.layer = Layers.Enum.UI_2D; topBar.addChild(backBtn); backBtn.setPosition(-260, 0, 0);
        const gBack = backBtn.addComponent(Graphics);
        gBack.circle(0, -3, 30); gBack.fillColor = new Color(60, 38, 25, 255); gBack.fill();
        gBack.circle(0, 0, 30); gBack.fillColor = new Color(110, 75, 50, 255); gBack.fill();
        const backIconNode = new Node('BackIcon'); backIconNode.layer = Layers.Enum.UI_2D; backBtn.addChild(backIconNode); 
        backIconNode.setPosition(-2, -2, 0);
        backIconNode.scale = new Vec3(-1, 1, 1);
        createFAIcon(backIconNode, FAIcons.PLAY, 30, new Color(251, 228, 199));
        backBtn.addComponent(UITransform).setContentSize(60, 60);
        backBtn.on(Node.EventType.TOUCH_END, () => { audioManager.playSFX('btn_click'); if (this.onReturnToMenu) this.onReturnToMenu(); });

        const scoreContainer = new Node('ScoreContainer'); scoreContainer.layer = Layers.Enum.UI_2D; topBar.addChild(scoreContainer);
        scoreContainer.setPosition(0, 0, 0);
        const gScore = scoreContainer.addComponent(Graphics);
        gScore.roundRect(-130, -30, 260, 60, 20); gScore.fillColor = new Color(48, 30, 20, 255); gScore.fill();
        
        const scoreLbl = new Node('ScoreLbl'); scoreLbl.layer = Layers.Enum.UI_2D; scoreContainer.addChild(scoreLbl);
        scoreLbl.setPosition(0, -3, 0);
        this.scoreLabel = this.createLabel(scoreLbl, "0", 46, new Color(255, 215, 0));

        const livesPill = new Node('LivesPill'); livesPill.layer = Layers.Enum.UI_2D; topBar.addChild(livesPill); livesPill.setPosition(220, 0, 0);
        const lpg = livesPill.addComponent(Graphics);
        lpg.roundRect(-70, -30, 140, 60, 30); lpg.fillColor = new Color(60, 38, 25, 255); lpg.fill();
        const heartNode = new Node('HeartIcon'); heartNode.layer = Layers.Enum.UI_2D; livesPill.addChild(heartNode); heartNode.setPosition(-30, -2, 0);
        createFAIcon(heartNode, FAIcons.HEART, 30, new Color(244, 63, 94));
        const lLbl = new Node('LLbl'); lLbl.layer = Layers.Enum.UI_2D; livesPill.addChild(lLbl); lLbl.setPosition(20, -3, 0);
        this.livesLbl = this.createLabel(lLbl, gameController.getHearts().toLocaleString(), 34, new Color(251, 228, 199));

        const puContainer = new Node('PUContainer'); puContainer.layer = Layers.Enum.UI_2D; this.node.addChild(puContainer);
        const topBarBottom = visSize.height / 2 - 150;
        const boardTop = 347;
        puContainer.setPosition(0, (topBarBottom + boardTop) / 2, 0);

        const createPuBtn = (x: number, iconStr: string, txt: string, cb: Function) => {
            const btn = new Node('Btn_' + txt); btn.layer = Layers.Enum.UI_2D; puContainer.addChild(btn); btn.setPosition(x, 0, 0);
            btn.addComponent(UITransform).setContentSize(210, 80);
            const bgG = btn.addComponent(Graphics);
            bgG.roundRect(-105, -40, 210, 80, 40); bgG.fillColor = new Color(110, 65, 30, 255); bgG.fill();
            bgG.roundRect(-105, -35, 210, 75, 37); bgG.fillColor = new Color(180, 115, 60, 255); bgG.fill();
            bgG.roundRect(-100, -30, 200, 65, 32); bgG.strokeColor = new Color(255, 255, 255, 50); bgG.lineWidth = 3; bgG.stroke();

            const content = new Node('Content'); content.layer = Layers.Enum.UI_2D; btn.addChild(content);
            const layout = content.addComponent(Layout); layout.type = Layout.Type.HORIZONTAL; layout.resizeMode = Layout.ResizeMode.CONTAINER; layout.spacingX = 10;

            const icon = new Node('Ico'); icon.layer = Layers.Enum.UI_2D; content.addChild(icon);
            createFAIcon(icon, iconStr, 34, new Color(40, 20, 10));

            const lblNode = new Node('Lbl'); lblNode.layer = Layers.Enum.UI_2D; content.addChild(lblNode);
            const labelComp = this.createLabel(lblNode, txt, 34, new Color(255, 255, 255));

            layout.updateLayout();
            
            const badge = new Node('Badge'); badge.layer = Layers.Enum.UI_2D; btn.addChild(badge); badge.setPosition(95, 30, 0);
            const gBad = badge.addComponent(Graphics);
            gBad.circle(0, 0, 18); gBad.fillColor = new Color(74, 222, 128); gBad.fill();
            gBad.circle(0, 0, 18); gBad.strokeColor = new Color(255, 255, 255); gBad.lineWidth = 3; gBad.stroke();
            const bIco = new Node('BIco'); bIco.layer = Layers.Enum.UI_2D; badge.addChild(bIco); bIco.setPosition(0, -1, 0);
            createFAIcon(bIco, FAIcons.PLUS, 18, new Color(255,255,255));

            btn.on(Node.EventType.TOUCH_START, () => { audioManager.playSFX('btn_click'); tween(btn).to(0.05, { scale: new Vec3(0.95, 0.95, 1) }).start(); });
            btn.on(Node.EventType.TOUCH_END, () => { tween(btn).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); audioManager.playSFX('powerup'); cb(); });
            btn.on(Node.EventType.TOUCH_CANCEL, () => { tween(btn).to(0.05, { scale: new Vec3(1,1,1) }).start(); });
            
            return labelComp;
        };
        this.rerollLbl = createPuBtn(-230, FAIcons.DICE, `x${gameController.getRerolls()}`, () => { gameController.useReroll(); });
        this.rotateLbl = createPuBtn(0, FAIcons.REFRESH, `x${gameController.getRotates()}`, () => { gameController.useRotateAll(); });
        this.hintLbl = createPuBtn(230, FAIcons.LIGHTBULB, `x${gameController.getHints()}`, () => { gameController.useHint(); });

        this.boardNode = new Node('Board'); this.boardNode.layer = Layers.Enum.UI_2D; this.node.addChild(this.boardNode);
        this.boardNode.setPosition(0, 30, 0);
        const boardW = GRID_SIZE * (CELL_SIZE + CELL_GAP) + CELL_GAP;
        const gBoard = this.boardNode.addComponent(Graphics);
        gBoard.roundRect(-boardW / 2 - 10, -boardW / 2 - 20, boardW + 20, boardW + 20, 24);
        gBoard.fillColor = new Color(0, 0, 0, 120); gBoard.fill();
        gBoard.roundRect(-boardW / 2 - 14, -boardW / 2 - 14, boardW + 28, boardW + 28, 24);
        gBoard.fillColor = new Color(110, 75, 50, 255); gBoard.fill();
        gBoard.roundRect(-boardW / 2 - 10, -boardW / 2 - 10, boardW + 20, boardW + 20, 20);
        gBoard.fillColor = new Color(40, 25, 15, 255); gBoard.fill();

        const sX = -boardW / 2 + CELL_GAP + CELL_SIZE / 2;
        const sY = boardW / 2 - CELL_GAP - CELL_SIZE / 2;
        this.boardNode = new Node('Grid');
        this.node.addChild(this.boardNode);
        
        const lvl = missionController.getCurrentLevel();
        const rows = lvl.rows;
        const cols = lvl.cols;
        const layout = lvl.layout;

        const totalW = cols * CELL_SIZE + (cols - 1) * CELL_GAP;
        const totalH = rows * CELL_SIZE + (rows - 1) * CELL_GAP;
        const startX = -totalW / 2 + CELL_SIZE / 2;
        const startY = totalH / 2 - CELL_SIZE / 2;

        const boardBg = new Node('BoardBg');
        this.boardNode.addChild(boardBg);
        const boardBgG = boardBg.addComponent(Graphics);
        boardBgG.roundRect(-totalW/2 - 15, -totalH/2 - 15, totalW + 30, totalH + 30, 20);
        boardBgG.fillColor = new Color(50, 30, 20, 255);
        boardBgG.fill();

        for (let r = 0; r < rows; r++) {
            this.cells[r] = [];
            for (let c = 0; c < cols; c++) {
                if (layout && layout[r][c] === CELL_DISABLED) {
                    const emptyNode = new Node('Empty');
                    this.cells[r][c] = emptyNode.addComponent(Graphics);
                    continue;
                }

                const cellNode = new Node(`Cell_${r}_${c}`);
                this.boardNode.addChild(cellNode);
                cellNode.setPosition(startX + c * (CELL_SIZE + CELL_GAP), startY - r * (CELL_SIZE + CELL_GAP), 0);
                
                const cG = cellNode.addComponent(Graphics);
                cG.roundRect(-CELL_SIZE/2, -CELL_SIZE/2, CELL_SIZE, CELL_SIZE, CELL_SIZE * 0.15);
                cG.fillColor = new Color(30, 18, 10, 255); cG.fill();
                cG.roundRect(-CELL_SIZE/2, -CELL_SIZE/2, CELL_SIZE, CELL_SIZE, CELL_SIZE * 0.15);
                cG.strokeColor = new Color(20, 12, 5, 255); cG.lineWidth = 2; cG.stroke();

                const fillNode = new Node('Fill'); fillNode.layer = Layers.Enum.UI_2D; cellNode.addChild(fillNode);
                const gFill = fillNode.addComponent(Graphics);
                fillNode.addComponent(UIOpacity).opacity = 0;
                this.cells[r][c] = gFill;
            }
        }
        
        // Add hint shadow node above cells
        this.hintNode = new Node('HintNode');
        this.hintNode.layer = Layers.Enum.UI_2D;
        this.boardNode.addChild(this.hintNode);
        this.hintNode.addComponent(Graphics);
        this.hintNode.addComponent(UIOpacity);

        const shadowNode = new Node('Shadow'); shadowNode.layer = Layers.Enum.UI_2D; this.boardNode.addChild(shadowNode);
        this.shadowGraphics = shadowNode.addComponent(Graphics);
        
        const hlNode = new Node('Highlight'); hlNode.layer = Layers.Enum.UI_2D; this.boardNode.addChild(hlNode);
        this.highlightGraphics = hlNode.addComponent(Graphics);

        this.paletteNode = new Node('Palette'); this.paletteNode.layer = Layers.Enum.UI_2D; this.node.addChild(this.paletteNode);
        this.paletteNode.setPosition(0, -450, 0); this.paletteNode.addComponent(UITransform).setContentSize(660, 260);
        const gPal = this.paletteNode.addComponent(Graphics);
        gPal.roundRect(-300, -110, 600, 200, 24); gPal.fillColor = new Color(0, 0, 0, 120); gPal.fill();
        gPal.roundRect(-304, -104, 608, 208, 24); gPal.fillColor = new Color(110, 75, 50, 255); gPal.fill();
        gPal.roundRect(-300, -100, 600, 200, 20); gPal.fillColor = new Color(40, 25, 15, 255); gPal.fill();

        this.gameOverNode = new Node('GameOver'); this.gameOverNode.layer = Layers.Enum.UI_2D; this.node.addChild(this.gameOverNode);
        const gGo = this.gameOverNode.addComponent(Graphics);
        // Reduce opacity from 230 to 120 so the user can still see the game board
        gGo.rect(-visSize.width, -visSize.height, visSize.width * 2, visSize.height * 2); gGo.fillColor = new Color(10, 5, 2, 120); gGo.fill();
        this.gameOverNode.addComponent(BlockInputEvents); this.gameOverNode.addComponent(UIOpacity).opacity = 255;


        this.gameOverPanel = new Node('GameOverPanel'); this.gameOverPanel.layer = Layers.Enum.UI_2D; this.gameOverNode.addChild(this.gameOverPanel);

        const panel = new Node('Panel'); panel.layer = Layers.Enum.UI_2D; this.gameOverPanel.addChild(panel);
        // Removed the brown background Graphics to leave only text and button
        
        const titleLbl = new Node('TitleLbl'); titleLbl.layer = Layers.Enum.UI_2D; panel.addChild(titleLbl); titleLbl.setPosition(0, 60, 0);
        this.goTitleLbl = this.createLabel(titleLbl, 'GAME OVER', 60, new Color(255, 255, 255), new Color(255, 50, 50, 255));
        
        // Increase outline width for neon effect
        const outline = titleLbl.getComponent(LabelOutline);
        if (outline) outline.width = 8;

        const goBtn = new Node('GOBtn'); goBtn.layer = Layers.Enum.UI_2D; this.gameOverPanel.addChild(goBtn); goBtn.setPosition(0, -50, 0);
        this.goBtnNode = goBtn; // Save for animation
        const gGoBtn = goBtn.addComponent(Graphics);
        // Modern Neon Pill Button
        gGoBtn.roundRect(-150, -40, 300, 80, 40); gGoBtn.fillColor = new Color(0, 0, 0, 150); gGoBtn.fill();
        gGoBtn.roundRect(-150, -40, 300, 80, 40); gGoBtn.strokeColor = new Color(50, 255, 150, 255); gGoBtn.lineWidth = 6; gGoBtn.stroke();
        
        const btnLbl = new Node('BtnLbl'); btnLbl.layer = Layers.Enum.UI_2D; goBtn.addChild(btnLbl); btnLbl.setPosition(0, 5, 0);
        this.goBtnLbl = this.createLabel(btnLbl, 'PLAY AGAIN', 34, new Color(255, 255, 255), new Color(20, 150, 80, 255));
        goBtn.addComponent(UITransform).setContentSize(300, 80);
        goBtn.on(Node.EventType.TOUCH_END, () => { 
            audioManager.playSFX('btn_click'); 
            if (this.outOfLivesState) {
                // Hết lượt thì bấm vào mới hiện popup xem QC
                this.showWatchAdsPopup();
            } else {
                gameController.restartGame(); 
                this.gameOverNode.active = false; 
            }
        });

        this.gameOverNode.active = false;
    }

    private drawCandyPiece(g: Graphics, sz: number, color: Color) {
        const rad = sz * 0.2;
        const darken = new Color(Math.floor(color.r * 0.5), Math.floor(color.g * 0.5), Math.floor(color.b * 0.5), 255);
        const light = new Color(Math.min(255, color.r + 80), Math.min(255, color.g + 80), Math.min(255, color.b + 80), 255);
        const theme = GameSettings.theme;
        
        // Shadow
        g.roundRect(-sz/2 + 3, -sz/2 - 6, sz + 2, sz + 2, rad); g.fillColor = new Color(0,0,0,180); g.fill();
        
        // Base Block
        g.roundRect(-sz/2, -sz/2, sz, sz, rad); g.fillColor = darken; g.fill();
        g.roundRect(-sz/2 + 2, -sz/2 + 2, sz - 4, sz - 6, rad); g.fillColor = color; g.fill();
        
        if (theme === 'RAINBOW' || theme === 'JELLY') {
            // Neon Border
            g.roundRect(-sz/2 + 2, -sz/2 + 2, sz - 4, sz - 4, rad);
            const neon = new Color(Math.min(255, color.r + 100), Math.min(255, color.g + 100), Math.min(255, color.b + 100), 255);
            g.strokeColor = color; g.lineWidth = 4; g.stroke();
        }
        
        if (theme === 'GOLD' || theme === 'SILVER' || theme === 'DIAMOND' || theme === 'RUBY' || theme === 'GEM') {
            // Glassy/Shiny Surface
            // Curved top highlight
            const topH = sz * 0.35;
            g.roundRect(-sz/2 + 2, sz/2 - 2 - topH, sz - 4, topH, rad); 
            g.fillColor = new Color(255, 255, 255, 120); g.fill();
            
            // Diagonal glass streak
            g.moveTo(-sz/2 + 2, -sz/2 + 2 + sz * 0.4);
            g.lineTo(sz/2 - 2 - sz * 0.4, sz/2 - 2);
            g.lineTo(sz/2 - 2, sz/2 - 2);
            g.lineTo(-sz/2 + 2, -sz/2 + 2);
            g.close();
            g.fillColor = new Color(255, 255, 255, 60); g.fill();

            // Sharp corner glare
            g.circle(-sz/2 + 10, sz/2 - 10, 4); 
            g.fillColor = new Color(255, 255, 255, 255); g.fill();
            
            // Bottom dark reflection
            g.roundRect(-sz/2 + 2, -sz/2 + 2, sz - 4, sz * 0.25, rad);
            g.fillColor = new Color(0, 0, 0, 40); g.fill();
        } else if (theme !== 'WOOD' && theme !== 'STONE') {
            // Standard Bottom Highlight (as before)
            g.roundRect(-sz/2 + 4, -sz/2 + 4, sz - 8, sz * 0.3, rad * 0.5); g.fillColor = light; g.fill();
        }
    }

    private drawRockPiece(g: Graphics, size: number, level: number) {
        const val = Math.abs(level);
        const sz = size;
        
        if (val === 1) {
            // Level 1: Reveal the block inside
            const colors = getThemeColors();
            this.drawCandyPiece(g, sz, colors[4] || colors[1]); // e.g. blue/green block
            
            // Draw small rock fragments on the corners
            g.fillColor = new Color(70, 70, 70, 255);
            g.strokeColor = new Color(40, 40, 40, 255);
            g.lineWidth = 2;
            
            // Top-left
            g.moveTo(-sz/2, -sz/2); g.lineTo(-sz/4, -sz/2); g.lineTo(-sz/2, -sz/4); g.close(); g.fill(); g.stroke();
            // Top-right
            g.moveTo(sz/2, -sz/2); g.lineTo(sz/4, -sz/2); g.lineTo(sz/2, -sz/4); g.close(); g.fill(); g.stroke();
            // Bottom-left
            g.moveTo(-sz/2, sz/2); g.lineTo(-sz/4, sz/2); g.lineTo(-sz/2, sz/4); g.close(); g.fill(); g.stroke();
            // Bottom-right
            g.moveTo(sz/2, sz/2); g.lineTo(sz/4, sz/2); g.lineTo(sz/2, sz/4); g.close(); g.fill(); g.stroke();
            return;
        }

        // Level 2 and 3: Solid Rock
        // Base rock body
        g.roundRect(-sz/2, -sz/2, sz, sz, sz * 0.15);
        g.fillColor = new Color(75, 75, 80, 255);
        g.fill();
        g.strokeColor = new Color(30, 30, 35, 255);
        g.lineWidth = 3;
        g.stroke();

        // 3D Bevel / Facets for realistic rock look
        g.moveTo(-sz/2 + 3, -sz/2 + 3);
        g.lineTo(-sz/4, -sz/2 + 3);
        g.lineTo(-sz/4 + 5, -sz/4 + 5);
        g.lineTo(-sz/2 + 3, -sz/4);
        g.close();
        g.fillColor = new Color(110, 110, 115, 255);
        g.fill();

        g.moveTo(sz/2 - 3, sz/2 - 3);
        g.lineTo(sz/4, sz/2 - 3);
        g.lineTo(sz/4 - 5, sz/4 - 5);
        g.lineTo(sz/2 - 3, sz/4);
        g.close();
        g.fillColor = new Color(40, 40, 45, 255);
        g.fill();
        
        // Inner rock polygonal texture
        g.moveTo(-sz/4, -sz/4);
        g.lineTo(sz/4, -sz/3);
        g.lineTo(sz/3, sz/4);
        g.lineTo(-sz/3, sz/3);
        g.close();
        g.strokeColor = new Color(55, 55, 60, 255);
        g.lineWidth = 2;
        g.stroke();

        // Cracks
        if (val === 2) {
            // Level 2: Broken in half (massive crack)
            g.lineWidth = 4;
            g.strokeColor = new Color(15, 15, 15, 255);
            g.moveTo(-sz/2, -sz/4);
            g.lineTo(-sz/6, -sz/8);
            g.lineTo(sz/8, sz/6);
            g.lineTo(sz/2, sz/4);
            g.stroke();
            
            // Secondary crack
            g.lineWidth = 2;
            g.moveTo(sz/8, sz/6);
            g.lineTo(0, sz/2);
            g.stroke();
        } else if (val === 3) {
            // Level 3: Small surface crack
            g.lineWidth = 2;
            g.strokeColor = new Color(30, 30, 30, 255);
            g.moveTo(-sz/4, -sz/4);
            g.lineTo(0, -sz/8);
            g.lineTo(-sz/8, 0);
            g.stroke();
        }
    }

    private registerEvents() {
        gameController.on('grid-updated', this.renderGrid, this);
        gameController.on('blocks-updated', this.renderPalette, this);
        gameController.on('score-updated', this.updateScore, this);
        gameController.on('game-over', this.showGameOver, this);
        gameController.on('mission-complete', this.showMissionComplete, this);
        gameController.on('lines-clearing', this.playClearAnimation, this);
        gameController.on('powerup-updated', this.updatePowerups, this);
        gameController.on('powerups-updated', this.updatePowerups, this);
        gameController.on('hint-triggered', this.onHintTriggered, this);
        gameController.on('clear-hint', this.clearHint, this);
        gameController.on('theme-updated', this.refreshTheme, this);
        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
        this.node.on(Node.EventType.TOUCH_END, this.onTouchEnd, this);
        this.node.on(Node.EventType.TOUCH_CANCEL, this.onTouchEnd, this);
    }

    private refreshTheme() {
        this.renderGrid();
        this.renderPalette();
    }

    private renderGrid() {
        const grid = gameController.getGrid();
        const gridRows = grid.length;
        const gridCols = grid[0].length;
        for (let r = 0; r < gridRows; r++) {
            for (let c = 0; c < gridCols; c++) {
                const gFill = this.cells[r][c]; 
                if (grid[r][c] === CELL_DISABLED) continue;

                const opacityComp = gFill.node.getComponent(UIOpacity)!; 
                const colorId = grid[r][c];
                if (colorId === 0) {
                    if (opacityComp.opacity !== 0) {
                        tween(opacityComp).to(0.2, { opacity: 0 }).start();
                    }
                } else if (colorId < 0) {
                    // Rock
                    gFill.clear();
                    this.drawRockPiece(gFill, CELL_SIZE, colorId);
                    if (opacityComp.opacity === 0) { tween(opacityComp).to(0.2, { opacity: 255 }).start(); }
                } else {
                    // Regular Block
                    gFill.clear();
                    const colors = getThemeColors();
                    const color = colors[colorId] || colors[1];
                    this.drawCandyPiece(gFill, CELL_SIZE, color);
                    if (opacityComp.opacity === 0) { tween(opacityComp).to(0.2, { opacity: 255 }).start(); }
                }
            }
        }
    }

    private updatePowerups() {
        if (this.rerollLbl && this.rerollLbl.isValid) this.rerollLbl.string = `x${gameController.getRerolls()}`;
        if (this.rotateLbl && this.rotateLbl.isValid) this.rotateLbl.string = `x${gameController.getRotates()}`;
        if (this.hintLbl && this.hintLbl.isValid) this.hintLbl.string = `x${gameController.getHints()}`;
        this.livesLbl.string = gameController.getHearts().toLocaleString();
    }

    private onHintTriggered(data: any) {
        this.currentHint = {
            shape: data.shape,
            row: data.row,
            col: data.col,
            colorId: data.colorId
        };
        this.drawHintShadow();
    }

    private clearHint() {
        this.currentHint = null;
        if (this.hintNode && this.hintNode.isValid) {
            this.hintNode.getComponent(Graphics)!.clear();
            tween(this.hintNode.getComponent(UIOpacity)!).stop();
        }
    }

    private drawHintShadow() {
        if (!this.currentHint || !this.hintNode) return;
        const g = this.hintNode.getComponent(Graphics)!;
        g.clear();
        
        const { shape, row, col, colorId } = this.currentHint;
        const R = shape.length;
        const C = shape[0].length;
        
        // Draw the shadow
        for (let r = 0; r < R; r++) {
            for (let c = 0; c < C; c++) {
                if (shape[r][c] !== 0) {
                    const targetCell = this.cells[row + r][col + c];
                    if (targetCell && targetCell.node.parent) {
                        const cellPos = targetCell.node.parent.position;
                        const sz = CELL_SIZE;
                        const px = cellPos.x;
                        const py = cellPos.y;
                        
                        g.roundRect(px - sz/2, py - sz/2, sz, sz, sz * 0.2);
                        g.fillColor = new Color(255, 255, 100, 180);
                        g.fill();
                        g.strokeColor = new Color(255, 255, 255, 255);
                        g.lineWidth = 4;
                        g.stroke();
                    }
                }
            }
        }
        
        // Pulse animation
        const uiOp = this.hintNode.getComponent(UIOpacity)!;
        uiOp.opacity = 255;
        tween(uiOp)
            .repeatForever(
                tween()
                .to(0.5, { opacity: 100 }, { easing: 'sineInOut' })
                .to(0.5, { opacity: 255 }, { easing: 'sineInOut' })
            )
            .start();
    }

    private playClearAnimation(data: { rows: number[], cols: number[], comboChain: number, linesCleared: number }) {
        if (data.comboChain > 1) {
            audioManager.playSFX('combo', { combo: data.comboChain });
        } else {
            audioManager.playSFX('clear', { lines: data.linesCleared });
        }
        
        const boardW = GRID_SIZE * (CELL_SIZE + CELL_GAP) + CELL_GAP;
        const sX = -boardW / 2 + CELL_GAP + CELL_SIZE / 2;
        const sY = boardW / 2 - CELL_GAP - CELL_SIZE / 2;
        const grid = gameController.getGrid();

        const animateCell = (r: number, c: number, colorId: number) => {
            const cx = sX + c * (CELL_SIZE + CELL_GAP);
            const cy = sY - r * (CELL_SIZE + CELL_GAP);
            
            let fragCount = 3;
            if (colorId < 0) {
                // Rock is taking damage
                const cellNode = this.cells[r][c].node;
                const origX = cellNode.position.x;
                const origY = cellNode.position.y;
                tween(cellNode)
                    .to(0.05, { position: new Vec3(origX - 8, origY, 0) })
                    .to(0.05, { position: new Vec3(origX + 8, origY, 0) })
                    .to(0.05, { position: new Vec3(origX - 5, origY, 0) })
                    .to(0.05, { position: new Vec3(origX, origY, 0) })
                    .start();
                
                if (colorId === -1) {
                    fragCount = 8; // Shatters completely
                    audioManager.playSFX('rock_break'); // Optional: if we had a sound
                } else {
                    fragCount = 4; // Just chipping
                }
            }

            // Premium Shatter effect
            for (let i = 0; i < fragCount; i++) {
                const frag = new Node('Frag'); frag.layer = Layers.Enum.UI_2D; this.boardNode.addChild(frag);
                frag.setPosition(cx, cy, 0);
                const g = frag.addComponent(Graphics);
                
                // Draw smaller random shapes
                if (Math.random() > 0.5) {
                    g.roundRect(-8, -8, 16, 16, 4);
                } else {
                    g.circle(0, 0, 8);
                }
                const colors = getThemeColors();
                let clr = colors[colorId] || colors[1];
                if (colorId < 0) {
                    if (colorId === -1) {
                        clr = Math.random() > 0.5 ? new Color(50, 255, 100, 255) : new Color(70, 70, 70, 255);
                    } else {
                        clr = new Color(70, 70, 70, 255); // Rock grey
                    }
                }
                g.fillColor = new Color(clr.r, clr.g, clr.b, 200);
                g.fill();
                
                const dx = (Math.random() - 0.5) * 180;
                const dy = (Math.random() - 0.5) * 180;
                
                tween(frag).to(0.5 + Math.random()*0.2, { 
                    position: new Vec3(frag.position.x + dx, frag.position.y + dy, 0), 
                    scale: new Vec3(0.4, 0.4, 1),
                    eulerAngles: new Vec3(0, 0, (Math.random() - 0.5) * 360)
                }, { easing: 'circOut' }).start();
                tween(frag.addComponent(UIOpacity)).to(0.6, { opacity: 0 }).call(() => frag.destroy()).start();
            }
        };

        data.rows.forEach(r => { for(let c=0; c<GRID_SIZE; c++) animateCell(r, c, grid[r][c]); });
        data.cols.forEach(c => {
            for(let r=0; r<GRID_SIZE; r++) {
                if (!data.rows.includes(r)) animateCell(r, c, grid[r][c]);
            }
        });

        // Combo Popup Text & Fireworks
        const { comboChain, linesCleared } = data;
        let txt = ""; let outlineColor = new Color(255, 255, 255);
        
        if (comboChain > 1 && linesCleared > 1) {
            txt = `PERFECT!\nCombo x${comboChain}`;
            outlineColor = new Color(255, 0, 255); // Neon Pink/Magenta
        } else if (linesCleared > 1) {
            txt = `GREAT!\nLines x${linesCleared}`;
            outlineColor = new Color(0, 255, 255); // Neon Cyan
        } else if (comboChain > 1) {
            txt = `COMBO!\nx${comboChain}`;
            outlineColor = new Color(16, 185, 129); // Neon Emerald
        }
        
        if (txt !== "") {
            // Board Shake Effect
            tween(this.boardNode)
                .to(0.05, { position: new Vec3(12, 42, 0) })
                .to(0.05, { position: new Vec3(-12, 18, 0) })
                .to(0.05, { position: new Vec3(12, 45, 0) })
                .to(0.05, { position: new Vec3(-12, 15, 0) })
                .to(0.05, { position: new Vec3(0, 30, 0) })
                .start();

            // Fireworks (reduced count to avoid lag)
            for (let i = 0; i < 12; i++) {
                const spark = new Node('Spark'); spark.layer = Layers.Enum.UI_2D; this.boardNode.addChild(spark);
                spark.setPosition(0, 50, 0);
                const g = spark.addComponent(Graphics);
                // Random vibrant colors for fireworks
                const rColor = [
                    new Color(255, 50, 50), new Color(50, 255, 50), new Color(50, 50, 255),
                    new Color(255, 255, 50), new Color(255, 50, 255), new Color(50, 255, 255)
                ];
                g.fillColor = rColor[Math.floor(Math.random() * rColor.length)];
                g.circle(0, 0, 8 + Math.random() * 8);
                g.fill();
                
                const angle = Math.random() * Math.PI * 2;
                const speed = 100 + Math.random() * 250;
                const dx = Math.cos(angle) * speed;
                const dy = Math.sin(angle) * speed;
                
                tween(spark).to(0.6 + Math.random()*0.3, { 
                    position: new Vec3(dx, 50 + dy, 0),
                    scale: new Vec3(0.1, 0.1, 1)
                }, { easing: 'quadOut' }).start();
                tween(spark.addComponent(UIOpacity)).to(0.7, { opacity: 0 }).call(() => spark.destroy()).start();
            }

            const comboNode = new Node('ComboPopup'); comboNode.layer = Layers.Enum.UI_2D; this.boardNode.addChild(comboNode);
            comboNode.setPosition(0, 50, 0); comboNode.setScale(0, 0, 1);
            
            const lbl = this.createLabel(comboNode, txt, 75, new Color(255, 255, 255), outlineColor);
            lbl.lineHeight = 85;
            
            const outline = comboNode.getComponent(LabelOutline);
            if (outline) outline.width = 6;
            
            const uo = comboNode.addComponent(UIOpacity);
            tween(comboNode).to(0.3, { scale: new Vec3(1.2, 1.2, 1) }, { easing: 'backOut' })
                .delay(0.5).to(0.2, { scale: new Vec3(1.5, 1.5, 1) }).start();
            tween(comboNode).delay(0.8).by(0.4, { position: new Vec3(0, 150, 0) }).start();
            tween(uo).delay(0.8).to(0.4, { opacity: 0 }).call(() => comboNode.destroy()).start();
        }
    }

    private renderPalette() {
        this.paletteNode.removeAllChildren(); const blocks = gameController.getAvailableBlocks(); const spacing = 200;
        for (let i = 0; i < blocks.length; i++) {
            const block = blocks[i]; if (!block) continue;
            const bNode = new Node(`PaletteBlock_${i}`); bNode.layer = Layers.Enum.UI_2D; this.paletteNode.addChild(bNode);
            bNode.setPosition((i - 1) * spacing, 0, 0); bNode.addComponent(UITransform).setContentSize(150, 150);
            this.drawBlock(bNode, block, 35);
        }
    }

    private drawBlock(parent: Node, block: Block, bSize: number) {
        const rows = block.shape.length; const cols = block.shape[0].length; 
        const bGap = bSize === CELL_SIZE ? CELL_GAP : 2;
        const sX = -(cols * bSize + (cols - 1) * bGap) / 2 + bSize / 2; 
        const sY = (rows * bSize + (rows - 1) * bGap) / 2 - bSize / 2;
        const colors = getThemeColors();
        const color = colors[block.colorId] || colors[1];
        
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (block.shape[r][c] === 1) {
                    const piece = new Node('P'); piece.layer = Layers.Enum.UI_2D; parent.addChild(piece);
                    const g = piece.addComponent(Graphics);
                    this.drawCandyPiece(g, bSize, color);
                    piece.setPosition(sX + c * (bSize + bGap), sY - r * (bSize + bGap), 0);
                }
            }
        }
    }

    private showMissionComplete(data: any) {
        audioManager.playSFX('game_over'); // TODO: Add success sound
        
        const popup = new Node('MissionComplete');
        this.node.addChild(popup);
        popup.layer = Layers.Enum.UI_2D;
        popup.addComponent(BlockInputEvents);

        const bg = popup.addComponent(Graphics);
        bg.fillColor = new Color(0, 0, 0, 200);
        bg.fillRect(-1000, -1000, 2000, 2000);

        const panel = new Node('Panel');
        popup.addChild(panel);
        const panelG = panel.addComponent(Graphics);
        panelG.roundRect(-200, -150, 400, 300, 20);
        panelG.fillColor = new Color(50, 30, 20, 255);
        panelG.fill();

        const title = new Node('Title');
        panel.addChild(title);
        title.setPosition(0, 80);
        const titleLbl = title.addComponent(Label);
        titleLbl.string = 'MISSION COMPLETE!';
        titleLbl.fontSize = 32;
        titleLbl.font = CustomFont;
        titleLbl.color = new Color(255, 215, 0, 255);
        const ol = title.addComponent(LabelOutline);
        ol.color = new Color(100, 50, 0, 255);
        ol.width = 3;

        const info = new Node('Info');
        panel.addChild(info);
        info.setPosition(0, 10);
        const infoLbl = info.addComponent(Label);
        infoLbl.string = data.unlockedNew ? 'New level unlocked!' : 'Level cleared again!';
        infoLbl.fontSize = 24;
        infoLbl.font = CustomFont;

        const btnNode = new Node('ReturnBtn');
        btnNode.addComponent(UITransform).setContentSize(200, 60);
        panel.addChild(btnNode);
        btnNode.setPosition(0, -70);
        const btnG = btnNode.addComponent(Graphics);
        btnG.roundRect(-100, -30, 200, 60, 15);
        btnG.fillColor = new Color(34, 197, 94, 255);
        btnG.fill();

        const btnLblNode = new Node('Label');
        btnNode.addChild(btnLblNode);
        const btnLbl = btnLblNode.addComponent(Label);
        btnLbl.string = 'CONTINUE';
        btnLbl.fontSize = 24;
        btnLbl.font = CustomFont;

        btnNode.on(Node.EventType.TOUCH_END, () => {
            if (this.onReturnToMenu) this.onReturnToMenu();
        });

        popup.scale = new Vec3(0,0,0);
        tween(popup).to(0.3, { scale: new Vec3(1,1,1) }, { easing: 'backOut' }).start();
    }

    private updateScore() {
        const currentScore = gameController.getScore();
        const targetScore = missionController.getCurrentLevel().targetScore;
        this.scoreLabel.string = `${currentScore} / ${targetScore}`;
        
        if (currentScore >= targetScore) {
            this.scoreLabel.color = new Color(0, 255, 0, 255);
        } else {
            this.scoreLabel.color = new Color(255, 255, 255, 255);
        }
        tween(this.scoreLabel.node).to(0.1, { scale: new Vec3(1.5, 1.5, 1) }).to(0.2, { scale: new Vec3(1, 1, 1) }).start();
    }

    private showGameOver(data: { lives: number, outOfLives: boolean }) {
        audioManager.playSFX('game_over');
        this.outOfLivesState = data.outOfLives;
        
        // Delay showing the popup so the user can realize they are stuck
        setTimeout(() => {
            if (!this.node.isValid) return;
            this.gameOverNode.active = true; this.gameOverNode.getComponent(UIOpacity)!.opacity = 0;
            tween(this.gameOverNode.getComponent(UIOpacity)!).to(0.3, { opacity: 255 }).start();
            
            // Pop-in animation for the panel
            this.gameOverPanel.setScale(0.7, 0.7, 1);
            tween(this.gameOverPanel).to(0.5, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();

            this.goTitleLbl.string = "GAME OVER";
            this.goTitleLbl.fontSize = 70;
            this.goTitleLbl.color = new Color(255, 255, 255);
            this.goBtnLbl.string = "PLAY AGAIN";
            
            // Stop any previous tweens on these nodes
            Tween.stopAllByTarget(this.goTitleLbl.node);
            Tween.stopAllByTarget(this.goBtnNode);
            
            // Continuous Breathing Animation for Title
            tween(this.goTitleLbl.node)
                .to(1.0, { scale: new Vec3(1.08, 1.08, 1) }, { easing: 'sineInOut' })
                .to(1.0, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' })
                .union()
                .repeatForever()
                .start();
                
            // Continuous Breathing Animation for Button
            tween(this.goBtnNode)
                .to(0.8, { scale: new Vec3(1.05, 1.05, 1) }, { easing: 'sineInOut' })
                .to(0.8, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' })
                .union()
                .repeatForever()
                .start();
        }, 1200);
    }

    private showWatchAdsPopup() {
        const popup = new Node('WatchAdsPopup'); popup.layer = Layers.Enum.UI_2D; this.node.addChild(popup);
        const visSize = view.getVisibleSize();
        const bg = new Node('AdsBg'); bg.layer = Layers.Enum.UI_2D; popup.addChild(bg);
        bg.addComponent(UITransform).setContentSize(visSize.width * 2, visSize.height * 2);
        const gBg = bg.addComponent(Graphics); gBg.rect(-visSize.width, -visSize.height, visSize.width*2, visSize.height*2); gBg.fillColor = new Color(10, 5, 2, 245); gBg.fill();
        bg.addComponent(BlockInputEvents);

        const panel = new Node('AdsPanel'); panel.layer = Layers.Enum.UI_2D; popup.addChild(panel);
        const gPanel = panel.addComponent(Graphics);
        gPanel.roundRect(-250, -205, 500, 410, 24); gPanel.fillColor = new Color(74, 50, 36, 255); gPanel.fill();
        gPanel.roundRect(-250, -200, 500, 400, 20); gPanel.fillColor = new Color(97, 65, 46, 255); gPanel.fill();
        gPanel.roundRect(-230, -180, 460, 360, 16); gPanel.fillColor = new Color(86, 59, 42, 255); gPanel.fill();

        const heartNode = new Node('Heart'); heartNode.layer = Layers.Enum.UI_2D; panel.addChild(heartNode); heartNode.setPosition(0, 100, 0);
        createFAIcon(heartNode, FAIcons.HEART, 70, new Color(239, 68, 68));

        const txtNode = new Node('Txt'); txtNode.layer = Layers.Enum.UI_2D; panel.addChild(txtNode); txtNode.setPosition(0, 20, 0);
        this.createLabel(txtNode, "OUT OF HEARTS!", 32, new Color(255,255,255));

        const subTxtNode = new Node('SubTxt'); subTxtNode.layer = Layers.Enum.UI_2D; panel.addChild(subTxtNode); subTxtNode.setPosition(0, -25, 0);
        this.createLabel(subTxtNode, "Watch a short video to get +1 Play", 22, new Color(251, 228, 199));

        const watchBtn = new Node('WatchBtn'); watchBtn.layer = Layers.Enum.UI_2D; panel.addChild(watchBtn); watchBtn.setPosition(0, -100, 0);
        watchBtn.addComponent(UITransform).setContentSize(300, 80);
        const gWBtn = watchBtn.addComponent(Graphics);
        gWBtn.roundRect(-150, -45, 300, 80, 40); gWBtn.fillColor = new Color(20, 100, 50); gWBtn.fill();
        gWBtn.roundRect(-150, -40, 300, 80, 40); gWBtn.fillColor = new Color(74, 222, 128); gWBtn.fill();

        const watchLbl = new Node('WLbl'); watchLbl.layer = Layers.Enum.UI_2D; watchBtn.addChild(watchLbl); watchLbl.setPosition(0, -5, 0);
        const wTxt = this.createLabel(watchLbl, "WATCH AD", 30, new Color(255,255,255));

        watchBtn.on(Node.EventType.TOUCH_END, () => {
            wTxt.string = "Loading...";
            setTimeout(() => { 
                gameController.addLives(1);
                gameController.restartGame();
                this.gameOverNode.active = false;
                popup.destroy(); 
            }, 1000);
        });

        const closeBtn = new Node('CloseBtn'); closeBtn.layer = Layers.Enum.UI_2D; panel.addChild(closeBtn); closeBtn.setPosition(210, 160, 0);
        const gClose = closeBtn.addComponent(Graphics);
        gClose.circle(0, 0, 20); gClose.fillColor = new Color(48, 30, 20); gClose.fill();
        const closeIconNode = new Node('CloseIcon'); closeIconNode.layer = Layers.Enum.UI_2D; closeBtn.addChild(closeIconNode); closeIconNode.setPosition(0, -2, 0);
        createFAIcon(closeIconNode, FAIcons.CLOSE, 24, new Color(251, 228, 199));
        
        closeBtn.addComponent(UITransform).setContentSize(50, 50);
        closeBtn.on(Node.EventType.TOUCH_END, () => { 
            popup.destroy(); 
            if (this.onReturnToMenu) this.onReturnToMenu();
        });

        popup.addComponent(UIOpacity).opacity = 0;
        tween(popup.getComponent(UIOpacity)!).to(0.2, { opacity: 255 }).start();
    }

    private onTouchStart(event: EventTouch) {
        if (this.draggingNode || this.gameOverNode.active) return;
        const loc = event.getUILocation();
        const localPos = this.paletteNode.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(loc.x, loc.y, 0));
        const spacing = 200;
        for (let i = 0; i < 3; i++) {
            const block = gameController.getAvailableBlocks()[i]; if (!block) continue;
            const bx = (i - 1) * spacing;
            if (Math.abs(localPos.x - bx) < 75 && Math.abs(localPos.y) < 75) {
                audioManager.playSFX('pickup_block');
                this.draggingBlockIdx = i; this.draggingNode = new Node('DragBlock'); this.draggingNode.layer = Layers.Enum.UI_2D;
                this.node.addChild(this.draggingNode); this.drawBlock(this.draggingNode, block, CELL_SIZE);
                const wLoc = this.node.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(loc.x, loc.y, 0));
                this.originalPos.set(wLoc); this.draggingNode.setPosition(wLoc.x, wLoc.y + 120, 0);
                this.paletteNode.children[i].active = false; break;
            }
        }
    }

    private getGridRowColFromPos(pos: Vec3, blockShape: number[][]): { row: number, col: number } | null {
        const boardTrans = this.boardNode.getComponent(UITransform)!;
        const boardWLoc = this.node.getComponent(UITransform)!.convertToWorldSpaceAR(pos);
        const boardLocal = boardTrans.convertToNodeSpaceAR(boardWLoc);

        const rows = blockShape.length; const cols = blockShape[0].length;
        const bWidth = cols * CELL_SIZE + (cols - 1) * CELL_GAP;
        const bHeight = rows * CELL_SIZE + (rows - 1) * CELL_GAP;

        const dragTopLeftX = boardLocal.x - bWidth / 2;
        const dragTopLeftY = boardLocal.y + bHeight / 2;
        const pieceCenterX = dragTopLeftX + CELL_SIZE / 2;
        const pieceCenterY = dragTopLeftY - CELL_SIZE / 2;

        const boardW = GRID_SIZE * (CELL_SIZE + CELL_GAP) + CELL_GAP;
        const boardTopLeftCenterX = -boardW / 2 + CELL_GAP + CELL_SIZE / 2;
        const boardTopLeftCenterY = boardW / 2 - CELL_GAP - CELL_SIZE / 2;

        const col = Math.round((pieceCenterX - boardTopLeftCenterX) / (CELL_SIZE + CELL_GAP));
        const row = Math.round((boardTopLeftCenterY - pieceCenterY) / (CELL_SIZE + CELL_GAP));

        if (col < -1 || col > GRID_SIZE || row < -1 || row > GRID_SIZE) return null;
        return { row, col };
    }

    private drawShadow(shape: number[][], row: number, col: number) {
        this.shadowGraphics.clear();
        const boardW = GRID_SIZE * (CELL_SIZE + CELL_GAP) + CELL_GAP;
        const sX = -boardW / 2 + CELL_GAP + CELL_SIZE / 2;
        const sY = boardW / 2 - CELL_GAP - CELL_SIZE / 2;
        
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[0].length; c++) {
                if (shape[r][c] === 1) {
                    const gridR = row + r; const gridC = col + c;
                    if (gridR >= 0 && gridR < GRID_SIZE && gridC >= 0 && gridC < GRID_SIZE) {
                        const cx = sX + gridC * (CELL_SIZE + CELL_GAP);
                        const cy = sY - gridR * (CELL_SIZE + CELL_GAP);
                        this.shadowGraphics.roundRect(cx - CELL_SIZE/2, cy - CELL_SIZE/2, CELL_SIZE, CELL_SIZE, CELL_SIZE * 0.15);
                        this.shadowGraphics.fillColor = new Color(255, 215, 0, 120); // Yellow shadow
                        this.shadowGraphics.fill();
                    }
                }
            }
        }
    }

    private drawHighlightLines(rows: number[], cols: number[]) {
        this.highlightGraphics.clear();
        const boardW = GRID_SIZE * (CELL_SIZE + CELL_GAP) + CELL_GAP;
        const sX = -boardW / 2 + CELL_GAP + CELL_SIZE / 2;
        const sY = boardW / 2 - CELL_GAP - CELL_SIZE / 2;

        const drawHlBox = (cx: number, cy: number, w: number, h: number) => {
            this.highlightGraphics.roundRect(cx - w/2, cy - h/2, w, h, 16);
            this.highlightGraphics.fillColor = new Color(255, 255, 255, 70); this.highlightGraphics.fill();
            this.highlightGraphics.roundRect(cx - w/2, cy - h/2, w, h, 16);
            this.highlightGraphics.strokeColor = new Color(255, 255, 255, 180); this.highlightGraphics.lineWidth = 3; this.highlightGraphics.stroke();
        };

        rows.forEach(r => {
            const cy = sY - r * (CELL_SIZE + CELL_GAP);
            drawHlBox(0, cy, boardW - CELL_GAP * 2 + 8, CELL_SIZE + 8);
        });
        cols.forEach(c => {
            const cx = sX + c * (CELL_SIZE + CELL_GAP);
            drawHlBox(cx, 0, CELL_SIZE + 8, boardW - CELL_GAP * 2 + 8);
        });
    }

    private onTouchMove(event: EventTouch) {
        if (!this.draggingNode) return;
        const loc = event.getUILocation();
        const wLoc = this.node.getComponent(UITransform)!.convertToNodeSpaceAR(new Vec3(loc.x, loc.y, 0));
        this.draggingNode.setPosition(wLoc.x, wLoc.y + 120, 0);

        const block = gameController.getAvailableBlocks()[this.draggingBlockIdx];
        if (block) {
            const gridPos = this.getGridRowColFromPos(this.draggingNode.position, block.shape);
            if (gridPos && isPlacementValid(gameController.getGrid(), block.shape, gridPos.row, gridPos.col)) {
                if (this.lastDragGridPos.row !== gridPos.row || this.lastDragGridPos.col !== gridPos.col) {
                    this.lastDragGridPos = { row: gridPos.row, col: gridPos.col };
                    this.drawShadow(block.shape, gridPos.row, gridPos.col);

                    // Check for potential clears
                    const gridCopy = gameController.getGrid().map(r => [...r]);
                    placeBlock(gridCopy, block.shape, gridPos.row, gridPos.col, 1);
                    const { rows, cols } = findFullLines(gridCopy);
                    if (rows.length > 0 || cols.length > 0) {
                        this.drawHighlightLines(rows, cols);
                    } else {
                        this.highlightGraphics.clear();
                    }
                }
            } else {
                if (this.lastDragGridPos.row !== -1) {
                    this.lastDragGridPos = { row: -1, col: -1 };
                    this.shadowGraphics.clear();
                    this.highlightGraphics.clear();
                }
            }
        }
    }

    private onTouchEnd(event: EventTouch) {
        if (!this.draggingNode) return;
        this.shadowGraphics.clear();
        this.highlightGraphics.clear();
        this.lastDragGridPos = { row: -1, col: -1 };

        const block = gameController.getAvailableBlocks()[this.draggingBlockIdx];
        if (block) {
            const gridPos = this.getGridRowColFromPos(this.draggingNode.position, block.shape);
            
            if (gridPos && gameController.placeBlock(block.id, gridPos.row, gridPos.col)) {
                audioManager.playSFX('place_block');
                this.draggingNode.destroy(); this.draggingNode = null; this.draggingBlockIdx = -1; return;
            }
        }

        audioManager.playSFX('cancel');

        tween(this.draggingNode).to(0.2, { position: this.originalPos, scale: new Vec3(0.5, 0.5, 1) }).call(() => {
            if (this.draggingBlockIdx >= 0) { const pb = this.paletteNode.children[this.draggingBlockIdx]; if (pb) pb.active = true; }
            this.draggingNode?.destroy(); this.draggingNode = null; this.draggingBlockIdx = -1;
        }).start();
    }

    update(dt: number) {
        const theme = GameSettings.theme;
        if (theme === 'RAINBOW') {
            import('./UIUtils').then(utils => {
                utils.updateRainbowHue(dt);
                this.updateRainbowTheme();
            });
        }
        
        if (theme === 'GOLD' || theme === 'SILVER' || theme === 'DIAMOND' || theme === 'RUBY' || theme === 'GEM') {
            this.sparkleTimer -= dt;
            if (this.sparkleTimer <= 0) {
                this.sparkleTimer = Math.random() * 0.3 + 0.1; // Faster: 0.1s to 0.4s
                this.spawnSparkle();
            }
        }
    }

    private spawnSparkle() {
        const targets: Vec3[] = [];
        const grid = gameController.getGrid();
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                if (grid[r][c] !== 0) {
                    const cell = this.cells[r][c].node;
                    if (cell.getComponent(UIOpacity)!.opacity > 100) {
                        targets.push(cell.getWorldPosition());
                    }
                }
            }
        }
        const blocks = gameController.getAvailableBlocks();
        for (let i = 0; i < blocks.length; i++) {
            if (blocks[i] && this.paletteNode.children[i].active) {
                const pieces = this.paletteNode.children[i].children;
                if (pieces.length > 0) targets.push(pieces[0].getWorldPosition());
            }
        }

        if (targets.length === 0) return;
        const targetPos = targets[Math.floor(Math.random() * targets.length)];
        const localPosCenter = this.node.getComponent(UITransform)!.convertToNodeSpaceAR(targetPos);
        
        // Spawn 1 to 3 sparkles
        const count = Math.floor(Math.random() * 3) + 1;
        for (let i = 0; i < count; i++) {
            const sparkle = new Node('Sparkle');
            sparkle.layer = Layers.Enum.UI_2D;
            this.node.addChild(sparkle);
            
            const offsetX = (Math.random() - 0.5) * 40;
            const offsetY = (Math.random() - 0.5) * 40;
            sparkle.setPosition(localPosCenter.x + offsetX, localPosCenter.y + offsetY, 0);

            const g = sparkle.addComponent(Graphics);
            g.fillColor = new Color(255, 255, 255, 255);
            const size = Math.random() * 8 + 8; // 8 to 16
            const thick = size / 6;
            g.moveTo(0, size); g.lineTo(thick, thick); g.lineTo(size, 0); g.lineTo(thick, -thick);
            g.lineTo(0, -size); g.lineTo(-thick, -thick); g.lineTo(-size, 0); g.lineTo(-thick, thick);
            g.close();
            g.fill();

            sparkle.setScale(0, 0, 1);
            sparkle.addComponent(UIOpacity).opacity = 255;
            tween(sparkle)
                .to(0.15, { scale: new Vec3(1.2, 1.2, 1) }, { easing: 'sineOut' })
                .to(0.15, { scale: new Vec3(0, 0, 1) }, { easing: 'sineIn' })
                .call(() => { sparkle.destroy(); })
                .start();
            
            tween(sparkle).by(0.3, { angle: (Math.random() > 0.5 ? -90 : 90) }).start();
        }
    }

    private updateRainbowTheme() {
        const colors = getThemeColors();
        
        const grid = gameController.getGrid();
        for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
                const gFill = this.cells[r][c];
                const colorId = grid[r][c];
                if (colorId !== 0 && gFill.node.getComponent(UIOpacity)!.opacity > 0) {
                    gFill.clear();
                    this.drawCandyPiece(gFill, CELL_SIZE, colors[colorId] || colors[1]);
                }
            }
        }
        
        const blocks = gameController.getAvailableBlocks();
        for (let i = 0; i < blocks.length; i++) {
            const block = blocks[i];
            if (!block) continue;
            const bNode = this.paletteNode.children[i];
            if (bNode && bNode.active) {
                const color = colors[block.colorId] || colors[1];
                bNode.children.forEach(piece => {
                    const g = piece.getComponent(Graphics);
                    if (g) {
                        g.clear();
                        this.drawCandyPiece(g, 35, color);
                    }
                });
            }
        }
        
        if (this.draggingNode && this.draggingBlockIdx !== -1) {
            const block = gameController.getAvailableBlocks()[this.draggingBlockIdx];
            if (block) {
                const color = colors[block.colorId] || colors[1];
                this.draggingNode.children.forEach(piece => {
                    const g = piece.getComponent(Graphics);
                    if (g) {
                        g.clear();
                        this.drawCandyPiece(g, CELL_SIZE, color);
                    }
                });
            }
        }
    }
}

