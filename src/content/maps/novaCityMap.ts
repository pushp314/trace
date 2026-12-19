import type { WorldMapDefinition } from '@/types/game';
import {
    buildTiledMap,
    city,
    createLayerGrids,
    fillRectCells,
    ind,
    setCell,
    wext,
} from '@/content/maps/mapBuilder';

const W = 64;
const H = 40;

const C_GRASS = city(0, 24);
const C_DIRT_PATH = city(6, 24);
const C_SIDEWALK_A = city(6, 19);
const C_SIDEWALK_B = city(7, 19);
const C_ASPHALT = city(11, 19);
const C_LANE_DASH = city(10, 19);
const C_CROSSWALK = city(9, 22);

const C_BRICK_ROOF = city(1, 0);
const C_BRICK_WALL = city(1, 4);
const C_BRICK_WIN = city(25, 16);
const C_APT_DOOR = city(20, 27);
const C_CAFE_DOOR = city(23, 27);

const C_SAND_ROOF = city(9, 0);
const C_SAND_WALL = city(9, 4);
const C_AWNING_TOP = city(24, 9);
const C_AWNING_BOT = city(24, 10);

const C_GLASS_ROOF = city(13, 0);
const C_GLASS_WALL = city(13, 5);
const C_GLASS_LOWER = city(13, 7);
const C_GLASS_DOOR_TL = city(22, 22);
const C_GLASS_DOOR_TR = city(23, 22);
const C_GLASS_DOOR_BL = city(22, 23);
const C_GLASS_DOOR_BR = city(23, 23);

const C_TREE_G_TOP = city(31, 10);
const C_TREE_G_BOT = city(31, 11);
const C_TREE_A_TOP = city(32, 10);
const C_TREE_A_BOT = city(32, 11);
const C_BUSH = city(31, 12);

const C_LAMP_TOP = city(1, 16);
const C_LAMP_MID = city(1, 17);
const C_LAMP_BOT = city(1, 18);
const C_BENCH = city(17, 15);

const W_SIGNPOST = wext(26);
const W_CAFE_SIGN = wext(27);
const W_ACME_L = wext(9);
const W_ACME_R = wext(10);

function stampCar(
    g: ReturnType<typeof createLayerGrids>,
    x: number,
    y: number,
    startCol: number,
    startRow: number,
) {
    for (let ry = 0; ry < 2; ry++) {
        for (let rx = 0; rx < 3; rx++) {
            setCell(g.decorations, W, H, x + rx, y + ry, city(startCol + rx, startRow + ry));
            setCell(g.collision, W, H, x + rx, y + ry, 1);
        }
    }
}

function createNovaCityTiledMap() {
    const g = createLayerGrids(W, H);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, W, H, x, y, gid);

    // 1. Base ground: sidewalks north of avenue, grass in park, sidewalks in transit plaza
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            if (y >= 22 && x <= 30) {
                put(g.ground, x, y, C_GRASS);
            } else {
                put(g.ground, x, y, (x + y) % 2 === 0 ? C_SIDEWALK_A : C_SIDEWALK_B);
            }
        }
    }

    // Park dirt walking paths
    fillRectCells(g.terrain, W, H, 14, 22, 3, 15, C_DIRT_PATH);
    fillRectCells(g.terrain, W, H, 5, 29, 23, 2, C_DIRT_PATH);

    // East-West Avenue (y = 15..19) & North-South Side Street (x = 31..34)
    fillRectCells(g.ground, W, H, 0, 15, W, 5, C_ASPHALT);
    fillRectCells(g.ground, W, H, 31, 0, 4, H, C_ASPHALT);
    for (let x = 1; x < W; x += 2) {
        if (x < 30 || x > 35) put(g.terrain, x, 17, C_LANE_DASH);
    }
    // Pedestrian Crosswalks
    for (const cx of [8, 9, 22, 23, 47, 48]) {
        for (let cy = 15; cy <= 19; cy++) {
            put(g.terrain, cx, cy, C_CROSSWALK);
        }
    }

    // Map outer border collision
    for (let x = 0; x < W; x++) {
        put(g.collision, x, 0, 1);
        put(g.collision, x, H - 1, 1);
    }
    for (let y = 0; y < H; y++) {
        put(g.collision, 0, y, 1);
        put(g.collision, W - 1, y, 1);
    }

    // 2. Player Apartment Building (x: 3..14, y: 2..11)
    fillRectCells(g.structures, W, H, 3, 2, 12, 2, C_BRICK_ROOF);
    fillRectCells(g.structures, W, H, 3, 4, 12, 8, C_BRICK_WALL);
    fillRectCells(g.collision, W, H, 3, 2, 12, 10, 1);
    for (const wx of [5, 11]) {
        put(g.decorations, wx, 5, C_BRICK_WIN);
        put(g.decorations, wx, 8, C_BRICK_WIN);
    }
    put(g.structures, 8, 11, C_APT_DOOR);
    put(g.collision, 8, 11, 0); // Walkable vestibule trigger

    // 3. Byte & Bean Café (x: 18..28, y: 3..11)
    fillRectCells(g.structures, W, H, 18, 3, 11, 2, C_SAND_ROOF);
    fillRectCells(g.structures, W, H, 18, 5, 11, 7, C_SAND_WALL);
    fillRectCells(g.collision, W, H, 18, 3, 11, 9, 1);
    for (const ax of [19, 20, 21, 25, 26, 27]) {
        put(g.decorations, ax, 9, C_AWNING_TOP);
        put(g.decorations, ax, 10, C_AWNING_BOT);
    }
    put(g.decorations, 22, 9, W_CAFE_SIGN);
    put(g.structures, 23, 11, C_CAFE_DOOR);
    // Outdoor café tables
    put(g.decorations, 19, 12, ind(7));
    put(g.collision, 19, 12, 1);
    put(g.decorations, 26, 12, ind(7));
    put(g.collision, 26, 12, 1);

    // 4. Acme Labs Corporate Building (x: 38..59, y: 1..11)
    fillRectCells(g.structures, W, H, 38, 1, 22, 2, C_GLASS_ROOF);
    fillRectCells(g.structures, W, H, 38, 3, 22, 5, C_GLASS_WALL);
    fillRectCells(g.structures, W, H, 38, 8, 22, 4, C_GLASS_LOWER);
    fillRectCells(g.collision, W, H, 38, 1, 22, 11, 1);
    put(g.decorations, 47, 8, W_ACME_L);
    put(g.decorations, 48, 8, W_ACME_R);
    put(g.structures, 47, 10, C_GLASS_DOOR_TL);
    put(g.structures, 48, 10, C_GLASS_DOOR_TR);
    put(g.structures, 47, 11, C_GLASS_DOOR_BL);
    put(g.structures, 48, 11, C_GLASS_DOOR_BR);
    put(g.collision, 47, 11, 0);
    put(g.collision, 48, 11, 0);

    // 5. Park Fountain Plaza (x: 14..16, y: 28..30)
    for (let py = 0; py < 3; py++) {
        for (let px = 0; px < 3; px++) {
            put(g.structures, 14 + px, 28 + py, city(25 + px, 1 + py));
            put(g.collision, 14 + px, 28 + py, 1);
        }
    }

    // 6. NovaMart Grocery Storefront (x: 19..27, y: 21..25)
    fillRectCells(g.structures, W, H, 19, 21, 9, 1, C_SAND_ROOF);
    fillRectCells(g.structures, W, H, 19, 22, 9, 4, C_SAND_WALL);
    fillRectCells(g.collision, W, H, 19, 21, 9, 5, 1);
    for (const ax of [20, 21, 25, 26]) {
        put(g.decorations, ax, 24, C_AWNING_TOP);
        put(g.decorations, ax, 25, C_AWNING_BOT);
    }
    put(g.structures, 23, 25, C_CAFE_DOOR);
    put(g.collision, 23, 25, 0);

    // 6B. NovaBank Branch Building (x: 38..47, y: 21..25)
    fillRectCells(g.structures, W, H, 38, 21, 10, 1, C_GLASS_ROOF);
    fillRectCells(g.structures, W, H, 38, 22, 10, 2, C_GLASS_WALL);
    fillRectCells(g.structures, W, H, 38, 24, 10, 2, C_GLASS_LOWER);
    fillRectCells(g.collision, W, H, 38, 21, 10, 5, 1);
    put(g.structures, 42, 24, C_GLASS_DOOR_TL);
    put(g.structures, 43, 24, C_GLASS_DOOR_TR);
    put(g.structures, 42, 25, C_GLASS_DOOR_BL);
    put(g.structures, 43, 25, C_GLASS_DOOR_BR);
    put(g.collision, 42, 25, 0);
    put(g.collision, 43, 25, 0);

    // 6C. Transit Bus Shelter shifted east (x: 50..54, y: 20..22)
    fillRectCells(g.structures, W, H, 50, 20, 5, 1, C_SAND_ROOF);
    fillRectCells(g.structures, W, H, 50, 21, 5, 2, C_GLASS_LOWER);
    fillRectCells(g.collision, W, H, 50, 20, 5, 3, 1);

    // Secondary south residences & Mercer Loft (x: 50..59, y: 24..31)
    fillRectCells(g.structures, W, H, 50, 24, 10, 2, C_BRICK_ROOF);
    fillRectCells(g.structures, W, H, 50, 26, 10, 6, C_BRICK_WALL);
    fillRectCells(g.collision, W, H, 50, 24, 10, 8, 1);
    for (const wx of [51, 54, 58]) put(g.decorations, wx, 28, C_BRICK_WIN);
    put(g.structures, 52, 31, C_APT_DOOR);
    put(g.collision, 52, 31, 0);
    put(g.structures, 56, 31, C_APT_DOOR);
    put(g.collision, 56, 31, 0);

    // Maple Row Townhouses & Hale Electronics Strip (x: 38..48, y: 28..31)
    fillRectCells(g.structures, W, H, 38, 28, 11, 1, C_SAND_ROOF);
    fillRectCells(g.structures, W, H, 38, 29, 11, 3, C_SAND_WALL);
    fillRectCells(g.collision, W, H, 38, 28, 11, 4, 1);
    put(g.decorations, 43, 29, C_AWNING_TOP);
    put(g.decorations, 44, 29, C_AWNING_TOP);
    put(g.decorations, 45, 29, C_AWNING_TOP);
    put(g.structures, 40, 31, C_APT_DOOR); // Brooks Maple #4
    put(g.collision, 40, 31, 0);
    put(g.structures, 44, 31, C_CAFE_DOOR); // Hale Electronics Shop
    put(g.collision, 44, 31, 0);
    put(g.structures, 47, 31, C_APT_DOOR); // Bennett Maple #8
    put(g.collision, 47, 31, 0);

    // 7. Trees, Shrubs, Streetlights, Benches & Signs
    const treeCoords: Array<[number, number, boolean]> = [
        [2, 10, false],
        [15, 10, true],
        [36, 10, false],
        [60, 10, true],
        [4, 24, false],
        [8, 25, true],
        [20, 34, false],
        [28, 33, true],
        [5, 34, false],
        [24, 34, true],
        [36, 34, false],
        [48, 35, true],
    ];
    for (const [tx, ty, amber] of treeCoords) {
        put(g.foreground, tx, ty, amber ? C_TREE_A_TOP : C_TREE_G_TOP);
        put(g.decorations, tx, ty + 1, amber ? C_TREE_A_BOT : C_TREE_G_BOT);
        put(g.collision, tx, ty + 1, 1);
    }

    for (const [bx, by] of [
        [10, 12],
        [13, 12],
        [43, 12],
        [44, 12],
        [51, 12],
        [52, 12],
        [49, 32],
        [59, 32],
    ]) {
        put(g.decorations, bx, by, C_BUSH);
        put(g.collision, bx, by, 1);
    }

    for (const [lx, ly] of [
        [6, 10],
        [29, 10],
        [36, 10],
        [57, 10],
        [29, 20],
        [36, 20],
    ]) {
        put(g.foreground, lx, ly, C_LAMP_TOP);
        put(g.foreground, lx, ly + 1, C_LAMP_MID);
        put(g.decorations, lx, ly + 2, C_LAMP_BOT);
        put(g.collision, lx, ly + 2, 1);
    }

    for (const [bnx, bny] of [
        [4, 12],
        [11, 31],
        [19, 31],
        [37, 26],
    ]) {
        put(g.decorations, bnx, bny, C_BENCH);
        put(g.collision, bnx, bny, 1);
    }

    // Directional Signs
    for (const [sx, sy] of [
        [16, 12],
        [45, 12],
        [15, 24],
        [37, 31],
    ]) {
        put(g.decorations, sx, sy, W_SIGNPOST);
        put(g.collision, sx, sy, 1);
    }

    // 8. Parked Vehicles on Avenue
    stampCar(g, 11, 15, 31, 20); // Grey car near apartment
    stampCar(g, 39, 15, 31, 16); // Green car near Acme Labs
    stampCar(g, 53, 15, 31, 24); // Orange car eastbound

    return buildTiledMap(g);
}

export const NOVA_CITY_MAP_DEF: WorldMapDefinition = {
    id: 'nova_city',
    displayName: 'Nova City — District 01',
    subtitle: 'Avenue & Acme Plaza • 2032',
    width: W,
    height: H,
    tileSize: 16,
    ambience: 'city',
    tiledMap: createNovaCityTiledMap(),
    spawns: {
        from_apartment: { x: 8 * 16 + 8, y: 12 * 16 + 10, facing: 'down' },
        from_acme: { x: 47 * 16 + 16, y: 12 * 16 + 12, facing: 'down' },
        from_residence_brooks: { x: 40 * 16 + 8, y: 32 * 16 + 10, facing: 'down' },
        from_residence_hale_shop: { x: 44 * 16 + 8, y: 32 * 16 + 10, facing: 'down' },
        from_residence_bennett: { x: 47 * 16 + 8, y: 32 * 16 + 10, facing: 'down' },
        from_residence_chen: { x: 52 * 16 + 8, y: 32 * 16 + 10, facing: 'down' },
        from_residence_mercer: { x: 56 * 16 + 8, y: 32 * 16 + 10, facing: 'down' },
        from_novabank: { x: 42 * 16 + 16, y: 26 * 16 + 10, facing: 'down' },
        from_novamart: { x: 23 * 16 + 8, y: 26 * 16 + 10, facing: 'down' },
    },
    npcs: [
        {
            npcId: 'npc_citizen_iris',
            tileX: 39,
            tileY: 13,
            facing: 'right',
            waypoints: [
                { tileX: 39, tileY: 13, pauseMs: 1200 },
                { tileX: 55, tileY: 13, pauseMs: 1200 },
            ],
        },
        {
            npcId: 'npc_citizen_omar',
            tileX: 24,
            tileY: 12,
            facing: 'up',
        },
        {
            npcId: 'npc_citizen_nora',
            tileX: 42,
            tileY: 26,
            facing: 'up',
        },
        {
            npcId: 'npc_citizen_samir',
            tileX: 12,
            tileY: 31,
            facing: 'right',
        },
    ],
    interactables: [
        {
            id: 'cafe_door',
            kind: 'inspect',
            label: 'Byte & Bean Café',
            tileX: 23,
            tileY: 11,
            dialogueId: 'cafe_closed_door',
        },
        {
            id: 'sign_west',
            kind: 'sign',
            label: 'Read Street Sign',
            tileX: 16,
            tileY: 12,
            dialogueId: 'sign_avenue_west',
        },
        {
            id: 'sign_acme',
            kind: 'sign',
            label: 'Read Corporate Directory',
            tileX: 45,
            tileY: 12,
            dialogueId: 'sign_acme_plaza',
        },
        {
            id: 'sign_park',
            kind: 'sign',
            label: 'Read Park Plaque',
            tileX: 15,
            tileY: 24,
            dialogueId: 'sign_park',
        },
        {
            id: 'sign_residential',
            kind: 'sign',
            label: 'Read Maple Row & Shops Directory',
            tileX: 37,
            tileY: 31,
            dialogueId: 'sign_residential_quarter',
        },
    ],
    transitions: [
        {
            id: 'city_to_apartment',
            label: 'Enter Apartment 4B',
            tileX: 8,
            tileY: 11,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'step',
            targetMapId: 'apartment',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_acme',
            label: 'Enter Acme Labs',
            tileX: 47,
            tileY: 11,
            widthTiles: 2,
            heightTiles: 1,
            triggerMode: 'step',
            targetMapId: 'acme_reception',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_residence_brooks',
            label: 'Visit Brooks Family Home (#4)',
            tileX: 40,
            tileY: 31,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'residence_brooks',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_hale_shop',
            label: 'Enter Hale Electronics',
            tileX: 44,
            tileY: 31,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'residence_hale_shop',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_residence_bennett',
            label: 'Visit Bennett Townhouse (#8)',
            tileX: 47,
            tileY: 31,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'residence_bennett',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_residence_chen',
            label: 'Visit Chen Residence (Apt 2A)',
            tileX: 52,
            tileY: 31,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'residence_chen',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_residence_mercer',
            label: 'Visit Mercer Alley Loft',
            tileX: 56,
            tileY: 31,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'residence_mercer',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_novabank',
            label: 'Enter NovaBank Branch',
            tileX: 42,
            tileY: 25,
            widthTiles: 2,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'novabank',
            targetSpawnId: 'from_city',
        },
        {
            id: 'city_to_novamart',
            label: 'Enter NovaMart Grocery',
            tileX: 23,
            tileY: 25,
            widthTiles: 1,
            heightTiles: 1,
            triggerMode: 'interact',
            targetMapId: 'novamart',
            targetSpawnId: 'from_city',
        },
    ],
};
