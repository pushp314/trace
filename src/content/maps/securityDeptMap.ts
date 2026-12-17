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

const W_SOC_FLOOR = wext(3);
const W_WALL_SEC = wext(5);
const W_EVIDENCE_L = wext(13);
const W_EVIDENCE_R = wext(14);
const W_SERVER_TOP = wext(15);
const W_SERVER_BOT = wext(16);
const W_SOC_DISPLAY = wext(17);
const W_DOOR_TOP = wext(22);
const W_DOOR_BOT = wext(23);
const W_WATER_COOLER = wext(28);
const W_WORKSTATION_MAT = wext(30);

const T_WALL_CAP = ext(4);
const T_DIV_V = ext(7);
const T_MONITORS = ext(8);
const T_DESK_MUG = ext(10);
const T_BOOKSHELF_TOP = ext(16);
const T_BOOKSHELF_BOT = ext(17);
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
const K_COUNTER_L = ind(324);

function stampSocPod(g: ReturnType<typeof createLayerGrids>, x: number, y: number) {
    setCell(g.decorations, W, H, x, y, K_DESK_L);
    setCell(g.decorations, W, H, x + 1, y, K_DESK_M);
    setCell(g.decorations, W, H, x + 2, y, K_DESK_R);
    fillRectCells(g.collision, W, H, x, y, 3, 1, 1);
    setCell(g.foreground, W, H, x, y, T_MONITORS);
    setCell(g.foreground, W, H, x + 1, y, T_MONITORS);
    setCell(g.foreground, W, H, x + 2, y, T_DESK_MUG);
}

function createSecurityDeptTiledMap() {
    const g = createLayerGrids(W, H);
    const put = (layer: number[], x: number, y: number, gid: number) =>
        setCell(layer, W, H, x, y, gid);

    // 1. Ground: Dark SOC tactical floor + Workstation Highlight Mat
    for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
            put(g.ground, x, y, W_SOC_FLOOR);
        }
    }
    put(g.terrain, 10, 17, W_WORKSTATION_MAT);

    // 2. Perimeter Walls
    for (let x = 0; x < W; x++) {
        put(g.structures, x, 0, T_WALL_CAP);
        put(g.structures, x, 1, W_WALL_SEC);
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

    // Return corridor door on East Wall (x=35, y=10..11)
    put(g.structures, 35, 10, W_DOOR_TOP);
    put(g.structures, 35, 11, W_DOOR_BOT);
    put(g.collision, 35, 10, 0);
    put(g.collision, 35, 11, 0);

    // 3. Server Equipment Bay (Northwest x=3..8, y=2..5)
    for (const sx of [3, 5, 7]) {
        put(g.foreground, sx, 2, W_SERVER_TOP);
        put(g.decorations, sx, 3, W_SERVER_BOT);
        put(g.collision, sx, 2, 1);
        put(g.collision, sx, 3, 1);
    }

    // Doorway to Digital Forensics Lab (North West x=10..11, y=0..1)
    put(g.ground, 10, 0, W_SOC_FLOOR);
    put(g.ground, 11, 0, W_SOC_FLOOR);
    put(g.ground, 10, 1, W_SOC_FLOOR);
    put(g.ground, 11, 1, W_SOC_FLOOR);
    put(g.structures, 10, 0, W_DOOR_TOP);
    put(g.structures, 11, 0, W_DOOR_TOP);
    put(g.structures, 10, 1, W_DOOR_BOT);
    put(g.structures, 11, 1, W_DOOR_BOT);
    put(g.collision, 10, 0, 0);
    put(g.collision, 11, 0, 0);
    put(g.collision, 10, 1, 0);
    put(g.collision, 11, 1, 0);

    // 4. Security Monitoring Wall Displays (North Center x=13..20, y=1)
    for (const mx of [13, 15, 17, 19]) {
        put(g.decorations, mx, 1, W_SOC_DISPLAY);
    }

    // 5. Evidence Board (Northeast x=26..27, y=1)
    put(g.decorations, 26, 1, W_EVIDENCE_L);
    put(g.decorations, 27, 1, W_EVIDENCE_R);

    // Reference Bookshelves (x=30..31, y=1..2)
    for (const bx of [30, 31]) {
        put(g.decorations, bx, 1, T_BOOKSHELF_TOP);
        put(g.decorations, bx, 2, T_BOOKSHELF_BOT);
        put(g.collision, bx, 2, 1);
    }

    // 6. Elena Ward's Incident Investigation Desk (x=14..16, y=6)
    stampSocPod(g, 14, 6);
    put(g.decorations, 15, 5, K_CHAIR_DOWN);
    put(g.collision, 15, 5, 1);

    // 7. Daniel Brooks's Monitoring Pod (x=22..24, y=11)
    stampSocPod(g, 22, 11);
    put(g.decorations, 24, 12, K_CHAIR_UP);
    put(g.collision, 24, 12, 1);

    // 8. Player's Assigned SOC Workstation (x=9..11, y=16 — stand spot at (10, 17)!)
    stampSocPod(g, 9, 16);
    put(g.decorations, 9, 17, K_CHAIR_UP);
    put(g.collision, 9, 17, 1);

    // Additional SOC Monitoring Pod (x=18..20, y=17)
    stampSocPod(g, 18, 17);
    put(g.decorations, 19, 18, K_CHAIR_UP);
    put(g.collision, 19, 18, 1);

    // 9. Debrief & Refreshment Corner (Southeast x=26..32, y=16..20)
    put(g.decorations, 27, 17, K_CONF_L);
    put(g.decorations, 28, 17, K_CONF_M);
    put(g.decorations, 29, 17, K_CONF_R);
    fillRectCells(g.collision, W, H, 27, 17, 3, 1, 1);
    put(g.decorations, 28, 18, K_CHAIR_UP);
    put(g.collision, 28, 18, 1);

    put(g.decorations, 31, 19, K_COUNTER_L);
    put(g.foreground, 31, 19, T_COFFEE_MAKER);
    put(g.collision, 31, 19, 1);
    put(g.decorations, 32, 19, W_WATER_COOLER);
    put(g.collision, 32, 19, 1);

    for (const [px, py] of [
        [2, 20],
        [33, 2],
    ]) {
        put(g.foreground, px, py, T_PLANT_TOP);
        put(g.decorations, px, py + 1, T_PLANT_BOT);
        put(g.collision, px, py + 1, 1);
    }

    return buildTiledMap(g);
}

export const SECURITY_DEPT_MAP_DEF: WorldMapDefinition = {
    id: 'security_dept',
    displayName: 'Acme Labs — Security Dept.',
    subtitle: 'Security Operations Center • Level 1 West',
    width: W,
    height: H,
    tileSize: 16,
    ambience: 'security',
    tiledMap: createSecurityDeptTiledMap(),
    spawns: {
        from_reception: { x: 33 * 16 + 8, y: 11 * 16, facing: 'left' },
        from_forensics: { x: 10 * 16 + 16, y: 2 * 16 + 12, facing: 'down' },
    },
    npcs: [
        {
            npcId: 'npc_elena',
            tileX: 15,
            tileY: 7,
            facing: 'down',
        },
        {
            npcId: 'npc_daniel',
            tileX: 23,
            tileY: 12,
            facing: 'down',
        },
    ],
    interactables: [
        {
            id: 'workstation_security',
            kind: 'workstation',
            label: 'Inspect Your SOC Workstation',
            tileX: 10,
            tileY: 16,
            careerOnly: 'cybersecurity_engineer',
        },
        {
            id: 'sec_evidence_board',
            kind: 'observation',
            label: 'Inspect Evidence Board',
            tileX: 26,
            tileY: 1,
            widthTiles: 2,
            dialogueId: 'sec_evidence_board',
            observationId: 'obs_sec_board',
        },
        {
            id: 'sec_server_bay',
            kind: 'inspect',
            label: 'Inspect SIEM Server Bay',
            tileX: 5,
            tileY: 3,
            widthTiles: 3,
            dialogueId: 'sec_server_bay',
        },
    ],
    transitions: [
        {
            id: 'sec_to_reception',
            label: 'Return to Reception',
            tileX: 35,
            tileY: 10,
            widthTiles: 1,
            heightTiles: 2,
            triggerMode: 'step',
            targetMapId: 'acme_reception',
            targetSpawnId: 'from_security',
        },
        {
            id: 'sec_to_forensics',
            label: 'Enter Digital Forensics Lab',
            tileX: 10,
            tileY: 1,
            widthTiles: 2,
            heightTiles: 1,
            triggerMode: 'step',
            targetMapId: 'forensics_lab',
            targetSpawnId: 'from_security',
        },
    ],
};
