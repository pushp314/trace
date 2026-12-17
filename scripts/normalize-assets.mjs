import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'public', 'assets');
const SOURCE_DIR = path.join(ASSETS_DIR, 'source');

const TILESETS_DIR = path.join(ASSETS_DIR, 'tilesets');
const SPRITES_DIR = path.join(ASSETS_DIR, 'sprites');
const PORTRAITS_DIR = path.join(ASSETS_DIR, 'portraits');
const UI_DIR = path.join(ASSETS_DIR, 'ui');
const LICENSES_DIR = path.join(ASSETS_DIR, 'licenses');

for (const dir of [TILESETS_DIR, SPRITES_DIR, PORTRAITS_DIR, UI_DIR, LICENSES_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}

function hexToRgba(hex, alpha = 255) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
    alpha,
  ];
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function packSpritesheet(srcPath, dstPath, tileW, tileH, spacing, margin = 0) {
  const src = PNG.sync.read(fs.readFileSync(srcPath));
  const cols = Math.floor((src.width - margin * 2 + spacing) / (tileW + spacing));
  const rows = Math.floor((src.height - margin * 2 + spacing) / (tileH + spacing));
  const dst = new PNG({ width: cols * tileW, height: rows * tileH });

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const sx0 = margin + c * (tileW + spacing);
      const sy0 = margin + r * (tileH + spacing);
      const dx0 = c * tileW;
      const dy0 = r * tileH;
      for (let y = 0; y < tileH; y++) {
        for (let x = 0; x < tileW; x++) {
          const sIdx = ((sy0 + y) * src.width + (sx0 + x)) * 4;
          const dIdx = ((dy0 + y) * dst.width + (dx0 + x)) * 4;
          dst.data[dIdx] = src.data[sIdx];
          dst.data[dIdx + 1] = src.data[sIdx + 1];
          dst.data[dIdx + 2] = src.data[sIdx + 2];
          dst.data[dIdx + 3] = src.data[sIdx + 3];
        }
      }
    }
  }

  fs.writeFileSync(dstPath, PNG.sync.write(dst));
  return { width: dst.width, height: dst.height, cols, rows, tileCount: cols * rows };
}

/**
 * Generates a palette-adapted Puny Characters spritesheet AND a crisp 32x32 portrait
 * framed around the character's head/shoulders (2x zoomed from frame 0's 16x16 upper body).
 */
function createCharacterVariant(srcPath, dstSpritePath, dstPortraitPath, paletteSpec) {
  const png = PNG.sync.read(fs.readFileSync(srcPath));

  const remap = new Map([
    // Outfit (originally cyan #007966, #004f43, #002e27)
    ['007966', hexToRgb(paletteSpec.outfitLight)],
    ['004f43', hexToRgb(paletteSpec.outfitMid)],
    ['002e27', hexToRgb(paletteSpec.outfitDark)],
    // Hair
    ['aa5a33', hexToRgb(paletteSpec.hair[0])],
    ['8c4d2b', hexToRgb(paletteSpec.hair[1])],
    ['84482a', hexToRgb(paletteSpec.hair[2])],
    ['754227', hexToRgb(paletteSpec.hair[3])],
    ['51301e', hexToRgb(paletteSpec.hair[4])],
    ['2f1e16', hexToRgb(paletteSpec.hair[5])],
  ]);

  if (paletteSpec.skin) {
    remap.set('f7d099', hexToRgb(paletteSpec.skin[0]));
    remap.set('f6a954', hexToRgb(paletteSpec.skin[1]));
    remap.set('d97f40', hexToRgb(paletteSpec.skin[2]));
  }

  for (let i = 0; i < png.data.length; i += 4) {
    if (png.data[i + 3] === 0) continue;
    const key =
      png.data[i].toString(16).padStart(2, '0') +
      png.data[i + 1].toString(16).padStart(2, '0') +
      png.data[i + 2].toString(16).padStart(2, '0');
    const replacement = remap.get(key);
    if (replacement) {
      png.data[i] = replacement[0];
      png.data[i + 1] = replacement[1];
      png.data[i + 2] = replacement[2];
    }
  }

  if (dstSpritePath) {
    fs.writeFileSync(dstSpritePath, PNG.sync.write(png));
  }

  if (dstPortraitPath) {
    createPortraitFromSprite(png, dstPortraitPath, paletteSpec.bgAccent ?? '#273B46');
  }

  return { width: png.width, height: png.height };
}

function createPortraitFromSprite(spritePng, dstPortraitPath, bgHex) {
  // Crop 16x16 centered around character head & shoulders in frame 0 (x: 8..24, y: 7..23)
  // and scale 2x nearest-neighbor into 32x32 on a clean Midnight/Slate portrait card.
  const out = new PNG({ width: 32, height: 32 });
  const bg = hexToRgba('#17252E');
  const accent = hexToRgba(bgHex);

  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const idx = (y * 32 + x) * 4;
      const isBorder = x === 0 || y === 0 || x === 31 || y === 31;
      const col = isBorder ? accent : y > 22 ? [30, 47, 56, 255] : bg;
      out.data[idx] = col[0];
      out.data[idx + 1] = col[1];
      out.data[idx + 2] = col[2];
      out.data[idx + 3] = 255;
    }
  }

  for (let sy = 0; sy < 15; sy++) {
    for (let sx = 0; sx < 16; sx++) {
      const srcIdx = ((7 + sy) * spritePng.width + (8 + sx)) * 4;
      if (spritePng.data[srcIdx + 3] === 0) continue;
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const px = sx * 2 + dx;
          const py = 2 + sy * 2 + dy;
          if (px <= 0 || px >= 31 || py <= 0 || py >= 31) continue;
          const dIdx = (py * 32 + px) * 4;
          out.data[dIdx] = spritePng.data[srcIdx];
          out.data[dIdx + 1] = spritePng.data[srcIdx + 1];
          out.data[dIdx + 2] = spritePng.data[srcIdx + 2];
          out.data[dIdx + 3] = 255;
        }
      }
    }
  }

  fs.writeFileSync(dstPortraitPath, PNG.sync.write(out));
}

function makeTileHelper(cols, rows) {
  const png = new PNG({ width: cols * 16, height: rows * 16 });
  const setPx = (tileIdx, x, y, rgba) => {
    if (x < 0 || x >= 16 || y < 0 || y >= 16) return;
    const tc = tileIdx % cols;
    const tr = Math.floor(tileIdx / cols);
    const gx = tc * 16 + x;
    const gy = tr * 16 + y;
    const idx = (gy * png.width + gx) * 4;
    png.data[idx] = rgba[0];
    png.data[idx + 1] = rgba[1];
    png.data[idx + 2] = rgba[2];
    png.data[idx + 3] = rgba[3];
  };
  const fillRect = (tileIdx, x0, y0, w, h, hex, alpha = 255) => {
    const rgba = hexToRgba(hex, alpha);
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        setPx(tileIdx, x, y, rgba);
      }
    }
  };
  const drawPattern = (tileIdx, rowsAscii, palette) => {
    for (let y = 0; y < 16; y++) {
      const line = rowsAscii[y] ?? '';
      for (let x = 0; x < 16; x++) {
        const ch = line[x] ?? '.';
        if (ch !== '.' && palette[ch]) {
          setPx(tileIdx, x, y, palette[ch]);
        }
      }
    }
  };
  return { png, setPx, fillRect, drawPattern };
}

function createTraceExtrasTileset(dstPath) {
  const { png, setPx, fillRect, drawPattern } = makeTileHelper(8, 4);

  // Tile 0: Warm oak hardwood floor A
  fillRect(0, 0, 0, 16, 16, '#9B7552');
  for (const y of [0, 4, 8, 12]) fillRect(0, 0, y, 16, 1, '#7D5B3E');
  fillRect(0, 0, 1, 16, 1, '#AA835E');
  fillRect(0, 0, 5, 16, 1, '#A57E59');
  fillRect(0, 0, 9, 16, 1, '#AA835E');
  fillRect(0, 0, 13, 16, 1, '#A57E59');
  fillRect(0, 6, 0, 1, 4, '#7D5B3E');
  fillRect(0, 13, 4, 1, 4, '#7D5B3E');
  fillRect(0, 3, 8, 1, 4, '#7D5B3E');
  fillRect(0, 11, 12, 1, 4, '#7D5B3E');

  // Tile 1: Warm oak hardwood floor B
  fillRect(1, 0, 0, 16, 16, '#97714E');
  for (const y of [0, 4, 8, 12]) fillRect(1, 0, y, 16, 1, '#7D5B3E');
  fillRect(1, 0, 1, 16, 1, '#A67F5A');
  fillRect(1, 0, 9, 16, 1, '#A67F5A');
  fillRect(1, 9, 0, 1, 4, '#7D5B3E');
  fillRect(1, 2, 4, 1, 4, '#7D5B3E');
  fillRect(1, 14, 8, 1, 4, '#7D5B3E');
  fillRect(1, 7, 12, 1, 4, '#7D5B3E');
  fillRect(1, 4, 6, 2, 1, '#866244');

  // Tile 2: Kitchen slate-cream tile floor
  fillRect(2, 0, 0, 16, 16, '#2D4350');
  fillRect(2, 0, 0, 8, 8, '#364F5E');
  fillRect(2, 8, 8, 8, 8, '#364F5E');
  fillRect(2, 0, 0, 16, 1, '#233540');
  fillRect(2, 0, 8, 16, 1, '#233540');
  fillRect(2, 0, 0, 1, 16, '#233540');
  fillRect(2, 8, 0, 1, 16, '#233540');

  // Tile 3: Entrance woven doormat
  fillRect(3, 0, 0, 16, 16, '#9B7552');
  fillRect(3, 1, 2, 14, 12, '#456B56');
  fillRect(3, 2, 3, 12, 10, '#D7AC61');
  fillRect(3, 3, 4, 10, 8, '#273B46');
  fillRect(3, 5, 7, 6, 2, '#58B5A6');

  // Tile 4: Apartment wall top cap
  fillRect(4, 0, 0, 16, 16, '#17252E');
  fillRect(4, 0, 2, 16, 12, '#273B46');
  fillRect(4, 0, 14, 16, 2, '#354D5B');

  // Tile 5: Apartment wall face + wood baseboard
  fillRect(5, 0, 0, 16, 11, '#D8C8A8');
  fillRect(5, 0, 0, 16, 2, '#E5D8BE');
  fillRect(5, 0, 11, 16, 1, '#8C6A4A');
  fillRect(5, 0, 12, 16, 3, '#6F5036');
  fillRect(5, 0, 15, 16, 1, '#17252E');

  // Tile 6: Divider wall horizontal top
  fillRect(6, 0, 0, 16, 16, '#17252E');
  fillRect(6, 0, 2, 16, 8, '#273B46');
  fillRect(6, 0, 10, 16, 4, '#D8C8A8');
  fillRect(6, 0, 14, 16, 2, '#6F5036');

  // Tile 7: Divider wall vertical column
  fillRect(7, 0, 0, 16, 16, '#17252E');
  fillRect(7, 2, 0, 12, 16, '#273B46');
  fillRect(7, 3, 0, 1, 16, '#354D5B');
  fillRect(7, 12, 0, 1, 16, '#1D2D37');

  // Tile 8: Glowing dual-monitor workstation
  drawPattern(
    8,
    [
      '................',
      '.mmmmmm..mmmmm..',
      '.mTTTTm..mAAAm..',
      '.mTTttm..mAAam..',
      '.mTTTTm..mAAAm..',
      '.mmmmmm..mmmmm..',
      '...ss......s....',
      '..ssss....sss...',
      '................',
      '..kkkkkkkkkkk...',
      '..keeeeeeeeek...',
      '..kkkkkkkkkkk...',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      m: hexToRgba('#17252E'),
      T: hexToRgba('#58B5A6'),
      t: hexToRgba('#EEE7D5'),
      A: hexToRgba('#273B46'),
      a: hexToRgba('#D7AC61'),
      s: hexToRgba('#4F6775'),
      k: hexToRgba('#273B46'),
      e: hexToRgba('#8EA8B5'),
    },
  );

  // Tile 9: Glowing laptop
  drawPattern(
    9,
    [
      '................',
      '................',
      '...mmmmmmmmmm...',
      '...mTTTTTTTTm...',
      '...mTteeeetTm...',
      '...mTTtttttTm...',
      '...mTTTTTTTTm...',
      '...mmmmmmmmmm...',
      '..bbbbbbbbbbbb..',
      '..bkkkkkkkkkkb..',
      '..bbbbbbbbbbbb..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      m: hexToRgba('#17252E'),
      T: hexToRgba('#58B5A6'),
      t: hexToRgba('#EEE7D5'),
      e: hexToRgba('#D7AC61'),
      b: hexToRgba('#6C7F8C'),
      k: hexToRgba('#273B46'),
    },
  );

  // Tile 10: Desk accessories
  drawPattern(
    10,
    [
      '................',
      '................',
      '................',
      '......ss........',
      '.....s..........',
      '....cccc........',
      '...ccbbcc.......',
      '...ccbbccc......',
      '....ccccc.......',
      '.........nnnnn..',
      '........nTTTTTn.',
      '........nEEEEEn.',
      '........nnnnnnn.',
      '................',
      '................',
      '................',
    ],
    {
      s: hexToRgba('#EEE7D5', 180),
      c: hexToRgba('#EEE7D5'),
      b: hexToRgba('#5A3825'),
      n: hexToRgba('#17252E'),
      T: hexToRgba('#58B5A6'),
      E: hexToRgba('#D8C8A8'),
    },
  );

  // Tile 11: Acme Labs Employee ID Badge
  drawPattern(
    11,
    [
      '................',
      '.......ll.......',
      '......l..l......',
      '.....l....l.....',
      '....bbbbbbbb....',
      '...bTTTTTTTTb...',
      '...bCCCCCCCCb...',
      '...bCaaCCbbbC...',
      '...bCaaCCtttC...',
      '...bCCCCCCCCb...',
      '...bCCaaaaCCb...',
      '....bbbbbbbb....',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      l: hexToRgba('#58B5A6'),
      b: hexToRgba('#17252E'),
      T: hexToRgba('#58B5A6'),
      C: hexToRgba('#EEE7D5'),
      a: hexToRgba('#D7AC61'),
      t: hexToRgba('#273B46'),
    },
  );

  // Tile 12: Warm wood nightstand
  fillRect(12, 1, 2, 14, 13, '#6F5036');
  fillRect(12, 2, 2, 12, 3, '#A67F5A');
  fillRect(12, 2, 6, 12, 8, '#8C6A4A');
  fillRect(12, 3, 7, 10, 3, '#7D5B3E');
  fillRect(12, 7, 8, 2, 1, '#D7AC61');
  fillRect(12, 3, 11, 10, 3, '#7D5B3E');
  fillRect(12, 7, 12, 2, 1, '#D7AC61');

  // Tile 13: Soft ambient warm light patch
  fillRect(13, 2, 2, 12, 12, '#D7AC61', 35);
  fillRect(13, 4, 4, 8, 8, '#EEE7D5', 45);

  // Tile 14: Nova City Dusk Window (Top)
  fillRect(14, 0, 0, 16, 16, '#D8C8A8');
  fillRect(14, 1, 1, 14, 15, '#273B46');
  fillRect(14, 2, 2, 12, 14, '#17252E');
  fillRect(14, 3, 8, 3, 8, '#213440');
  fillRect(14, 7, 5, 4, 11, '#2B4454');
  fillRect(14, 12, 7, 2, 9, '#213440');
  fillRect(14, 8, 7, 1, 1, '#D7AC61');
  fillRect(14, 9, 9, 1, 1, '#58B5A6');
  fillRect(14, 4, 10, 1, 1, '#D7AC61');
  fillRect(14, 12, 10, 1, 1, '#58B5A6');
  fillRect(14, 7, 2, 2, 14, '#3D5666');

  // Tile 15: Nova City Dusk Window (Sill)
  fillRect(15, 0, 0, 16, 16, '#D8C8A8');
  fillRect(15, 0, 11, 16, 5, '#6F5036');
  fillRect(15, 1, 0, 14, 10, '#273B46');
  fillRect(15, 2, 0, 12, 8, '#1E313D');
  fillRect(15, 7, 0, 2, 8, '#3D5666');
  fillRect(15, 1, 8, 14, 3, '#EEE7D5');

  // Tile 16: Bookshelf top
  fillRect(16, 0, 0, 16, 16, '#5C402B');
  fillRect(16, 1, 1, 14, 14, '#3E2A1C');
  fillRect(16, 1, 7, 14, 2, '#6F5036');
  fillRect(16, 2, 2, 2, 5, '#58B5A6');
  fillRect(16, 4, 3, 2, 4, '#D7AC61');
  fillRect(16, 7, 2, 2, 5, '#456B56');
  fillRect(16, 10, 3, 2, 4, '#EEE7D5');
  fillRect(16, 12, 2, 2, 5, '#D8C8A8');
  fillRect(16, 2, 10, 3, 5, '#D7AC61');
  fillRect(16, 6, 9, 2, 6, '#58B5A6');
  fillRect(16, 9, 10, 3, 5, '#273B46');
  fillRect(16, 12, 11, 2, 4, '#81AD79');

  // Tile 17: Bookshelf bottom
  fillRect(17, 0, 0, 16, 15, '#5C402B');
  fillRect(17, 1, 0, 14, 13, '#3E2A1C');
  fillRect(17, 1, 6, 14, 2, '#6F5036');
  fillRect(17, 1, 13, 14, 2, '#6F5036');
  fillRect(17, 2, 1, 3, 5, '#EEE7D5');
  fillRect(17, 5, 2, 2, 4, '#58B5A6');
  fillRect(17, 9, 1, 4, 5, '#D8C8A8');
  fillRect(17, 3, 9, 4, 4, '#456B56');
  fillRect(17, 9, 8, 5, 5, '#D7AC61');

  // Tile 18: Modern mini-fridge top
  fillRect(18, 2, 1, 12, 15, '#273B46');
  fillRect(18, 3, 2, 10, 14, '#B9C6CC');
  fillRect(18, 3, 2, 10, 2, '#D7E0E4');
  fillRect(18, 11, 5, 1, 5, '#5F7480');
  fillRect(18, 5, 4, 3, 3, '#D7AC61');
  fillRect(18, 4, 9, 3, 2, '#58B5A6');

  // Tile 19: Modern mini-fridge bottom
  fillRect(19, 2, 0, 12, 15, '#273B46');
  fillRect(19, 3, 0, 10, 13, '#A9B7BE');
  fillRect(19, 3, 0, 10, 1, '#5F7480');
  fillRect(19, 11, 3, 1, 6, '#5F7480');
  fillRect(19, 3, 13, 10, 2, '#17252E');

  // Tile 20: Coffee maker
  drawPattern(
    20,
    [
      '................',
      '................',
      '....mmmmmmm.....',
      '....mTTTTTm.....',
      '....mmmmmmm.....',
      '....mdddddm.....',
      '....mdccccm.....',
      '....mdcbbc......',
      '....mdcccc......',
      '....mmmmmmm.....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      m: hexToRgba('#273B46'),
      T: hexToRgba('#58B5A6'),
      d: hexToRgba('#17252E'),
      c: hexToRgba('#EEE7D5'),
      b: hexToRgba('#5A3825'),
    },
  );

  // Tile 21: Apartment Entrance Door Top
  fillRect(21, 0, 0, 16, 16, '#273B46');
  fillRect(21, 1, 1, 14, 15, '#6F5036');
  fillRect(21, 2, 2, 12, 14, '#8C6A4A');
  fillRect(21, 4, 4, 8, 9, '#7D5B3E');
  fillRect(21, 6, 6, 4, 4, '#58B5A6');

  // Tile 22: Apartment Entrance Door Bottom
  fillRect(22, 0, 0, 16, 16, '#273B46');
  fillRect(22, 1, 0, 14, 15, '#6F5036');
  fillRect(22, 2, 0, 12, 14, '#8C6A4A');
  fillRect(22, 4, 2, 8, 9, '#7D5B3E');
  fillRect(22, 11, 2, 2, 2, '#D7AC61');

  // Tile 23: Nova City transit map wall poster
  fillRect(23, 2, 2, 12, 10, '#273B46');
  fillRect(23, 3, 3, 10, 8, '#EEE7D5');
  fillRect(23, 4, 6, 8, 1, '#58B5A6');
  fillRect(23, 7, 4, 1, 6, '#D7AC61');
  fillRect(23, 9, 5, 3, 1, '#456B56');

  // Tile 24: Warm diagonal sunlight cast
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (x + y >= 4 && x + y <= 22) {
        setPx(24, x, y, hexToRgba('#EEE7D5', 36));
      }
    }
  }

  // Tile 25: Tall Monstera Leaf Canopy (Foreground)
  drawPattern(
    25,
    [
      '................',
      '.....gggg.......',
      '....gGGGGg......',
      '..ggGGffGGgg....',
      '.gGGGffffGGGg...',
      '.gGGffFFffGGg...',
      '..ggfFFFFfgg....',
      '....gGGGGg......',
      '...gGGffGGg.....',
      '....ggffgg......',
      '......ff........',
      '......ff........',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      g: hexToRgba('#456B56'),
      G: hexToRgba('#81AD79'),
      f: hexToRgba('#456B56'),
      F: hexToRgba('#58B5A6'),
    },
  );

  // Tile 26: Potted Floor Plant Base
  drawPattern(
    26,
    [
      '......ff........',
      '.....gGGg.......',
      '....gGGGGg......',
      '.....gggg.......',
      '......ff........',
      '....pppppp......',
      '...pPPPPPPp.....',
      '...pppppppp.....',
      '....pPPPPp......',
      '....pPPPPp......',
      '....pPPPPp......',
      '.....pppp.......',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      g: hexToRgba('#456B56'),
      G: hexToRgba('#81AD79'),
      f: hexToRgba('#456B56'),
      p: hexToRgba('#7A442E'),
      P: hexToRgba('#B56B49'),
    },
  );

  // Tile 27: Interactive sparkle
  drawPattern(
    27,
    [
      '................',
      '................',
      '.......t........',
      '......tTt.......',
      '.....tTTTt......',
      '....tTTtTTt.....',
      '.....tTTTt......',
      '......tTt.......',
      '.......t........',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    {
      t: hexToRgba('#EEE7D5'),
      T: hexToRgba('#58B5A6'),
    },
  );

  fs.writeFileSync(dstPath, PNG.sync.write(png));
  return { width: png.width, height: png.height, cols: 8, rows: 4, tileCount: 32 };
}

function createTraceWorldExtrasTileset(dstPath) {
  const { png, fillRect, drawPattern } = makeTileHelper(8, 4);

  // Tile 0: Corporate Lobby Marble Tile A
  fillRect(0, 0, 0, 16, 16, '#D8C8A8');
  fillRect(0, 0, 0, 16, 1, '#BFA984');
  fillRect(0, 0, 0, 1, 16, '#BFA984');
  fillRect(0, 3, 4, 4, 1, '#EEE7D5');
  fillRect(0, 10, 11, 3, 1, '#EEE7D5');

  // Tile 1: Corporate Lobby Marble Tile B (Slate Trim)
  fillRect(1, 0, 0, 16, 16, '#273B46');
  fillRect(1, 1, 1, 14, 14, '#344C59');
  fillRect(1, 0, 0, 16, 1, '#17252E');
  fillRect(1, 0, 0, 1, 16, '#17252E');

  // Tile 2: Engineering Dept Warm Carpet Tile
  fillRect(2, 0, 0, 16, 16, '#2F4652');
  fillRect(2, 0, 0, 16, 1, '#233640');
  fillRect(2, 0, 0, 1, 16, '#233640');
  fillRect(2, 4, 4, 1, 1, '#3E5A68');
  fillRect(2, 12, 12, 1, 1, '#3E5A68');

  // Tile 3: Security Dept Dark SOC Tactical Tile
  fillRect(3, 0, 0, 16, 16, '#1B2B35');
  fillRect(3, 0, 0, 16, 1, '#111D24');
  fillRect(3, 0, 0, 1, 16, '#111D24');
  fillRect(3, 2, 2, 12, 12, '#1F313C');

  // Tile 4: Corporate Wall Face (Cool Slate + Teal Trim)
  fillRect(4, 0, 0, 16, 11, '#BFC9CE');
  fillRect(4, 0, 0, 16, 2, '#D7DFE3');
  fillRect(4, 0, 11, 16, 1, '#58B5A6');
  fillRect(4, 0, 12, 16, 3, '#273B46');
  fillRect(4, 0, 15, 16, 1, '#17252E');

  // Tile 5: Security Wall Face (Dark Midnight + Amber Trim)
  fillRect(5, 0, 0, 16, 11, '#273B46');
  fillRect(5, 0, 0, 16, 2, '#344E5C');
  fillRect(5, 0, 11, 16, 1, '#D7AC61');
  fillRect(5, 0, 12, 16, 3, '#17252E');
  fillRect(5, 0, 15, 16, 1, '#0E171D');

  // Tile 6: Reception Desk Left/Mid/Right (6=left, 7=mid, 8=right)
  fillRect(6, 0, 1, 16, 14, '#273B46');
  fillRect(6, 1, 2, 15, 4, '#EEE7D5');
  fillRect(6, 1, 6, 15, 1, '#58B5A6');
  fillRect(6, 1, 7, 15, 7, '#6F5036');

  fillRect(7, 0, 1, 16, 14, '#273B46');
  fillRect(7, 0, 2, 16, 4, '#EEE7D5');
  fillRect(7, 0, 6, 16, 1, '#58B5A6');
  fillRect(7, 0, 7, 16, 7, '#6F5036');
  fillRect(7, 4, 9, 8, 3, '#58B5A6');

  fillRect(8, 0, 1, 16, 14, '#273B46');
  fillRect(8, 0, 2, 15, 4, '#EEE7D5');
  fillRect(8, 0, 6, 15, 1, '#58B5A6');
  fillRect(8, 0, 7, 15, 7, '#6F5036');

  // Tile 9: ACME LABS Wall Crest (Left half) & Tile 10 (Right half)
  fillRect(9, 1, 2, 15, 11, '#17252E');
  fillRect(9, 2, 3, 14, 9, '#273B46');
  fillRect(9, 4, 5, 2, 5, '#58B5A6');
  fillRect(9, 8, 5, 6, 5, '#EEE7D5');

  fillRect(10, 0, 2, 15, 11, '#17252E');
  fillRect(10, 0, 3, 14, 9, '#273B46');
  fillRect(10, 2, 5, 5, 5, '#EEE7D5');
  fillRect(10, 9, 5, 4, 5, '#D7AC61');

  // Tile 11: Whiteboard Left & Tile 12: Whiteboard Right
  fillRect(11, 1, 2, 15, 12, '#273B46');
  fillRect(11, 2, 3, 14, 9, '#EEE7D5');
  fillRect(11, 4, 5, 5, 3, '#58B5A6');
  fillRect(11, 10, 6, 5, 1, '#D7AC61');
  fillRect(11, 4, 9, 10, 1, '#273B46');

  fillRect(12, 0, 2, 15, 12, '#273B46');
  fillRect(12, 0, 3, 14, 9, '#EEE7D5');
  fillRect(12, 2, 5, 6, 4, '#456B56');
  fillRect(12, 9, 6, 4, 1, '#D7AC61');
  fillRect(12, 2, 10, 10, 1, '#58B5A6');

  // Tile 13: Evidence Board Left & Tile 14: Evidence Board Right
  fillRect(13, 1, 2, 15, 12, '#5C402B');
  fillRect(13, 2, 3, 14, 10, '#B0855B');
  fillRect(13, 3, 4, 4, 4, '#EEE7D5');
  fillRect(13, 9, 5, 5, 4, '#D8C8A8');
  fillRect(13, 6, 6, 10, 1, '#C94A4A'); // red thread!

  fillRect(14, 0, 2, 15, 12, '#5C402B');
  fillRect(14, 0, 3, 14, 10, '#B0855B');
  fillRect(14, 2, 4, 5, 4, '#17252E');
  fillRect(14, 3, 5, 3, 2, '#58B5A6');
  fillRect(14, 9, 7, 4, 4, '#D7AC61');
  fillRect(14, 0, 6, 9, 1, '#C94A4A');

  // Tile 15: Server Rack Top & Tile 16: Server Rack Bottom
  fillRect(15, 2, 1, 12, 15, '#17252E');
  fillRect(15, 3, 2, 10, 13, '#273B46');
  fillRect(15, 4, 3, 8, 2, '#17252E');
  fillRect(15, 5, 3, 1, 1, '#58B5A6');
  fillRect(15, 7, 3, 1, 1, '#D7AC61');
  fillRect(15, 4, 7, 8, 2, '#17252E');
  fillRect(15, 5, 7, 1, 1, '#58B5A6');
  fillRect(15, 4, 11, 8, 2, '#17252E');
  fillRect(15, 10, 11, 1, 1, '#81AD79');

  fillRect(16, 2, 0, 12, 15, '#17252E');
  fillRect(16, 3, 0, 10, 13, '#273B46');
  fillRect(16, 4, 1, 8, 2, '#17252E');
  fillRect(16, 5, 1, 1, 1, '#D7AC61');
  fillRect(16, 4, 5, 8, 2, '#17252E');
  fillRect(16, 9, 5, 1, 1, '#58B5A6');
  fillRect(16, 4, 9, 8, 3, '#111D24');

  // Tile 17: Security Wall Multi-Monitor Display
  fillRect(17, 1, 2, 14, 11, '#17252E');
  fillRect(17, 2, 3, 5, 4, '#213B47');
  fillRect(17, 3, 4, 3, 1, '#58B5A6');
  fillRect(17, 9, 3, 5, 4, '#213B47');
  fillRect(17, 10, 4, 3, 1, '#D7AC61');
  fillRect(17, 2, 8, 12, 4, '#1B2D36');
  fillRect(17, 3, 9, 8, 1, '#81AD79');
  fillRect(17, 3, 11, 5, 1, '#58B5A6');

  // Tile 18: Company Noticeboard
  fillRect(18, 1, 2, 14, 12, '#273B46');
  fillRect(18, 2, 3, 12, 10, '#456B56');
  fillRect(18, 3, 4, 4, 4, '#EEE7D5');
  fillRect(18, 9, 4, 4, 5, '#D7AC61');
  fillRect(18, 4, 9, 5, 3, '#D8C8A8');

  // Tile 19: Old Framed Company Photograph
  fillRect(19, 3, 3, 10, 9, '#6F5036');
  fillRect(19, 4, 4, 8, 7, '#D8C8A8');
  fillRect(19, 5, 6, 6, 3, '#273B46');
  fillRect(19, 6, 5, 1, 2, '#D7AC61');
  fillRect(19, 9, 5, 1, 2, '#58B5A6');

  // Tile 20: Restricted Operations Door Top & Tile 21: Bottom
  fillRect(20, 0, 0, 16, 16, '#17252E');
  fillRect(20, 1, 1, 14, 15, '#273B46');
  fillRect(20, 3, 3, 10, 13, '#394D59');
  fillRect(20, 6, 5, 4, 3, '#C94A4A'); // red lock badge

  fillRect(21, 0, 0, 16, 16, '#17252E');
  fillRect(21, 1, 0, 14, 15, '#273B46');
  fillRect(21, 3, 0, 10, 14, '#394D59');
  fillRect(21, 11, 2, 2, 3, '#D7AC61');

  // Tile 22: Department Doorway (Glass & Teal Frame) Top & Tile 23: Bottom
  fillRect(22, 0, 0, 16, 16, '#273B46');
  fillRect(22, 2, 1, 12, 15, '#58B5A6');
  fillRect(22, 3, 2, 10, 14, '#88C4BE');
  fillRect(22, 5, 4, 6, 4, '#EEE7D5');

  fillRect(23, 0, 0, 16, 16, '#273B46');
  fillRect(23, 2, 0, 12, 15, '#58B5A6');
  fillRect(23, 3, 0, 10, 14, '#88C4BE');
  fillRect(23, 11, 2, 1, 5, '#17252E');

  // Tile 24: Department Nav Plaque Left (SEC) & Tile 25: Right (ENG)
  fillRect(24, 2, 4, 12, 8, '#17252E');
  fillRect(24, 3, 5, 10, 6, '#273B46');
  fillRect(24, 4, 7, 3, 2, '#D7AC61');
  fillRect(24, 8, 7, 4, 2, '#EEE7D5');

  fillRect(25, 2, 4, 12, 8, '#17252E');
  fillRect(25, 3, 5, 10, 6, '#273B46');
  fillRect(25, 4, 7, 4, 2, '#EEE7D5');
  fillRect(25, 9, 7, 3, 2, '#58B5A6');

  // Tile 26: Directional Street Signpost
  drawPattern(
    26,
    [
      '................',
      '......pppp......',
      '..bbbbbbbbbbbb..',
      '..bTTTTTTTTTTb..',
      '..bbbbbbbbbbbb..',
      '....bAAAAAAb....',
      '....bbbbbbbb....',
      '.......pp.......',
      '.......pp.......',
      '.......pp.......',
      '.......pp.......',
      '.......pp.......',
      '.......pp.......',
      '......pppp......',
      '................',
      '................',
    ],
    {
      p: hexToRgba('#273B46'),
      b: hexToRgba('#17252E'),
      T: hexToRgba('#58B5A6'),
      A: hexToRgba('#D7AC61'),
    },
  );

  // Tile 27: Byte & Bean Café Sign
  fillRect(27, 1, 3, 14, 10, '#6F5036');
  fillRect(27, 2, 4, 12, 8, '#17252E');
  fillRect(27, 4, 6, 3, 4, '#D7AC61');
  fillRect(27, 8, 6, 4, 2, '#EEE7D5');
  fillRect(27, 8, 9, 4, 1, '#58B5A6');

  // Tile 28: Water Cooler / Office Dispenser
  fillRect(28, 4, 1, 8, 5, '#7BC4D4');
  fillRect(28, 5, 2, 2, 3, '#BCEAF2');
  fillRect(28, 4, 6, 8, 9, '#EEE7D5');
  fillRect(28, 5, 7, 6, 3, '#D8C8A8');
  fillRect(28, 6, 8, 1, 1, '#58B5A6');
  fillRect(28, 9, 8, 1, 1, '#C94A4A');

  // Tile 29: Printer / Archive Terminal
  fillRect(29, 2, 3, 12, 11, '#273B46');
  fillRect(29, 3, 4, 10, 4, '#D8C8A8');
  fillRect(29, 4, 2, 8, 2, '#EEE7D5'); // paper tray
  fillRect(29, 3, 9, 10, 4, '#455D6B');
  fillRect(29, 10, 9, 2, 1, '#58B5A6');

  // Tile 30: Player Workstation Desk Placard (glowing teal outline)
  fillRect(30, 1, 1, 14, 14, '#58B5A6', 50);
  fillRect(30, 2, 2, 12, 12, '#58B5A6', 30);

  // Tile 31: Solid dark roof/wall cap for exteriors
  fillRect(31, 0, 0, 16, 16, '#17252E');
  fillRect(31, 0, 13, 16, 3, '#273B46');

  fs.writeFileSync(dstPath, PNG.sync.write(png));
  return { width: png.width, height: png.height, cols: 8, rows: 4, tileCount: 32 };
}

function createTraceItemIconsTileset(dstPath) {
  const cols = 8;
  const rows = 4;
  const png = new PNG({ width: cols * 16, height: rows * 16 });

  const setPx = (tileIdx, lx, ly, rgba) => {
    const col = tileIdx % cols;
    const row = Math.floor(tileIdx / cols);
    const gx = col * 16 + lx;
    const gy = row * 16 + ly;
    if (gx < 0 || gy < 0 || gx >= png.width || gy >= png.height) return;
    const idx = (gy * png.width + gx) * 4;
    png.data[idx] = rgba[0];
    png.data[idx + 1] = rgba[1];
    png.data[idx + 2] = rgba[2];
    png.data[idx + 3] = rgba[3];
  };

  const drawPattern = (tileIdx, rowsStr, legend) => {
    for (let y = 0; y < 16; y++) {
      const line = rowsStr[y] || '';
      for (let x = 0; x < 16; x++) {
        const ch = line[x];
        if (ch && ch !== '.' && legend[ch]) {
          setPx(tileIdx, x, y, legend[ch]);
        }
      }
    }
  };

  const P = {
    b: hexToRgba('#17252E'),
    s: hexToRgba('#273B46'),
    m: hexToRgba('#4A6E82'),
    t: hexToRgba('#58B5A6'),
    a: hexToRgba('#D7AC61'),
    c: hexToRgba('#EEE7D5'),
    d: hexToRgba('#D8C8A8'),
    g: hexToRgba('#81AD79'),
    f: hexToRgba('#456B56'),
    r: hexToRgba('#C94A4A'),
  };

  // 0: Acme Employee ID Badge
  drawPattern(
    0,
    [
      '................',
      '......bbbb......',
      '.....bttttb.....',
      '......bbbb......',
      '..bbbbbbbbbbbb..',
      '.bccccccccccccb.',
      '.bcssssbccccccb.',
      '.bcsaacbttttccb.',
      '.bcsaacbccccccb.',
      '.bcssssbddddccb.',
      '.bcbbbbddddddcb.',
      '.bccccccccccctb.',
      '.bccccccccccccb.',
      '..bbbbbbbbbbbb..',
      '................',
      '................',
    ],
    P,
  );

  // 1: Personal Laptop
  drawPattern(
    1,
    [
      '................',
      '................',
      '..bbbbbbbbbbbb..',
      '.bssssssssssssb.',
      '.bsbbbbbbbbbbsb.',
      '.bsbttttttttbsb.',
      '.bsbtccttttcbbsb',
      '.bsbtccctttbbsb.',
      '.bsbttttttttbsb.',
      '.bsbbbbbbbbbbsb.',
      '.bssssssssssssb.',
      'bssssssssssssssb',
      'bmmmmmssssmmmmmb',
      'bbbbbbbbbbbbbbbb',
      '................',
      '................',
    ],
    P,
  );

  // 2: Smartphone
  drawPattern(
    2,
    [
      '................',
      '....bbbbbbbb....',
      '...bssssssssb...',
      '...bsbbbbbbbs...',
      '...bsbttttbbs...',
      '...bsbtcccbbs...',
      '...bsbtcccbbs...',
      '...bsbtaaabbs...',
      '...bsbttttbbs...',
      '...bsbssssbbs...',
      '...bsbbbbbbbs...',
      '...bsssbbsssb...',
      '...bssssssssb...',
      '....bbbbbbbb....',
      '................',
      '................',
    ],
    P,
  );

  // 3: Engineering Notebook
  drawPattern(
    3,
    [
      '................',
      '...bbbbbbbbbb...',
      '..bssttttttttb..',
      '..baattttttttb..',
      '..bsstcccccccb..',
      '..bsstctttcccb..',
      '..baatcccccccb..',
      '..bsstctttcccb..',
      '..bsstcccccccb..',
      '..baatdddddddb..',
      '..bssttttttttb..',
      '..bssttttttttb..',
      '..bssttttttttb..',
      '...bbbbbbbbbb...',
      '................',
      '................',
    ],
    P,
  );

  // 4: Acme Welcome Letter
  drawPattern(
    4,
    [
      '................',
      '................',
      '.bbbbbbbbbbbbbb.',
      'bccccccccccccccb',
      'bccbccccccccbccb',
      'bcccbbccccbbcccb',
      'bcccccbttbcccccb',
      'bccccbtaatbccccb',
      'bcccccbttbcccccb',
      'bccccccccccccccb',
      'bcddddddddddddcb',
      'bcddddddddddddcb',
      '.bbbbbbbbbbbbbb.',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 5: Office Access Card
  drawPattern(
    5,
    [
      '................',
      '................',
      '.bbbbbbbbbbbbbb.',
      'bssssssssssssssb',
      'bsbbbbbbbbbbbbbs',
      'bsaaaaaaaaaaaabs',
      'bsbbbbbbbbbbbbbs',
      'bssssssssssssssb',
      'bsaaasssssssggbs',
      'bsaaasssssssssbs',
      'bssssssssssssssb',
      'bttttttttttttttb',
      '.bbbbbbbbbbbbbb.',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 6: Starter Python Toolkit
  drawPattern(
    6,
    [
      '................',
      '.....bbbbbb.....',
      '....bssssssb....',
      '.bbbbbbbbbbbbbb.',
      'bttttttttttttttb',
      'bttbbttttttbbttb',
      'bttbttttttttbttb',
      'bbbbbbbbbbbbbbbb',
      'bssssssssssssssb',
      'bsccssstttssccsb',
      'bsscssstttssscsb',
      'bssssssssssssssb',
      'bbbbbbbbbbbbbbbb',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 7: Starter Investigation Notebook (Security)
  drawPattern(
    7,
    [
      '................',
      '...bbbbbbbbbb...',
      '..bsaaaaaaaaab..',
      '..btcccccccccb..',
      '..bsacbbbbbccb..',
      '..bsacbtttbccb..',
      '..btacbtctbccb..',
      '..bsacbtttbccb..',
      '..bsacbbbbbccb..',
      '..btacddddbccb..',
      '..bsaaaaaabccb..',
      '..bsaaaaaaaaab..',
      '..bsaaaaaaaaab..',
      '...bbbbbbbbbb...',
      '................',
      '................',
    ],
    P,
  );

  // 8: Python Software Tool Module (Microchip)
  drawPattern(
    8,
    [
      '................',
      '....b..b..b..b..',
      '..bbbbbbbbbbbb..',
      '..bssssssssssb..',
      '.bbssttttttssbb.',
      '..bsstccccstsb..',
      '.bbsstctactssbb.',
      '..bsstccccstsb..',
      '.bbssttttttssbb.',
      '..bssssssssssb..',
      '..bbbbbbbbbbbb..',
      '....b..b..b..b..',
      '................',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 9: Security Audit Tool (Amber Shield)
  drawPattern(
    9,
    [
      '................',
      '....bbbbbbbb....',
      '..bbaaaaaaaabb..',
      '.baccccccccccab.',
      '.bacttttttttcab.',
      '.bactbssssbtcbb.',
      '.bactbsaaastcab.',
      '.bactbssssbtcab.',
      '..bacttttttcab..',
      '..baaccccccabb..',
      '...bbaaaaaabb...',
      '....bbaaaabb....',
      '.....bbaabb.....',
      '......bbbb......',
      '................',
      '................',
    ],
    P,
  );

  // 10: Technical Log / Printout
  drawPattern(
    10,
    [
      '................',
      '..bbbbbbbbbbbb..',
      '.bccccccccccccb.',
      '.bctttcbccccccb.',
      '.bccccccccccccb.',
      '.bcaaabccbbbbcb.',
      '.bccccccccccccb.',
      '.bctttcbcccccbb.',
      '.bccccccccccccb.',
      '.bcbbbbcccaaabb.',
      '.bccccccccccccb.',
      '.bcddddddddddcb.',
      '..bbbbbbbbbbbb..',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 11: Official Document / File
  drawPattern(
    11,
    [
      '................',
      '...bbbbbbbb.....',
      '..bddddddddbb...',
      '.bdddddddddddb..',
      '.bdccccccccccb..',
      '.bdccbbbbbcccb..',
      '.bdccccccccccb..',
      '.bdccbbbbbcccb..',
      '.bdccccccccccb..',
      '.bdccrrrcccccb..',
      '.bdccrrrcccccb..',
      '.bdddddddddddb..',
      '..bbbbbbbbbbbb..',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 12: Photograph / Surveillance Still
  drawPattern(
    12,
    [
      '................',
      '.bbbbbbbbbbbbbb.',
      'bccccccccccccccb',
      'bcbbbbbbbbbbbbcb',
      'bcbssssttssssbcb',
      'bcbseessssseebcb',
      'bcbsaassssaasbcb',
      'bcbssssssssssbcb',
      'bcbbbbbbbbbbbbcb',
      'bccccccccccccccb',
      'bccddddddddddccb',
      'bccccccccccccccb',
      '.bbbbbbbbbbbbbb.',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 13: Clearance Key / Credential
  drawPattern(
    13,
    [
      '................',
      '................',
      '...bbbbbb.......',
      '..baaaaaab......',
      '.baabbbbaab.....',
      '.bab....babbbbb.',
      '.bab....baaaaabb',
      '.baabbbbaabbbabb',
      '..baaaaaab..babb',
      '...bbbbbb...babb',
      '.............bb.',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    P,
  );

  // 14: Mystery Record / MIRROR Fragment Disk
  drawPattern(
    14,
    [
      '................',
      '..bbbbbbbbbbbb..',
      '.bssssssssssssb.',
      '.bscbbbbbbbbcsb.',
      '.bsbttttttttbsb.',
      '.bsbtrrrrrrtbsb.',
      '.bsbtccccccctsb.',
      '.bsbtccccccctsb.',
      '.bsbttttttttbsb.',
      '.bscbbbbbbbbcsb.',
      '.bssssssssssssb.',
      '.bsssddddddsssb.',
      '..bbbbbbbbbbbb..',
      '................',
      '................',
      '................',
    ],
    P,
  );

  fs.writeFileSync(dstPath, PNG.sync.write(png));
  return { width: png.width, height: png.height, cols, rows, tileCount: cols * rows };
}

function createSystemPortrait(dstPath, colorHex) {
  const out = new PNG({ width: 32, height: 32 });
  const bg = hexToRgba('#17252E');
  const border = hexToRgba(colorHex);
  const inner = hexToRgba('#EEE7D5');
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; x++) {
      const idx = (y * 32 + x) * 4;
      const isBorder = x <= 1 || y <= 1 || x >= 30 || y >= 30;
      const isGlyph = x >= 8 && x <= 23 && (y === 9 || y === 15 || y === 21);
      const col = isBorder ? border : isGlyph ? inner : bg;
      out.data[idx] = col[0];
      out.data[idx + 1] = col[1];
      out.data[idx + 2] = col[2];
      out.data[idx + 3] = 255;
    }
  }
  fs.writeFileSync(dstPath, PNG.sync.write(out));
}

// Run tileset & UI packing
const indoorsStats = packSpritesheet(
  path.join(SOURCE_DIR, 'kenney-indoors', 'Tilesheets', 'roguelikeIndoor_transparent.png'),
  path.join(TILESETS_DIR, 'kenney-indoors-packed.png'),
  16,
  16,
  1,
  0,
);

const cityDst = path.join(TILESETS_DIR, 'kenney-modern-city-packed.png');
fs.copyFileSync(
  path.join(SOURCE_DIR, 'kenney-modern-city', 'Tilemap', 'tilemap_packed.png'),
  cityDst,
);
const cityPng = PNG.sync.read(fs.readFileSync(cityDst));

const uiStats = packSpritesheet(
  path.join(SOURCE_DIR, 'kenney-pixel-ui', 'Spritesheet', 'UIpackSheet_transparent.png'),
  path.join(UI_DIR, 'kenney-pixel-ui-packed.png'),
  16,
  16,
  2,
  0,
);

const extrasStats = createTraceExtrasTileset(path.join(TILESETS_DIR, 'trace-apartment-extras.png'));
const worldExtrasStats = createTraceWorldExtrasTileset(
  path.join(TILESETS_DIR, 'trace-world-extras.png'),
);
const itemIconsStats = createTraceItemIconsTileset(path.join(UI_DIR, 'trace-item-icons.png'));

const workerBaseSrc = path.join(
  SOURCE_DIR,
  'puny-characters-extended',
  'Puny-Characters',
  'Human-Worker-Cyan.png',
);
const workerRedSrc = path.join(
  SOURCE_DIR,
  'puny-characters-extended',
  'Puny-Characters',
  'Human-Worker-Red.png',
);

const HAIR_DARK = ['#443530', '#392C28', '#332724', '#2A201D', '#1F1816', '#15100F'];
const HAIR_SILVER = ['#C8D2D8', '#AAB6BE', '#9CA8B0', '#84929C', '#5C6A74', '#36424A'];
const HAIR_AUBURN = ['#B55D3C', '#9E4E31', '#8F462C', '#7A3A24', '#5A2918', '#3B1B10'];
const HAIR_BLONDE = ['#DFBE6F', '#CCA95A', '#BA974C', '#9E7E3C', '#755B27', '#4D3B18'];
const HAIR_BROWN = ['#AA5A33', '#8C4D2B', '#84482A', '#754227', '#51301E', '#2F1E16'];

const characterDefs = [
  {
    id: 'player-python',
    role: 'Player (Python Engineer)',
    src: workerBaseSrc,
    portrait: 'portrait-player-python.png',
    palette: {
      outfitLight: '#007966',
      outfitMid: '#004F43',
      outfitDark: '#002E27',
      hair: HAIR_BROWN,
      bgAccent: '#58B5A6',
    },
  },
  {
    id: 'player-security',
    role: 'Player (Cybersecurity Engineer)',
    src: workerRedSrc,
    portrait: 'portrait-player-security.png',
    palette: {
      outfitLight: '#C0392B',
      outfitMid: '#8F291F',
      outfitDark: '#591812',
      hair: HAIR_BROWN,
      bgAccent: '#D7AC61',
    },
  },
  {
    id: 'npc-caretaker',
    role: 'Arthur Vance (Building Caretaker)',
    src: workerBaseSrc,
    portrait: 'portrait-arthur.png',
    palette: {
      outfitLight: '#5D8B70',
      outfitMid: '#456B56',
      outfitDark: '#273B46',
      hair: HAIR_SILVER,
      bgAccent: '#81AD79',
    },
  },
  {
    id: 'npc-adrian',
    role: 'Adrian Cole (Senior Python Engineer)',
    src: workerBaseSrc,
    portrait: 'portrait-adrian.png',
    palette: {
      outfitLight: '#4A6E82',
      outfitMid: '#2E4A59',
      outfitDark: '#17252E',
      hair: HAIR_DARK,
      bgAccent: '#58B5A6',
    },
  },
  {
    id: 'npc-maya',
    role: 'Maya Chen (Backend Engineer)',
    src: workerBaseSrc,
    portrait: 'portrait-maya.png',
    palette: {
      outfitLight: '#D7AC61',
      outfitMid: '#A67E3B',
      outfitDark: '#694E1F',
      hair: HAIR_DARK,
      bgAccent: '#D7AC61',
    },
  },
  {
    id: 'npc-elena',
    role: 'Elena Ward (Senior Security Engineer)',
    src: workerBaseSrc,
    portrait: 'portrait-elena.png',
    palette: {
      outfitLight: '#3C596B',
      outfitMid: '#273B46',
      outfitDark: '#17252E',
      hair: HAIR_AUBURN,
      bgAccent: '#58B5A6',
    },
  },
  {
    id: 'npc-daniel',
    role: 'Daniel Brooks (Security Analyst)',
    src: workerBaseSrc,
    portrait: 'portrait-daniel.png',
    palette: {
      outfitLight: '#81AD79',
      outfitMid: '#456B56',
      outfitDark: '#284233',
      hair: HAIR_BLONDE,
      bgAccent: '#81AD79',
    },
  },
  {
    id: 'npc-evelyn',
    role: 'Evelyn Hart (Acme Labs Receptionist)',
    src: workerBaseSrc,
    portrait: 'portrait-evelyn.png',
    palette: {
      outfitLight: '#58B5A6',
      outfitMid: '#377E73',
      outfitDark: '#1E4C45',
      hair: HAIR_AUBURN,
      bgAccent: '#58B5A6',
    },
  },
  {
    id: 'npc-marcus',
    role: 'Marcus Vale (Operations Director)',
    src: workerBaseSrc,
    portrait: 'portrait-marcus.png',
    palette: {
      outfitLight: '#324552',
      outfitMid: '#21303A',
      outfitDark: '#121C22',
      hair: HAIR_SILVER,
      bgAccent: '#D7AC61',
    },
  },
  {
    id: 'npc-citizen-a',
    role: 'Nova City Citizen (Iris Patel)',
    src: workerBaseSrc,
    portrait: 'portrait-citizen-a.png',
    palette: {
      outfitLight: '#73A26C',
      outfitMid: '#4D7347',
      outfitDark: '#2D4529',
      hair: HAIR_DARK,
      skin: ['#D8A074', '#BA7E52', '#8E5834'],
      bgAccent: '#81AD79',
    },
  },
  {
    id: 'npc-citizen-b',
    role: 'Nova City Citizen (Omar Reyes)',
    src: workerBaseSrc,
    portrait: 'portrait-citizen-b.png',
    palette: {
      outfitLight: '#B87A4B',
      outfitMid: '#8C5932',
      outfitDark: '#59361C',
      hair: HAIR_BROWN,
      bgAccent: '#D7AC61',
    },
  },
  {
    id: 'npc-citizen-c',
    role: 'Nova City Citizen (Nora Cho)',
    src: workerBaseSrc,
    portrait: 'portrait-citizen-c.png',
    palette: {
      outfitLight: '#6F889C',
      outfitMid: '#4A6070',
      outfitDark: '#2B3B47',
      hair: HAIR_DARK,
      bgAccent: '#58B5A6',
    },
  },
  {
    id: 'npc-citizen-d',
    role: 'Nova City Citizen (Samir Gupta)',
    src: workerBaseSrc,
    portrait: 'portrait-citizen-d.png',
    palette: {
      outfitLight: '#C98A4B',
      outfitMid: '#966330',
      outfitDark: '#5C3B1A',
      hair: HAIR_DARK,
      skin: ['#D8A074', '#BA7E52', '#8E5834'],
      bgAccent: '#D7AC61',
    },
  },
];

const spriteManifestEntries = characterDefs.map((def) => {
  const spriteDst = path.join(SPRITES_DIR, `${def.id}.png`);
  const portraitDst = path.join(PORTRAITS_DIR, def.portrait);
  const stats = createCharacterVariant(def.src, spriteDst, portraitDst, def.palette);
  return {
    id: def.id,
    role: def.role,
    path: `/assets/sprites/${def.id}.png`,
    portraitPath: `/assets/portraits/${def.portrait}`,
    source: 'https://opengameart.org/content/puny-characters (palette-adapted for TRACE)',
    author: 'Shade (adapted by TRACE Project)',
    license: 'CC0 1.0 (OpenGameArt listing; zip archive had no embedded License.txt)',
    width: stats.width,
    height: stats.height,
    frameWidth: 32,
    frameHeight: 32,
    margin: 0,
    spacing: 0,
    columns: 24,
    rows: 8,
    animations: {
      idle_down: [0],
      walk_down: [1, 2, 3, 4],
      idle_right: [48],
      walk_right: [49, 50, 51, 52],
      idle_up: [96],
      walk_up: [97, 98, 99, 100],
      idle_left: [144],
      walk_left: [145, 146, 147, 148],
    },
  };
});

createSystemPortrait(path.join(PORTRAITS_DIR, 'portrait-system.png'), '#58B5A6');

// Retain licenses
const licenseCopies = [
  ['kenney-indoors/License.txt', 'kenney-roguelike-indoors-LICENSE.txt'],
  ['kenney-characters/License.txt', 'kenney-roguelike-characters-LICENSE.txt'],
  ['kenney-pixel-ui/License.txt', 'kenney-pixel-ui-pack-LICENSE.txt'],
];
for (const [relSrc, dstName] of licenseCopies) {
  const fullSrc = path.join(SOURCE_DIR, relSrc);
  if (fs.existsSync(fullSrc)) {
    fs.copyFileSync(fullSrc, path.join(LICENSES_DIR, dstName));
  }
}

const manifest = {
  version: 3,
  generatedAt: new Date().toISOString(),
  tilesets: [
    {
      id: 'kenney-indoors',
      path: '/assets/tilesets/kenney-indoors-packed.png',
      source: 'https://kenney.nl/assets/roguelike-indoors',
      author: 'Kenney Vleugels (Kenney.nl)',
      license: 'CC0 1.0 Public Domain',
      licensePath: '/assets/licenses/kenney-roguelike-indoors-LICENSE.txt',
      width: indoorsStats.width,
      height: indoorsStats.height,
      tileWidth: 16,
      tileHeight: 16,
      margin: 0,
      spacing: 0,
      columns: indoorsStats.cols,
      rows: indoorsStats.rows,
      notes: 'Normalized from roguelikeIndoor_transparent.png (458x305, 1px spacing removed).',
    },
    {
      id: 'kenney-modern-city',
      path: '/assets/tilesets/kenney-modern-city-packed.png',
      source: 'https://kenney.nl/assets/roguelike-modern-city',
      author: 'Kenney Vleugels (Kenney.nl)',
      license: 'CC0 1.0 Public Domain',
      width: cityPng.width,
      height: cityPng.height,
      tileWidth: 16,
      tileHeight: 16,
      margin: 0,
      spacing: 0,
      columns: Math.floor(cityPng.width / 16),
      rows: Math.floor(cityPng.height / 16),
      notes: 'From Tilemap/tilemap_packed.png (Roguelike Modern City 2.0).',
    },
    {
      id: 'trace-apartment-extras',
      path: '/assets/tilesets/trace-apartment-extras.png',
      source: 'Original TRACE pixel art (authored in TRACE official palette)',
      author: 'TRACE Project',
      license: 'CC0 1.0 / Project Original',
      width: extrasStats.width,
      height: extrasStats.height,
      tileWidth: 16,
      tileHeight: 16,
      margin: 0,
      spacing: 0,
      columns: extrasStats.cols,
      rows: extrasStats.rows,
      notes: 'Original 16x16 oak floors, apartment drywall, laptop, Acme ID badge, smart-door, and Nova City dusk window.',
    },
    {
      id: 'trace-world-extras',
      path: '/assets/tilesets/trace-world-extras.png',
      source: 'Original TRACE pixel art (authored in TRACE official palette)',
      author: 'TRACE Project',
      license: 'CC0 1.0 / Project Original',
      width: worldExtrasStats.width,
      height: worldExtrasStats.height,
      tileWidth: 16,
      tileHeight: 16,
      margin: 0,
      spacing: 0,
      columns: worldExtrasStats.cols,
      rows: worldExtrasStats.rows,
      notes: 'Original 16x16 lobby marble, corporate/SOC tiles, reception desk, ACME crest, whiteboard, evidence board, server racks, and restricted doors.',
    },
  ],
  spritesheets: spriteManifestEntries,
  ui: [
    {
      id: 'kenney-pixel-ui',
      path: '/assets/ui/kenney-pixel-ui-packed.png',
      source: 'https://kenney.nl/assets/pixel-ui-pack',
      author: 'Kenney & Lynn Evers',
      license: 'CC0 1.0 Public Domain',
      licensePath: '/assets/licenses/kenney-pixel-ui-pack-LICENSE.txt',
      width: uiStats.width,
      height: uiStats.height,
      tileWidth: 16,
      tileHeight: 16,
      margin: 0,
      spacing: 0,
      columns: uiStats.cols,
      rows: uiStats.rows,
    },
    {
      id: 'trace-item-icons',
      path: '/assets/ui/trace-item-icons.png',
      source: 'Original TRACE pixel art (authored in TRACE official palette)',
      author: 'TRACE Project',
      license: 'CC0 1.0 / Project Original',
      width: itemIconsStats.width,
      height: itemIconsStats.height,
      tileWidth: 16,
      tileHeight: 16,
      margin: 0,
      spacing: 0,
      columns: itemIconsStats.cols,
      rows: itemIconsStats.rows,
      notes: 'Original 16x16 pixel-art item, software tool, and evidence category icons.',
    },
  ],
};

fs.writeFileSync(path.join(ASSETS_DIR, 'asset-manifest.json'), JSON.stringify(manifest, null, 2));
console.log('TRACE assets normalized successfully:', {
  spritesCount: spriteManifestEntries.length,
  worldExtrasStats,
  itemIconsStats,
});
