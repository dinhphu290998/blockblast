import { SpriteFrame, TTFFont, resources, Node, Label, Color, LabelOutline } from 'cc';

export const UIAssets: { [key: string]: SpriteFrame } = {};
export const UIFonts: { [key: string]: TTFFont } = {};
export let CustomFont: TTFFont | null = null;

export const FAIcons = {
    PLAY: '\uf04b',          // fa-play
    MISSION: '\uf091',       // fa-trophy
    CHALLENGE: '\uf06d',     // fa-fire
    HEART: '\uf004',         // fa-heart
    COINS: '\uf51e',         // fa-coins
    GIFT: '\uf06b',          // fa-gift
    SETTINGS: '\uf013',      // fa-cog
    PLUS: '\uf067',          // fa-plus
    BACK: '\uf060',          // fa-arrow-left
    CHEVRON_LEFT: '\uf053',  // fa-chevron-left
    REFRESH: '\uf021',       // fa-sync
    SWAP: '\uf362',          // fa-exchange-alt
    SOUND_ON: '\uf028',      // fa-volume-up
    SOUND_OFF: '\uf6a9',     // fa-volume-mute
    MUSIC: '\uf001',         // fa-music
    VIBRATE: '\uf3cd',       // fa-mobile-alt
    DICE: '\uf522',          // fa-dice
    STAR: '\uf005',          // fa-star
    CLOSE: '\uf00d',         // fa-times
    CROWN: '\uf521',         // fa-crown
    LIGHTBULB: '\uf0eb'      // fa-lightbulb
};

export const GameState = {
    lives: 3,
    coins: 849
};

export const GameSettings = {
    sound: true,
    music: true,
    vibrate: true,
    theme: 'JELLY'
};

export function saveSettings() {
    localStorage.setItem('blockpuzzle_settings', JSON.stringify(GameSettings));
}

export function loadSettings() {
    const s = localStorage.getItem('blockpuzzle_settings');
    if (s) {
        try {
            const parsed = JSON.parse(s);
            if (parsed.sound !== undefined) GameSettings.sound = parsed.sound;
            if (parsed.music !== undefined) GameSettings.music = parsed.music;
            if (parsed.vibrate !== undefined) GameSettings.vibrate = parsed.vibrate;
            if (parsed.theme !== undefined) GameSettings.theme = parsed.theme;
        } catch (e) {}
    }
}

// Auto-load
if (typeof localStorage !== 'undefined') {
    loadSettings();
}

export let globalRainbowHue = 0;

export function updateRainbowHue(dt: number) {
    globalRainbowHue = (globalRainbowHue + dt * 0.2) % 1.0;
}

export function hslToRgb(h: number, s: number, l: number): Color {
    let r, g, b;
    if(s === 0) {
        r = g = b = l; // achromatic
    } else {
        const hue2rgb = (p: number, q: number, t: number) => {
            if(t < 0) t += 1;
            if(t > 1) t -= 1;
            if(t < 1/6) return p + (q - p) * 6 * t;
            if(t < 1/2) return q;
            if(t < 2/3) return p + (q - p) * (2/3 - t) * 6;
            return p;
        }
        const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
        const p = 2 * l - q;
        r = hue2rgb(p, q, h + 1/3);
        g = hue2rgb(p, q, h);
        b = hue2rgb(p, q, h - 1/3);
    }
    return new Color(Math.round(r * 255), Math.round(g * 255), Math.round(b * 255));
}

export function initUIUtils(onComplete: Function) {
    let loaded = 0;
    const checkDone = () => {
        loaded++;
        if (loaded === 2) onComplete();
    };

    resources.loadDir('textures', SpriteFrame, (err, frames: SpriteFrame[]) => {
        if (err) {
            console.error('Failed to load textures', err);
        } else {
            for (let sf of frames) {
                const name = sf.name.replace('/spriteFrame', '').replace('-001', ''); 
                if (name === 'button') {
                    sf.insetLeft = 64; sf.insetRight = 64; sf.insetTop = 32; sf.insetBottom = 64;
                } else if (name === 'panel') {
                    sf.insetLeft = 48; sf.insetRight = 48; sf.insetTop = 48; sf.insetBottom = 48;
                } else if (name === 'block' || name === 'cell') {
                    sf.insetLeft = 32; sf.insetRight = 32; sf.insetTop = 32; sf.insetBottom = 32;
                }
                UIAssets[name] = sf;
            }
        }
        checkDone();
    });

    resources.loadDir('fonts', TTFFont, (err, fonts: TTFFont[]) => {
        if (err) {
            console.error('Failed to load fonts', err);
        } else {
            for (let font of fonts) {
                const name = font.name.replace('/font', '').replace('-001', '');
                UIFonts[name] = font;
            }
            CustomFont = UIFonts['Cinzel-Bold'] || UIFonts['FredokaOne'] || UIFonts['Outfit-Bold'] || (fonts.length > 0 ? fonts[0] : null);
        }
        checkDone();
    });
}

export function createFAIcon(node: Node, iconCode: string, size: number, color: Color) {
    const lbl = node.getComponent(Label) || node.addComponent(Label);
    lbl.string = iconCode;
    lbl.fontSize = size;
    lbl.lineHeight = size;
    lbl.color = color;
    lbl.useSystemFont = false;
    if (UIFonts['FontAwesome-Solid']) {
        lbl.font = UIFonts['FontAwesome-Solid'];
    } else {
        lbl.fontFamily = 'FontAwesome';
    }
    return lbl;
}
