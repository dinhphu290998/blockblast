import { _decorator, Component, Node, Label, Color, tween, UIOpacity, Layers, UITransform, LabelOutline, Graphics, BlockInputEvents, view, Vec3 } from 'cc';
import { GameSettings, UIFonts, CustomFont, FAIcons, createFAIcon, saveSettings } from './UIUtils';
import { gameController } from '../logic/GameController';
import { audioManager } from '../AudioManager';

const { ccclass } = _decorator;

@ccclass('SettingsView')
export class SettingsView extends Component {
    private onCloseCallback: Function | null = null;
    private themeNodes: Node[] = [];

    public init(onClose: Function) {
        this.onCloseCallback = onClose;
        if (!this.node.getComponent(UIOpacity)) this.node.addComponent(UIOpacity);
        this.node.getComponent(UIOpacity)!.opacity = 0;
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

    private drawCandyPiece(g: Graphics, sz: number, color: Color, themeName: string = '') {
        const rad = sz * 0.2;
        const darken = new Color(Math.floor(color.r * 0.5), Math.floor(color.g * 0.5), Math.floor(color.b * 0.5), 255);
        const light = new Color(Math.min(255, color.r + 80), Math.min(255, color.g + 80), Math.min(255, color.b + 80), 255);
        
        // Shadow
        g.roundRect(-sz/2 + 3, -sz/2 - 6, sz + 2, sz + 2, rad); g.fillColor = new Color(0,0,0,180); g.fill();
        
        // Base Block
        g.roundRect(-sz/2, -sz/2, sz, sz, rad); g.fillColor = darken; g.fill();
        g.roundRect(-sz/2 + 2, -sz/2 + 2, sz - 4, sz - 6, rad); g.fillColor = color; g.fill();
        
        if (themeName === 'RAINBOW' || themeName === 'JELLY') {
            g.roundRect(-sz/2 + 2, -sz/2 + 2, sz - 4, sz - 4, rad);
            const neon = new Color(Math.min(255, color.r + 100), Math.min(255, color.g + 100), Math.min(255, color.b + 100), 255);
            g.strokeColor = neon; g.lineWidth = 3; g.stroke();
        }
        
        if (themeName === 'GOLD' || themeName === 'SILVER' || themeName === 'DIAMOND' || themeName === 'RUBY' || themeName === 'GEM') {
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
        } else if (themeName !== 'WOOD' && themeName !== 'STONE') {
            g.roundRect(-sz/2 + 4, -sz/2 + 4, sz - 8, sz * 0.3, rad * 0.5); g.fillColor = light; g.fill();
        }
    }

    private buildUI() {
        const visSize = view.getVisibleSize();
        
        // 1. Striped Wood Background
        const bgNode = new Node('Bg'); bgNode.layer = Layers.Enum.UI_2D; this.node.addChild(bgNode);
        bgNode.addComponent(UITransform).setContentSize(visSize.width * 2, visSize.height * 2);
        const bgG = bgNode.addComponent(Graphics);
        bgG.rect(-visSize.width, -visSize.height, visSize.width * 2, visSize.height * 2);
        bgG.fillColor = new Color(86, 59, 42); bgG.fill(); // base wood brown
        for (let x = -visSize.width; x < visSize.width; x += 60) {
            bgG.rect(x, -visSize.height, 30, visSize.height * 2);
            bgG.fillColor = new Color(79, 53, 37); bgG.fill(); // darker stripe
        }
        bgNode.addComponent(BlockInputEvents);

        // 2. Main Settings Panel (Wooden Board)
        const panel = new Node('Panel'); panel.layer = Layers.Enum.UI_2D; this.node.addChild(panel); panel.setPosition(0, -80, 0); 
        const gPanel = panel.addComponent(Graphics);
        gPanel.roundRect(-300, -460, 600, 920, 24); gPanel.fillColor = new Color(60, 40, 25, 255); gPanel.fill();
        gPanel.roundRect(-300, -450, 600, 900, 20); gPanel.fillColor = new Color(72, 48, 32, 255); gPanel.fill();
        gPanel.roundRect(-280, -430, 560, 860, 16); gPanel.fillColor = new Color(50, 32, 20, 255); gPanel.fill();
        
        // Settings Inner Inset
        gPanel.roundRect(-265, -410, 530, 480, 16); gPanel.fillColor = new Color(40, 25, 15, 255); gPanel.fill();
        gPanel.roundRect(-265, -410, 530, 480, 16); gPanel.strokeColor = new Color(30, 18, 10, 255); gPanel.lineWidth = 4; gPanel.stroke();

        // 2. Wooden Top Bar
        const topBar = new Node('TopBar'); topBar.layer = Layers.Enum.UI_2D; this.node.addChild(topBar);
        topBar.setPosition(0, visSize.height / 2 - 90, 0);
        const tg = topBar.addComponent(Graphics);
        tg.roundRect(-340, -60, 680, 120, 30); tg.fillColor = new Color(74, 50, 36, 255); tg.fill();
        tg.roundRect(-340, -54, 680, 108, 26); tg.fillColor = new Color(97, 65, 46, 255); tg.fill();

        const titleLblNode = new Node('TitleLbl'); titleLblNode.layer = Layers.Enum.UI_2D; topBar.addChild(titleLblNode); titleLblNode.setPosition(20, -5, 0);
        this.createLabel(titleLblNode, "SETTINGS", 42, new Color(255, 255, 255), new Color(15, 5, 2, 255));

        const backBtn = new Node('BackBtn'); backBtn.layer = Layers.Enum.UI_2D; topBar.addChild(backBtn); backBtn.setPosition(-245, 0, 0); 
        const gBack = backBtn.addComponent(Graphics);
        gBack.circle(0, -3, 34); gBack.fillColor = new Color(60, 38, 25, 255); gBack.fill();
        gBack.circle(0, 0, 34); gBack.fillColor = new Color(110, 75, 50, 255); gBack.fill();

        const backIconNode = new Node('BackIcon'); backIconNode.layer = Layers.Enum.UI_2D; backBtn.addChild(backIconNode); backIconNode.setPosition(-2, -2, 0);
        createFAIcon(backIconNode, FAIcons.BACK, 32, new Color(251, 228, 199));

        backBtn.addComponent(UITransform).setContentSize(70, 70);
        backBtn.on(Node.EventType.TOUCH_START, () => { tween(backBtn).to(0.05, { scale: new Vec3(0.95, 0.95, 1) }).start(); });
        backBtn.on(Node.EventType.TOUCH_END, () => { tween(backBtn).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); audioManager.playSFX('btn_click'); this.hide(); });
        backBtn.on(Node.EventType.TOUCH_CANCEL, () => { tween(backBtn).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); });

        const createToggle = (x: number, y: number, key: keyof typeof GameSettings, activeIcon: string, inactiveIcon: string) => {
            const btn = new Node('Toggle_' + key); btn.layer = Layers.Enum.UI_2D; panel.addChild(btn); btn.setPosition(x, y, 0);
            btn.addComponent(UITransform).setContentSize(100, 100);
            const g = btn.addComponent(Graphics);
            const iconNode = new Node('Icon'); iconNode.layer = Layers.Enum.UI_2D; btn.addChild(iconNode); iconNode.setPosition(0, -2, 0);

            const drawState = () => {
                g.clear();
                g.circle(0, -4, 45); g.fillColor = new Color(40, 25, 15, 255); g.fill();
                g.circle(0, 0, 45); g.fillColor = GameSettings[key] ? new Color(16, 185, 129) : new Color(86, 59, 42); g.fill();
                g.circle(0, 0, 45); g.strokeColor = GameSettings[key] ? new Color(255, 255, 255, 220) : new Color(50, 32, 20, 255); g.lineWidth = 3.0; g.stroke();
                const iconCode = GameSettings[key] ? activeIcon : inactiveIcon;
                const iconColor = GameSettings[key] ? new Color(255, 255, 255) : new Color(160, 140, 120);
                createFAIcon(iconNode, iconCode, 42, iconColor);
            };
            drawState();
            btn.on(Node.EventType.TOUCH_START, () => { tween(btn).to(0.05, { scale: new Vec3(0.95, 0.95, 1) }).start(); });
            btn.on(Node.EventType.TOUCH_END, () => { 
                tween(btn).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); 
                audioManager.playSFX('btn_click');
                (GameSettings as any)[key] = !GameSettings[key]; 
                
                // If toggled music, update immediately
                if (key === 'music') {
                    if (GameSettings.music) audioManager.resumeBGM();
                    else audioManager.pauseBGM();
                }
                saveSettings();
                drawState(); 
            });
            btn.on(Node.EventType.TOUCH_CANCEL, () => { tween(btn).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); });
        };
        createToggle(-140, 310, 'sound', FAIcons.SOUND_ON, FAIcons.SOUND_OFF);
        createToggle(0, 310, 'music', FAIcons.MUSIC, FAIcons.MUSIC);
        createToggle(140, 310, 'vibrate', FAIcons.VIBRATE, FAIcons.VIBRATE);

        const div = new Node('Div'); div.layer = Layers.Enum.UI_2D; panel.addChild(div);
        const gd = div.addComponent(Graphics);
        gd.moveTo(-230, 190); gd.lineTo(230, 190); gd.strokeColor = new Color(40, 25, 15); gd.lineWidth = 4; gd.stroke();
        gd.moveTo(-230, 188); gd.lineTo(230, 188); gd.strokeColor = new Color(86, 59, 42); gd.lineWidth = 2; gd.stroke();

        const themeTitle = new Node('ThemeTitle'); themeTitle.layer = Layers.Enum.UI_2D; panel.addChild(themeTitle); themeTitle.setPosition(0, 130, 0);
        this.createLabel(themeTitle, "BLOCK THEME", 34, new Color(251, 228, 199));

        const themes = [
            { name: 'WOOD', color: new Color(160, 100, 60) }, { name: 'STONE', color: new Color(130, 140, 150) },
            { name: 'GOLD', color: new Color(255, 190, 0) }, { name: 'SILVER', color: new Color(220, 230, 240) },
            { name: 'DIAMOND', color: new Color(80, 200, 255) }, { name: 'RUBY', color: new Color(255, 60, 80) },
            { name: 'GEM', color: new Color(180, 80, 255) }, { name: 'RAINBOW', color: new Color(255, 100, 200) },
            { name: 'JELLY', color: new Color(0, 180, 255) }
        ];

        let idx = 0;
        for (let row = 0; row < 3; row++) {
            for (let col = 0; col < 3; col++) {
                const theme = themes[idx++];
                const item = new Node('ThemeItem_' + theme.name); item.layer = Layers.Enum.UI_2D; panel.addChild(item);
                item.setPosition(-160 + col * 160, -40 - row * 140, 0);
                this.themeNodes.push(item);
                const gi = item.addComponent(Graphics);
                const drawGlow = () => {
                    gi.clear(); gi.roundRect(-65, -65, 130, 130, 16); gi.fillColor = new Color(50, 32, 20, 255); gi.fill();
                    if (GameSettings.theme === theme.name) {
                        gi.roundRect(-68, -68, 136, 136, 20); gi.strokeColor = new Color(255, 215, 0, 255); gi.lineWidth = 4; gi.stroke();
                        gi.circle(54, 54, 9); gi.fillColor = new Color(255, 215, 0, 255); gi.fill();
                    }
                };
                drawGlow();
                
                const blockNode = new Node('Block'); blockNode.layer = Layers.Enum.UI_2D; item.addChild(blockNode);
                blockNode.setPosition(0, 15, 0);
                const gb = blockNode.addComponent(Graphics);
                this.drawCandyPiece(gb, 56, theme.color, theme.name);

                const tl = new Node('TLbl'); tl.layer = Layers.Enum.UI_2D; item.addChild(tl); tl.setPosition(0, -35, 0);
                this.createLabel(tl, theme.name, 22, new Color(251, 228, 199));

                item.addComponent(UITransform).setContentSize(130, 130);
                item.on(Node.EventType.TOUCH_START, () => { tween(item).to(0.05, { scale: new Vec3(0.9, 0.9, 1) }).start(); });
                item.on(Node.EventType.TOUCH_END, () => {
                    tween(item).to(0.05, { scale: new Vec3(1, 1, 1) }).start();
                    audioManager.playSFX('btn_click');
                    GameSettings.theme = theme.name;
                    saveSettings();
                    this.refreshThemes();
                    gameController.emit('theme-updated');
                });
                item.on(Node.EventType.TOUCH_CANCEL, () => { tween(item).to(0.05, { scale: new Vec3(1, 1, 1) }).start(); });
            }
        }
    }

    private refreshThemes() {
        const themes = ['WOOD', 'STONE', 'GOLD', 'SILVER', 'DIAMOND', 'RUBY', 'GEM', 'RAINBOW', 'JELLY'];
        for (let i = 0; i < this.themeNodes.length; i++) {
            const item = this.themeNodes[i];
            const gi = item.getComponent(Graphics)!;
            gi.clear(); gi.roundRect(-65, -65, 130, 130, 16); gi.fillColor = new Color(50, 32, 20, 255); gi.fill();
            if (GameSettings.theme === themes[i]) {
                gi.roundRect(-68, -68, 136, 136, 20); gi.strokeColor = new Color(255, 215, 0, 255); gi.lineWidth = 4; gi.stroke();
                gi.circle(54, 54, 9); gi.fillColor = new Color(255, 215, 0, 255); gi.fill();
            }
        }
    }

    public show() {
        this.node.active = true;
        this.refreshThemes();
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 255 }).start();
    }

    public hide(onComplete?: Function) {
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 0 }).call(() => {
            this.node.active = false;
            if (this.onCloseCallback) this.onCloseCallback();
            if (onComplete) onComplete();
        }).start();
    }
}