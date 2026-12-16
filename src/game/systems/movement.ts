import type { Direction } from '@/types/game';

export interface VelocityVector {
    vx: number;
    vy: number;
}

export interface InteractableCandidate {
    id: string;
    label: string;
    x: number;
    y: number;
}

export function computeNormalizedVelocity(
    left: boolean,
    right: boolean,
    up: boolean,
    down: boolean,
    speed: number,
): VelocityVector {
    let dx = 0;
    let dy = 0;
    if (left) dx -= 1;
    if (right) dx += 1;
    if (up) dy -= 1;
    if (down) dy += 1;

    if (dx === 0 && dy === 0) {
        return { vx: 0, vy: 0 };
    }

    if (dx !== 0 && dy !== 0) {
        const invSqrt2 = Math.SQRT1_2;
        return {
            vx: dx * speed * invSqrt2,
            vy: dy * speed * invSqrt2,
        };
    }

    return {
        vx: dx * speed,
        vy: dy * speed,
    };
}

export function resolveFacingDirection(
    vx: number,
    vy: number,
    currentFacing: Direction,
): Direction {
    if (vx === 0 && vy === 0) {
        return currentFacing;
    }
    if (Math.abs(vx) > Math.abs(vy)) {
        return vx < 0 ? 'left' : 'right';
    }
    return vy < 0 ? 'up' : 'down';
}

export function computeDepthFromY(y: number, offset = 0): number {
    return Math.round(y * 10) + offset;
}

export function getDirectionalProbePoint(
    x: number,
    y: number,
    facing: Direction,
    reach = 14,
): { x: number; y: number } {
    switch (facing) {
        case 'left':
            return { x: x - reach, y };
        case 'right':
            return { x: x + reach, y };
        case 'up':
            return { x, y: y - reach };
        case 'down':
            return { x, y: y + reach };
    }
}

export function findNearestInteractable<T extends InteractableCandidate>(
    playerX: number,
    playerY: number,
    facing: Direction,
    candidates: T[],
    maxDistance = 24,
): T | null {
    const probe = getDirectionalProbePoint(playerX, playerY, facing, 12);
    let best: T | null = null;
    let bestScore = Number.POSITIVE_INFINITY;

    for (const item of candidates) {
        const distFromPlayer = Math.hypot(item.x - playerX, item.y - playerY);
        if (distFromPlayer > maxDistance) continue;

        const distFromProbe = Math.hypot(item.x - probe.x, item.y - probe.y);
        const score = distFromProbe * 0.7 + distFromPlayer * 0.3;
        if (score < bestScore) {
            bestScore = score;
            best = item;
        }
    }

    return best;
}
