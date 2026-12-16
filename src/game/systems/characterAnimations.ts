import type * as Phaser from 'phaser';
import type { Direction } from '@/types/game';

const DIRECTION_ROWS: Record<Direction, number> = {
    down: 0,
    right: 2,
    up: 4,
    left: 6,
};

const SHEET_COLUMNS = 24;

export function registerCharacterAnimations(
    anims: Phaser.Animations.AnimationManager,
    spriteKey: string,
): void {
    const directions: Direction[] = ['down', 'right', 'up', 'left'];

    for (const dir of directions) {
        const rowOffset = DIRECTION_ROWS[dir] * SHEET_COLUMNS;
        const idleKey = `${spriteKey}-idle-${dir}`;
        const walkKey = `${spriteKey}-walk-${dir}`;

        if (!anims.exists(idleKey)) {
            anims.create({
                key: idleKey,
                frames: [{ key: spriteKey, frame: rowOffset }],
                frameRate: 2,
                repeat: -1,
            });
        }

        if (!anims.exists(walkKey)) {
            anims.create({
                key: walkKey,
                frames: [
                    { key: spriteKey, frame: rowOffset + 1 },
                    { key: spriteKey, frame: rowOffset + 2 },
                    { key: spriteKey, frame: rowOffset + 3 },
                    { key: spriteKey, frame: rowOffset + 4 },
                ],
                frameRate: 9,
                repeat: -1,
            });
        }
    }
}
