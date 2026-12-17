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

const W = 30;
const H = 22;

const W_MARBLE = wext(0);
const W_SLATE_TILE = wext(1);
const W_WALL_CORP = wext(4);
const W_DESK_L = wext(6);
const W_DESK_M = wext(7);
const W_DESK_R = wext(8);
const W_ACME_L = wext(9);
const W_ACME_R = wext(10);
const W_NOTICEBOARD = wext(18);
const W_OLD_PHOTO = wext(19);
const W_RESTRICTED_TOP = wext(20);
const W_RESTRICTED_BOT = wext(21);
const W_DEPT_DOOR_TOP = wext(22);
const W_DEPT_DOOR_BOT = wext(23);
const W_PLAQUE_SEC = wext(24);
const W_PLAQUE_ENG = wext(25);

const T_WALL_CAP = ext(4);
const T_DIV_V = ext(7);
const T_PLANT_TOP = ext(25);
const T_PLANT_BOT = ext(26);

const K_PLANT_A = ind(16);
const K_PLANT_B = ind(17);
const K_SOFA_BL = ind(193);
const K_SOFA_BM = ind(194);
const K_SOFA_BR = ind(196);
const K_ARMCHAIR = ind(56);
const K_ROUND_TABLE = ind(7);
const K_ORUG = [ind(259), ind(260), ind(261)];

function createAcmeReceptionTiledMap() {
    const g = createLayerGrids(W, H);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, W, H, x, y, gid);

    // 1. Ground: Marble lobby with central slate runner
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            const isRunner = x >= 13 && x <= 16 && y >= 11 && y <= 20;
            put(g.ground, x, y, isRunner ? W_SLATE_TILE : W_MARBLE);
        }
    }
    for (let rx = 0; rx < 3; rx++) {
        put(g.terrain, 4 + rx, 16, K_ORUG[rx]);
    }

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

    // Lobby Signage, Noticeboard, Old Photo & Restricted Ops Door
    put(g.decorations, 14, 1, W_ACME_L);
    put(g.decorations, 15, 1, W_ACME_R);
    put(g.decorations, 8, 1, W_OLD_PHOTO);
    put(g.decorations, 20, 1, W_NOTICEBOARD);

    put(g.structures, 25, 1, W_RESTRICTED_TOP);
    put(g.structures, 25, 2, W_RESTRICTED_BOT);
    put(g.collision, 25, 2, 1);

    // Main Entrance (bottom x=14..15, y=20..21)
    put(g.structures, 14, 20, W_DEPT_DOOR_TOP);
    put(g.structures, 15, 20, W_DEPT_DOOR_TOP);
    put(g.structures, 14, 21, W_DEPT_DOOR_BOT);
    put(g.structures, 15, 21, W_DEPT_DOOR_BOT);
    put(g.collision, 14, 21, 0);
    put(g.collision, 15, 21, 0);

    // Security Wing Entrance (West wall x=0..1, y=9..10)
    put(g.decorations, 2, 8, W_PLAQUE_SEC);
    put(g.structures, 0, 9, W_DEPT_DOOR_TOP);
    put(g.structures, 0, 10, W_DEPT_DOOR_BOT);
    put(g.collision, 0, 9, 0);
    put(g.collision, 0, 10, 0);

    // Engineering Wing Entrance (East wall x=28..29, y=9..10)
    put(g.decorations, 27, 8, W_PLAQUE_ENG);
    put(g.structures, 29, 9, W_DEPT_DOOR_TOP);
    put(g.structures, 29, 10, W_DEPT_DOOR_BOT);
    put(g.collision, 29, 9, 0);
    put(g.collision, 29, 10, 0);

    // Reception Desk (x=12..17, y=9)
    put(g.decorations, 12, 9, W_DESK_L);
    put(g.decorations, 13, 9, W_DESK_M);
    put(g.decorations, 14, 9, W_DESK_M);
    put(g.decorations, 15, 9, W_DESK_M);
    put(g.decorations, 16, 9, W_DESK_M);
    put(g.decorations, 17, 9, W_DESK_R);
    fillRectCells(g.collision, W, H, 12, 9, 6, 1, 1);

    // Waiting Area (x=3..8, y=14..18)
    put(g.decorations, 4, 14, K_SOFA_BL);
    put(g.decorations, 5, 14, K_SOFA_BM);
    put(g.decorations, 6, 14, K_SOFA_BR);
    fillRectCells(g.collision, W, H, 4, 14, 3, 1, 1);
    put(g.decorations, 8, 15, K_ARMCHAIR);
    put(g.collision, 8, 15, 1);
    put(g.decorations, 5, 17, K_ROUND_TABLE);
    put(g.collision, 5, 17, 1);

    // Indoor Plants
    for (const [px, py] of [
        [2, 2],
        [27, 2],
        [11, 19],
        [18, 19],
    ]) {
        put(g.foreground, px, py, T_PLANT_TOP);
        put(g.decorations, px, py + 1, T_PLANT_BOT);
        put(g.collision, px, py + 1, 1);
    }
    put(g.decorations, 2, 18, K_PLANT_A);
    put(g.collision, 2, 18, 1);
    put(g.decorations, 27, 18, K_PLANT_B);
    put(g.collision, 27, 18, 1);

    return buildTiledMap(g);
}

export const ACME_RECEPTION_MAP_DEF: WorldMapDefinition = {
    id: 'acme_reception',
    displayName: 'Acme Labs — Reception',
    subtitle: 'Main Lobby • Level 1',
    width: W,
    height: H,
    tileSize: 16,
    ambience: 'office',
    tiledMap: createAcmeReceptionTiledMap(),
    spawns: {
        from_city: { x: 14 * 16 + 16, y: 19 * 16 + 4, facing: 'up' },
        from_engineering: { x: 27 * 16 + 8, y: 10 * 16 + 4, facing: 'left' },
        from_security: { x: 2 * 16 + 8, y: 10 * 16 + 4, facing: 'right' },
    },
    npcs: [
        {
            npcId: 'npc_evelyn',
            tileX: 14,
            tileY: 8,
            facing: 'down',
        },
        {
            npcId: 'npc_marcus',
            tileX: 23,
            tileY: 6,
            facing: 'down',
        },
    ],
    interactables: [
        {
            id: 'lobby_noticeboard',
            kind: 'observation',
            label: 'Read Noticeboard',
            tileX: 20,
            tileY: 1,
            dialogueId: 'lobby_noticeboard',
            observationId: 'obs_noticeboard',
        },
        {
            id: 'lobby_photo',
            kind: 'observation',
            label: 'Inspect Company Photo',
            tileX: 8,
            tileY: 1,
            dialogueId: 'lobby_company_photo',
            observationId: 'obs_old_photo',
        },
        {
            id: 'restricted_ops_door',
            kind: 'observation',
            label: 'Inspect Operations Door',
            tileX: 25,
            tileY: 2,
            dialogueId: 'lobby_restricted_door',
            observationId: 'obs_restricted_door',
        },
    ],
    transitions: [
        {
            id: 'acme_to_city',
            label: 'Exit to Nova City',
            tileX: 14,
            tileY: 21,
            widthTiles: 2,
            heightTiles: 1,
            triggerMode: 'step',
            targetMapId: 'nova_city',
            targetSpawnId: 'from_acme',
        },
        {
            id: 'acme_to_engineering',
            label: 'Enter Engineering Department',
            tileX: 29,
            tileY: 9,
            widthTiles: 1,
            heightTiles: 2,
            triggerMode: 'step',
            targetMapId: 'engineering_dept',
            targetSpawnId: 'from_reception',
            requiredObjectives: ['speak_to_evelyn'],
            requiredCareer: 'python_engineer',
            blockedDialogueId: 'lobby_need_evelyn',
            wrongCareerDialogueText:
                'That corridor leads to Software Engineering. As a Cybersecurity Engineer, your orientation is in the Security Department through the west doors.',
        },
        {
            id: 'acme_to_security',
            label: 'Enter Security Department',
            tileX: 0,
            tileY: 9,
            widthTiles: 1,
            heightTiles: 2,
            triggerMode: 'step',
            targetMapId: 'security_dept',
            targetSpawnId: 'from_reception',
            requiredObjectives: ['speak_to_evelyn'],
            requiredCareer: 'cybersecurity_engineer',
            blockedDialogueId: 'lobby_need_evelyn',
            wrongCareerDialogueText:
                'That corridor leads to the Security Department. As a Python Engineer, Adrian Cole is expecting you in Software Engineering through the east doors.',
        },
    ],
};
