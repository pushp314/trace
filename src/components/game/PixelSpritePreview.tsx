'use client';

import { resolveAssetUrl } from '@/lib/assets/manifest';

interface PixelSpritePreviewProps {
    spriteKey: 'player-python' | 'player-security' | 'npc-caretaker';
    scale?: number;
}

/**
 * Displays frame 0 (facing down idle) from a 768x256 (24x8 @ 32x32) Puny Characters sheet.
 */
export function PixelSpritePreview({ spriteKey, scale = 3 }: PixelSpritePreviewProps) {
    const size = 32 * scale;
    const sheetW = 768 * scale;
    const sheetH = 256 * scale;

    return (
        <div
            aria-hidden="true"
            className="pixelated shrink-0"
            style={{
                width: `${size}px`,
                height: `${size}px`,
                backgroundImage: `url('${resolveAssetUrl(`/assets/sprites/${spriteKey}.png`)}')`,
                backgroundPosition: '0px 0px',
                backgroundSize: `${sheetW}px ${sheetH}px`,
                backgroundRepeat: 'no-repeat',
            }}
        />
    );
}
