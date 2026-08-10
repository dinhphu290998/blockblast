import { _decorator, Component, Node, Label, Color, tween, Vec3, UIOpacity, Layers, UITransform, LabelOutline, Graphics, BlockInputEvents, view, Sprite, Layout } from 'cc';
import { UIAssets, UIFonts, CustomFont, GameState, GameSettings, FAIcons, createFAIcon } from './UIUtils';
import { gameController } from '../logic/GameController';
import { audioManager } from '../AudioManager';

const { ccclass } = _decorator;

@ccclass('MainMenuView')
export class MainMenuView extends Component {
    private onPlayCallback: Function | null = null;
    private onChallengeCallback: Function | null = null;
    private onSettingsCallback: Function | null = null;
    private onLuckyWheelCallback: Function | null = null;
    private onMissionCallback: Function | null = null;
    private livesLbl: Label = null!;
    private coinsLbl: Label = null!;

    protected start() {
        audioManager.init();
        audioManager.playBGM('bgm_main');
    }

    public init(onPlay: Function, onChallenge: Function, onSettings: Function, onLuckyWheel: Function, onMission: Function) {
        this.onPlayCallback = onPlay; 
        this.onChallengeCallback = onChallenge; 
        this.onSettingsCallback = onSettings; 
        this.onLuckyWheelCallback = onLuckyWheel;
        this.onMissionCallback = onMission;
        this.buildUI();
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
        
        // 1. Striped Wood Background
        const bgNode = new Node('MainMenuBg'); bgNode.layer = Layers.Enum.UI_2D; this.node.addChild(bgNode);
        bgNode.addComponent(UITransform).setContentSize(visSize.width * 2, visSize.height * 2);
        const bgG = bgNode.addComponent(Graphics);
        bgG.rect(-visSize.width, -visSize.height, visSize.width * 2, visSize.height * 2);
        bgG.fillColor = new Color(86, 59, 42); bgG.fill(); // base wood brown
        
        for (let x = -visSize.width; x < visSize.width; x += 60) {
            bgG.rect(x, -visSize.height, 30, visSize.height * 2);
            bgG.fillColor = new Color(79, 53, 37); bgG.fill(); // darker stripe
        }

        // 2. Wooden TopBar
        const topBar = new Node('TopBar'); topBar.layer = Layers.Enum.UI_2D; this.node.addChild(topBar);
        topBar.setPosition(0, visSize.height / 2 - 90, 0);
        const tg = topBar.addComponent(Graphics);
        tg.roundRect(-340, -60, 680, 120, 30); tg.fillColor = new Color(74, 50, 36, 255); tg.fill();
        tg.roundRect(-340, -54, 680, 108, 26); tg.fillColor = new Color(97, 65, 46, 255); tg.fill();

        // Lives Pill (Wood Inset)
        const livesPill = new Node('LivesPill'); livesPill.layer = Layers.Enum.UI_2D; topBar.addChild(livesPill); livesPill.setPosition(-165, 0, 0);
        const lpg = livesPill.addComponent(Graphics);
        lpg.roundRect(-150, -35, 300, 70, 20); lpg.fillColor = new Color(48, 30, 20, 255); lpg.fill();

        const heartNode = new Node('HeartIcon'); heartNode.layer = Layers.Enum.UI_2D; livesPill.addChild(heartNode); heartNode.setPosition(-105, -2, 0);
        createFAIcon(heartNode, FAIcons.HEART, 36, new Color(244, 63, 94));

        const lLbl = new Node('LLbl'); lLbl.layer = Layers.Enum.UI_2D; livesPill.addChild(lLbl); lLbl.setPosition(0, -3, 0);
        this.livesLbl = this.createLabel(lLbl, gameController.getHearts().toLocaleString(), 42, new Color(251, 228, 199));
        gameController.on('powerup-updated', () => {
            if (this.livesLbl && this.livesLbl.isValid) {
                this.livesLbl.string = gameController.getHearts().toLocaleString();
            }
        });
        gameController.on('powerups-updated', () => {
            if (this.livesLbl && this.livesLbl.isValid) {
                this.livesLbl.string = gameController.getHearts().toLocaleString();
            }
        });

        const plusBtn = new Node('PlusBtn'); plusBtn.layer = Layers.Enum.UI_2D; livesPill.addChild(plusBtn); plusBtn.setPosition(105, 0, 0);
        const pg = plusBtn.addComponent(Graphics);
        pg.circle(0, -2, 19); pg.fillColor = new Color(20, 100, 50); pg.fill();
        pg.circle(0, 0, 19); pg.fillColor = new Color(74, 222, 128); pg.fill();
        pg.circle(0, 0, 19); pg.strokeColor = new Color(255, 255, 255); pg.lineWidth = 2.5; pg.stroke();

        const plusIconNode = new Node('PlusIcon'); plusIconNode.layer = Layers.Enum.UI_2D; plusBtn.addChild(plusIconNode); plusIconNode.setPosition(0, -1, 0);
        createFAIcon(plusIconNode, FAIcons.PLUS, 20, new Color(255, 255, 255));

        plusBtn.addComponent(UITransform).setContentSize(42, 42);
        plusBtn.on(Node.EventType.TOUCH_END, () => { this.showWatchAdsPopup(); });

        // High Score Pill (Top Right, replacing Coins)
        const hsHeaderPill = new Node('HSHeaderPill'); hsHeaderPill.layer = Layers.Enum.UI_2D; topBar.addChild(hsHeaderPill); hsHeaderPill.setPosition(165, 0, 0);
        const hshpG = hsHeaderPill.addComponent(Graphics);
        hshpG.roundRect(-150, -35, 300, 70, 20); hshpG.fillColor = new Color(48, 30, 20, 255); hshpG.fill();
        
        const crownNodeHeader = new Node('CrownIconHeader'); crownNodeHeader.layer = Layers.Enum.UI_2D; hsHeaderPill.addChild(crownNodeHeader); crownNodeHeader.setPosition(-105, -2, 0);
        createFAIcon(crownNodeHeader, FAIcons.CROWN, 36, new Color(255, 215, 0));
        
        const hsHeaderLblNode = new Node('HSHeaderLbl'); hsHeaderLblNode.layer = Layers.Enum.UI_2D; hsHeaderPill.addChild(hsHeaderLblNode); hsHeaderLblNode.setPosition(0, -3, 0);
        const hsHeaderLbl = this.createLabel(hsHeaderLblNode, gameController.getHighScore().toLocaleString(), 42, new Color(251, 228, 199));



        // Game Title
        const titleContainer = new Node('TitleContainer'); titleContainer.layer = Layers.Enum.UI_2D; this.node.addChild(titleContainer); titleContainer.setPosition(0, 150, 0);
        
        const glow = new Node('Glow'); glow.layer = Layers.Enum.UI_2D; titleContainer.addChild(glow); glow.setPosition(0, 120, 0);
        const glowG = glow.addComponent(Graphics);
        for(let r=200; r>0; r-=10) { glowG.circle(0, 0, r); const alpha = Math.floor(Math.pow((1 - r/200), 2) * 40); glowG.fillColor = new Color(255, 255, 255, alpha); glowG.fill(); }

        const crownNode = new Node('CrownIcon'); crownNode.layer = Layers.Enum.UI_2D; titleContainer.addChild(crownNode); crownNode.setPosition(0, 120, 0);
        createFAIcon(crownNode, FAIcons.CROWN, 100, new Color(255, 215, 0));
        tween(crownNode).repeatForever(tween().to(1.5, { scale: new Vec3(1.08, 1.08, 1) }, { easing: 'sineInOut' }).to(1.5, { scale: new Vec3(1, 1, 1) }, { easing: 'sineInOut' })).start();

        const title1 = new Node('Title1'); title1.layer = Layers.Enum.UI_2D; titleContainer.addChild(title1); title1.setPosition(0, -60, 0);
        this.createLabel(title1, "BLOCK", 120, new Color(255, 210, 40), new Color(97, 65, 46, 255));
        const title2 = new Node('Title2'); title2.layer = Layers.Enum.UI_2D; titleContainer.addChild(title2); title2.setPosition(0, -170, 0);
        this.createLabel(title2, "PUZZLE", 120, new Color(251, 228, 199), new Color(97, 65, 46, 255));

        gameController.on('highscore-updated', () => {
            if (hsHeaderLbl && hsHeaderLbl.isValid) {
                hsHeaderLbl.string = gameController.getHighScore().toLocaleString();
            }
        });

        const btnGroup = new Node('BtnGroup'); btnGroup.layer = Layers.Enum.UI_2D; this.node.addChild(btnGroup); btnGroup.setPosition(0, -380, 0);

        const createMainBtn = (x: number, y: number, text: string, faIconCode: string, cb: Function) => {
            const btn = new Node('MainBtn_' + text); btn.layer = Layers.Enum.UI_2D; btnGroup.addChild(btn); btn.setPosition(x, y, 0);
            const g = btn.addComponent(Graphics);
            // Wooden Buttons (Squarish for vertical layout)
            g.roundRect(-150, -75, 300, 150, 40); g.fillColor = new Color(110, 65, 30, 255); g.fill();
            g.roundRect(-150, -70, 300, 150, 40); g.fillColor = new Color(180, 115, 60, 255); g.fill();
            g.roundRect(-145, -65, 290, 140, 35); g.strokeColor = new Color(255, 255, 255, 50); g.lineWidth = 3; g.stroke();

            btn.addComponent(UITransform).setContentSize(300, 150);
            const contentNode = new Node('Content'); contentNode.layer = Layers.Enum.UI_2D; btn.addChild(contentNode); contentNode.setPosition(0, 0, 0);
            const layout = contentNode.addComponent(Layout); layout.type = Layout.Type.VERTICAL; layout.resizeMode = Layout.ResizeMode.CONTAINER; layout.spacingY = 5;

            const iconNode = new Node('Icon'); iconNode.layer = Layers.Enum.UI_2D; contentNode.addChild(iconNode);
            createFAIcon(iconNode, faIconCode, 50, new Color(40, 20, 10));

            const lblNode = new Node('Lbl'); lblNode.layer = Layers.Enum.UI_2D; contentNode.addChild(lblNode);
            this.createLabel(lblNode, text, 32, new Color(255, 255, 255));

            layout.updateLayout();
            btn.on(Node.EventType.TOUCH_START, () => { tween(btn).to(0.05, { scale: new Vec3(0.95, 0.95, 1) }).start(); });
            btn.on(Node.EventType.TOUCH_END, () => { tween(btn).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); audioManager.playSFX('btn_click'); cb(); });
            btn.on(Node.EventType.TOUCH_CANCEL, () => { tween(btn).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); });
        };

        createMainBtn(-170, 90, "PLAY", FAIcons.PLAY, () => { 
            gameController.switchMode('classic');
            const isNewGame = gameController.isBoardEmpty();
            if (isNewGame) {
                if (gameController.getHearts() > 0) {
                    // Life will be deducted when they place the first block
                    if (this.onPlayCallback) this.onPlayCallback(); 
                } else {
                    this.showWatchAdsPopup();
                }
            } else {
                // Resume existing game, no heart needed
                if (this.onPlayCallback) this.onPlayCallback();
            }
        });
        createMainBtn(170, 90, "MISSION", FAIcons.MISSION, () => {
            if (this.onMissionCallback) this.onMissionCallback();
        });
        createMainBtn(-170, -80, "CHALLENGE", FAIcons.CHALLENGE, () => {
            gameController.switchMode('challenge');
            
            let hasRocks = false;
            const grid = gameController.getGrid();
            for(let r=0; r<8; r++) {
                for(let c=0; c<8; c++) {
                    if (grid[r][c] < 0) hasRocks = true;
                }
            }
            if (!hasRocks) {
                gameController.startChallengeMode();
            }

            if (this.onChallengeCallback) this.onChallengeCallback();
        });
        createMainBtn(170, -80, "SETTINGS", FAIcons.SETTINGS, () => { if (this.onSettingsCallback) this.onSettingsCallback(); });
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
        // Wooden Popup Panel
        gPanel.roundRect(-250, -205, 500, 410, 24); gPanel.fillColor = new Color(74, 50, 36, 255); gPanel.fill();
        gPanel.roundRect(-250, -200, 500, 400, 20); gPanel.fillColor = new Color(97, 65, 46, 255); gPanel.fill();
        gPanel.roundRect(-230, -180, 460, 360, 16); gPanel.fillColor = new Color(86, 59, 42, 255); gPanel.fill();

        const heartNode = new Node('Heart'); heartNode.layer = Layers.Enum.UI_2D; panel.addChild(heartNode); heartNode.setPosition(0, 100, 0);
        createFAIcon(heartNode, FAIcons.HEART, 70, new Color(239, 68, 68));

        const txtNode = new Node('Txt'); txtNode.layer = Layers.Enum.UI_2D; panel.addChild(txtNode); txtNode.setPosition(0, 20, 0);
        const titleTxt = gameController.getHearts() > 0 ? "GET MORE HEARTS?" : "OUT OF HEARTS!";
        this.createLabel(txtNode, titleTxt, 32, new Color(255,255,255));

        const subTxtNode = new Node('SubTxt'); subTxtNode.layer = Layers.Enum.UI_2D; panel.addChild(subTxtNode); subTxtNode.setPosition(0, -25, 0);
        this.createLabel(subTxtNode, "Watch a short video to get +1 Play", 22, new Color(251, 228, 199));

        const watchBtn = new Node('WatchBtn'); watchBtn.layer = Layers.Enum.UI_2D; panel.addChild(watchBtn); watchBtn.setPosition(0, -100, 0);
        const gWBtn = watchBtn.addComponent(Graphics);
        gWBtn.roundRect(-150, -45, 300, 80, 40); gWBtn.fillColor = new Color(20, 100, 50); gWBtn.fill();
        gWBtn.roundRect(-150, -40, 300, 80, 40); gWBtn.fillColor = new Color(74, 222, 128); gWBtn.fill();

        const watchLbl = new Node('WLbl'); watchLbl.layer = Layers.Enum.UI_2D; watchBtn.addChild(watchLbl); watchLbl.setPosition(0, -5, 0);
        const wTxt = this.createLabel(watchLbl, "WATCH AD", 30, new Color(255,255,255));

        watchBtn.on(Node.EventType.TOUCH_END, () => {
            wTxt.string = "Loading...";
            setTimeout(() => { 
                gameController.addLives(1); 
                popup.destroy(); 
            }, 1000);
        });

        const closeBtn = new Node('CloseBtn'); closeBtn.layer = Layers.Enum.UI_2D; panel.addChild(closeBtn); closeBtn.setPosition(210, 160, 0);
        const gClose = closeBtn.addComponent(Graphics);
        gClose.circle(0, 0, 20); gClose.fillColor = new Color(48, 30, 20); gClose.fill();
        const closeIconNode = new Node('CloseIcon'); closeIconNode.layer = Layers.Enum.UI_2D; closeBtn.addChild(closeIconNode); closeIconNode.setPosition(0, -2, 0);
        createFAIcon(closeIconNode, FAIcons.CLOSE, 24, new Color(251, 228, 199));
        
        closeBtn.addComponent(UITransform).setContentSize(50, 50);
        closeBtn.on(Node.EventType.TOUCH_END, () => { popup.destroy(); });

        popup.addComponent(UIOpacity).opacity = 0;
        tween(popup.getComponent(UIOpacity)!).to(0.2, { opacity: 255 }).start();
    }

    protected update(dt: number) {
        if (this.livesLbl) this.livesLbl.string = gameController.getHearts().toLocaleString();
        if (this.coinsLbl) this.coinsLbl.string = GameState.coins.toLocaleString();
    }

    public show() {
        this.node.active = true;
        if (!this.node.getComponent(UIOpacity)) this.node.addComponent(UIOpacity);
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 255 }).start();
    }
    
    public hide(onComplete?: Function) {
        if (!this.node.getComponent(UIOpacity)) this.node.addComponent(UIOpacity);
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 0 }).call(() => {
            this.node.active = false; if (onComplete) onComplete();
        }).start();
    }
}