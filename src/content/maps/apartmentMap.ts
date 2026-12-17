import type { WorldMapDefinition } from '@/types/game';
import {
    buildTiledMap,
    createLayerGrids,
    ext,
    fillRectCells,
    FIRST_GID,
    ind,
    setCell,
} from '@/content/maps/mapBuilder';

export const TILE_SIZE = 16;
export const APARTMENT_WIDTH = 24;
export const APARTMENT_HEIGHT = 18;
export const EMPLOYEE_ID_TILE_GID = ext(11);
export { FIRST_GID };

const T_FLOOR_WOOD_A = ext(0);
const T_FLOOR_WOOD_B = ext(1);
const T_FLOOR_KITCHEN = ext(2);
const T_DOORMAT = ext(3);
const T_WALL_TOP = ext(4);
const T_WALL_FACE = ext(5);
const T_DIV_H = ext(6);
const T_DIV_V = ext(7);
const T_MONITORS = ext(8);
const T_LAPTOP = ext(9);
const T_DESK_MUG = ext(10);
const T_NIGHTSTAND = ext(12);
const T_WARM_GLOW = ext(13);
const T_WINDOW_TOP = ext(14);
const T_WINDOW_SILL = ext(15);
const T_BOOKSHELF_TOP = ext(16);
const T_BOOKSHELF_BOT = ext(17);
const T_FRIDGE_TOP = ext(18);
const T_FRIDGE_BOT = ext(19);
const T_COFFEE_MAKER = ext(20);
const T_DOOR_TOP = ext(21);
const T_DOOR_BOT = ext(22);
const T_POSTER = ext(23);
const T_SUNLIGHT = ext(24);
const T_PLANT_TALL_TOP = ext(25);
const T_PLANT_TALL_BOT = ext(26);

const K_DESK_L = ind(112);
const K_DESK_M = ind(113);
const K_DESK_R = ind(114);
const K_CHAIR_UP = ind(55);
const K_ARMCHAIR_DOWN = ind(56);
const K_ROUND_TABLE = ind(7);
const K_BED_TL = ind(174);
const K_BED_TR = ind(175);
const K_BED_BL = ind(201);
const K_BED_BR = ind(202);
const K_SOFA_BL = ind(193);
const K_SOFA_BM = ind(194);
const K_SOFA_BR = ind(196);
const K_PLANT_A = ind(16);
const K_PLANT_B = ind(17);
const K_COUNTER_L = ind(324);
const K_COUNTER_DRAWER = ind(325);
const K_COUNTER_SINK = ind(332);
const K_STOVE = ind(392);

const K_GRUG_ROW = [ind(286), ind(287), ind(288)];
const K_ORUG_ROW = [ind(259), ind(260), ind(261)];

function createApartmentTiledMap() {
    const g = createLayerGrids(APARTMENT_WIDTH, APARTMENT_HEIGHT);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, APARTMENT_WIDTH, APARTMENT_HEIGHT, x, y, gid);

    // Ground: Hardwood + Kitchen tile + Rugs + Doormat
    for (let y = 0; y < APARTMENT_HEIGHT; y++) {
        for (let x = 0; x < APARTMENT_WIDTH; x++) {
            const isKitchen = x >= 18 && x <= 22 && y >= 8 && y <= 15;
            put(
                g.ground,
                x,
                y,
                isKitchen ? T_FLOOR_KITCHEN : (x + y) % 2 === 0 ? T_FLOOR_WOOD_A : T_FLOOR_WOOD_B,
            );
        }
    }
    for (let rx = 0; rx < 3; rx++) {
        put(g.terrain, 2 + rx, 5, K_GRUG_ROW[rx]);
        put(g.terrain, 13 + rx, 5, K_ORUG_ROW[rx]);
    }
    put(g.terrain, 14, 15, T_DOORMAT);

    // Structures: Perimeter walls & divider
    for (let x = 0; x < APARTMENT_WIDTH; x++) {
        put(g.structures, x, 0, T_WALL_TOP);
        put(g.structures, x, 1, T_WALL_FACE);
        put(g.collision, x, 0, 1);
        put(g.collision, x, 1, 1);
        put(g.structures, x, APARTMENT_HEIGHT - 1, T_WALL_TOP);
        put(g.collision, x, APARTMENT_HEIGHT - 1, 1);
    }
    for (let y = 1; y < APARTMENT_HEIGHT - 1; y++) {
        put(g.structures, 0, y, T_DIV_V);
        put(g.structures, APARTMENT_WIDTH - 1, y, T_DIV_V);
        put(g.collision, 0, y, 1);
        put(g.collision, APARTMENT_WIDTH - 1, y, 1);
    }
    for (const wx of [4, 5, 15, 16]) {
        put(g.structures, wx, 0, T_WINDOW_TOP);
        put(g.structures, wx, 1, T_WINDOW_SILL);
        put(g.foreground, wx, 2, T_SUNLIGHT);
    }
    put(g.decorations, 12, 1, T_POSTER);

    for (const dy of [2, 3, 4, 5, 12, 13, 14, 15, 16]) {
        put(g.structures, 10, dy, T_DIV_V);
        put(g.collision, 10, dy, 1);
    }

    // Bedroom & Study
    put(g.decorations, 1, 2, K_BED_TL);
    put(g.decorations, 2, 2, K_BED_TR);
    put(g.decorations, 1, 3, K_BED_BL);
    put(g.decorations, 2, 3, K_BED_BR);
    fillRectCells(g.collision, APARTMENT_WIDTH, APARTMENT_HEIGHT, 1, 2, 2, 2, 1);

    put(g.decorations, 3, 2, T_NIGHTSTAND);
    put(g.collision, 3, 2, 1);

    put(g.decorations, 7, 1, T_BOOKSHELF_TOP);
    put(g.decorations, 8, 1, T_BOOKSHELF_TOP);
    put(g.decorations, 7, 2, T_BOOKSHELF_BOT);
    put(g.decorations, 8, 2, T_BOOKSHELF_BOT);
    put(g.collision, 7, 2, 1);
    put(g.collision, 8, 2, 1);

    put(g.decorations, 2, 13, K_DESK_L);
    put(g.decorations, 3, 13, K_DESK_M);
    put(g.decorations, 4, 13, K_DESK_R);
    fillRectCells(g.collision, APARTMENT_WIDTH, APARTMENT_HEIGHT, 2, 13, 3, 1, 1);
    put(g.foreground, 2, 13, T_MONITORS);
    put(g.foreground, 3, 13, T_LAPTOP);
    put(g.foreground, 4, 13, T_DESK_MUG);
    put(g.foreground, 3, 12, T_WARM_GLOW);

    put(g.decorations, 2, 14, K_CHAIR_UP);
    put(g.collision, 2, 14, 1);

    put(g.foreground, 1, 6, T_PLANT_TALL_TOP);
    put(g.decorations, 1, 7, T_PLANT_TALL_BOT);
    put(g.collision, 1, 7, 1);

    // Living Room
    put(g.decorations, 13, 3, K_SOFA_BL);
    put(g.decorations, 14, 3, K_SOFA_BM);
    put(g.decorations, 15, 3, K_SOFA_BR);
    fillRectCells(g.collision, APARTMENT_WIDTH, APARTMENT_HEIGHT, 13, 3, 3, 1, 1);

    put(g.decorations, 17, 3, K_ROUND_TABLE);
    put(g.collision, 17, 3, 1);
    put(g.decorations, 12, 5, K_ARMCHAIR_DOWN);
    put(g.collision, 12, 5, 1);

    put(g.foreground, 22, 1, T_PLANT_TALL_TOP);
    put(g.decorations, 22, 2, T_PLANT_TALL_BOT);
    put(g.collision, 22, 2, 1);

    // Kitchen
    for (let kx = 18; kx <= 22; kx++) {
        put(g.structures, kx, 7, T_DIV_H);
        put(g.collision, kx, 7, 1);
    }
    put(g.decorations, 19, 8, K_COUNTER_L);
    put(g.decorations, 20, 8, K_COUNTER_SINK);
    put(g.decorations, 21, 8, K_COUNTER_DRAWER);
    put(g.foreground, 21, 8, T_COFFEE_MAKER);
    fillRectCells(g.collision, APARTMENT_WIDTH, APARTMENT_HEIGHT, 19, 8, 3, 1, 1);

    put(g.foreground, 22, 8, T_FRIDGE_TOP);
    put(g.decorations, 22, 9, T_FRIDGE_BOT);
    put(g.collision, 22, 8, 1);
    put(g.collision, 22, 9, 1);

    put(g.decorations, 22, 12, K_STOVE);
    put(g.collision, 22, 12, 1);

    put(g.decorations, 11, 15, K_PLANT_A);
    put(g.collision, 11, 15, 1);
    put(g.decorations, 17, 15, K_PLANT_B);
    put(g.collision, 17, 15, 1);

    // Entrance Door
    put(g.structures, 14, 16, T_DOOR_TOP);
    put(g.structures, 14, 17, T_DOOR_BOT);
    put(g.collision, 14, 16, 1);
    put(g.collision, 14, 17, 1);

    return buildTiledMap(g);
}

export const APARTMENT_MAP_DEF: WorldMapDefinition = {
    id: 'apartment',
    displayName: 'Apartment 4B',
    subtitle: 'Residence • Nova City',
    width: APARTMENT_WIDTH,
    height: APARTMENT_HEIGHT,
    tileSize: TILE_SIZE,
    ambience: 'apartment',
    tiledMap: createApartmentTiledMap(),
    spawns: {
        default: { x: 4 * 16 + 8, y: 5 * 16 + 8, facing: 'down' },
        from_city: { x: 14 * 16 + 8, y: 15 * 16 + 4, facing: 'up' },
    },
    npcs: [
        {
            npcId: 'npc_caretaker',
            tileX: 16,
            tileY: 13,
            facing: 'left',
        },
    ],
    interactables: [
        {
            id: 'item_employee_id',
            kind: 'item',
            label: 'Collect Employee ID',
            tileX: 3,
            tileY: 2,
        },
        {
            id: 'laptop_workstation',
            kind: 'computer',
            label: 'Check Laptop Messages',
            tileX: 3,
            tileY: 13,
        },
        {
            id: 'bookshelf_1',
            kind: 'inspect',
            label: 'Inspect Bookshelf',
            tileX: 7,
            tileY: 2,
            widthTiles: 2,
            dialogueId: 'inspect_bookshelf',
        },
        {
            id: 'kitchen_counter',
            kind: 'inspect',
            label: 'Check Kitchen',
            tileX: 20,
            tileY: 8,
            widthTiles: 2,
            dialogueId: 'inspect_kitchen',
        },
        {
            id: 'window_bedroom',
            kind: 'inspect',
            label: 'Look Outside',
            tileX: 4,
            tileY: 1,
            widthTiles: 2,
            dialogueId: 'inspect_window',
        },
        {
            id: 'window_living',
            kind: 'inspect',
            label: 'Look Outside',
            tileX: 15,
            tileY: 1,
            widthTiles: 2,
            dialogueId: 'inspect_window',
        },
        {
            id: 'bed_inspect',
            kind: 'inspect',
            label: 'Inspect Bed',
            tileX: 1,
            tileY: 3,
            widthTiles: 2,
            dialogueId: 'inspect_bed',
        },
    ],
    transitions: [
        {
            id: 'apt_to_city',
            label: 'Leave Apartment',
            tileX: 14,
            tileY: 16,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'nova_city',
            targetSpawnId: 'from_apartment',
            requiredObjectives: [
                'collect_employee_id',
                'read_welcome_message',
                'read_n_message',
                'speak_to_caretaker',
            ],
            blockedDialogueId: 'apartment_door_locked',
        },
    ],
};

export const APARTMENT_MAP = APARTMENT_MAP_DEF.tiledMap;
export const APARTMENT_INTERACTABLES = APARTMENT_MAP_DEF.interactables;
