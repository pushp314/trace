import { loadSettings } from '@/lib/save/localSave';
import type { AmbienceKind } from '@/types/game';

export type SfxKind =
    | 'ui_click'
    | 'dialogue_blip'
    | 'pickup'
    | 'quest_step'
    | 'door_open'
    | 'evidence_found'
    | 'level_up'
    | 'error';

let sharedAudioCtx: AudioContext | null = null;
let userUnlockedAudio = false;
let activeAmbienceKind: AmbienceKind | null = null;
let ambienceNodes: {
    osc1: OscillatorNode;
    osc2: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
} | null = null;

function ensureUnlockListeners(): void {
    if (typeof window === 'undefined' || userUnlockedAudio) return;
    const unlock = () => {
        userUnlockedAudio = true;
        if (sharedAudioCtx && sharedAudioCtx.state === 'closed') {
            sharedAudioCtx = null;
        } else if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
            try {
                sharedAudioCtx.resume().catch(() => {});
            } catch {
                sharedAudioCtx = null;
            }
        }
        if (activeAmbienceKind) {
            startAmbience(activeAmbienceKind);
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
}

function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    ensureUnlockListeners();
    if (!userUnlockedAudio) return null;

    const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (sharedAudioCtx && sharedAudioCtx.state === 'closed') {
        sharedAudioCtx = null;
    }
    if (!sharedAudioCtx) {
        sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
        try {
            sharedAudioCtx.resume().catch(() => {});
        } catch {
            return null;
        }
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
            tone(420, 0, 0.035, 'triangle');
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
        case 'evidence_found':
            tone(659.25, 0, 0.06, 'sine');
            tone(987.77, 0.05, 0.14, 'triangle');
            break;
        case 'level_up':
            tone(523.25, 0, 0.08, 'triangle');
            tone(659.25, 0.07, 0.08, 'triangle');
            tone(783.99, 0.14, 0.1, 'triangle');
            tone(1046.5, 0.22, 0.22, 'triangle');
            break;
        case 'error':
            tone(220, 0, 0.1, 'sawtooth');
            tone(164.81, 0.08, 0.14, 'triangle');
            break;
    }
}

const AMBIENCE_FREQS: Record<AmbienceKind, [number, number]> = {
    apartment: [110, 164.81], // Warm soft A2/E3 hum
    city: [98, 146.83], // Gentle open urban G2/D3 pad
    office: [130.81, 196], // Clean C3/G3 room tone
    security: [82.41, 123.47], // Low focused E2/B2 server hum
};

export function stopAmbience(): void {
    if (!ambienceNodes) return;
    try {
        ambienceNodes.osc1.stop();
        ambienceNodes.osc2.stop();
        ambienceNodes.filter.disconnect();
        ambienceNodes.gain.disconnect();
    } catch {
        // Ignore stop errors
    }
    ambienceNodes = null;
}

export function startAmbience(kind: AmbienceKind): void {
    activeAmbienceKind = kind;
    const settings = loadSettings();
    const effectiveVol = settings.musicVolume > 0 ? settings.musicVolume : settings.sfxVolume;
    if (!settings.ambienceEnabled || !settings.sfxEnabled || effectiveVol <= 0) {
        stopAmbience();
        return;
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    stopAmbience();

    const [f1, f2] = AMBIENCE_FREQS[kind];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = kind === 'security' ? 320 : 420;

    const gain = ctx.createGain();
    gain.gain.value = Math.min(0.024, effectiveVol * 0.024);
    filter.connect(gain);
    gain.connect(ctx.destination);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = f1;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = f2;

    osc1.connect(filter);
    osc2.connect(filter);
    osc1.start();
    osc2.start();

    ambienceNodes = { osc1, osc2, filter, gain };
}

export function syncAmbienceSettings(): void {
    const settings = loadSettings();
    const effectiveVol = settings.musicVolume > 0 ? settings.musicVolume : settings.sfxVolume;
    if (!settings.ambienceEnabled || !settings.sfxEnabled || effectiveVol <= 0) {
        stopAmbience();
        return;
    }
    if (ambienceNodes) {
        ambienceNodes.gain.gain.value = Math.min(0.024, effectiveVol * 0.024);
    } else if (activeAmbienceKind) {
        startAmbience(activeAmbienceKind);
    }
}
