import { Scene, Textures } from 'phaser';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { registerCharacterAnimations } from '@/game/systems/characterAnimations';
import { useGameStore } from '@/stores/gameStore';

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
        this.load.image(
            'kenney-indoors',
            resolveAssetUrl('/assets/tilesets/kenney-indoors-packed.png'),
        );
        this.load.image(
            'kenney-modern-city',
            resolveAssetUrl('/assets/tilesets/kenney-modern-city-packed.png'),
        );
        this.load.image(
            'trace-apartment-extras',
            resolveAssetUrl('/assets/tilesets/trace-apartment-extras.png'),
        );

        this.load.spritesheet(
            'player-python',
            resolveAssetUrl('/assets/sprites/player-python.png'),
            {
                frameWidth: 32,
                frameHeight: 32,
            },
        );
        this.load.spritesheet(
            'player-security',
            resolveAssetUrl('/assets/sprites/player-security.png'),
            {
                frameWidth: 32,
                frameHeight: 32,
            },
        );
        this.load.spritesheet(
            'npc-caretaker',
            resolveAssetUrl('/assets/sprites/npc-caretaker.png'),
            {
                frameWidth: 32,
                frameHeight: 32,
            },
        );
    }

    create(): void {
        const textureKeys = [
            'kenney-indoors',
            'kenney-modern-city',
            'trace-apartment-extras',
            'player-python',
            'player-security',
            'npc-caretaker',
        ];
        for (const key of textureKeys) {
            if (this.textures.exists(key)) {
                this.textures.get(key).setFilter(Textures.FilterMode.NEAREST);
            }
        }

        registerCharacterAnimations(this.anims, 'player-python');
        registerCharacterAnimations(this.anims, 'player-security');
        registerCharacterAnimations(this.anims, 'npc-caretaker');

        const screen = useGameStore.getState().screen;
        if (screen === 'playing') {
            this.scene.start('ApartmentScene');
        } else {
            this.scene.start('MenuBackdropScene');
        }
    }
}
