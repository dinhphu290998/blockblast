import { _decorator, Component, Node, view, ResolutionPolicy, Layers, UITransform, find, profiler } from 'cc';
import { initUIUtils } from './UIUtils';
import { SplashView } from './SplashView';
import { MainMenuView } from './MainMenuView';
import { GameView } from './GameView';
import { ChallengeView } from './ChallengeView';
import { MissionView } from './MissionView';
import { MissionMenuView } from './MissionMenuView';
import { SettingsView } from './SettingsView';
import { LuckyWheelView } from './LuckyWheelView';

const { ccclass } = _decorator;

@ccclass('SceneManager')
export class SceneManager extends Component {
    private splashView: SplashView = null!;
    private menuView: MainMenuView = null!;
    private gameView: GameView = null!;
    private challengeView: ChallengeView = null!;
    private missionView: MissionView = null!;
    private missionMenuView: MissionMenuView = null!;

    start() {
        view.setDesignResolutionSize(720, 1280, ResolutionPolicy.FIXED_WIDTH);
        const canvas = find('Canvas') || this.node;
        profiler.hideStats();

        initUIUtils(() => {
            this.buildViews();
            this.runSplash();
        });
    }

    private buildViews() {
        const canvas = find('Canvas') || this.node;

        const gameNode = new Node('GameView');
        gameNode.layer = Layers.Enum.UI_2D;
        gameNode.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(gameNode);
        this.gameView = gameNode.addComponent(GameView);
        this.gameView.init(() => this.onReturnToMenu());

        const challengeNode = new Node('ChallengeView');
        challengeNode.layer = Layers.Enum.UI_2D;
        challengeNode.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(challengeNode);
        this.challengeView = challengeNode.addComponent(ChallengeView);
        this.challengeView.init(() => this.onReturnToMenu());

        const missionNode = new Node('MissionView');
        missionNode.layer = Layers.Enum.UI_2D;
        missionNode.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(missionNode);
        this.missionView = missionNode.addComponent(MissionView);
        this.missionView.init(() => this.showMissionMenu());

        const missionMenuNode = new Node('MissionMenuView');
        missionMenuNode.layer = Layers.Enum.UI_2D;
        missionMenuNode.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(missionMenuNode);
        this.missionMenuView = missionMenuNode.addComponent(MissionMenuView);
        this.missionMenuView.init(
            () => this.showMainMenu(),
            () => this.showGameMode('mission')
        );
        missionMenuNode.active = false;

        const menuNode = new Node('MainMenuView');
        menuNode.layer = Layers.Enum.UI_2D;
        menuNode.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(menuNode);
        this.menuView = menuNode.addComponent(MainMenuView);
        this.menuView.init(
            () => this.onPlayGame(),
            () => this.onChallengeGame(),
            () => this.onOpenSettings(),
            () => this.onOpenLuckyWheel(),
            () => this.showMissionMenu()
        );

        const splashNode = new Node('SplashView');
        splashNode.layer = Layers.Enum.UI_2D;
        splashNode.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(splashNode);
        this.splashView = splashNode.addComponent(SplashView);
    }

    private runSplash() {
        this.splashView.init(() => {
            this.splashView.node.destroy();
            this.menuView.show();
        });
    }

    private onPlayGame() {
        this.menuView.hide(() => {
            this.gameView.show();
        });
    }

    private onChallengeGame() {
        this.menuView.hide(() => {
            this.challengeView.show();
        });
    }

    private onReturnToMenu() {
        if (this.gameView.node.active) this.gameView.hide(() => this.menuView.show());
        if (this.challengeView.node.active) this.challengeView.hide(() => this.menuView.show());
    }

    public showMissionMenu() {
        if (this.menuView.node.active) this.menuView.hide();
        if (this.missionView.node.active) this.missionView.hide();
        this.missionMenuView.node.active = true;
    }

    public showGameMode(mode: 'classic' | 'challenge' | 'mission') {
        if (this.missionMenuView.node.active) this.missionMenuView.node.active = false;
        if (mode === 'mission') {
            this.missionView.show();
        }
    }

    public showMainMenu() {
        if (this.missionMenuView.node.active) this.missionMenuView.node.active = false;
        this.menuView.show();
    }
    
    private onOpenSettings() {
        this.menuView.hide();
        const canvas = find('Canvas') || this.node;
        const node = new Node('SettingsView');
        node.layer = Layers.Enum.UI_2D;
        node.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(node);
        const settingsView = node.addComponent(SettingsView);
        settingsView.init(() => {
            this.menuView.show();
        });
        settingsView.show();
    }
    
    private onOpenLuckyWheel() {
        const canvas = find('Canvas') || this.node;
        const node = new Node('LuckyWheelView');
        node.layer = Layers.Enum.UI_2D;
        node.addComponent(UITransform).setContentSize(720, 1280);
        canvas.addChild(node);
        const luckyWheelView = node.addComponent(LuckyWheelView);
        luckyWheelView.init(() => {}, () => {});
        luckyWheelView.show();
    }
}