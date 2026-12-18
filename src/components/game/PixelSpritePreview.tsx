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
    const size = Math.round(32 * scale);
    const sheetW = Math.round(768 * scale);
    const sheetH = Math.round(256 * scale);

    return (
        <div
            aria-hidden="true"
            className="relative shrink-0 overflow-hidden"
            style={{ width: `${size}px`, height: `${size}px` }}
        >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
                src={resolveAssetUrl(`/assets/sprites/${spriteKey}.png`)}
                alt=""
                loading="eager"
                decoding="sync"
                draggable={false}
                className="pixelated pointer-events-none block max-w-none select-none"
                style={{
                    width: `${sheetW}px`,
                    height: `${sheetH}px`,
                    maxWidth: 'none',
                    maxHeight: 'none',
                }}
            />
        </div>
    );
}
