import {
    buildTiledMap,
    createLayerGrids,
    ext,
    fillRectCells,
    ind,
    setCell,
    wext,
} from '@/content/maps/mapBuilder';
import type { WorldMapDefinition } from '@/types/game';

const W = 24;
const H = 18;

const W_SOC_FLOOR = wext(3);
const W_WALL_SEC = wext(5);
const W_EVIDENCE_L = wext(13);
const W_EVIDENCE_R = wext(14);
const W_SERVER_TOP = wext(15);
const W_SERVER_BOT = wext(16);
const W_SOC_DISPLAY = wext(17);
const W_DOOR_TOP = wext(22);
const W_DOOR_BOT = wext(23);
const W_WORKSTATION_MAT = wext(30);

const T_WALL_CAP = ext(4);
const T_DIV_V = ext(7);
const T_MONITORS = ext(8);
const T_DESK_MUG = ext(10);
const T_BOOKSHELF_TOP = ext(16);
const T_BOOKSHELF_BOT = ext(17);
const T_PLANT_TOP = ext(25);
const T_PLANT_BOT = ext(26);

const K_DESK_L = ind(112);
const K_DESK_M = ind(113);
const K_DESK_R = ind(114);
const K_CHAIR_UP = ind(55);
const K_COUNTER_L = ind(324);

function createForensicsLabTiledMap() {
    const g = createLayerGrids(W, H);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, W, H, x, y, gid);

    // 1. Tactical SOC dark floor
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            put(g.ground, x, y, W_SOC_FLOOR);
        }
    }
    put(g.terrain, 6, 8, W_WORKSTATION_MAT);

    // 2. Perimeter walls with exit door at South Center (x=11..12, y=17)
    for (let x = 0; x < W; x++) {
        put(g.structures, x, 0, T_WALL_CAP);
        put(g.structures, x, 1, W_WALL_SEC);
        put(g.collision, x, 0, 1);
        put(g.collision, x, 1, 1);

        if (x === 11 || x === 12) {
            put(g.ground, x, H - 1, W_SOC_FLOOR);
            put(g.collision, x, H - 1, 0);
        } else {
            put(g.structures, x, H - 1, T_WALL_CAP);
            put(g.collision, x, H - 1, 1);
        }
    }
    for (let y = 1; y < H - 1; y++) {
        put(g.structures, 0, y, T_DIV_V);
        put(g.structures, W - 1, y, T_DIV_V);
        put(g.collision, 0, y, 1);
        put(g.collision, W - 1, y, 1);
    }

    // 3. Server Equipment & Acquisition Racks (North West x=3..7, y=2..3)
    for (const sx of [3, 5, 7]) {
        put(g.foreground, sx, 2, W_SERVER_TOP);
        put(g.decorations, sx, 3, W_SERVER_BOT);
        put(g.collision, sx, 2, 1);
        put(g.collision, sx, 3, 1);
    }

    // 4. Incident Board & Monitor Stations (North Center x=10..15, y=1)
    put(g.decorations, 10, 1, W_EVIDENCE_L);
    put(g.decorations, 11, 1, W_EVIDENCE_R);
    put(g.decorations, 14, 1, W_SOC_DISPLAY);
    put(g.decorations, 16, 1, W_SOC_DISPLAY);

    // 5. Evidence Storage Cabinets (East x=18..21, y=2..4)
    for (const cx of [18, 19, 20, 21]) {
        put(g.decorations, cx, 1, T_BOOKSHELF_TOP);
        put(g.decorations, cx, 2, T_BOOKSHELF_BOT);
        put(g.collision, cx, 2, 1);
    }
    put(g.decorations, 20, 6, K_COUNTER_L);
    put(g.decorations, 21, 6, K_COUNTER_L);
    fillRectCells(g.collision, W, H, 20, 6, 2, 1, 1);

    // 6. Forensics Examination Desk + Workstation (x=5..7, y=7)
    put(g.decorations, 5, 7, K_DESK_L);
    put(g.decorations, 6, 7, K_DESK_M);
    put(g.decorations, 7, 7, K_DESK_R);
    fillRectCells(g.collision, W, H, 5, 7, 3, 1, 1);
    put(g.foreground, 5, 7, T_MONITORS);
    put(g.foreground, 6, 7, T_MONITORS);
    put(g.foreground, 7, 7, T_DESK_MUG);
    put(g.decorations, 6, 8, K_CHAIR_UP);
    put(g.collision, 6, 8, 1);

    // 7. Secondary Analyst Comparison Desk (x=14..16, y=10)
    put(g.decorations, 14, 10, K_DESK_L);
    put(g.decorations, 15, 10, K_DESK_M);
    put(g.decorations, 16, 10, K_DESK_R);
    fillRectCells(g.collision, W, H, 14, 10, 3, 1, 1);
    put(g.foreground, 14, 10, T_MONITORS);
    put(g.decorations, 15, 11, K_CHAIR_UP);
    put(g.collision, 15, 11, 1);

    // South exit marker doors
    put(g.decorations, 10, H - 1, W_DOOR_TOP);
    put(g.decorations, 13, H - 1, W_DOOR_BOT);

    // Corner indoor plants
    for (const [px, py] of [
        [2, 14],
        [21, 14],
    ]) {
        put(g.foreground, px, py, T_PLANT_TOP);
        put(g.decorations, px, py + 1, T_PLANT_BOT);
        put(g.collision, px, py + 1, 1);
    }

    return buildTiledMap(g);
}

export const FORENSICS_LAB_MAP_DEF: WorldMapDefinition = {
    id: 'forensics_lab',
    displayName: 'Acme Labs — Digital Forensics Lab',
    subtitle: 'Evidence Vault & Telemetry Lab • Security Wing',
    width: W,
    height: H,
    tileSize: 16,
    ambience: 'security',
    tiledMap: createForensicsLabTiledMap(),
    spawns: {
        from_security: { x: 11 * 16 + 16, y: 15 * 16 + 8, facing: 'up' },
    },
    npcs: [
        {
            npcId: 'npc_daniel',
            tileX: 15,
            tileY: 12,
            facing: 'up',
        },
    ],
    interactables: [
        {
            id: 'workstation_security',
            kind: 'workstation',
            label: 'Inspect Forensics Workstation',
            tileX: 6,
            tileY: 7,
            careerOnly: 'cybersecurity_engineer',
        },
        {
            id: 'forensics_cabinet',
            kind: 'observation',
            label: 'Inspect Evidence Storage Cabinet',
            tileX: 19,
            tileY: 2,
            widthTiles: 2,
            dialogueId: 'forensics_cabinet_inspect',
            observationId: 'obs_forensics_cabinet',
        },
        {
            id: 'forensics_board',
            kind: 'inspect',
            label: 'Inspect Forensics Timeline Wall',
            tileX: 10,
            tileY: 1,
            widthTiles: 2,
            dialogueId: 'forensics_board_inspect',
        },
    ],
    transitions: [
        {
            id: 'forensics_to_security',
            label: 'Return to Security Operations',
            tileX: 11,
            tileY: 17,
            widthTiles: 2,
            heightTiles: 1,
            triggerMode: 'step',
            targetMapId: 'security_dept',
            targetSpawnId: 'from_forensics',
        },
    ],
};
