import { loadSettings } from '@/lib/save/localSave';

export type SfxKind = 'ui_click' | 'dialogue_blip' | 'pickup' | 'quest_step' | 'door_open';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!sharedAudioCtx) {
        sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

export function playSfx(kind: SfxKind): void {
    const settings = loadSettings();
    if (!settings.sfxEnabled || settings.sfxVolume <= 0) return;

    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    const baseVol = Math.min(0.18, settings.sfxVolume * 0.18);
    gain.connect(ctx.destination);

    const tone = (
        freq: number,
        startOffset: number,
        dur: number,
        type: OscillatorType = 'triangle',
    ) => {
        const osc = ctx.createOscillator();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(baseVol, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
        osc.connect(gain);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + dur);
    };

    switch (kind) {
        case 'ui_click':
            tone(520, 0, 0.05, 'square');
            break;
        case 'dialogue_blip':
            tone(420, 0, 0.04, 'triangle');
            break;
        case 'pickup':
            tone(587.33, 0, 0.07, 'triangle');
            tone(880, 0.06, 0.12, 'triangle');
            break;
        case 'quest_step':
            tone(523.25, 0, 0.08, 'triangle');
            tone(659.25, 0.07, 0.08, 'triangle');
            tone(783.99, 0.14, 0.15, 'triangle');
            break;
        case 'door_open':
            tone(329.63, 0, 0.09, 'sine');
            tone(440, 0.08, 0.14, 'sine');
            break;
    }
}
