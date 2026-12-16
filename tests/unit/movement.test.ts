import { describe, expect, it } from 'vitest';
import {
    computeDepthFromY,
    computeNormalizedVelocity,
    findNearestInteractable,
    resolveFacingDirection,
} from '@/game/systems/movement';

describe('movement system', () => {
    it('computes exact cardinal velocity', () => {
        expect(computeNormalizedVelocity(true, false, false, false, 80)).toEqual({
            vx: -80,
            vy: 0,
        });
        expect(computeNormalizedVelocity(false, true, false, false, 80)).toEqual({ vx: 80, vy: 0 });
        expect(computeNormalizedVelocity(false, false, true, false, 80)).toEqual({
            vx: 0,
            vy: -80,
        });
        expect(computeNormalizedVelocity(false, false, false, true, 80)).toEqual({ vx: 0, vy: 80 });
    });

    it('normalizes diagonal movement magnitude to target speed', () => {
        const v = computeNormalizedVelocity(false, true, false, true, 80);
        const magnitude = Math.hypot(v.vx, v.vy);
        expect(magnitude).toBeCloseTo(80, 5);
        expect(v.vx).toBeGreaterThan(0);
        expect(v.vy).toBeGreaterThan(0);
    });

    it('returns zero velocity when opposing keys cancel out', () => {
        expect(computeNormalizedVelocity(true, true, true, true, 80)).toEqual({ vx: 0, vy: 0 });
    });

    it('resolves facing direction from velocity and retains previous when idle', () => {
        expect(resolveFacingDirection(-50, 0, 'down')).toBe('left');
        expect(resolveFacingDirection(50, 0, 'down')).toBe('right');
        expect(resolveFacingDirection(0, -50, 'down')).toBe('up');
        expect(resolveFacingDirection(0, 50, 'up')).toBe('down');
        expect(resolveFacingDirection(0, 0, 'left')).toBe('left');
    });

    it('sorts depth strictly by Y coordinate', () => {
        expect(computeDepthFromY(120)).toBeGreaterThan(computeDepthFromY(80));
    });

    it('selects nearest interactable biased toward facing direction', () => {
        const candidates = [
            { id: 'behind', label: 'Behind', x: 100, y: 118 },
            { id: 'in_front', label: 'Front', x: 100, y: 82 },
            { id: 'far', label: 'Far', x: 200, y: 200 },
        ];
        const picked = findNearestInteractable(100, 100, 'up', candidates, 28);
        expect(picked?.id).toBe('in_front');
    });
});
