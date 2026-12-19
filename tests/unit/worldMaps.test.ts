import { describe, expect, it } from 'vitest';
import { getCell } from '@/content/maps/mapBuilder';
import { WORLD_MAP_LIST, worldManager } from '@/content/maps/worldMaps';

function bfsReachable(
    width: number,
    height: number,
    collisionData: number[],
    startTileX: number,
    startTileY: number,
): Set<string> {
    const visited = new Set<string>();
    const queue: Array<[number, number]> = [[startTileX, startTileY]];
    visited.add(`${startTileX},${startTileY}`);

    const dirs = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
    ];

    while (queue.length > 0) {
        const [cx, cy] = queue.shift()!;
        for (const [dx, dy] of dirs) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
            const key = `${nx},${ny}`;
            if (visited.has(key)) continue;
            if (getCell(collisionData, width, height, nx, ny) !== 0) continue;
            visited.add(key);
            queue.push([nx, ny]);
        }
    }
    return visited;
}

function hasReachableNeighbor(
    reachable: Set<string>,
    tileX: number,
    tileY: number,
    widthTiles = 1,
    heightTiles = 1,
): boolean {
    for (let y = tileY - 1; y <= tileY + heightTiles; y++) {
        for (let x = tileX - 1; x <= tileX + widthTiles; x++) {
            if (reachable.has(`${x},${y}`)) return true;
        }
    }
    return false;
}

describe('World Maps & WorldManager integrity', () => {
    it('validates all 13 maps, dimensions, layers, and transition targets', () => {
        expect(worldManager.validateAllMaps()).toEqual([]);

        const dims = Object.fromEntries(WORLD_MAP_LIST.map((m) => [m.id, [m.width, m.height]]));
        expect(dims).toEqual({
            apartment: [24, 18],
            nova_city: [64, 40],
            acme_reception: [30, 22],
            engineering_dept: [36, 24],
            security_dept: [36, 24],
            forensics_lab: [24, 18],
            residence_chen: [18, 14],
            residence_brooks: [18, 14],
            residence_hale_shop: [18, 14],
            residence_bennett: [18, 14],
            residence_mercer: [18, 14],
            novabank: [22, 16],
            novamart: [22, 16],
        });

        for (const map of WORLD_MAP_LIST) {
            const layerNames = map.tiledMap.layers.map((l) => l.name);
            expect(layerNames).toEqual([
                'ground',
                'terrain',
                'structures',
                'decorations',
                'collision',
                'foreground',
            ]);
        }
    });

    it('ensures every NPC, interactable, and transition is reachable from every spawn on every map', () => {
        for (const map of WORLD_MAP_LIST) {
            const collision = map.tiledMap.layers.find((l) => l.name === 'collision')!;
            for (const [spawnId, pos] of Object.entries(map.spawns)) {
                const sx = Math.floor(pos.x / map.tileSize);
                const sy = Math.floor(pos.y / map.tileSize);
                expect(
                    getCell(collision.data, map.width, map.height, sx, sy),
                    `${map.id}.${spawnId} must be walkable`,
                ).toBe(0);

                const reachable = bfsReachable(map.width, map.height, collision.data, sx, sy);

                for (const npc of map.npcs) {
                    expect(
                        hasReachableNeighbor(reachable, npc.tileX, npc.tileY),
                        `${map.id} NPC ${npc.npcId} unreachable from ${spawnId}`,
                    ).toBe(true);
                }

                for (const spot of map.interactables) {
                    expect(
                        hasReachableNeighbor(
                            reachable,
                            spot.tileX,
                            spot.tileY,
                            spot.widthTiles ?? 1,
                            spot.heightTiles ?? 1,
                        ),
                        `${map.id} interactable ${spot.id} unreachable from ${spawnId}`,
                    ).toBe(true);
                }

                for (const zone of map.transitions) {
                    expect(
                        hasReachableNeighbor(
                            reachable,
                            zone.tileX,
                            zone.tileY,
                            zone.widthTiles,
                            zone.heightTiles,
                        ),
                        `${map.id} transition ${zone.id} unreachable from ${spawnId}`,
                    ).toBe(true);
                }
            }
        }
    });
});
