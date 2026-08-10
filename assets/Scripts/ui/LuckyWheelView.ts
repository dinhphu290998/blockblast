import { _decorator, Component, Node, Label, Color, tween, Vec3, UIOpacity, Layers, UITransform, LabelOutline, Graphics, BlockInputEvents, view } from 'cc';
import { GameState, UIFonts, CustomFont, FAIcons, createFAIcon } from './UIUtils';

const { ccclass } = _decorator;

@ccclass('LuckyWheelView')
export class LuckyWheelView extends Component {
    private wheelNode: Node = null!;
    private spinBtn: Node = null!;
    private onCloseCallback: Function | null = null;
    private onSpinCallback: Function | null = null;
    private isSpinning = false;
    private spinsLeft = 3;
    private spinsLbl: Label = null!;
    private bulbs: Node[] = [];
    private lightTimer = 0;
    private rewards: Array<{ icon: string; type: string; amount: number; color: Color }> = [];

    public init(onClose: Function, onSpinComplete: Function) {
        this.onCloseCallback = onClose; this.onSpinCallback = onSpinComplete;
        this.rewards = [
            { icon: FAIcons.HEART, type: 'heart', amount: 5, color: new Color(244, 63, 94) },
            { icon: FAIcons.REFRESH, type: 'spin', amount: 1, color: new Color(16, 185, 129) },
            { icon: FAIcons.HEART, type: 'heart', amount: 10, color: new Color(244, 63, 94) },
            { icon: FAIcons.COINS, type: 'coins', amount: 100, color: new Color(234, 179, 8) },
            { icon: FAIcons.REFRESH, type: 'spin', amount: 3, color: new Color(16, 185, 129) },
            { icon: FAIcons.COINS, type: 'coins', amount: 300, color: new Color(234, 179, 8) }
        ];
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

        const title = new Node('Title'); title.layer = Layers.Enum.UI_2D; this.node.addChild(title); title.setPosition(0, visSize.height / 2 - 120, 0);
        this.createLabel(title, "LUCKY WHEEL", 60, new Color(255, 215, 0), new Color(15, 5, 2, 255));

        const closeBtn = new Node('CloseBtn'); closeBtn.layer = Layers.Enum.UI_2D; this.node.addChild(closeBtn); closeBtn.setPosition(visSize.width / 2 - 60, visSize.height / 2 - 60, 0);
        const cg = closeBtn.addComponent(Graphics);
        cg.circle(0, 0, 30); cg.fillColor = new Color(48, 30, 20); cg.fill();
        const closeIconNode = new Node('CloseIcon'); closeIconNode.layer = Layers.Enum.UI_2D; closeBtn.addChild(closeIconNode); closeIconNode.setPosition(0, -2, 0);
        createFAIcon(closeIconNode, FAIcons.CLOSE, 36, new Color(251, 228, 199));
        closeBtn.addComponent(UITransform).setContentSize(80, 80);
        closeBtn.on(Node.EventType.TOUCH_END, () => { if (!this.isSpinning && this.onCloseCallback) this.onCloseCallback(); });

        const wheelContainer = new Node('WheelContainer'); wheelContainer.layer = Layers.Enum.UI_2D; this.node.addChild(wheelContainer); wheelContainer.setPosition(0, 50, 0);
        const boardW = 600; const r = boardW / 2;

        const outerG = wheelContainer.addComponent(Graphics);
        // Wooden rim
        outerG.circle(0, -8, r + 24); outerG.fillColor = new Color(60, 40, 25, 255); outerG.fill();
        outerG.circle(0, 0, r + 24); outerG.fillColor = new Color(110, 65, 30, 255); outerG.fill();
        outerG.circle(0, 0, r + 12); outerG.fillColor = new Color(74, 50, 36, 255); outerG.fill();

        for (let i = 0; i < 24; i++) {
            const angle = (i * 15) * Math.PI / 180;
            const bx = Math.cos(angle) * (r + 18); const by = Math.sin(angle) * (r + 18);
            const bulb = new Node(`Bulb_${i}`); bulb.layer = Layers.Enum.UI_2D; wheelContainer.addChild(bulb); bulb.setPosition(bx, by, 0);
            const bgG = bulb.addComponent(Graphics);
            bgG.circle(0, 0, 6); bgG.fillColor = (i % 2 === 0) ? new Color(255, 255, 200) : new Color(100, 100, 100); bgG.fill();
            this.bulbs.push(bulb);
        }

        this.wheelNode = new Node('Wheel'); this.wheelNode.layer = Layers.Enum.UI_2D; wheelContainer.addChild(this.wheelNode);
        const wg = this.wheelNode.addComponent(Graphics);
        const slices = this.rewards.length; const sliceAngle = (Math.PI * 2) / slices;

        for (let i = 0; i < slices; i++) {
            const startAngle = i * sliceAngle; const endAngle = (i + 1) * sliceAngle;
            wg.moveTo(0, 0); wg.arc(0, 0, r, startAngle, endAngle, true); wg.lineTo(0, 0);
            wg.fillColor = (i % 2 === 0) ? new Color(250, 240, 230) : new Color(230, 210, 190);
            wg.fill(); wg.strokeColor = new Color(150, 100, 60); wg.lineWidth = 4; wg.stroke();

            const midAngle = startAngle + sliceAngle / 2;
            const itemNode = new Node(`Item_${i}`); itemNode.layer = Layers.Enum.UI_2D; this.wheelNode.addChild(itemNode);
            const ix = Math.cos(midAngle) * (r * 0.65); const iy = Math.sin(midAngle) * (r * 0.65);
            itemNode.setPosition(ix, iy, 0); itemNode.angle = midAngle * 180 / Math.PI - 90;

            const iconNode = new Node('Icon'); iconNode.layer = Layers.Enum.UI_2D; itemNode.addChild(iconNode); iconNode.setPosition(0, 30, 0);
            createFAIcon(iconNode, this.rewards[i].icon, 45, this.rewards[i].color);
            const textNode = new Node('Text'); textNode.layer = Layers.Enum.UI_2D; itemNode.addChild(textNode); textNode.setPosition(0, -30, 0);
            this.createLabel(textNode, `x${this.rewards[i].amount}`, 36, new Color(48, 30, 20));
        }

        const centerG = this.wheelNode.addComponent(Graphics);
        centerG.circle(0, 0, 40); centerG.fillColor = new Color(180, 115, 60); centerG.fill();
        centerG.circle(0, 0, 30); centerG.fillColor = new Color(255, 215, 0); centerG.fill();

        const pinNode = new Node('Pin'); pinNode.layer = Layers.Enum.UI_2D; wheelContainer.addChild(pinNode); pinNode.setPosition(0, r + 10, 0);
        const pinG = pinNode.addComponent(Graphics);
        pinG.moveTo(-20, 20); pinG.lineTo(20, 20); pinG.lineTo(0, -30); pinG.close(); pinG.fillColor = new Color(225, 29, 72); pinG.fill();
        pinG.moveTo(-15, 15); pinG.lineTo(15, 15); pinG.lineTo(0, -20); pinG.close(); pinG.fillColor = new Color(244, 63, 94); pinG.fill();

        const pinStarNode = new Node('Star'); pinStarNode.layer = Layers.Enum.UI_2D; pinNode.addChild(pinStarNode); pinStarNode.setPosition(0, 5, 0);
        createFAIcon(pinStarNode, FAIcons.STAR, 20, new Color(255, 255, 255));

        const infoNode = new Node('InfoNode'); infoNode.layer = Layers.Enum.UI_2D; this.node.addChild(infoNode); infoNode.setPosition(0, -320, 0);
        const slLbl = new Node('SLeft'); slLbl.layer = Layers.Enum.UI_2D; infoNode.addChild(slLbl);
        this.spinsLbl = this.createLabel(slLbl, `Spins Left: ${this.spinsLeft}`, 36, new Color(255, 255, 255));

        this.spinBtn = new Node('SpinBtn'); this.spinBtn.layer = Layers.Enum.UI_2D; this.node.addChild(this.spinBtn); this.spinBtn.setPosition(0, -420, 0);
        this.spinBtn.addComponent(UITransform).setContentSize(300, 100);
        const sg = this.spinBtn.addComponent(Graphics);
        sg.roundRect(-150, -55, 300, 100, 50); sg.fillColor = new Color(110, 65, 30, 255); sg.fill();
        sg.roundRect(-150, -50, 300, 100, 50); sg.fillColor = new Color(180, 115, 60, 255); sg.fill();

        const sbl = new Node('Lbl'); sbl.layer = Layers.Enum.UI_2D; this.spinBtn.addChild(sbl); sbl.setPosition(0, -2, 0);
        this.createLabel(sbl, "SPIN", 46, new Color(255, 255, 255));
        
        this.spinBtn.on(Node.EventType.TOUCH_END, this.onSpinClicked, this);
    }

    private onSpinClicked() {
        if (this.isSpinning || this.spinsLeft <= 0) return;
        this.isSpinning = true; this.spinsLeft--;
        this.spinsLbl.string = `Spins Left: ${this.spinsLeft}`;

        const slices = this.rewards.length; const sliceAngle = 360 / slices;
        const targetIndex = Math.floor(Math.random() * slices);
        const targetAngle = 360 - (targetIndex * sliceAngle + sliceAngle / 2);
        const spins = 5; const totalRotation = spins * 360 + targetAngle;

        const currentRotation = this.wheelNode.angle % 360;
        const diff = totalRotation - currentRotation;

        tween(this.wheelNode)
            .by(4.0, { angle: diff }, { easing: 'cubicOut' })
            .call(() => {
                this.isSpinning = false;
                const r = this.rewards[targetIndex];
                if (r.type === 'heart') gameController.addLives(r.amount);
                else if (r.type === 'coins') GameState.coins += r.amount;
                if (this.onSpinCallback) this.onSpinCallback(r);
            })
            .start();
    }

    protected update(dt: number) {
        this.lightTimer += dt;
        if (this.lightTimer > 0.1) {
            this.lightTimer = 0;
            const shift = this.isSpinning ? 1 : 0;
            for (let i = 0; i < this.bulbs.length; i++) {
                const g = this.bulbs[i].getComponent(Graphics)!; g.clear();
                const isOn = (i + Math.floor(Date.now() / 100) * shift) % 2 === 0;
                g.circle(0, 0, 6); g.fillColor = isOn ? new Color(255, 255, 100) : new Color(100, 100, 100); g.fill();
                if (isOn) { g.circle(0, 0, 10); g.fillColor = new Color(255, 255, 100, 100); g.fill(); }
            }
        }
    }

    public show() {
        this.node.active = true;
        this.spinsLbl.string = `Spins Left: ${this.spinsLeft}`;
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 255 }).start();
    }

    public hide(onComplete?: Function) {
        tween(this.node.getComponent(UIOpacity)!).to(0.3, { opacity: 0 }).call(() => {
            this.node.active = false; if (onComplete) onComplete();
        }).start();
    }
}