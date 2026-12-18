import { DEFAULT_SETTINGS } from '@/lib/save/localSave';
import { gameSettingsInputSchema } from '@/lib/validation/saveValidation';
import { prisma } from '@/server/db/prisma';
import type { GameSettings } from '@/types/game';

function splitSettings(settings: GameSettings) {
    return {
        audioSettings: {
            sfxEnabled: settings.sfxEnabled,
            sfxVolume: settings.sfxVolume,
            musicVolume: settings.musicVolume,
            ambienceEnabled: settings.ambienceEnabled,
            voiceNarrationEnabled: settings.voiceNarrationEnabled ?? true,
        },
        displaySettings: {
            scalingMode: settings.scalingMode,
            interfaceScale: settings.interfaceScale,
            theme: settings.theme,
            editorFontSize: settings.editorFontSize,
            terminalFontSize: settings.terminalFontSize,
        },
        accessibilitySettings: {
            textSpeed: settings.textSpeed,
            typewriterEnabled: settings.typewriterEnabled,
            reducedMotion: settings.reducedMotion,
        },
        otherSettings: {
            notificationsEnabled: settings.notificationsEnabled,
        },
    };
}

function mergeSettings(row: {
    audioSettings: unknown;
    displaySettings: unknown;
    accessibilitySettings: unknown;
    otherSettings: unknown;
}): GameSettings {
    const candidate = {
        ...DEFAULT_SETTINGS,
        ...((row.audioSettings as object) ?? {}),
        ...((row.displaySettings as object) ?? {}),
        ...((row.accessibilitySettings as object) ?? {}),
        ...((row.otherSettings as object) ?? {}),
    };
    const parsed = gameSettingsInputSchema.safeParse(candidate);
    return parsed.success ? parsed.data : { ...DEFAULT_SETTINGS };
}

export async function getPreferencesForUser(userId: string): Promise<GameSettings> {
    const existing = await prisma.playerPreferences.findUnique({
        where: { userId },
    });
    if (!existing) {
        return { ...DEFAULT_SETTINGS };
    }
    return mergeSettings(existing);
}

export async function updatePreferencesForUser(
    userId: string,
    rawInput: unknown,
): Promise<GameSettings> {
    const validated = gameSettingsInputSchema.parse(rawInput);
    const grouped = splitSettings(validated);

    const saved = await prisma.playerPreferences.upsert({
        where: { userId },
        create: {
            userId,
            ...grouped,
        },
        update: grouped,
    });

    return mergeSettings(saved);
}
