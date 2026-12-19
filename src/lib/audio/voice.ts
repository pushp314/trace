// Web Speech API (SpeechSynthesis) narrator for TRACE dialogues & mission briefings.
// Safely no-ops in SSR or browsers without speechSynthesis voices so tests/playback never throw.

interface VoiceProfile {
    pitch: number;
    rate: number;
}

const SPEAKER_PROFILES: Array<{ match: string; profile: VoiceProfile }> = [
    { match: 'arthur', profile: { pitch: 0.9, rate: 0.95 } },
    { match: 'evelyn', profile: { pitch: 1.08, rate: 1.02 } },
    { match: 'adrian', profile: { pitch: 0.96, rate: 0.98 } },
    { match: 'maya', profile: { pitch: 1.12, rate: 1.03 } },
    { match: 'elena', profile: { pitch: 1.02, rate: 1.0 } },
    { match: 'daniel', profile: { pitch: 0.94, rate: 0.98 } },
    { match: 'marcus', profile: { pitch: 0.84, rate: 0.93 } },
    { match: 'n', profile: { pitch: 0.78, rate: 0.92 } },
];

export function isSpeechSynthesisSupported(): boolean {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeechNarration(): void {
    if (!isSpeechSynthesisSupported()) return;
    try {
        window.speechSynthesis.cancel();
    } catch {
        // Ignore browser speech cleanup failures
    }
}

function resolveVoiceProfile(speaker?: string): VoiceProfile {
    if (!speaker) return { pitch: 1.0, rate: 1.0 };
    const normalized = speaker.trim().toLowerCase();
    const matched = SPEAKER_PROFILES.find(
        (entry) =>
            normalized === entry.match ||
            normalized.startsWith(`${entry.match} `) ||
            normalized.includes(entry.match),
    );
    return matched ? matched.profile : { pitch: 1.0, rate: 1.0 };
}

export function listLocalSpeechVoices(): SpeechSynthesisVoice[] {
    if (!isSpeechSynthesisSupported()) return [];
    try {
        return window.speechSynthesis.getVoices();
    } catch {
        return [];
    }
}

export function speakNarration(
    text: string,
    options?: {
        speaker?: string;
        fast?: boolean;
        volume?: number;
        rate?: number;
        voiceUri?: string;
        manual?: boolean;
        onEnd?: () => void;
    },
): boolean {
    if (!isSpeechSynthesisSupported()) return false;
    // Avoid blocking automated WebDriver browsers on OS CoreAudio/TTS workers during auto-playback
    if (!options?.manual && typeof navigator !== 'undefined' && navigator.webdriver) {
        return false;
    }
    const cleanText = text.replace(/\s+/g, ' ').trim();
    if (!cleanText) return false;

    try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleanText);
        const profile = resolveVoiceProfile(options?.speaker);
        utterance.pitch = profile.pitch;
        const baseRate = options?.rate ?? profile.rate;
        utterance.rate = Math.max(0.7, Math.min(1.5, options?.fast ? baseRate + 0.08 : baseRate));
        utterance.volume = Math.max(0, Math.min(1, options?.volume ?? 0.92));

        if (options?.voiceUri) {
            const found = listLocalSpeechVoices().find((v) => v.voiceURI === options.voiceUri);
            if (found) {
                utterance.voice = found;
            }
        }

        if (options?.onEnd) {
            utterance.onend = options.onEnd;
            utterance.onerror = options.onEnd;
        }
        window.speechSynthesis.speak(utterance);
        return true;
    } catch {
        return false;
    }
}
