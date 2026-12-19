import type { MapId, NpcPlacement, WorldInteractable, WorldMapDefinition } from '@/types/game';
import {
    buildTiledMap,
    createLayerGrids,
    ext,
    fillRectCells,
    ind,
    setCell,
    wext,
} from '@/content/maps/mapBuilder';

const RW = 18;
const RH = 14;

const T_WOOD_A = ext(0);
const T_WOOD_B = ext(1);
const T_TILE_FLOOR = ext(2);
const T_DOORMAT = ext(3);
const T_WALL_TOP = ext(4);
const T_WALL_FACE = ext(5);
const T_MONITORS = ext(8);
const T_LAPTOP = ext(9);
const T_MUG = ext(10);
const T_NIGHTSTAND = ext(12);
const T_WARM_GLOW = ext(13);
const T_WIN_TOP = ext(14);
const T_WIN_SILL = ext(15);
const T_BOOK_TOP = ext(16);
const T_BOOK_BOT = ext(17);
const T_FRIDGE_TOP = ext(18);
const T_FRIDGE_BOT = ext(19);
const T_COFFEE = ext(20);
const T_DOOR_TOP = ext(21);
const T_DOOR_BOT = ext(22);

const W_DESK_MAT = wext(29);
const W_EVIDENCE_L = wext(19);
const W_EVIDENCE_R = wext(20);
const W_COUNTER_L = wext(6);
const W_COUNTER_M = wext(7);
const W_COUNTER_R = wext(8);

const K_DESK_L = ind(112);
const K_DESK_M = ind(113);
const K_DESK_R = ind(114);
const K_CHAIR_UP = ind(55);
const K_TABLE = ind(7);
const K_BED_TL = ind(174);
const K_BED_TR = ind(175);
const K_BED_BL = ind(201);
const K_BED_BR = ind(202);
const K_SOFA_L = ind(193);
const K_SOFA_M = ind(194);
const K_SOFA_R = ind(196);
const K_PLANT = ind(16);
const K_GRUG = [ind(286), ind(287), ind(288)];
const K_ORUG = [ind(259), ind(260), ind(261)];

interface ResidenceLayoutOptions {
    id: MapId;
    displayName: string;
    subtitle: string;
    spawnBackId: string;
    floorTheme: 'wood' | 'shop_tile' | 'slate_loft';
    rugKind: 'green' | 'orange';
    includeEvidenceBoard?: boolean;
    includeShopCounter?: boolean;
    includeExtraStudyDesk?: boolean;
    npcs: NpcPlacement[];
    interactables: WorldInteractable[];
}

function createParameterizedResidenceMap(opts: ResidenceLayoutOptions): WorldMapDefinition {
    const g = createLayerGrids(RW, RH);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, RW, RH, x, y, gid);

    // 1. Floor pattern
    for (let y = 0; y < RH; y++) {
        for (let x = 0; x < RW; x++) {
            const tile =
                opts.floorTheme === 'shop_tile'
                    ? y >= 7
                        ? T_TILE_FLOOR
                        : T_WOOD_A
                    : opts.floorTheme === 'slate_loft'
                      ? T_TILE_FLOOR
                      : (x + y) % 2 === 0
                        ? T_WOOD_A
                        : T_WOOD_B;
            put(g.ground, x, y, tile);
        }
    }

    const rug = opts.rugKind === 'green' ? K_GRUG : K_ORUG;
    for (let ry = 0; ry < 2; ry++) {
        for (let rx = 0; rx < 3; rx++) {
            put(g.ground, 8 + rx, 7 + ry, rug[rx]);
        }
    }
    put(g.ground, 9, 12, T_DOORMAT);

    // 2. Perimeter walls + windows + exit door
    for (let x = 0; x < RW; x++) {
        put(g.structures, x, 0, T_WALL_TOP);
        put(g.structures, x, 1, T_WALL_FACE);
        put(g.collision, x, 0, 1);
        put(g.collision, x, 1, 1);
        put(g.collision, x, RH - 1, 1);
    }
    for (let y = 0; y < RH; y++) {
        put(g.structures, 0, y, T_WALL_TOP);
        put(g.structures, RW - 1, y, T_WALL_TOP);
        put(g.collision, 0, y, 1);
        put(g.collision, RW - 1, y, 1);
    }

    // Windows
    for (const wx of [4, 13]) {
        put(g.structures, wx, 0, T_WIN_TOP);
        put(g.structures, wx, 1, T_WIN_SILL);
        put(g.terrain, wx, 2, T_WARM_GLOW);
    }

    // Exit door (x=9, y=12..13)
    put(g.structures, 9, 12, T_DOOR_TOP);
    put(g.structures, 9, 13, T_DOOR_BOT);
    put(g.collision, 9, 13, 0);

    // 3. Bed + nightstand (top-left living zone)
    put(g.structures, 2, 3, K_BED_TL);
    put(g.structures, 3, 3, K_BED_TR);
    put(g.structures, 2, 4, K_BED_BL);
    put(g.structures, 3, 4, K_BED_BR);
    fillRectCells(g.collision, RW, RH, 2, 3, 2, 2, 1);
    put(g.structures, 4, 3, T_NIGHTSTAND);
    put(g.collision, 4, 3, 1);

    // Bookshelf
    put(g.structures, 6, 1, T_BOOK_TOP);
    put(g.structures, 6, 2, T_BOOK_BOT);
    put(g.collision, 6, 2, 1);

    // Sofa & small kitchen/fridge corner (right side)
    put(g.structures, 8, 4, K_SOFA_L);
    put(g.structures, 9, 4, K_SOFA_M);
    put(g.structures, 10, 4, K_SOFA_R);
    fillRectCells(g.collision, RW, RH, 8, 4, 3, 1, 1);

    put(g.structures, 15, 2, T_FRIDGE_TOP);
    put(g.structures, 15, 3, T_FRIDGE_BOT);
    put(g.collision, 15, 3, 1);
    put(g.decorations, 14, 3, T_COFFEE);
    put(g.collision, 14, 3, 1);

    // 4. Distinct configuration variants
    if (opts.includeShopCounter) {
        // Hale Electronics shop counter in lower-center showroom
        put(g.structures, 6, 9, W_COUNTER_L);
        put(g.structures, 7, 9, W_COUNTER_M);
        put(g.structures, 8, 9, W_COUNTER_R);
        fillRectCells(g.collision, RW, RH, 6, 9, 3, 1, 1);
        put(g.decorations, 7, 9, T_MONITORS);
        put(g.decorations, 13, 8, K_DESK_M);
        put(g.decorations, 13, 8, T_LAPTOP);
        put(g.collision, 13, 8, 1);
    } else if (opts.includeEvidenceBoard) {
        // Mercer Investigative Loft wall board & workspace desk
        put(g.structures, 10, 1, W_EVIDENCE_L);
        put(g.structures, 11, 1, W_EVIDENCE_R);
        put(g.terrain, 11, 4, W_DESK_MAT);
        put(g.structures, 11, 4, K_DESK_L);
        put(g.structures, 12, 4, K_DESK_M);
        put(g.structures, 13, 4, K_DESK_R);
        put(g.decorations, 12, 4, T_LAPTOP);
        put(g.decorations, 13, 4, T_MUG);
        fillRectCells(g.collision, RW, RH, 11, 4, 3, 1, 1);
        put(g.decorations, 12, 5, K_CHAIR_UP);
    } else if (opts.includeExtraStudyDesk) {
        // Shared family table + student/engineering desk
        put(g.structures, 12, 5, K_DESK_L);
        put(g.structures, 13, 5, K_DESK_M);
        put(g.decorations, 12, 5, T_LAPTOP);
        put(g.decorations, 13, 5, T_MUG);
        fillRectCells(g.collision, RW, RH, 12, 5, 2, 1, 1);
        put(g.decorations, 4, 9, K_TABLE);
        put(g.collision, 4, 9, 1);
    }

    put(g.decorations, 2, 11, K_PLANT);
    put(g.collision, 2, 11, 1);
    put(g.decorations, 15, 11, K_PLANT);
    put(g.collision, 15, 11, 1);

    return {
        id: opts.id,
        displayName: opts.displayName,
        subtitle: opts.subtitle,
        width: RW,
        height: RH,
        tileSize: 16,
        ambience: opts.includeShopCounter ? 'city' : 'apartment',
        tiledMap: buildTiledMap(g),
        spawns: {
            from_city: { x: 9 * 16 + 8, y: 11 * 16 + 4, facing: 'up' },
            default: { x: 9 * 16 + 8, y: 11 * 16 + 4, facing: 'up' },
        },
        npcs: opts.npcs,
        interactables: opts.interactables,
        transitions: [
            {
                id: `${opts.id}_to_city`,
                label: 'Return to Nova City',
                tileX: 9,
                tileY: 12,
                widthTiles: 1,
                heightTiles: 2,
                triggerMode: 'interact',
                targetMapId: 'nova_city',
                targetSpawnId: opts.spawnBackId,
            },
        ],
    };
}

export const RESIDENCE_CHEN_MAP_DEF = createParameterizedResidenceMap({
    id: 'residence_chen',
    displayName: 'Chen Residence — Apt 2A',
    subtitle: 'Maple Terrace • Maya & Liam Chen',
    spawnBackId: 'from_residence_chen',
    floorTheme: 'wood',
    rugKind: 'green',
    includeExtraStudyDesk: true,
    npcs: [
        {
            npcId: 'npc_family_liam',
            tileX: 5,
            tileY: 9,
            facing: 'up',
        },
    ],
    interactables: [
        {
            id: 'chen_robotics_desk',
            kind: 'inspect',
            label: 'Inspect Robotics Notes',
            tileX: 12,
            tileY: 5,
            widthTiles: 2,
            dialogueId: 'residence_chen_desk',
        },
    ],
});

export const RESIDENCE_BROOKS_MAP_DEF = createParameterizedResidenceMap({
    id: 'residence_brooks',
    displayName: 'Brooks Family Home',
    subtitle: 'Maple Row #4 • Daniel, Claire & Sam Brooks',
    spawnBackId: 'from_residence_brooks',
    floorTheme: 'wood',
    rugKind: 'orange',
    includeExtraStudyDesk: true,
    npcs: [
        {
            npcId: 'npc_family_claire',
            tileX: 5,
            tileY: 9,
            facing: 'down',
        },
    ],
    interactables: [
        {
            id: 'brooks_family_table',
            kind: 'inspect',
            label: 'Read Family Schedule',
            tileX: 4,
            tileY: 9,
            dialogueId: 'residence_brooks_table',
        },
    ],
});

export const RESIDENCE_HALE_SHOP_MAP_DEF = createParameterizedResidenceMap({
    id: 'residence_hale_shop',
    displayName: "Victor's Electronics & Loft",
    subtitle: 'District 01 Commercial Row • Victor Hale & Jules Rivera',
    spawnBackId: 'from_residence_hale_shop',
    floorTheme: 'shop_tile',
    rugKind: 'orange',
    includeShopCounter: true,
    npcs: [
        {
            npcId: 'npc_family_jules',
            tileX: 13,
            tileY: 7,
            facing: 'down',
        },
    ],
    interactables: [
        {
            id: 'hale_shop_counter',
            kind: 'inspect',
            label: "Browse Victor's Electronics Counter",
            tileX: 7,
            tileY: 9,
            widthTiles: 3,
            dialogueId: 'residence_hale_counter',
        },
    ],
});

export const RESIDENCE_BENNETT_MAP_DEF = createParameterizedResidenceMap({
    id: 'residence_bennett',
    displayName: 'Bennett Townhouse',
    subtitle: 'Maple Row #8 • Sofia, Hannah & Owen Bennett',
    spawnBackId: 'from_residence_bennett',
    floorTheme: 'wood',
    rugKind: 'green',
    includeExtraStudyDesk: true,
    npcs: [
        {
            npcId: 'npc_family_hannah',
            tileX: 5,
            tileY: 9,
            facing: 'right',
        },
    ],
    interactables: [
        {
            id: 'bennett_study_notes',
            kind: 'inspect',
            label: 'Inspect CS Flashcards',
            tileX: 12,
            tileY: 5,
            widthTiles: 2,
            dialogueId: 'residence_bennett_notes',
        },
    ],
});

export const RESIDENCE_MERCER_MAP_DEF = createParameterizedResidenceMap({
    id: 'residence_mercer',
    displayName: 'Mercer Alley Loft',
    subtitle: 'Press Quarter • Noah Mercer’s Archive Studio',
    spawnBackId: 'from_residence_mercer',
    floorTheme: 'slate_loft',
    rugKind: 'orange',
    includeEvidenceBoard: true,
    npcs: [],
    interactables: [
        {
            id: 'mercer_filing_board',
            kind: 'inspect',
            label: 'Inspect Civic Audit Clippings',
            tileX: 11,
            tileY: 4,
            widthTiles: 3,
            dialogueId: 'residence_mercer_board',
        },
    ],
});
