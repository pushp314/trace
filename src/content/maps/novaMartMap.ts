import type { WorldMapDefinition } from '@/types/game';
import {
    buildTiledMap,
    createLayerGrids,
    ext,
    fillRectCells,
    ind,
    setCell,
    wext,
} from '@/content/maps/mapBuilder';

const W = 22;
const H = 16;

const T_TILE_FLOOR = ext(2);
const T_WOOD_B = ext(1);
const T_WALL_TOP = ext(4);
const T_WALL_FACE = ext(5);
const T_BOOK_TOP = ext(16);
const T_BOOK_BOT = ext(17);
const T_FRIDGE_TOP = ext(18);
const T_FRIDGE_BOT = ext(19);
const T_MONITORS = ext(8);

const W_COUNTER_L = wext(6);
const W_COUNTER_M = wext(7);
const W_COUNTER_R = wext(8);
const W_NOTICEBOARD = wext(18);
const W_DOOR_TOP = wext(22);
const W_DOOR_BOT = wext(23);

const K_PLANT = ind(16);
const K_TABLE = ind(7);
const K_GRUG = [ind(286), ind(287), ind(288)];

function createNovaMartTiledMap() {
    const g = createLayerGrids(W, H);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, W, H, x, y, gid);

    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const aisle = x >= 8 && x <= 13;
            put(g.ground, x, y, aisle ? T_WOOD_B : T_TILE_FLOOR);
        }
    }
    for (let rx = 0; rx < 3; rx++) {
        put(g.terrain, 9 + rx, 12, K_GRUG[rx]);
    }

    // Perimeter walls
    for (let x = 0; x < W; x++) {
        put(g.structures, x, 0, T_WALL_TOP);
        put(g.structures, x, 1, T_WALL_FACE);
        put(g.collision, x, 0, 1);
        put(g.collision, x, 1, 1);
        put(g.structures, x, H - 1, T_WALL_TOP);
        put(g.collision, x, H - 1, 1);
    }
    for (let y = 1; y < H - 1; y++) {
        put(g.structures, 0, y, T_WALL_TOP);
        put(g.structures, W - 1, y, T_WALL_TOP);
        put(g.collision, 0, y, 1);
        put(g.collision, W - 1, y, 1);
    }

    // Entrance door (x=10..11, y=14..15)
    put(g.structures, 10, 14, W_DOOR_TOP);
    put(g.structures, 11, 14, W_DOOR_TOP);
    put(g.structures, 10, 15, W_DOOR_BOT);
    put(g.structures, 11, 15, W_DOOR_BOT);
    put(g.collision, 10, 15, 0);
    put(g.collision, 11, 15, 0);

    // Checkout counter (x=8..12, y=4)
    put(g.structures, 8, 4, W_COUNTER_L);
    for (let cx = 9; cx <= 11; cx++) put(g.structures, cx, 4, W_COUNTER_M);
    put(g.structures, 12, 4, W_COUNTER_R);
    fillRectCells(g.collision, W, H, 8, 4, 5, 1, 1);
    put(g.decorations, 10, 4, T_MONITORS);
    put(g.decorations, 10, 1, W_NOTICEBOARD);

    // West shelves: Food & Cold Drinks (x=2..6, y=3 & y=7)
    for (const sx of [3, 4, 5]) {
        put(g.structures, sx, 2, T_FRIDGE_TOP);
        put(g.structures, sx, 3, T_FRIDGE_BOT);
        put(g.collision, sx, 3, 1);
    }
    for (const sx of [3, 4, 5]) {
        put(g.structures, sx, 7, T_BOOK_TOP);
        put(g.structures, sx, 8, T_BOOK_BOT);
        put(g.collision, sx, 8, 1);
    }

    // East shelves: Household & Stationery (x=15..19, y=3 & y=7)
    for (const sx of [16, 17, 18]) {
        put(g.structures, sx, 2, T_BOOK_TOP);
        put(g.structures, sx, 3, T_BOOK_BOT);
        put(g.collision, sx, 3, 1);
    }
    for (const sx of [16, 17, 18]) {
        put(g.structures, sx, 7, T_BOOK_TOP);
        put(g.structures, sx, 8, T_BOOK_BOT);
        put(g.collision, sx, 8, 1);
    }

    // Promo display islands
    put(g.decorations, 5, 11, K_TABLE);
    put(g.collision, 5, 11, 1);
    put(g.decorations, 16, 11, K_TABLE);
    put(g.collision, 16, 11, 1);

    put(g.decorations, 2, 13, K_PLANT);
    put(g.collision, 2, 13, 1);
    put(g.decorations, 19, 13, K_PLANT);
    put(g.collision, 19, 13, 1);

    return buildTiledMap(g);
}

export const NOVAMART_MAP_DEF: WorldMapDefinition = {
    id: 'novamart',
    displayName: 'NovaMart — District 01 Grocery',
    subtitle: 'Everyday Food, Drinks, Household & Stationery (Open 07:00-22:00)',
    width: W,
    height: H,
    tileSize: 16,
    ambience: 'city',
    tiledMap: createNovaMartTiledMap(),
    spawns: {
        from_city: { x: 10 * 16 + 16, y: 13 * 16 + 6, facing: 'up' },
        default: { x: 10 * 16 + 16, y: 13 * 16 + 6, facing: 'up' },
    },
    npcs: [
        {
            npcId: 'npc_novamart_clerk',
            tileX: 10,
            tileY: 2,
            facing: 'down',
        },
    ],
    interactables: [
        {
            id: 'novamart_checkout',
            kind: 'inspect',
            label: 'NovaMart Checkout Counter',
            tileX: 10,
            tileY: 4,
            widthTiles: 3,
            dialogueId: 'novamart_checkout_prompt',
        },
        {
            id: 'novamart_aisle_food',
            kind: 'inspect',
            label: 'Browse Food & Drinks Cooler',
            tileX: 4,
            tileY: 3,
            widthTiles: 3,
            dialogueId: 'novamart_checkout_prompt',
        },
        {
            id: 'novamart_aisle_household',
            kind: 'inspect',
            label: 'Browse Household & Stationery Shelves',
            tileX: 17,
            tileY: 8,
            widthTiles: 3,
            dialogueId: 'novamart_checkout_prompt',
        },
    ],
    transitions: [
        {
            id: 'novamart_to_city',
            label: 'Exit to Nova City',
            tileX: 10,
            tileY: 15,
            widthTiles: 2,
            heightTiles: 1,
            triggerMode: 'step',
            targetMapId: 'nova_city',
            targetSpawnId: 'from_novamart',
        },
    ],
};
