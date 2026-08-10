import { _decorator, Component, Node, UITransform, Color, Vec3, EventTouch, Label, Graphics, LabelOutline, BlockInputEvents, view, tween } from 'cc';
import { missionController } from '../logic/MissionController';
import { gameController } from '../logic/GameController';
import { CustomFont, createFAIcon, FAIcons } from './UIUtils';
import { audioManager } from '../AudioManager';

const { ccclass } = _decorator;

@ccclass('MissionMenuView')
export class MissionMenuView extends Component {
    private mapContent: Node = null!;
    private startTouchY: number = 0;
    private startContentY: number = 0;
    private maxScrollY: number = 0;
    private minScrollY: number = 0;
    private onBackCallback: Function | null = null;
    private onPlayMissionCallback: Function | null = null;

    private selectedLevel: number = 1;
    private levelNodesArr: Node[] = [];
    private playBtnNode: Node = null!;
    private playBtnLbl: Label = null!;

    public init(onBack: Function, onPlayMission: Function) {
        this.onBackCallback = onBack;
        this.onPlayMissionCallback = onPlayMission;
    }

    onLoad() {
        this.node.addComponent(BlockInputEvents);
        const visSize = view.getVisibleSize();
        
        // Striped Background
        const bgNode = new Node('Bg');
        this.node.addChild(bgNode);
        const bgG = bgNode.addComponent(Graphics);
        bgG.rect(-visSize.width, -visSize.height, visSize.width * 2, visSize.height * 2);
        bgG.fillColor = new Color(91, 62, 50, 255); 
        bgG.fill();
        for (let x = -visSize.width; x < visSize.width; x += 35) {
            bgG.rect(x, -visSize.height, 17.5, visSize.height * 2);
            bgG.fillColor = new Color(81, 53, 41, 255); 
            bgG.fill();
        }

        this.mapContent = new Node('MapContent');
        this.node.addChild(this.mapContent);
        this.mapContent.setPosition(0, 0);

        this.buildMap();

        // Fixed Top Header
        const header = new Node('Header');
        this.node.addChild(header);
        header.setPosition(0, visSize.height / 2 - 80);
        
        const hG = header.addComponent(Graphics);
        hG.roundRect(-340, -55, 680, 110, 25);
        hG.fillColor = new Color(50, 30, 20, 255);
        hG.fill();
        hG.roundRect(-335, -50, 670, 100, 20);
        hG.fillColor = new Color(74, 46, 32, 255);
        hG.fill();
        hG.roundRect(-330, -45, 660, 95, 15);
        hG.fillColor = new Color(86, 54, 40, 255);
        hG.fill();

        const title = new Node('Title');
        header.addChild(title);
        const titleLbl = title.addComponent(Label);
        titleLbl.string = 'MISSION';
        titleLbl.fontSize = 50;
        titleLbl.font = CustomFont;
        titleLbl.color = new Color(255, 240, 180);
        titleLbl.isBold = true;
        const ol = title.addComponent(LabelOutline);
        ol.color = new Color(40, 20, 10, 255);
        ol.width = 4;

        // Header Back Button
        const backBtn = new Node('BackBtn');
        backBtn.addComponent(UITransform).setContentSize(80, 80);
        header.addChild(backBtn);
        backBtn.setPosition(-260, 0);
        const gBack = backBtn.addComponent(Graphics);
        gBack.circle(0, -3, 35); gBack.fillColor = new Color(40, 20, 10, 255); gBack.fill();
        gBack.circle(0, 0, 35); gBack.fillColor = new Color(243, 219, 169, 255); gBack.fill();
        gBack.circle(0, 0, 30); gBack.fillColor = new Color(110, 75, 50, 255); gBack.fill();
        
        const backIcon = new Node('BackIcon');
        createFAIcon(backIcon, FAIcons.CHEVRON_LEFT, 30, new Color(255, 240, 180));
        backBtn.addChild(backIcon);
        backIcon.setPosition(-2, 0);
        backBtn.on(Node.EventType.TOUCH_END, () => {
            audioManager.playSFX('click');
            if (this.onBackCallback) this.onBackCallback();
        });

        // Fixed Bottom Play Button
        this.playBtnNode = new Node('PlayBtn');
        this.playBtnNode.addComponent(UITransform).setContentSize(460, 100);
        this.node.addChild(this.playBtnNode);
        this.playBtnNode.setPosition(0, -visSize.height / 2 + 120);
        
        const pG = this.playBtnNode.addComponent(Graphics);
        pG.roundRect(-230, -55, 460, 110, 25); pG.fillColor = new Color(20, 70, 30, 255); pG.fill();
        pG.roundRect(-230, -45, 460, 100, 25); pG.fillColor = new Color(90, 180, 60, 255); pG.fill();
        pG.roundRect(-225, -40, 450, 90, 20); pG.fillColor = new Color(110, 200, 70, 255); pG.fill();
        pG.roundRect(-220, 10, 440, 30, 15); pG.fillColor = new Color(255, 255, 255, 60); pG.fill();

        const pLblNode = new Node('PlayLbl');
        this.playBtnNode.addChild(pLblNode);
        pLblNode.setPosition(0, -2);
        this.playBtnLbl = pLblNode.addComponent(Label);
        this.playBtnLbl.string = 'PLAY LEVEL 1';
        this.playBtnLbl.fontSize = 36;
        this.playBtnLbl.font = CustomFont;
        this.playBtnLbl.color = new Color(255, 255, 255);
        this.playBtnLbl.isBold = true;
        const pOl = pLblNode.addComponent(LabelOutline);
        pOl.color = new Color(30, 90, 20, 255);
        pOl.width = 3;

        this.playBtnNode.on(Node.EventType.TOUCH_START, () => {
            tween(this.playBtnNode).to(0.05, { scale: new Vec3(0.95, 0.95, 1) }).start();
            audioManager.playSFX('btn_click');
        });
        this.playBtnNode.on(Node.EventType.TOUCH_CANCEL, () => {
            tween(this.playBtnNode).to(0.05, { scale: new Vec3(1, 1, 1) }).start();
        });
        this.playBtnNode.on(Node.EventType.TOUCH_END, () => {
            tween(this.playBtnNode).to(0.05, { scale: new Vec3(1, 1, 1) }).start();
            missionController.setCurrentLevel(this.selectedLevel);
            gameController.switchMode('mission');
            if (this.onPlayMissionCallback) this.onPlayMissionCallback();
        });

        this.node.on(Node.EventType.TOUCH_START, this.onTouchStart, this);
        this.node.on(Node.EventType.TOUCH_MOVE, this.onTouchMove, this);
    }

    onEnable() {
        const unlocked = missionController.getMaxUnlockedLevel();
        this.selectLevel(unlocked);
        
        if (this.levelNodesArr[unlocked]) {
            const targetY = -this.levelNodesArr[unlocked].position.y;
            let clampedY = Math.max(this.minScrollY, Math.min(this.maxScrollY, targetY));
            this.mapContent.setPosition(0, clampedY);
        }
    }

    private buildMap() {
        const totalLevels = missionController.getTotalLevels();
        const pathG = this.mapContent.addComponent(Graphics);
        pathG.lineJoin = Graphics.LineJoin.ROUND;
        pathG.lineCap = Graphics.LineCap.ROUND;

        const points: {x: number, y: number}[] = [];
        for (let i = 1; i <= totalLevels; i++) {
            const y = (i - 1) * 200;
            const x = Math.sin((i - 1) * 0.8) * 160; 
            points.push({x, y});
        }

        if (points.length > 0) {
            pathG.lineWidth = 50;
            pathG.strokeColor = new Color(60, 40, 30, 255);
            
            const smoothPoints = [];
            for (let i = 0; i < points.length - 1; i++) {
                const p0 = points[i];
                const p1 = points[i+1];
                for(let t = 0; t < 1; t += 0.1) {
                    const py = p0.y + (p1.y - p0.y) * t;
                    const px = Math.sin((py / 200) * 0.8) * 160;
                    smoothPoints.push({x: px, y: py});
                }
            }
            smoothPoints.push(points[points.length - 1]);

            pathG.moveTo(smoothPoints[0].x, smoothPoints[0].y);
            for (let i = 1; i < smoothPoints.length; i++) {
                pathG.lineTo(smoothPoints[i].x, smoothPoints[i].y);
            }
            pathG.stroke();

            pathG.lineWidth = 20;
            pathG.strokeColor = new Color(20, 10, 5, 255);
            pathG.moveTo(smoothPoints[0].x, smoothPoints[0].y);
            for (let i = 1; i < smoothPoints.length; i++) {
                pathG.lineTo(smoothPoints[i].x, smoothPoints[i].y);
            }
            pathG.stroke();
        }

        const unlocked = missionController.getMaxUnlockedLevel();
        this.levelNodesArr = [];

        for (let i = 1; i <= totalLevels; i++) {
            const pos = points[i - 1];
            const isUnlocked = i <= unlocked;
            const config = missionController.getLevel(i);
            const layout = config.layout; // 8x8 array

            const lvlNode = new Node(`Level_${i}`);
            lvlNode.addComponent(UITransform).setContentSize(120, 120);
            this.mapContent.addChild(lvlNode);
            lvlNode.setPosition(pos.x, pos.y);

            this.levelNodesArr[i] = lvlNode;
            const g = lvlNode.addComponent(Graphics);
            
            const cellSize = 12;
            const offsetX = -48;
            const offsetY = 48;

            // Draw base shadow / outer border
            g.fillColor = new Color(50, 30, 20, 255);
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    if (layout && layout[r][c] === 0) {
                        g.roundRect(offsetX + c * cellSize, offsetY - r * cellSize - 4, cellSize + 2, cellSize + 2, 3);
                    }
                }
            }
            g.fill();

            // Draw main fill
            g.fillColor = isUnlocked ? new Color(110, 65, 45, 255) : new Color(86, 59, 42, 255);
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    if (layout && layout[r][c] === 0) {
                        g.roundRect(offsetX + c * cellSize, offsetY - r * cellSize, cellSize, cellSize, 2);
                    }
                }
            }
            g.fill();

            const glowNode = new Node('Glow');
            lvlNode.addChild(glowNode);
            const gGlow = glowNode.addComponent(Graphics);
            gGlow.strokeColor = new Color(255, 200, 50, 255); 
            gGlow.lineWidth = 4;
            gGlow.fillColor = new Color(255, 200, 50, 50); // inner glow
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    if (layout && layout[r][c] === 0) {
                        gGlow.roundRect(offsetX + c * cellSize - 2, offsetY - r * cellSize - 2, cellSize + 4, cellSize + 4, 4);
                    }
                }
            }
            gGlow.fill();
            gGlow.stroke();
            glowNode.active = false;

            if (!isUnlocked) {
                const lockNode = new Node('Lock');
                lvlNode.addChild(lockNode);
                const gLock = lockNode.addComponent(Graphics);
                gLock.fillColor = new Color(0, 0, 0, 150); 
                for (let r = 0; r < 8; r++) {
                    for (let c = 0; c < 8; c++) {
                        if (layout && layout[r][c] === 0) {
                            gLock.roundRect(offsetX + c * cellSize - 1, offsetY - r * cellSize - 1, cellSize + 2, cellSize + 2, 2);
                        }
                    }
                }
                gLock.fill();
            }

            const lblNode = new Node('Lbl');
            lvlNode.addChild(lblNode);
            lblNode.setPosition(0, -2);
            const lbl = lblNode.addComponent(Label);
            lbl.string = i.toString();
            lbl.fontSize = 28;
            lbl.font = CustomFont;
            lbl.color = isUnlocked ? new Color(255, 230, 200) : new Color(150, 120, 100);
            lbl.isBold = true;

            if (isUnlocked) {
                lvlNode.on(Node.EventType.TOUCH_END, (e: EventTouch) => {
                    if (Math.abs(e.getLocationY() - e.getStartLocation().y) > 10) return;
                    audioManager.playSFX('click');
                    this.selectLevel(i);
                });
            }
        }

        this.minScrollY = -((totalLevels - 1) * 200) + 300; 
        this.maxScrollY = 300; 
    }

    private selectLevel(lvl: number) {
        this.selectedLevel = lvl;
        if (this.playBtnLbl) {
            this.playBtnLbl.string = `PLAY LEVEL ${lvl}`;
        }
        for (let i = 1; i < this.levelNodesArr.length; i++) {
            const node = this.levelNodesArr[i];
            if (node) {
                const glow = node.getChildByName('Glow');
                if (glow) glow.active = (i === lvl);
            }
        }
    }

    private onTouchStart(e: EventTouch) {
        this.startTouchY = e.getLocationY();
        this.startContentY = this.mapContent.position.y;
    }

    private onTouchMove(e: EventTouch) {
        const delta = e.getLocationY() - this.startTouchY;
        let newY = this.startContentY + delta;
        newY = Math.max(this.minScrollY, Math.min(this.maxScrollY, newY));
        this.mapContent.setPosition(0, newY);
    }
}
