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

const W_MARBLE = wext(0);
const W_SLATE_TILE = wext(1);
const W_WALL_CORP = wext(4);
const W_COUNTER_L = wext(6);
const W_COUNTER_M = wext(7);
const W_COUNTER_R = wext(8);
const W_NOTICEBOARD = wext(18);
const W_VAULT_TOP = wext(20);
const W_VAULT_BOT = wext(21);
const W_DOOR_TOP = wext(22);
const W_DOOR_BOT = wext(23);

const T_WALL_CAP = ext(4);
const T_DIV_V = ext(7);
const T_MONITORS = ext(8);
const T_BOOK_TOP = ext(16);
const T_BOOK_BOT = ext(17);

const K_PLANT = ind(16);
const K_SOFA_L = ind(193);
const K_SOFA_M = ind(194);
const K_SOFA_R = ind(196);
const K_CHAIR = ind(55);
const K_DESK_L = ind(112);
const K_DESK_R = ind(114);
const K_GRUG = [ind(286), ind(287), ind(288)];

function createNovaBankTiledMap() {
    const g = createLayerGrids(W, H);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, W, H, x, y, gid);

    // 1. Marble floor with central slate runner & waiting carpet
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const runner = x >= 9 && x <= 12 && y >= 6 && y <= 14;
            put(g.ground, x, y, runner ? W_SLATE_TILE : W_MARBLE);
        }
    }
    for (let rx = 0; rx < 3; rx++) {
        put(g.terrain, 3 + rx, 10, K_GRUG[rx]);
    }

    // 2. Perimeter walls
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

    // Main double exit door (x=10..11, y=14..15)
    put(g.structures, 10, 14, W_DOOR_TOP);
    put(g.structures, 11, 14, W_DOOR_TOP);
    put(g.structures, 10, 15, W_DOOR_BOT);
    put(g.structures, 11, 15, W_DOOR_BOT);
    put(g.collision, 10, 15, 0);
    put(g.collision, 11, 15, 0);

    // Signage & Vault Door
    put(g.decorations, 8, 1, W_NOTICEBOARD);
    put(g.structures, 18, 1, W_VAULT_TOP);
    put(g.structures, 18, 2, W_VAULT_BOT);
    put(g.collision, 18, 2, 1);

    // Service Counter (x=6..10, y=5)
    put(g.structures, 6, 5, W_COUNTER_L);
    for (let cx = 7; cx <= 9; cx++) put(g.structures, cx, 5, W_COUNTER_M);
    put(g.structures, 10, 5, W_COUNTER_R);
    fillRectCells(g.collision, W, H, 6, 5, 5, 1, 1);
    put(g.decorations, 7, 5, T_MONITORS);
    put(g.decorations, 9, 5, T_MONITORS);

    // Banking Workstation Kiosk (x=14..15, y=5)
    put(g.structures, 14, 5, K_DESK_L);
    put(g.structures, 15, 5, K_DESK_R);
    fillRectCells(g.collision, W, H, 14, 5, 2, 1, 1);
    put(g.decorations, 14, 5, T_MONITORS);
    put(g.decorations, 14, 6, K_CHAIR);

    // ATM Kiosk along east wall (x=19, y=7..8)
    put(g.structures, 19, 7, T_BOOK_TOP);
    put(g.structures, 19, 8, T_BOOK_BOT);
    put(g.decorations, 19, 8, T_MONITORS);
    fillRectCells(g.collision, W, H, 19, 7, 1, 2, 1);

    // Waiting Area Sofa (x=3..5, y=9)
    put(g.structures, 3, 9, K_SOFA_L);
    put(g.structures, 4, 9, K_SOFA_M);
    put(g.structures, 5, 9, K_SOFA_R);
    fillRectCells(g.collision, W, H, 3, 9, 3, 1, 1);

    // Decorative indoor plants
    for (const [px, py] of [
        [2, 3],
        [20, 3],
        [2, 13],
        [19, 13],
    ]) {
        put(g.decorations, px, py, K_PLANT);
        put(g.collision, px, py, 1);
    }

    return buildTiledMap(g);
}

export const NOVABANK_MAP_DEF: WorldMapDefinition = {
    id: 'novabank',
    displayName: 'NovaBank — District 01 Branch',
    subtitle: 'Nova Credit Clearing, Current & Savings Reserves',
    width: W,
    height: H,
    tileSize: 16,
    ambience: 'office',
    tiledMap: createNovaBankTiledMap(),
    spawns: {
        from_city: { x: 10 * 16 + 16, y: 13 * 16 + 6, facing: 'up' },
        default: { x: 10 * 16 + 16, y: 13 * 16 + 6, facing: 'up' },
    },
    npcs: [
        {
            npcId: 'npc_bank_teller',
            tileX: 8,
            tileY: 3,
            facing: 'down',
        },
    ],
    interactables: [
        {
            id: 'novabank_service_counter',
            kind: 'inspect',
            label: 'Speak with NovaBank Counter Desk',
            tileX: 8,
            tileY: 5,
            dialogueId: 'npc_bank_teller_intro',
        },
        {
            id: 'novabank_atm_terminal',
            kind: 'computer',
            label: 'Use NovaBank ATM Terminal',
            tileX: 19,
            tileY: 8,
            dialogueId: 'novabank_atm_prompt',
        },
        {
            id: 'novabank_workstation',
            kind: 'workstation',
            label: 'Open NovaBank Client Kiosk',
            tileX: 14,
            tileY: 5,
            widthTiles: 2,
            dialogueId: 'novabank_kiosk_prompt',
        },
        {
            id: 'novabank_policy_board',
            kind: 'sign',
            label: 'Read NovaBank Noticeboard',
            tileX: 8,
            tileY: 1,
            dialogueId: 'novabank_noticeboard',
        },
    ],
    transitions: [
        {
            id: 'novabank_to_city',
            label: 'Exit to Nova City',
            tileX: 10,
            tileY: 15,
            widthTiles: 2,
            heightTiles: 1,
            triggerMode: 'step',
            targetMapId: 'nova_city',
            targetSpawnId: 'from_novabank',
        },
    ],
};
