import { _decorator, Component, Node, Label, Color, tween, Vec3, UIOpacity, Layers, UITransform, LabelOutline, view, Graphics } from 'cc';
import { UIAssets, UIFonts, CustomFont, FAIcons, createFAIcon } from './UIUtils';

const { ccclass } = _decorator;

@ccclass('SplashView')
export class SplashView extends Component {
    private onCompleteCallback: Function | null = null;
    private loadingBar: Node = null!;
    private loadingFill: Graphics = null!;
    private currentProgress = 0;

    public init(onComplete: Function) {
        this.onCompleteCallback = onComplete;
        this.buildUI();
        this.simulateLoading();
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
        const bgNode = new Node('SplashBg'); bgNode.layer = Layers.Enum.UI_2D; this.node.addChild(bgNode);
        bgNode.addComponent(UITransform).setContentSize(visSize.width * 2, visSize.height * 2);
        const bgG = bgNode.addComponent(Graphics);
        bgG.rect(-visSize.width, -visSize.height, visSize.width * 2, visSize.height * 2);
        bgG.fillColor = new Color(86, 59, 42); bgG.fill(); // base wood brown
        
        for (let x = -visSize.width; x < visSize.width; x += 60) {
            bgG.rect(x, -visSize.height, 30, visSize.height * 2);
            bgG.fillColor = new Color(79, 53, 37); bgG.fill(); // darker stripe
        }

        const titleContainer = new Node('TitleContainer'); titleContainer.layer = Layers.Enum.UI_2D; this.node.addChild(titleContainer);
        titleContainer.setPosition(0, 150, 0);
        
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

        const loadingContainer = new Node('LoadingContainer'); loadingContainer.layer = Layers.Enum.UI_2D; this.node.addChild(loadingContainer);
        loadingContainer.setPosition(0, -visSize.height / 2 + 150, 0);
        
        const barBg = new Node('BarBg'); barBg.layer = Layers.Enum.UI_2D; loadingContainer.addChild(barBg);
        const gBg = barBg.addComponent(Graphics);
        gBg.roundRect(-250, -25, 500, 50, 25); gBg.fillColor = new Color(50, 32, 20, 255); gBg.fill();
        gBg.roundRect(-250, -25, 500, 50, 25); gBg.strokeColor = new Color(88, 58, 40, 255); gBg.lineWidth = 4; gBg.stroke();

        this.loadingBar = new Node('BarFill'); this.loadingBar.layer = Layers.Enum.UI_2D; loadingContainer.addChild(this.loadingBar);
        this.loadingFill = this.loadingBar.addComponent(Graphics);
        this.updateLoadingBar(0);
    }

    private updateLoadingBar(progress: number) {
        this.loadingFill.clear();
        const width = Math.max(50, 492 * progress);
        // Golden wood progress bar
        this.loadingFill.roundRect(-246, -21, width, 42, 21); this.loadingFill.fillColor = new Color(255, 180, 50); this.loadingFill.fill();
        this.loadingFill.roundRect(-246, -21, width, 42, 21); this.loadingFill.strokeColor = new Color(255, 220, 100); this.loadingFill.lineWidth = 3; this.loadingFill.stroke();
    }

    private simulateLoading() {
        this.currentProgress = 0;
        tween(this)
            .to(1.5, { currentProgress: 1 }, {
                onUpdate: (target, ratio) => {
                    const p = this.currentProgress;
                    this.updateLoadingBar(p);
                }
            })
            .call(() => {
                if (this.onCompleteCallback) this.onCompleteCallback();
            })
            .start();
    }

    public hide(onComplete?: Function) {
        if (!this.node.getComponent(UIOpacity)) this.node.addComponent(UIOpacity);
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 0 }).call(() => {
            this.node.active = false;
            if (onComplete) onComplete();
        }).start();
    }
}
