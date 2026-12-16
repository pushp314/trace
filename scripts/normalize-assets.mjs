import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const ROOT = process.cwd();
const ASSETS_DIR = path.join(ROOT, 'public', 'assets');
const SOURCE_DIR = path.join(ASSETS_DIR, 'source');

const TILESETS_DIR = path.join(ASSETS_DIR, 'tilesets');
const SPRITES_DIR = path.join(ASSETS_DIR, 'sprites');
const UI_DIR = path.join(ASSETS_DIR, 'ui');
const LICENSES_DIR = path.join(ASSETS_DIR, 'licenses');

for (const dir of [TILESETS_DIR, SPRITES_DIR, UI_DIR, LICENSES_DIR]) {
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

function createCaretakerSprite(srcPath, dstPath) {
  const png = PNG.sync.read(fs.readFileSync(srcPath));
  const remap = new Map([
    // Tunic cyan -> Forest / Sage workwear
    ['007966', [93, 139, 112]],
    ['004f43', [69, 107, 86]],
    ['002e27', [39, 59, 70]],
    // Hair brown -> Silver-grey caretaker hair
    ['aa5a33', [200, 210, 216]],
    ['8c4d2b', [170, 182, 190]],
    ['84482a', [156, 168, 176]],
    ['754227', [132, 146, 156]],
    ['51301e', [92, 106, 116]],
    ['2f1e16', [54, 66, 74]],
  ]);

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

  fs.writeFileSync(dstPath, PNG.sync.write(png));
  return { width: png.width, height: png.height };
}

function createTraceExtrasTileset(dstPath) {
  // 8x4 grid of 16x16 tiles = 128x64
  const cols = 8;
  const rows = 4;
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

  // Tile 1: Warm oak hardwood floor B (subtle knot/grain variation)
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

  // Tile 6: Divider wall horizontal top (slim partition)
  fillRect(6, 0, 0, 16, 16, '#17252E');
  fillRect(6, 0, 2, 16, 8, '#273B46');
  fillRect(6, 0, 10, 16, 4, '#D8C8A8');
  fillRect(6, 0, 14, 16, 2, '#6F5036');

  // Tile 7: Divider wall vertical column (clean vertical slate/midnight trim, no horizontal bands)
  fillRect(7, 0, 0, 16, 16, '#17252E');
  fillRect(7, 2, 0, 12, 16, '#273B46');
  fillRect(7, 3, 0, 1, 16, '#354D5B');
  fillRect(7, 12, 0, 1, 16, '#1D2D37');

  // Tile 8: Glowing dual-monitor workstation (transparent overlay)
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

  // Tile 9: Glowing laptop (transparent overlay for wooden desk)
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

  // Tile 10: Desk accessories (coffee mug + notebook)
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

  // Tile 13: Soft ambient warm light patch (floor/foreground)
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
  fillRect(14, 7, 2, 2, 14, '#3D5666'); // mullion

  // Tile 15: Nova City Dusk Window (Sill)
  fillRect(15, 0, 0, 16, 16, '#D8C8A8');
  fillRect(15, 0, 11, 16, 5, '#6F5036');
  fillRect(15, 1, 0, 14, 10, '#273B46');
  fillRect(15, 2, 0, 12, 8, '#1E313D');
  fillRect(15, 7, 0, 2, 8, '#3D5666');
  fillRect(15, 1, 8, 14, 3, '#EEE7D5'); // sill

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
  fillRect(18, 5, 4, 3, 3, '#D7AC61'); // sticky note!
  fillRect(18, 4, 9, 3, 2, '#58B5A6'); // magnet/note

  // Tile 19: Modern mini-fridge bottom
  fillRect(19, 2, 0, 12, 15, '#273B46');
  fillRect(19, 3, 0, 10, 13, '#A9B7BE');
  fillRect(19, 3, 0, 10, 1, '#5F7480');
  fillRect(19, 11, 3, 1, 6, '#5F7480');
  fillRect(19, 3, 13, 10, 2, '#17252E');

  // Tile 20: Coffee maker (transparent bg for kitchen counter)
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
  fillRect(21, 6, 6, 4, 4, '#58B5A6'); // door peep/smart badge reader

  // Tile 22: Apartment Entrance Door Bottom
  fillRect(22, 0, 0, 16, 16, '#273B46');
  fillRect(22, 1, 0, 14, 15, '#6F5036');
  fillRect(22, 2, 0, 12, 14, '#8C6A4A');
  fillRect(22, 4, 2, 8, 9, '#7D5B3E');
  fillRect(22, 11, 2, 2, 2, '#D7AC61'); // brass handle

  // Tile 23: Nova City transit map wall poster
  fillRect(23, 2, 2, 12, 10, '#273B46');
  fillRect(23, 3, 3, 10, 8, '#EEE7D5');
  fillRect(23, 4, 6, 8, 1, '#58B5A6');
  fillRect(23, 7, 4, 1, 6, '#D7AC61');
  fillRect(23, 9, 5, 3, 1, '#456B56');

  // Tile 24: Warm diagonal sunlight cast (floor overlay)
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

  // Tile 27: Interactive sparkle indicator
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
  return { width: png.width, height: png.height, cols, rows, tileCount: cols * rows };
}

// Run normalization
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

const pythonDst = path.join(SPRITES_DIR, 'player-python.png');
fs.copyFileSync(
  path.join(SOURCE_DIR, 'puny-characters-extended', 'Puny-Characters', 'Human-Worker-Cyan.png'),
  pythonDst,
);

const securityDst = path.join(SPRITES_DIR, 'player-security.png');
fs.copyFileSync(
  path.join(SOURCE_DIR, 'puny-characters-extended', 'Puny-Characters', 'Human-Worker-Red.png'),
  securityDst,
);

const caretakerStats = createCaretakerSprite(
  path.join(SOURCE_DIR, 'puny-characters-extended', 'Puny-Characters', 'Human-Worker-Cyan.png'),
  path.join(SPRITES_DIR, 'npc-caretaker.png'),
);

const extrasStats = createTraceExtrasTileset(
  path.join(TILESETS_DIR, 'trace-apartment-extras.png'),
);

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
  version: 1,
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
  ],
  spritesheets: [
    {
      id: 'player-python',
      path: '/assets/sprites/player-python.png',
      source: 'https://opengameart.org/content/puny-characters',
      author: 'Shade (OpenGameArt Puny Characters)',
      license: 'CC0 1.0 (OpenGameArt listing; zip archive had no embedded License.txt)',
      width: 768,
      height: 256,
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
    },
    {
      id: 'player-security',
      path: '/assets/sprites/player-security.png',
      source: 'https://opengameart.org/content/puny-characters',
      author: 'Shade (OpenGameArt Puny Characters)',
      license: 'CC0 1.0 (OpenGameArt listing; zip archive had no embedded License.txt)',
      width: 768,
      height: 256,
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
    },
    {
      id: 'npc-caretaker',
      path: '/assets/sprites/npc-caretaker.png',
      source: 'https://opengameart.org/content/puny-characters (palette-adapted for TRACE)',
      author: 'Shade (adapted by TRACE Project)',
      license: 'CC0 1.0',
      width: caretakerStats.width,
      height: caretakerStats.height,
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
    },
  ],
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
  ],
};

fs.writeFileSync(path.join(ASSETS_DIR, 'asset-manifest.json'), JSON.stringify(manifest, null, 2));
console.log('Assets normalized successfully:', {
  indoorsStats,
  city: { width: cityPng.width, height: cityPng.height },
  uiStats,
  extrasStats,
  caretakerStats,
});
