import { GameSettings } from './ui/UIUtils';

class AudioManager {
    private ctx: AudioContext | null = null;

    public init() {
        try {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            this.ctx = new AudioContextClass();
        } catch (e) {
            console.error("Web Audio API not supported");
        }
    }

    private playTone(freq: number, type: OscillatorType, duration: number, vol: number = 0.1, sweepFreq?: number) {
        if (!this.ctx || !GameSettings.sound) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        if (sweepFreq) {
            osc.frequency.exponentialRampToValueAtTime(sweepFreq, this.ctx.currentTime + duration);
        }
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    public playBGM(name: string) {
        // Synthesized BGM is complex, so we leave this empty or play a chord
        if (!GameSettings.music) return;
    }
    public pauseBGM() {}
    public resumeBGM() {}

    public playSFX(name: string, data?: any) {
        if (!GameSettings.sound) return;
        switch (name) {
            case 'btn_click':
                this.playTone(600, 'sine', 0.1, 0.2);
                break;
            case 'pickup_block':
                this.playTone(800, 'sine', 0.07, 0.3, 400);
                break;
            case 'place_block':
                this.playTone(600, 'sine', 0.07, 0.4, 200);
                break;
            case 'cancel_block':
                break;
            case 'clear': {
                const lines = data?.lines || 1;
                if (lines >= 3) {
                    // Great/Perfect clear: Explosive ascending synth
                    this.playTone(400, 'square', 0.1, 0.3);
                    setTimeout(() => this.playTone(600, 'square', 0.15, 0.4), 100);
                    setTimeout(() => this.playTone(1000, 'sine', 0.4, 0.5), 200);
                } else {
                    // Standard clear
                    this.playTone(800, 'sine', 0.1, 0.2);
                    setTimeout(() => this.playTone(1200, 'sine', 0.3, 0.2), 100);
                }
                break;
            }
            case 'combo': {
                const combo = data?.combo || 2;
                // Climactic pitch increase based on combo chain
                const baseFreq = Math.min(600 + (combo * 150), 1600);
                this.playTone(baseFreq, 'sine', 0.1, 0.2);
                setTimeout(() => this.playTone(baseFreq * 1.25, 'sine', 0.2, 0.3), 100);
                setTimeout(() => this.playTone(baseFreq * 1.5, 'sine', 0.3, 0.4), 200);
                break;
            }
            case 'powerup':
                this.playTone(800, 'triangle', 0.2, 0.2);
                setTimeout(() => this.playTone(1600, 'triangle', 0.4, 0.2), 100);
                break;
            case 'game_over':
                this.playTone(300, 'sawtooth', 0.5, 0.3);
                setTimeout(() => this.playTone(250, 'sawtooth', 0.5, 0.3), 300);
                setTimeout(() => this.playTone(200, 'sawtooth', 1.0, 0.3), 600);
                break;
        }
    }
}

export const audioManager = new AudioManager();
