import { describe, expect, it } from 'vitest';
import {
    APARTMENT_HEIGHT,
    APARTMENT_INTERACTABLES,
    APARTMENT_MAP,
    APARTMENT_WIDTH,
    getTile,
} from '@/content/maps/apartmentMap';
import { APARTMENT_NPCS } from '@/content/npcs/apartmentNpcs';

describe('Apartment 24x18 map integrity', () => {
    it('uses exact 24x18 tile dimensions and 16x16 tiles', () => {
        expect(APARTMENT_MAP.width).toBe(24);
        expect(APARTMENT_MAP.height).toBe(18);
        expect(APARTMENT_MAP.tilewidth).toBe(16);
        expect(APARTMENT_MAP.tileheight).toBe(16);
    });

    it('defines distinct ground, decorative, collision, and foreground layers', () => {
        const names = APARTMENT_MAP.layers.map((l) => l.name);
        expect(names).toEqual(['ground', 'decorative', 'collision', 'foreground']);
        for (const layer of APARTMENT_MAP.layers) {
            expect(layer.data).toHaveLength(APARTMENT_WIDTH * APARTMENT_HEIGHT);
        }
    });

    it('leaves player spawn and adjacent interaction standpoints unobstructed', () => {
        const collision = APARTMENT_MAP.layers.find((l) => l.name === 'collision')!;
        // Player spawn (4, 4)
        expect(getTile(collision.data, 4, 4)).toBe(0);
        // Standpoint in front of nightstand/Employee ID (3, 3)
        expect(getTile(collision.data, 3, 3)).toBe(0);
        // Standpoint in front of laptop (3, 14)
        expect(getTile(collision.data, 3, 14)).toBe(0);
        // Standpoint in front of caretaker (15, 13)
        expect(getTile(collision.data, 15, 13)).toBe(0);
        // Standpoint in front of entrance door (14, 15)
        expect(getTile(collision.data, 14, 15)).toBe(0);
    });

    it('includes all required interactables and caretaker NPC', () => {
        const ids = APARTMENT_INTERACTABLES.map((s) => s.id);
        expect(ids).toContain('item_employee_id');
        expect(ids).toContain('laptop_workstation');
        expect(ids).toContain('entrance_door');
        expect(ids).toContain('bookshelf_1');
        expect(ids).toContain('kitchen_counter');
        expect(ids).toContain('bed_inspect');
        expect(APARTMENT_NPCS).toHaveLength(1);
        expect(APARTMENT_NPCS[0].name).toBe('Arthur Vance');
    });
});
