import type { MapId, PlayerPosition, TransitionZone } from '@/types/game';
import type { WorldMapDefinition } from '@/types/game';

export class WorldManager {
    private readonly maps: Record<MapId, WorldMapDefinition>;

    constructor(maps: Record<MapId, WorldMapDefinition>) {
        this.maps = maps;
    }

    getMap(mapId: MapId): WorldMapDefinition {
        const found = this.maps[mapId];
        if (!found) {
            throw new Error(`Unknown mapId: ${mapId}`);
        }
        return found;
    }

    getAllMaps(): WorldMapDefinition[] {
        return Object.values(this.maps);
    }

    getSpawnPoint(mapId: MapId, spawnId?: string): PlayerPosition {
        const map = this.getMap(mapId);
        if (spawnId && map.spawns[spawnId]) {
            return { ...map.spawns[spawnId] };
        }
        const defaultKey = Object.keys(map.spawns)[0];
        if (!defaultKey) {
            return { x: 40, y: 40, facing: 'down' };
        }
        return { ...map.spawns[defaultKey] };
    }

    findStepTransition(mapId: MapId, worldX: number, worldY: number): TransitionZone | null {
        const map = this.getMap(mapId);
        const ts = map.tileSize;
        for (const zone of map.transitions) {
            if (zone.triggerMode !== 'step') continue;
            const x0 = zone.tileX * ts;
            const y0 = zone.tileY * ts;
            const x1 = x0 + zone.widthTiles * ts;
            const y1 = y0 + zone.heightTiles * ts;
            if (worldX >= x0 && worldX <= x1 && worldY >= y0 && worldY <= y1) {
                return zone;
            }
        }
        return null;
    }

    validateAllMaps(): string[] {
        const errors: string[] = [];
        for (const map of this.getAllMaps()) {
            if (map.tiledMap.width !== map.width || map.tiledMap.height !== map.height) {
                errors.push(`Map "${map.id}" dimension mismatch.`);
            }
            for (const layer of map.tiledMap.layers) {
                if (layer.data.length !== map.width * map.height) {
                    errors.push(`Map "${map.id}" layer "${layer.name}" length mismatch.`);
                }
            }
            for (const transition of map.transitions) {
                const target = this.maps[transition.targetMapId];
                if (!target) {
                    errors.push(
                        `Map "${map.id}" transition "${transition.id}" targets unknown map "${transition.targetMapId}".`,
                    );
                    continue;
                }
                if (!target.spawns[transition.targetSpawnId]) {
                    errors.push(
                        `Map "${map.id}" transition "${transition.id}" targets unknown spawn "${transition.targetSpawnId}" in "${transition.targetMapId}".`,
                    );
                }
            }
        }
        return errors;
    }
}
