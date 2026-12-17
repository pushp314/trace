import { Scene, Textures } from 'phaser';
import { registerCharacterAnimations } from '@/game/systems/characterAnimations';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';

const TILESET_ASSETS = [
    ['kenney-indoors', '/assets/tilesets/kenney-indoors-packed.png'],
    ['trace-apartment-extras', '/assets/tilesets/trace-apartment-extras.png'],
    ['kenney-modern-city', '/assets/tilesets/kenney-modern-city-packed.png'],
    ['trace-world-extras', '/assets/tilesets/trace-world-extras.png'],
] as const;

const SPRITE_ASSETS = [
    ['player-python', '/assets/sprites/player-python.png'],
    ['player-security', '/assets/sprites/player-security.png'],
    ['npc-caretaker', '/assets/sprites/npc-caretaker.png'],
    ['npc-adrian', '/assets/sprites/npc-adrian.png'],
    ['npc-maya', '/assets/sprites/npc-maya.png'],
    ['npc-elena', '/assets/sprites/npc-elena.png'],
    ['npc-daniel', '/assets/sprites/npc-daniel.png'],
    ['npc-evelyn', '/assets/sprites/npc-evelyn.png'],
    ['npc-marcus', '/assets/sprites/npc-marcus.png'],
    ['npc-citizen-a', '/assets/sprites/npc-citizen-a.png'],
    ['npc-citizen-b', '/assets/sprites/npc-citizen-b.png'],
    ['npc-citizen-c', '/assets/sprites/npc-citizen-c.png'],
    ['npc-citizen-d', '/assets/sprites/npc-citizen-d.png'],
] as const;

export class Preloader extends Scene {
    constructor() {
        super('Preloader');
    }

    init(): void {
        const cx = this.scale.width / 2;
        const cy = this.scale.height / 2;

        this.add.rectangle(cx, cy, this.scale.width, this.scale.height, 0x17252e);
        this.add.rectangle(cx, cy, 180, 14, 0x273b46).setStrokeStyle(1, 0x58b5a6);
        const bar = this.add.rectangle(cx - 86, cy, 4, 8, 0x58b5a6).setOrigin(0, 0.5);

        this.load.on('progress', (progress: number) => {
            bar.width = 4 + 168 * progress;
        });
    }

    preload(): void {
        for (const [key, path] of TILESET_ASSETS) {
            this.load.image(key, resolveAssetUrl(path));
        }
        for (const [key, path] of SPRITE_ASSETS) {
            this.load.spritesheet(key, resolveAssetUrl(path), {
                frameWidth: 32,
                frameHeight: 32,
            });
        }
    }

    create(): void {
        for (const [key] of TILESET_ASSETS) {
            if (this.textures.exists(key)) {
                this.textures.get(key).setFilter(Textures.FilterMode.NEAREST);
            }
        }

        for (const [key] of SPRITE_ASSETS) {
            if (this.textures.exists(key)) {
                this.textures.get(key).setFilter(Textures.FilterMode.NEAREST);
                registerCharacterAnimations(this.anims, key);
            }
        }

        const screen = useGameStore.getState().screen;
        if (screen === 'playing') {
            this.scene.start('WorldScene');
        } else {
            this.scene.start('MenuBackdropScene');
        }
    }
}
