import type { TiledLayerData, TiledMapDefinition, TiledTilesetRef } from '@/types/game';

/**
 * Shared global tile IDs across all TRACE tilemaps:
 * - 1..486     : kenney-indoors-packed (27x18)
 * - 487..518   : trace-apartment-extras (8x4)
 * - 519..1554  : kenney-modern-city-packed (37x28)
 * - 1555..1586 : trace-world-extras (8x4)
 */
export const FIRST_GID = {
    indoors: 1,
    extras: 487,
    city: 519,
    worldExtras: 1555,
} as const;

export const SHARED_TILESETS: TiledTilesetRef[] = [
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
    {
        firstgid: FIRST_GID.city,
        image: '/assets/tilesets/kenney-modern-city-packed.png',
        imagewidth: 592,
        imageheight: 448,
        name: 'kenney-modern-city',
        tilewidth: 16,
        tileheight: 16,
        tilecount: 1036,
        columns: 37,
        margin: 0,
        spacing: 0,
    },
    {
        firstgid: FIRST_GID.worldExtras,
        image: '/assets/tilesets/trace-world-extras.png',
        imagewidth: 128,
        imageheight: 64,
        name: 'trace-world-extras',
        tilewidth: 16,
        tileheight: 16,
        tilecount: 32,
        columns: 8,
        margin: 0,
        spacing: 0,
    },
];

export const ind = (localIdx: number): number => FIRST_GID.indoors + localIdx;
export const ext = (localIdx: number): number => FIRST_GID.extras + localIdx;
export const city = (col: number, row: number): number => FIRST_GID.city + row * 37 + col;
export const wext = (localIdx: number): number => FIRST_GID.worldExtras + localIdx;

export interface LayerGridSet {
    width: number;
    height: number;
    ground: number[];
    terrain: number[];
    structures: number[];
    decorations: number[];
    collision: number[];
    foreground: number[];
}

export function createLayerGrids(width: number, height: number): LayerGridSet {
    const len = width * height;
    return {
        width,
        height,
        ground: new Array<number>(len).fill(0),
        terrain: new Array<number>(len).fill(0),
        structures: new Array<number>(len).fill(0),
        decorations: new Array<number>(len).fill(0),
        collision: new Array<number>(len).fill(0),
        foreground: new Array<number>(len).fill(0),
    };
}

export function setCell(
    grid: number[],
    width: number,
    height: number,
    x: number,
    y: number,
    gid: number,
): void {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    grid[y * width + x] = gid;
}

export function getCell(
    grid: number[],
    width: number,
    height: number,
    x: number,
    y: number,
): number {
    if (x < 0 || x >= width || y < 0 || y >= height) return 0;
    return grid[y * width + x] ?? 0;
}

export function fillRectCells(
    grid: number[],
    width: number,
    height: number,
    x0: number,
    y0: number,
    w: number,
    h: number,
    gid: number,
): void {
    for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
            setCell(grid, width, height, x, y, gid);
        }
    }
}

export function buildTiledMap(grids: LayerGridSet): TiledMapDefinition {
    const { width, height } = grids;
    const makeLayer = (
        id: number,
        name: TiledLayerData['name'],
        data: number[],
        visible = true,
    ): TiledLayerData => ({
        id,
        name,
        type: 'tilelayer',
        width,
        height,
        opacity: visible ? 1 : 0,
        visible,
        x: 0,
        y: 0,
        data,
    });

    return {
        compressionlevel: -1,
        width,
        height,
        infinite: false,
        orientation: 'orthogonal',
        renderorder: 'right-down',
        tiledversion: '1.10.2',
        tilewidth: 16,
        tileheight: 16,
        type: 'map',
        version: '1.10',
        tilesets: SHARED_TILESETS,
        layers: [
            makeLayer(1, 'ground', grids.ground),
            makeLayer(2, 'terrain', grids.terrain),
            makeLayer(3, 'structures', grids.structures),
            makeLayer(4, 'decorations', grids.decorations),
            makeLayer(5, 'collision', grids.collision, false),
            makeLayer(6, 'foreground', grids.foreground),
        ],
    };
}
