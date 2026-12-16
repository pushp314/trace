export const TILE_SIZE = 16;
export const APARTMENT_WIDTH = 24;
export const APARTMENT_HEIGHT = 18;

/**
 * Global tile IDs (GIDs) matching Tiled JSON map convention:
 * - GID 0: empty
 * - 1..486: kenney-indoors-packed (27x18, firstgid = 1)
 * - 487..518: trace-apartment-extras (8x4, firstgid = 487)
 */
export const FIRST_GID = {
    indoors: 1,
    extras: 487,
} as const;

const ind = (localIdx: number): number => FIRST_GID.indoors + localIdx;
const ext = (localIdx: number): number => FIRST_GID.extras + localIdx;

// Extras tile aliases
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
const T_EMP_ID = ext(11);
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

// Kenney indoors tile aliases (27 cols x 18 rows)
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

// Rugs (clean 3x1 woven runners)
const K_GRUG_ROW = [ind(286), ind(287), ind(288)];
const K_ORUG_ROW = [ind(259), ind(260), ind(261)];

export interface TiledLayerData {
    id: number;
    name: 'ground' | 'decorative' | 'collision' | 'foreground';
    type: 'tilelayer';
    width: number;
    height: number;
    opacity: number;
    visible: boolean;
    x: number;
    y: number;
    data: number[];
}

export interface ApartmentInteractiveSpot {
    id: string;
    kind: 'item' | 'computer' | 'door' | 'inspect';
    label: string;
    tileX: number;
    tileY: number;
    widthTiles?: number;
    heightTiles?: number;
    dialogueId?: string;
}

export interface TiledMapDefinition {
    compressionlevel: -1;
    height: number;
    width: number;
    infinite: false;
    orientation: 'orthogonal';
    renderorder: 'right-down';
    tiledversion: '1.10.2';
    tileheight: 16;
    tilewidth: 16;
    type: 'map';
    version: '1.10';
    tilesets: Array<{
        firstgid: number;
        image: string;
        imagewidth: number;
        imageheight: number;
        name: string;
        tilewidth: number;
        tileheight: number;
        tilecount: number;
        columns: number;
        margin: number;
        spacing: number;
    }>;
    layers: TiledLayerData[];
}

function emptyGrid(): number[] {
    return new Array<number>(APARTMENT_WIDTH * APARTMENT_HEIGHT).fill(0);
}

function setTile(grid: number[], x: number, y: number, gid: number): void {
    if (x < 0 || x >= APARTMENT_WIDTH || y < 0 || y >= APARTMENT_HEIGHT) return;
    grid[y * APARTMENT_WIDTH + x] = gid;
}

export function getTile(grid: number[], x: number, y: number): number {
    if (x < 0 || x >= APARTMENT_WIDTH || y < 0 || y >= APARTMENT_HEIGHT) return 0;
    return grid[y * APARTMENT_WIDTH + x] ?? 0;
}

function buildApartmentLayers(): TiledLayerData[] {
    const ground = emptyGrid();
    const decorative = emptyGrid();
    const collision = emptyGrid();
    const foreground = emptyGrid();

    // 1. Ground Layer: Hardwood planks across apartment, slate tile in kitchen
    for (let y = 0; y < APARTMENT_HEIGHT; y++) {
        for (let x = 0; x < APARTMENT_WIDTH; x++) {
            const isKitchen = x >= 18 && x <= 22 && y >= 8 && y <= 15;
            if (isKitchen) {
                setTile(ground, x, y, T_FLOOR_KITCHEN);
            } else {
                setTile(ground, x, y, (x + y) % 2 === 0 ? T_FLOOR_WOOD_A : T_FLOOR_WOOD_B);
            }
        }
    }

    // Bedroom rug (x: 2..4, y: 5)
    for (let rx = 0; rx < 3; rx++) {
        setTile(ground, 2 + rx, 5, K_GRUG_ROW[rx]);
    }

    // Living room rug (x: 13..15, y: 5)
    for (let rx = 0; rx < 3; rx++) {
        setTile(ground, 13 + rx, 5, K_ORUG_ROW[rx]);
    }

    // Entrance doormat
    setTile(ground, 14, 15, T_DOORMAT);

    // 2. Perimeter Walls & Collisions
    for (let x = 0; x < APARTMENT_WIDTH; x++) {
        setTile(decorative, x, 0, T_WALL_TOP);
        setTile(decorative, x, 1, T_WALL_FACE);
        setTile(collision, x, 0, 1);
        setTile(collision, x, 1, 1);

        setTile(decorative, x, APARTMENT_HEIGHT - 1, T_WALL_TOP);
        setTile(collision, x, APARTMENT_HEIGHT - 1, 1);
    }
    for (let y = 1; y < APARTMENT_HEIGHT - 1; y++) {
        setTile(decorative, 0, y, T_DIV_V);
        setTile(decorative, APARTMENT_WIDTH - 1, y, T_DIV_V);
        setTile(collision, 0, y, 1);
        setTile(collision, APARTMENT_WIDTH - 1, y, 1);
    }

    // Windows (Bedroom: x=4..5, Living room: x=15..16)
    for (const wx of [4, 5, 15, 16]) {
        setTile(decorative, wx, 0, T_WINDOW_TOP);
        setTile(decorative, wx, 1, T_WINDOW_SILL);
        setTile(foreground, wx, 2, T_SUNLIGHT);
    }

    // Transit map wall poster
    setTile(decorative, 12, 1, T_POSTER);

    // Interior room divider (x=10) with wide open archway at y=6..11
    for (const dy of [2, 3, 4, 5, 12, 13, 14, 15, 16]) {
        setTile(decorative, 10, dy, T_DIV_V);
        setTile(collision, 10, dy, 1);
    }

    // 3. Bedroom & Study Furniture (Left side)
    // Bed (2x2 at x=1..2, y=2..3)
    setTile(decorative, 1, 2, K_BED_TL);
    setTile(decorative, 2, 2, K_BED_TR);
    setTile(decorative, 1, 3, K_BED_BL);
    setTile(decorative, 2, 3, K_BED_BR);
    for (const by of [2, 3]) {
        for (const bx of [1, 2]) setTile(collision, bx, by, 1);
    }

    // Nightstand (x=3, y=2) — holds Employee ID sprite entity
    setTile(decorative, 3, 2, T_NIGHTSTAND);
    setTile(collision, 3, 2, 1);

    // Bookshelf (x=7..8, y=1..2)
    setTile(decorative, 7, 1, T_BOOKSHELF_TOP);
    setTile(decorative, 8, 1, T_BOOKSHELF_TOP);
    setTile(decorative, 7, 2, T_BOOKSHELF_BOT);
    setTile(decorative, 8, 2, T_BOOKSHELF_BOT);
    setTile(collision, 7, 2, 1);
    setTile(collision, 8, 2, 1);

    // Computer Desk (x=2..4, y=13) + Laptop/Monitors/Mug on foreground + Chair at x=4, y=14
    setTile(decorative, 2, 13, K_DESK_L);
    setTile(decorative, 3, 13, K_DESK_M);
    setTile(decorative, 4, 13, K_DESK_R);
    setTile(collision, 2, 13, 1);
    setTile(collision, 3, 13, 1);
    setTile(collision, 4, 13, 1);

    // Foreground tech props sitting cleanly on top of desk surface
    setTile(foreground, 2, 13, T_MONITORS);
    setTile(foreground, 3, 13, T_LAPTOP);
    setTile(foreground, 4, 13, T_DESK_MUG);
    setTile(foreground, 3, 12, T_WARM_GLOW);

    // Chair tucked right beside player's laptop spot (x=3, y=14 stays open!)
    setTile(decorative, 2, 14, K_CHAIR_UP);
    setTile(collision, 2, 14, 1);

    // Tall bedroom plant (x=1, y=7)
    setTile(foreground, 1, 6, T_PLANT_TALL_TOP);
    setTile(decorative, 1, 7, T_PLANT_TALL_BOT);
    setTile(collision, 1, 7, 1);

    // 4. Living Room Furniture (Top-right)
    // Sofa (x=13..15, y=3)
    setTile(decorative, 13, 3, K_SOFA_BL);
    setTile(decorative, 14, 3, K_SOFA_BM);
    setTile(decorative, 15, 3, K_SOFA_BR);
    for (const sx of [13, 14, 15]) setTile(collision, sx, 3, 1);

    // Round Side Table + Armchair
    setTile(decorative, 17, 3, K_ROUND_TABLE);
    setTile(collision, 17, 3, 1);
    setTile(decorative, 12, 5, K_ARMCHAIR_DOWN);
    setTile(collision, 12, 5, 1);

    // Living room corner plant (x=22, y=2)
    setTile(foreground, 22, 1, T_PLANT_TALL_TOP);
    setTile(decorative, 22, 2, T_PLANT_TALL_BOT);
    setTile(collision, 22, 2, 1);

    // 5. Small Kitchen Area (x=18..22, y=8..15)
    // Upper kitchen partition wall / counter backsplash
    setTile(decorative, 18, 7, T_DIV_H);
    setTile(decorative, 19, 7, T_DIV_H);
    setTile(decorative, 20, 7, T_DIV_H);
    setTile(decorative, 21, 7, T_DIV_H);
    setTile(decorative, 22, 7, T_DIV_H);
    for (let kx = 18; kx <= 22; kx++) setTile(collision, kx, 7, 1);

    // Counters, Sink, Coffee Maker, Fridge, Stove
    setTile(decorative, 19, 8, K_COUNTER_L);
    setTile(decorative, 20, 8, K_COUNTER_SINK);
    setTile(decorative, 21, 8, K_COUNTER_DRAWER);
    setTile(foreground, 21, 8, T_COFFEE_MAKER);
    setTile(collision, 19, 8, 1);
    setTile(collision, 20, 8, 1);
    setTile(collision, 21, 8, 1);

    // Fridge (x=22, y=8..9)
    setTile(foreground, 22, 8, T_FRIDGE_TOP);
    setTile(decorative, 22, 9, T_FRIDGE_BOT);
    setTile(collision, 22, 8, 1);
    setTile(collision, 22, 9, 1);

    // Stove (x=22, y=12)
    setTile(decorative, 22, 12, K_STOVE);
    setTile(collision, 22, 12, 1);

    // Small potted plants near entrance/living divider
    setTile(decorative, 11, 15, K_PLANT_A);
    setTile(collision, 11, 15, 1);
    setTile(decorative, 17, 15, K_PLANT_B);
    setTile(collision, 17, 15, 1);

    // 6. Entrance Door (x=14, y=16..17)
    setTile(decorative, 14, 16, T_DOOR_TOP);
    setTile(decorative, 14, 17, T_DOOR_BOT);
    setTile(collision, 14, 16, 1);
    setTile(collision, 14, 17, 1);

    return [
        {
            id: 1,
            name: 'ground',
            type: 'tilelayer',
            width: APARTMENT_WIDTH,
            height: APARTMENT_HEIGHT,
            opacity: 1,
            visible: true,
            x: 0,
            y: 0,
            data: ground,
        },
        {
            id: 2,
            name: 'decorative',
            type: 'tilelayer',
            width: APARTMENT_WIDTH,
            height: APARTMENT_HEIGHT,
            opacity: 1,
            visible: true,
            x: 0,
            y: 0,
            data: decorative,
        },
        {
            id: 3,
            name: 'collision',
            type: 'tilelayer',
            width: APARTMENT_WIDTH,
            height: APARTMENT_HEIGHT,
            opacity: 0,
            visible: false,
            x: 0,
            y: 0,
            data: collision,
        },
        {
            id: 4,
            name: 'foreground',
            type: 'tilelayer',
            width: APARTMENT_WIDTH,
            height: APARTMENT_HEIGHT,
            opacity: 1,
            visible: true,
            x: 0,
            y: 0,
            data: foreground,
        },
    ];
}

export const APARTMENT_MAP: TiledMapDefinition = {
    compressionlevel: -1,
    width: APARTMENT_WIDTH,
    height: APARTMENT_HEIGHT,
    infinite: false,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    tiledversion: '1.10.2',
    tilewidth: 16,
    tileheight: 16,
    type: 'map',
    version: '1.10',
    tilesets: [
        {
            firstgid: FIRST_GID.indoors,
            image: '/assets/tilesets/kenney-indoors-packed.png',
            imagewidth: 432,
            imageheight: 288,
            name: 'kenney-indoors',
            tilewidth: 16,
            tileheight: 16,
            tilecount: 486,
            columns: 27,
            margin: 0,
            spacing: 0,
        },
        {
            firstgid: FIRST_GID.extras,
            image: '/assets/tilesets/trace-apartment-extras.png',
            imagewidth: 128,
            imageheight: 64,
            name: 'trace-apartment-extras',
            tilewidth: 16,
            tileheight: 16,
            tilecount: 32,
            columns: 8,
            margin: 0,
            spacing: 0,
        },
    ],
    layers: buildApartmentLayers(),
};

export const APARTMENT_INTERACTABLES: ApartmentInteractiveSpot[] = [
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
        id: 'entrance_door',
        kind: 'door',
        label: 'Leave Apartment',
        tileX: 14,
        tileY: 16,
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
];

export const EMPLOYEE_ID_TILE_GID = T_EMP_ID;
