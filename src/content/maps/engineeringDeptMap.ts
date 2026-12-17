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

const W = 36;
const H = 24;

const W_CARPET = wext(2);
const W_WALL_CORP = wext(4);
const W_WHITEBOARD_L = wext(11);
const W_WHITEBOARD_R = wext(12);
const W_SERVER_TOP = wext(15);
const W_SERVER_BOT = wext(16);
const W_DOOR_TOP = wext(22);
const W_DOOR_BOT = wext(23);
const W_WATER_COOLER = wext(28);
const W_PRINTER = wext(29);
const W_WORKSTATION_MAT = wext(30);

const T_FLOOR_KITCHEN = ext(2);
const T_WALL_CAP = ext(4);
const T_DIV_V = ext(7);
const T_MONITORS = ext(8);
const T_LAPTOP = ext(9);
const T_DESK_MUG = ext(10);
const T_BOOKSHELF_TOP = ext(16);
const T_BOOKSHELF_BOT = ext(17);
const T_FRIDGE_TOP = ext(18);
const T_FRIDGE_BOT = ext(19);
const T_COFFEE_MAKER = ext(20);
const T_PLANT_TOP = ext(25);
const T_PLANT_BOT = ext(26);

const K_DESK_L = ind(112);
const K_DESK_M = ind(113);
const K_DESK_R = ind(114);
const K_CONF_L = ind(0);
const K_CONF_M = ind(1);
const K_CONF_R = ind(2);
const K_CHAIR_UP = ind(55);
const K_CHAIR_DOWN = ind(56);
const K_SOFA_BL = ind(193);
const K_SOFA_BM = ind(194);
const K_SOFA_BR = ind(196);
const K_COUNTER_L = ind(324);
const K_COUNTER_DRAWER = ind(325);
const K_PLANT_A = ind(16);

function stampDeskPod(
    g: ReturnType<typeof createLayerGrids>,
    x: number,
    y: number,
    withLaptop = false,
) {
    setCell(g.decorations, W, H, x, y, K_DESK_L);
    setCell(g.decorations, W, H, x + 1, y, K_DESK_M);
    setCell(g.decorations, W, H, x + 2, y, K_DESK_R);
    fillRectCells(g.collision, W, H, x, y, 3, 1, 1);
    setCell(g.foreground, W, H, x, y, T_MONITORS);
    setCell(g.foreground, W, H, x + 1, y, withLaptop ? T_LAPTOP : T_MONITORS);
    setCell(g.foreground, W, H, x + 2, y, T_DESK_MUG);
}

function createEngineeringDeptTiledMap() {
    const g = createLayerGrids(W, H);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, W, H, x, y, gid);

    // 1. Ground: Engineering carpet + break area slate floor
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const isBreak = x >= 2 && x <= 8 && y >= 18 && y <= 22;
            put(g.ground, x, y, isBreak ? T_FLOOR_KITCHEN : W_CARPET);
        }
    }

    // Player's Assigned Workstation Highlight Mat
    put(g.terrain, 10, 17, W_WORKSTATION_MAT);

    // 2. Perimeter Walls
    for (let x = 0; x < W; x++) {
        put(g.structures, x, 0, T_WALL_CAP);
        put(g.structures, x, 1, W_WALL_CORP);
        put(g.collision, x, 0, 1);
        put(g.collision, x, 1, 1);
        put(g.structures, x, H - 1, T_WALL_CAP);
        put(g.collision, x, H - 1, 1);
    }
    for (let y = 1; y < H - 1; y++) {
        put(g.structures, 0, y, T_DIV_V);
        put(g.structures, W - 1, y, T_DIV_V);
        put(g.collision, 0, y, 1);
        put(g.collision, W - 1, y, 1);
    }

    // Return corridor door on West Wall (x=0, y=10..11)
    put(g.structures, 0, 10, W_DOOR_TOP);
    put(g.structures, 0, 11, W_DOOR_BOT);
    put(g.collision, 0, 10, 0);
    put(g.collision, 0, 11, 0);

    // 3. Bookshelves & Whiteboard (Top Wall)
    for (const bx of [4, 5, 6, 7]) {
        put(g.decorations, bx, 1, T_BOOKSHELF_TOP);
        put(g.decorations, bx, 2, T_BOOKSHELF_BOT);
        put(g.collision, bx, 2, 1);
    }
    put(g.decorations, 14, 1, W_WHITEBOARD_L);
    put(g.decorations, 15, 1, W_WHITEBOARD_R);

    // 4. Equipment Storage & Printer (Northeast x=30..34, y=2..6)
    for (const sx of [31, 33]) {
        put(g.foreground, sx, 2, W_SERVER_TOP);
        put(g.decorations, sx, 3, W_SERVER_BOT);
        put(g.collision, sx, 2, 1);
        put(g.collision, sx, 3, 1);
    }
    put(g.decorations, 29, 3, W_PRINTER);
    put(g.collision, 29, 3, 1);

    // 5. Senior Engineer Desk (Adrian Cole at x=24..26, y=5)
    stampDeskPod(g, 24, 5, false);
    put(g.decorations, 25, 4, K_CHAIR_DOWN);
    put(g.collision, 25, 4, 1);

    // 6. Developer Workstations
    // Pod A (Upper Left x=9..11, y=7)
    stampDeskPod(g, 9, 7, false);
    put(g.decorations, 10, 8, K_CHAIR_UP);
    put(g.collision, 10, 8, 1);

    // Pod B: Player's Assigned Workstation (x=9..11, y=16 — open stand spot at (10, 17)!)
    stampDeskPod(g, 9, 16, true);
    put(g.decorations, 9, 17, K_CHAIR_UP);
    put(g.collision, 9, 17, 1);

    // Pod C: Maya Chen's Desk (x=17..19, y=12)
    stampDeskPod(g, 17, 12, true);
    put(g.decorations, 19, 13, K_CHAIR_UP);
    put(g.collision, 19, 13, 1);

    // 7. Meeting Area (Southeast x=24..30, y=15..19)
    put(g.decorations, 25, 16, K_CONF_L);
    put(g.decorations, 26, 16, K_CONF_M);
    put(g.decorations, 27, 16, K_CONF_M);
    put(g.decorations, 28, 16, K_CONF_R);
    fillRectCells(g.collision, W, H, 25, 16, 4, 1, 1);
    for (const cx of [25, 27]) {
        put(g.decorations, cx, 15, K_CHAIR_DOWN);
        put(g.collision, cx, 15, 1);
        put(g.decorations, cx, 17, K_CHAIR_UP);
        put(g.collision, cx, 17, 1);
    }
    put(g.decorations, 26, 13, W_WHITEBOARD_L);
    put(g.decorations, 27, 13, W_WHITEBOARD_R);
    fillRectCells(g.collision, W, H, 26, 13, 2, 1, 1);

    // 8. Break Area (Southwest x=2..8, y=18..22)
    put(g.decorations, 3, 19, K_COUNTER_L);
    put(g.decorations, 4, 19, K_COUNTER_DRAWER);
    put(g.foreground, 4, 19, T_COFFEE_MAKER);
    fillRectCells(g.collision, W, H, 3, 19, 2, 1, 1);
    put(g.foreground, 5, 18, T_FRIDGE_TOP);
    put(g.decorations, 5, 19, T_FRIDGE_BOT);
    put(g.collision, 5, 18, 1);
    put(g.collision, 5, 19, 1);
    put(g.decorations, 6, 19, W_WATER_COOLER);
    put(g.collision, 6, 19, 1);

    put(g.decorations, 3, 21, K_SOFA_BL);
    put(g.decorations, 4, 21, K_SOFA_BM);
    put(g.decorations, 5, 21, K_SOFA_BR);
    fillRectCells(g.collision, W, H, 3, 21, 3, 1, 1);

    // Plants
    for (const [px, py] of [
        [2, 2],
        [33, 20],
    ]) {
        put(g.foreground, px, py, T_PLANT_TOP);
        put(g.decorations, px, py + 1, T_PLANT_BOT);
        put(g.collision, px, py + 1, 1);
    }
    put(g.decorations, 2, 14, K_PLANT_A);
    put(g.collision, 2, 14, 1);

    return buildTiledMap(g);
}

export const ENGINEERING_DEPT_MAP_DEF: WorldMapDefinition = {
    id: 'engineering_dept',
    displayName: 'Acme Labs — Engineering Dept.',
    subtitle: 'Software Engineering • Level 1 East',
    width: W,
    height: H,
    tileSize: 16,
    ambience: 'office',
    tiledMap: createEngineeringDeptTiledMap(),
    spawns: {
        from_reception: { x: 2 * 16 + 8, y: 11 * 16, facing: 'right' },
    },
    npcs: [
        {
            npcId: 'npc_adrian',
            tileX: 25,
            tileY: 6,
            facing: 'down',
        },
        {
            npcId: 'npc_maya',
            tileX: 18,
            tileY: 13,
            facing: 'down',
        },
    ],
    interactables: [
        {
            id: 'workstation_python',
            kind: 'workstation',
            label: 'Inspect Your Workstation',
            tileX: 10,
            tileY: 16,
            careerOnly: 'python_engineer',
        },
        {
            id: 'eng_whiteboard',
            kind: 'inspect',
            label: 'Inspect Whiteboard',
            tileX: 14,
            tileY: 1,
            widthTiles: 2,
            dialogueId: 'eng_whiteboard',
        },
        {
            id: 'eng_printer',
            kind: 'observation',
            label: 'Inspect Printer Tray',
            tileX: 29,
            tileY: 3,
            dialogueId: 'eng_printer_memo',
            observationId: 'obs_eng_printout',
        },
    ],
    transitions: [
        {
            id: 'eng_to_reception',
            label: 'Return to Reception',
            tileX: 0,
            tileY: 10,
            widthTiles: 1,
            heightTiles: 2,
            triggerMode: 'step',
            targetMapId: 'acme_reception',
            targetSpawnId: 'from_engineering',
        },
    ],
};
