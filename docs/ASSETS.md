# TRACE — Asset Inventory & Manifest Plan

## 1. Art Direction Requirements

- **Base tile size**: `16x16` pixels
- **Logical viewport**: `384x216` pixels
- **Filtering / Scaling**: Nearest-neighbor texture filtering (`Phaser.Textures.FilterMode.NEAREST`), antialiasing disabled (`pixelArt: true`, `roundPixels: true`), responsive integer scaling
- **Character sprites**: 4-direction movement, idle and walk cycles (`32x32` frames anchored at feet `(0.5, 23/32)`), Y-sorted depth
- **Prohibitions**: No Pokémon/commercial game rips, no emoji sprites/objects, no plain colored rectangles as final environments

---

## 2. Normalized Game Assets (`public/assets/`)

Generated deterministically via `npm run assets:normalize` ([scripts/normalize-assets.mjs](../scripts/normalize-assets.mjs)) and indexed in [public/assets/asset-manifest.json](../public/assets/asset-manifest.json).

| Asset ID | Path | Source | Author & License | Geometry | Notes |
|---|---|---|---|---|---|
| `kenney-indoors` | `/assets/tilesets/kenney-indoors-packed.png` | https://kenney.nl/assets/roguelike-indoors | Kenney Vleugels — CC0 1.0 (`licenses/kenney-roguelike-indoors-LICENSE.txt`) | `432×288`, `16×16`, `27×18` grid, `0px` margin/spacing | Normalized from `roguelikeIndoor_transparent.png` (`1px` spacing removed) |
| `kenney-modern-city` | `/assets/tilesets/kenney-modern-city-packed.png` | https://kenney.nl/assets/roguelike-modern-city | Kenney Vleugels — CC0 1.0 | `592×448`, `16×16`, `37×28` grid, `0px` margin/spacing | From `Tilemap/tilemap_packed.png` |
| `trace-apartment-extras` | `/assets/tilesets/trace-apartment-extras.png` | Original TRACE pixel art | TRACE Project — CC0 1.0 / Project Original | `128×64`, `16×16`, `8×4` grid, `0px` margin/spacing | Oak hardwood floors, slate kitchen tile, apartment drywall, laptop/monitors, Employee ID badge, smart entrance door, Nova City dusk window, bookshelves, mini-fridge |
| `trace-world-extras` | `/assets/tilesets/trace-world-extras.png` | Original TRACE pixel art | TRACE Project — CC0 1.0 / Project Original | `128×64`, `16×16`, `8×4` grid, `0px` margin/spacing | Lobby marble, corporate/SOC carpet, reception desk, ACME signage, whiteboard, evidence board, server racks, restricted MIRR-0X door, café sign, workstation mat |
| `trace-item-icons` | `/assets/ui/trace-item-icons.png` | Original TRACE pixel art | TRACE Project — CC0 1.0 / Project Original | `128×64`, `16×16`, `8×4` grid, `0px` margin/spacing | Original 16×16 pixel-art item, badge, hardware, software tool, photograph, and evidence category icons |
| `kenney-pixel-ui` | `/assets/ui/kenney-pixel-ui-packed.png` | https://kenney.nl/assets/pixel-ui-pack | Kenney & Lynn Evers — CC0 1.0 (`licenses/kenney-pixel-ui-pack-LICENSE.txt`) | `480×528`, `16×16`, `30×33` grid, `0px` margin/spacing | Normalized from `UIpackSheet_transparent.png` (`2px` spacing removed) |
| `player-python` | `/assets/sprites/player-python.png` | https://opengameart.org/content/puny-characters | Shade — CC0 1.0 (note below) | `768×256`, `32×32`, `24×8` grid | From `Human-Worker-Cyan.png`; rows `0,2,4,6` for D/R/U/L, cols `0` idle, `1..4` walk |
| `player-security` | `/assets/sprites/player-security.png` | https://opengameart.org/content/puny-characters | Shade — CC0 1.0 (note below) | `768×256`, `32×32`, `24×8` grid | From `Human-Worker-Red.png`; rows `0,2,4,6` for D/R/U/L, cols `0` idle, `1..4` walk |
| `npc-*` (11 NPCs) | `/assets/sprites/npc-*.png` & `/assets/portraits/portrait-*.png` | https://opengameart.org/content/puny-characters (adapted) | Shade (palette-adapted by TRACE Project) — CC0 1.0 | `768×256` sheets (`32×32`) + `32×32` portraits | Distinct palette variants & portraits for Arthur Vance, Evelyn Hart, Marcus Vale, Adrian Cole, Maya Chen, Elena Ward, Daniel Brooks, and 4 Nova City citizens |

> **License Metadata Note**:
> - `kenney_roguelike-modern-city.zip` and `kenney_tiny-town.zip` include CC0 `Tilesheet.txt` / URL metadata without separate `License.txt` files; Kenney packs are distributed under CC0 1.0.
> - `puny-characters.zip` and `puny-charactersorcs_included.zip` did not include a bundled `License.txt` file inside the archive; the OpenGameArt listing (`https://opengameart.org/content/puny-characters`) is CC0 1.0 and should be retained alongside attribution.
> - `kenney_roguelike-characters.zip` (`License.txt` retained in `public/assets/licenses/`) contains static 1-pose character tiles (`roguelikeChar_transparent.png`) without 4-direction walk cycles, so `puny-characters` (`Human-Worker-*`) is used for animated characters.

---

## 3. Source Archives & Verification (`public/assets/source/`)

The extracted source archives are stored under `public/assets/source/` for reproducible asset normalization via `npm run assets:normalize`. All `1,317` normalized asset files under `public/assets/` are verified deterministically via `npm run assets:upload-r2` (`--dry-run`) for SHA-256 integrity prior to any Cloudflare R2 sync.
