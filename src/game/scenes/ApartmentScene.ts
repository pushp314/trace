import { Input, Physics, Scene, Tilemaps } from 'phaser';
import { CAREERS } from '@/content/careers';
import {
    APARTMENT_HEIGHT,
    APARTMENT_INTERACTABLES,
    APARTMENT_MAP,
    APARTMENT_WIDTH,
    EMPLOYEE_ID_TILE_GID,
    FIRST_GID,
    getTile,
    TILE_SIZE,
} from '@/content/maps/apartmentMap';
import { APARTMENT_DIALOGUES, APARTMENT_NPCS } from '@/content/npcs/apartmentNpcs';
import { EventBus } from '@/game/EventBus';
import { registerCharacterAnimations } from '@/game/systems/characterAnimations';
import {
    computeDepthFromY,
    computeNormalizedVelocity,
    findNearestInteractable,
    resolveFacingDirection,
} from '@/game/systems/movement';
import { useGameStore } from '@/stores/gameStore';
import type { DialogueSequence, Direction } from '@/types/game';

const PLAYER_SPEED = 78;
const POSITION_SYNC_INTERVAL_MS = 450;

export class ApartmentScene extends Scene {
    private player!: Physics.Arcade.Sprite;
    private playerSpriteKey = 'player-python';
    private facing: Direction = 'down';
    private caretaker!: Physics.Arcade.Sprite;
    private employeeIdSprite: Phaser.GameObjects.Sprite | null = null;
    private promptContainer!: Phaser.GameObjects.Container;
    private promptText!: Phaser.GameObjects.Text;
    private promptBg!: Phaser.GameObjects.Rectangle;

    private keys!: {
        w: Input.Keyboard.Key;
        a: Input.Keyboard.Key;
        s: Input.Keyboard.Key;
        d: Input.Keyboard.Key;
        up: Input.Keyboard.Key;
        down: Input.Keyboard.Key;
        left: Input.Keyboard.Key;
        right: Input.Keyboard.Key;
        e: Input.Keyboard.Key;
        enter: Input.Keyboard.Key;
    };

    private lastSyncedPos = { x: 0, y: 0, facing: 'down' as Direction };
    private syncElapsedMs = 0;
    private activeTargetId: string | null = null;
    private lastAllowWorldInput: boolean | null = null;
    private storeUnsubscribe: (() => void) | null = null;

    constructor() {
        super('ApartmentScene');
    }

    create(): void {
        const state = useGameStore.getState();
        this.playerSpriteKey = CAREERS[state.career].spriteKey;
        this.facing = state.playerPosition.facing;

        registerCharacterAnimations(this.anims, this.playerSpriteKey);
        registerCharacterAnimations(this.anims, 'npc-caretaker');

        // Load Tiled-compatible Apartment JSON map into Phaser tilemap cache
        if (this.cache.tilemap.exists('apartment-map')) {
            this.cache.tilemap.remove('apartment-map');
        }
        this.cache.tilemap.add('apartment-map', {
            format: Tilemaps.Formats.TILED_JSON,
            data: APARTMENT_MAP,
        });

        const map = this.make.tilemap({ key: 'apartment-map' });
        const indoorsTileset = map.addTilesetImage(
            'kenney-indoors',
            'kenney-indoors',
            16,
            16,
            0,
            0,
        );
        const extrasTileset = map.addTilesetImage(
            'trace-apartment-extras',
            'trace-apartment-extras',
            16,
            16,
            0,
            0,
        );

        const tilesets = [indoorsTileset, extrasTileset].filter(
            (ts): ts is Tilemaps.Tileset => ts !== null,
        );

        const groundLayer = map.createLayer('ground', tilesets, 0, 0);
        groundLayer?.setDepth(0);

        const decorativeLayer = map.createLayer('decorative', tilesets, 0, 0);
        decorativeLayer?.setDepth(10);

        const foregroundLayer = map.createLayer('foreground', tilesets, 0, 0);
        foregroundLayer?.setDepth(10000);

        // Static collision bodies from collision tile layer
        const colliders = this.physics.add.staticGroup();
        const collisionLayer = APARTMENT_MAP.layers.find((l) => l.name === 'collision');
        if (collisionLayer) {
            for (let ty = 0; ty < APARTMENT_HEIGHT; ty++) {
                for (let tx = 0; tx < APARTMENT_WIDTH; tx++) {
                    if (getTile(collisionLayer.data, tx, ty) > 0) {
                        const blocker = this.add.rectangle(
                            tx * TILE_SIZE + TILE_SIZE / 2,
                            ty * TILE_SIZE + TILE_SIZE / 2,
                            TILE_SIZE,
                            TILE_SIZE,
                        );
                        blocker.setVisible(false);
                        this.physics.add.existing(blocker, true);
                        colliders.add(blocker);
                    }
                }
            }
        }

        // Spawn Collectible Employee ID Badge on nightstand if not yet collected
        if (!state.collectedItems.includes('acme_employee_id')) {
            const localTileIdx = EMPLOYEE_ID_TILE_GID - FIRST_GID.extras;
            const tex = this.textures.get('trace-apartment-extras');
            if (!tex.has('emp-id-badge')) {
                const col = localTileIdx % 8;
                const row = Math.floor(localTileIdx / 8);
                tex.add('emp-id-badge', 0, col * 16, row * 16, 16, 16);
            }

            this.employeeIdSprite = this.add
                .sprite(
                    3 * TILE_SIZE + 8,
                    2 * TILE_SIZE + 5,
                    'trace-apartment-extras',
                    'emp-id-badge',
                )
                .setDepth(computeDepthFromY(2 * TILE_SIZE + 16, 5));

            this.tweens.add({
                targets: this.employeeIdSprite,
                y: 2 * TILE_SIZE + 3,
                duration: 950,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
            });
        }

        // Spawn Caretaker NPC (Arthur Vance)
        const caretakerDef = APARTMENT_NPCS[0];
        this.caretaker = this.physics.add
            .sprite(
                caretakerDef.tileX * TILE_SIZE + 8,
                caretakerDef.tileY * TILE_SIZE + 12,
                caretakerDef.spriteKey,
                144,
            )
            .setOrigin(0.5, 23 / 32)
            .setImmovable(true);
        this.caretaker.setBodySize(12, 8).setOffset(10, 16);
        this.caretaker.setDepth(computeDepthFromY(this.caretaker.y));
        this.caretaker.play(`${caretakerDef.spriteKey}-idle-${caretakerDef.facing}`);

        // Spawn Player
        this.player = this.physics.add
            .sprite(state.playerPosition.x, state.playerPosition.y, this.playerSpriteKey, 0)
            .setOrigin(0.5, 23 / 32)
            .setCollideWorldBounds(true);
        this.player.setBodySize(10, 8).setOffset(11, 16);
        this.player.setDepth(computeDepthFromY(this.player.y));
        this.player.play(`${this.playerSpriteKey}-idle-${this.facing}`);

        this.lastSyncedPos = { ...state.playerPosition };

        this.physics.world.setBounds(
            0,
            0,
            APARTMENT_WIDTH * TILE_SIZE,
            APARTMENT_HEIGHT * TILE_SIZE,
        );
        this.physics.add.collider(this.player, colliders);
        this.physics.add.collider(this.player, this.caretaker);

        // Camera setup for 384x216 viewport over 384x288 apartment
        this.cameras.main.setBounds(
            0,
            0,
            APARTMENT_WIDTH * TILE_SIZE,
            APARTMENT_HEIGHT * TILE_SIZE,
        );
        this.cameras.main.startFollow(this.player, true, 0.16, 0.16);
        this.cameras.main.setRoundPixels(true);

        // World-space compact [E] indicator badge above active interactable
        this.promptBg = this.add
            .rectangle(0, 0, 18, 12, 0x17252e, 0.94)
            .setStrokeStyle(1, 0x58b5a6)
            .setOrigin(0.5, 1);
        this.promptText = this.add
            .text(0, -2, 'E', {
                fontFamily: 'monospace',
                fontSize: '7px',
                color: '#D7AC61',
                resolution: 2,
            })
            .setOrigin(0.5, 1);
        this.promptContainer = this.add
            .container(0, 0, [this.promptBg, this.promptText])
            .setDepth(15000)
            .setVisible(false);

        // Input setup
        if (this.input.keyboard) {
            this.keys = {
                w: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.W, false),
                a: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.A, false),
                s: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.S, false),
                d: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.D, false),
                up: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.UP, false),
                down: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.DOWN, false),
                left: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.LEFT, false),
                right: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.RIGHT, false),
                e: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.E, false),
                enter: this.input.keyboard.addKey(Input.Keyboard.KeyCodes.ENTER, false),
            };

            const onInteractKey = () => {
                const current = useGameStore.getState();
                if (
                    current.screen === 'playing' &&
                    current.activeOverlay === 'none' &&
                    this.activeTargetId
                ) {
                    this.triggerInteraction(this.activeTargetId);
                }
            };
            this.input.keyboard.on('keydown-E', onInteractKey);
            this.input.keyboard.on('keydown-ENTER', onInteractKey);

            this.syncKeyboardLock();
        }

        // Subscribe to store changes for Employee ID removal & input lock
        this.storeUnsubscribe = useGameStore.subscribe((next) => {
            if (next.collectedItems.includes('acme_employee_id') && this.employeeIdSprite) {
                this.employeeIdSprite.destroy();
                this.employeeIdSprite = null;
            }
            this.syncKeyboardLock();
        });

        this.events.once('shutdown', this.handleShutdown, this);
        this.events.once('destroy', this.handleShutdown, this);

        EventBus.emit('current-scene-ready', this);

        // Wake-up opening narrative on first entry
        if (!state.storyProgress.wokeUp) {
            this.time.delayedCall(300, () => {
                const current = useGameStore.getState();
                if (current.screen === 'playing' && !current.storyProgress.wokeUp) {
                    current.markWokeUp();
                    current.startDialogue(APARTMENT_DIALOGUES.wake_up_intro);
                }
            });
        }
    }

    private syncKeyboardLock(): void {
        if (!this.input.keyboard) return;
        const state = useGameStore.getState();
        const allowWorldInput = state.screen === 'playing' && state.activeOverlay === 'none';
        if (allowWorldInput === this.lastAllowWorldInput) return;
        this.lastAllowWorldInput = allowWorldInput;
        this.input.keyboard.resetKeys();
        this.input.keyboard.enabled = allowWorldInput;
        if (!allowWorldInput && this.player?.body) {
            this.player.setVelocity(0, 0);
            this.player.play(`${this.playerSpriteKey}-idle-${this.facing}`, true);
        }
    }

    private handleShutdown(): void {
        if (this.player) {
            useGameStore.getState().updatePlayerPosition(
                {
                    x: Math.round(this.player.x),
                    y: Math.round(this.player.y),
                    facing: this.facing,
                },
                true,
            );
        }
        this.storeUnsubscribe?.();
        this.storeUnsubscribe = null;
    }

    update(_time: number, delta: number): void {
        const state = useGameStore.getState();
        if (state.screen !== 'playing' || state.activeOverlay !== 'none') {
            if (this.player.body) {
                this.player.setVelocity(0, 0);
                this.player.play(`${this.playerSpriteKey}-idle-${this.facing}`, true);
            }
            this.promptContainer.setVisible(false);
            state.setInteractionPrompt(null);
            return;
        }

        const left = this.keys.a.isDown || this.keys.left.isDown;
        const right = this.keys.d.isDown || this.keys.right.isDown;
        const up = this.keys.w.isDown || this.keys.up.isDown;
        const down = this.keys.s.isDown || this.keys.down.isDown;

        const { vx, vy } = computeNormalizedVelocity(left, right, up, down, PLAYER_SPEED);
        this.player.setVelocity(vx, vy);

        if (vx !== 0 || vy !== 0) {
            this.facing = resolveFacingDirection(vx, vy, this.facing);
            this.player.play(`${this.playerSpriteKey}-walk-${this.facing}`, true);
        } else {
            this.player.play(`${this.playerSpriteKey}-idle-${this.facing}`, true);
        }

        this.player.setDepth(computeDepthFromY(this.player.y));

        // Sync position periodically (avoid per-frame React churn)
        this.syncElapsedMs += delta;
        const roundedX = Math.round(this.player.x);
        const roundedY = Math.round(this.player.y);
        const moved =
            roundedX !== this.lastSyncedPos.x ||
            roundedY !== this.lastSyncedPos.y ||
            this.facing !== this.lastSyncedPos.facing;

        if (moved && (this.syncElapsedMs >= POSITION_SYNC_INTERVAL_MS || (vx === 0 && vy === 0))) {
            this.syncElapsedMs = 0;
            this.lastSyncedPos = { x: roundedX, y: roundedY, facing: this.facing };
            state.updatePlayerPosition(this.lastSyncedPos, vx === 0 && vy === 0);
        }

        // Detect nearest interactable
        const candidates = this.buildInteractableCandidates(
            state.collectedItems.includes('acme_employee_id'),
        );
        const nearest = findNearestInteractable(
            this.player.x,
            this.player.y,
            this.facing,
            candidates,
            28,
        );

        if (nearest) {
            this.activeTargetId = nearest.id;
            this.promptText.setText('E');
            this.promptContainer.setPosition(
                Math.min(384 - 14, Math.max(14, nearest.x)),
                Math.max(16, nearest.y - 10),
            );
            this.promptContainer.setVisible(true);
            state.setInteractionPrompt({
                targetId: nearest.id,
                label: nearest.label,
                worldX: nearest.x,
                worldY: nearest.y,
            });
        } else {
            this.activeTargetId = null;
            this.promptContainer.setVisible(false);
            state.setInteractionPrompt(null);
        }
    }

    private buildInteractableCandidates(idCollected: boolean) {
        const list: Array<{ id: string; label: string; x: number; y: number }> = [
            {
                id: 'npc_caretaker',
                label: 'Talk: Arthur Vance',
                x: this.caretaker.x,
                y: this.caretaker.y,
            },
        ];

        for (const spot of APARTMENT_INTERACTABLES) {
            if (spot.id === 'item_employee_id' && idCollected) {
                continue;
            }
            const w = spot.widthTiles ?? 1;
            const h = spot.heightTiles ?? 1;
            list.push({
                id: spot.id,
                label: spot.label,
                x: spot.tileX * TILE_SIZE + (w * TILE_SIZE) / 2,
                y: spot.tileY * TILE_SIZE + (h * TILE_SIZE) / 2,
            });
        }

        return list;
    }

    private triggerInteraction(targetId: string): void {
        const store = useGameStore.getState();

        // Persist position right before opening UI/dialogue
        store.updatePlayerPosition(
            {
                x: Math.round(this.player.x),
                y: Math.round(this.player.y),
                facing: this.facing,
            },
            true,
        );

        if (targetId === 'item_employee_id') {
            store.collectItem('acme_employee_id');
            return;
        }

        if (targetId === 'laptop_workstation') {
            store.setOverlay('messages');
            return;
        }

        if (targetId === 'npc_caretaker') {
            // Turn caretaker toward player
            const dx = this.player.x - this.caretaker.x;
            const dy = this.player.y - this.caretaker.y;
            const npcDir: Direction =
                Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
            this.caretaker.play(`npc-caretaker-idle-${npcDir}`, true);

            if (!store.storyProgress.talkedToCaretaker) {
                store.startDialogue(APARTMENT_DIALOGUES.caretaker_first_meeting, () => {
                    useGameStore.getState().completeObjective('speak_to_caretaker');
                });
            } else if (store.storyProgress.collectedId && store.storyProgress.readMessages) {
                store.startDialogue(APARTMENT_DIALOGUES.caretaker_follow_up_ready);
            } else {
                store.startDialogue(APARTMENT_DIALOGUES.caretaker_follow_up_incomplete);
            }
            return;
        }

        if (targetId === 'entrance_door') {
            const missing: string[] = [];
            if (!store.completedObjectives.includes('collect_employee_id')) {
                missing.push('collect your Employee ID from the bedroom nightstand');
            }
            if (!store.completedObjectives.includes('inspect_messages')) {
                missing.push('inspect your messages on your laptop');
            }
            if (!store.completedObjectives.includes('speak_to_caretaker')) {
                missing.push('speak to Arthur Vance, the building caretaker');
            }

            if (missing.length > 0) {
                const reminder: DialogueSequence = {
                    id: 'door_locked_reminder',
                    startNodeId: 'rem_1',
                    nodes: {
                        rem_1: {
                            id: 'rem_1',
                            speaker: 'Apartment Door',
                            speakerRole: 'Before Heading Out',
                            text: `Hold on—before leaving for Acme Labs, I still need to ${missing.join(', and ')}.`,
                        },
                    },
                };
                store.startDialogue(reminder);
                return;
            }

            store.completeLeaveApartment();
            return;
        }

        const spot = APARTMENT_INTERACTABLES.find((s) => s.id === targetId);
        if (spot?.dialogueId && APARTMENT_DIALOGUES[spot.dialogueId]) {
            store.startDialogue(APARTMENT_DIALOGUES[spot.dialogueId]);
        }
    }
}
