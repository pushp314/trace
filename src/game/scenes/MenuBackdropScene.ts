import { Scene } from 'phaser';
import { registerCharacterAnimations } from '@/game/systems/characterAnimations';
import { computeDepthFromY } from '@/game/systems/movement';

const COLS = 24;
const ROWS = 14;

/**
 * Animated Nova City street corner using kenney-modern-city-packed.png (37 cols x 28 rows)
 * displayed behind the Main Menu and Character Selection overlays.
 */
export class MenuBackdropScene extends Scene {
    private strollers: Array<{
        sprite: Phaser.GameObjects.Sprite;
        shadow: Phaser.GameObjects.Ellipse;
        dir: 1 | -1;
        minX: number;
        maxX: number;
        speed: number;
    }> = [];

    constructor() {
        super('MenuBackdropScene');
    }

    create(): void {
        this.strollers = [];

        const tile = (c: number, r: number) => r * 37 + c;

        // Ground & Street grid (24x14)
        const groundData: number[][] = [];
        const decorData: number[][] = [];

        for (let y = 0; y < ROWS; y++) {
            const gRow: number[] = [];
            const dRow: number[] = [];
            for (let x = 0; x < COLS; x++) {
                let g = tile(6, 19); // default city sidewalk
                let d = -1;

                if (y <= 5) {
                    // Top buildings row
                    if (x <= 7) {
                        // Brick apartment block
                        if (y === 0) g = tile(1, 0);
                        else if (y === 1) g = tile(1, 1);
                        else if (y === 2) g = tile(1, 4);
                        else if (y === 3) g = tile(1, 6);
                        else if (y === 4) g = tile(1, 7);
                        else g = tile(1, 9);
                        if ((y === 3 || y === 4) && (x === 2 || x === 5)) {
                            d = tile(25, 16); // warm window
                        }
                        if (y === 5 && x === 3) {
                            d = tile(22, 22); // apartment door
                        }
                    } else if (x <= 15) {
                        // Modern glass Acme-style office tower
                        if (y === 0) g = tile(13, 0);
                        else if (y === 1) g = tile(13, 4);
                        else if (y === 2) g = tile(13, 5);
                        else if (y === 3) g = tile(13, 6);
                        else if (y === 4) g = tile(13, 7);
                        else g = tile(13, 11);
                    } else {
                        // Slate/sand midrise + park corner
                        if (x >= 20 && y >= 2) {
                            g = tile(0, 24); // city grass patch
                            if (y === 3 && x === 21) d = tile(31, 10);
                            if (y === 4 && x === 21) d = tile(31, 11);
                            if (y === 5 && x === 21) d = tile(31, 12);
                        } else {
                            // Warm sand-stone apartment building (cols 8..11)
                            if (y === 0) g = tile(9, 0);
                            else if (y === 1) g = tile(9, 4);
                            else if (y === 2) g = tile(9, 5);
                            else if (y === 3) g = tile(9, 6);
                            else if (y === 4) g = tile(9, 7);
                            else g = tile(9, 11);
                            if ((y === 3 || y === 4) && (x === 17 || x === 19)) {
                                d = tile(25, 16);
                            }
                        }
                    }
                } else if (y === 6 || y === 7 || y === 8) {
                    // Sidewalk promenade
                    g = x % 3 === 0 ? tile(6, 19) : tile(7, 19);
                    if (y === 6 && (x === 9 || x === 14 || x === 19)) {
                        d = tile(31, 12); // street planter bush
                    }
                } else if (y >= 9 && y <= 11) {
                    // Nova City Avenue (asphalt + crosswalk + dashed center line)
                    if (x === 11 || x === 12) {
                        g = tile(9, 22); // crosswalk stripe
                    } else if (y === 10 && x % 2 === 0) {
                        g = tile(10, 19); // dashed lane
                    } else {
                        g = tile(11, 19); // plain asphalt
                    }
                } else {
                    // Foreground sidewalk
                    g = tile(7, 20);
                    if (y === 13 && (x === 4 || x === 17)) {
                        d = tile(31, 12); // planter
                    }
                }

                gRow.push(g);
                dRow.push(d);
            }
            groundData.push(gRow);
            decorData.push(dRow);
        }

        const groundMap = this.make.tilemap({ data: groundData, tileWidth: 16, tileHeight: 16 });
        const cityTiles = groundMap.addTilesetImage(
            'kenney-modern-city',
            'kenney-modern-city',
            16,
            16,
            0,
            0,
        );
        if (cityTiles) {
            groundMap.createLayer(0, cityTiles, 0, 0)?.setDepth(0);
        }

        const decorMap = this.make.tilemap({ data: decorData, tileWidth: 16, tileHeight: 16 });
        const decorTiles = decorMap.addTilesetImage(
            'kenney-modern-city',
            'kenney-modern-city',
            16,
            16,
            0,
            0,
        );
        if (decorTiles) {
            decorMap.createLayer(0, decorTiles, 0, 0)?.setDepth(10);
        }

        // Subtle dusk atmosphere overlay
        this.add.rectangle(192, 108, 384, 216, 0x17252e, 0.28).setDepth(500);

        // Warm glowing window & streetlight accents
        const windowGlows = [
            { x: 40, y: 56 },
            { x: 88, y: 56 },
            { x: 184, y: 48 },
            { x: 216, y: 48 },
        ];
        for (const w of windowGlows) {
            const glow = this.add.rectangle(w.x, w.y, 14, 14, 0xd7ac61, 0.22).setDepth(20);
            this.tweens.add({
                targets: glow,
                alpha: { from: 0.14, to: 0.34 },
                duration: 2200 + Math.random() * 1200,
                yoyo: true,
                repeat: -1,
            });
        }
        for (const lx of [72, 168, 280]) {
            this.add.circle(lx, 128, 20, 0xd7ac61, 0.09).setDepth(15);
        }

        // Strolling pedestrians on the sidewalk
        registerCharacterAnimations(this.anims, 'player-python');
        registerCharacterAnimations(this.anims, 'npc-caretaker');

        const walker1 = this.add.sprite(64, 120, 'player-python', 48).setOrigin(0.5, 23 / 32);
        const shadow1 = this.add.ellipse(64, 121, 12, 5, 0x0b141a, 0.45);
        walker1.play('player-python-walk-right');

        const walker2 = this.add.sprite(310, 124, 'npc-caretaker', 144).setOrigin(0.5, 23 / 32);
        const shadow2 = this.add.ellipse(310, 125, 12, 5, 0x0b141a, 0.45);
        walker2.play('npc-caretaker-walk-left');

        this.strollers.push(
            { sprite: walker1, shadow: shadow1, dir: 1, minX: 32, maxX: 344, speed: 22 },
            { sprite: walker2, shadow: shadow2, dir: -1, minX: 40, maxX: 344, speed: 18 },
        );

        this.cameras.main.setBounds(0, 0, 384, 216);
        this.cameras.main.centerOn(192, 108);
    }

    update(_time: number, delta: number): void {
        const dt = delta / 1000;
        for (const st of this.strollers) {
            st.sprite.x += st.dir * st.speed * dt;
            if (st.sprite.x >= st.maxX && st.dir === 1) {
                st.dir = -1;
                const key = st.sprite.texture.key;
                st.sprite.play(`${key}-walk-left`, true);
            } else if (st.sprite.x <= st.minX && st.dir === -1) {
                st.dir = 1;
                const key = st.sprite.texture.key;
                st.sprite.play(`${key}-walk-right`, true);
            }
            st.sprite.setDepth(computeDepthFromY(st.sprite.y));
            st.shadow.setPosition(st.sprite.x, st.sprite.y + 1);
            st.shadow.setDepth(computeDepthFromY(st.sprite.y) - 1);
        }
    }
}
