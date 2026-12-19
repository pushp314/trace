import { Input, Physics, Scene, Tilemaps } from 'phaser';
import { CAREERS } from '@/content/careers';
import { WORLD_DIALOGUES } from '@/content/dialogues/worldDialogues';
import { EMPLOYEE_ID_TILE_GID } from '@/content/maps/apartmentMap';
import { FIRST_GID, getCell } from '@/content/maps/mapBuilder';
import { worldManager } from '@/content/maps/worldMaps';
import { WORLD_NPCS } from '@/content/npcs/worldNpcs';
import { getAutonomousCitizensInMap } from '@/features/living-world/AgentManager';
import { canPlayerEnterResidence } from '@/features/living-world/AgentScheduler';
import { getCitizenByNpcId } from '@/features/living-world/citizensCatalog';
import { EventBus } from '@/game/EventBus';
import { registerCharacterAnimations } from '@/game/systems/characterAnimations';
import { evaluateDialogueCondition } from '@/game/systems/DialogueEngine';
import {
    computeDepthFromY,
    computeNormalizedVelocity,
    findNearestInteractable,
    resolveFacingDirection,
} from '@/game/systems/movement';
import { useGameStore } from '@/stores/gameStore';
import type {
    DialogueSequence,
    Direction,
    NpcWaypoint,
    TransitionZone,
    WorldMapDefinition,
} from '@/types/game';

const PLAYER_SPEED = 86;
const POSITION_SYNC_INTERVAL_MS = 450;

interface SpawnedNpc {
    npcId: string;
    name: string;
    spriteKey: string;
    sprite: Physics.Arcade.Sprite;
    shadow: Phaser.GameObjects.Ellipse;
    facing: Direction;
    interactionRadius: number;
    waypoints?: NpcWaypoint[];
    waypointIndex: number;
    pauseRemainingMs: number;
}

export class WorldScene extends Scene {
    private mapDef!: WorldMapDefinition;
    private player!: Physics.Arcade.Sprite;
    private playerShadow!: Phaser.GameObjects.Ellipse;
    private playerSpriteKey = 'player-python';
    private facing: Direction = 'down';
    private npcs: SpawnedNpc[] = [];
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
    };

    private lastSyncedPos = { x: 0, y: 0, facing: 'down' as Direction };
    private syncElapsedMs = 0;
    private activeTargetId: string | null = null;
    private lastAllowWorldInput: boolean | null = null;
    private transitionLock = false;
    private portalBlockedCooldownMs = 0;
    private storeUnsubscribe: (() => void) | null = null;

    constructor() {
        super('WorldScene');
    }

    create(): void {
        const state = useGameStore.getState();
        this.mapDef = worldManager.getMap(state.currentMap);
        this.playerSpriteKey = CAREERS[state.career].spriteKey;
        this.facing = state.playerPosition.facing;
        this.npcs = [];
        this.employeeIdSprite = null;
        this.transitionLock = false;
        this.portalBlockedCooldownMs = 0;
        this.lastAllowWorldInput = null;

        registerCharacterAnimations(this.anims, this.playerSpriteKey);

        const cacheKey = `map-${this.mapDef.id}`;
        if (this.cache.tilemap.exists(cacheKey)) {
            this.cache.tilemap.remove(cacheKey);
        }
        this.cache.tilemap.add(cacheKey, {
            format: Tilemaps.Formats.TILED_JSON,
            data: this.mapDef.tiledMap,
        });

        const map = this.make.tilemap({ key: cacheKey });
        const tilesets = this.mapDef.tiledMap.tilesets
            .map((ts) => map.addTilesetImage(ts.name, ts.name, 16, 16, 0, 0))
            .filter((ts): ts is Tilemaps.Tileset => ts !== null);

        map.createLayer('ground', tilesets, 0, 0)?.setDepth(0);
        map.createLayer('terrain', tilesets, 0, 0)?.setDepth(5);
        map.createLayer('structures', tilesets, 0, 0)?.setDepth(10);
        map.createLayer('decorations', tilesets, 0, 0)?.setDepth(15);
        map.createLayer('foreground', tilesets, 0, 0)?.setDepth(10000);

        // Build static collision grid
        const colliders = this.physics.add.staticGroup();
        const collisionLayer = this.mapDef.tiledMap.layers.find((l) => l.name === 'collision');
        const ts = this.mapDef.tileSize;
        if (collisionLayer) {
            for (let ty = 0; ty < this.mapDef.height; ty++) {
                for (let tx = 0; tx < this.mapDef.width; tx++) {
                    if (
                        getCell(
                            collisionLayer.data,
                            this.mapDef.width,
                            this.mapDef.height,
                            tx,
                            ty,
                        ) > 0
                    ) {
                        const blocker = this.add.rectangle(
                            tx * ts + ts / 2,
                            ty * ts + ts / 2,
                            ts,
                            ts,
                        );
                        blocker.setVisible(false);
                        this.physics.add.existing(blocker, true);
                        colliders.add(blocker);
                    }
                }
            }
        }

        // Spawn collectible Employee ID in apartment if uncollected
        if (this.mapDef.id === 'apartment' && !state.collectedItems.includes('acme_employee_id')) {
            const localTileIdx = EMPLOYEE_ID_TILE_GID - FIRST_GID.extras;
            const tex = this.textures.get('trace-apartment-extras');
            if (!tex.has('emp-id-badge')) {
                const col = localTileIdx % 8;
                const row = Math.floor(localTileIdx / 8);
                tex.add('emp-id-badge', 0, col * 16, row * 16, 16, 16);
            }

            this.employeeIdSprite = this.add
                .sprite(3 * ts + 8, 2 * ts + 5, 'trace-apartment-extras', 'emp-id-badge')
                .setDepth(computeDepthFromY(2 * ts + 16, 5));

            this.tweens.add({
                targets: this.employeeIdSprite,
                y: 2 * ts + 3,
                duration: 950,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut',
            });
        }

        // Spawn NPCs
        const evalCtx = {
            career: state.career,
            completedObjectives: state.completedObjectives,
            collectedItems: state.collectedItems,
            discoveredLocations: state.discoveredLocations,
            storyProgress: state.storyProgress,
            selectedChoices: state.selectedChoices,
        };

        const spawnedNpcIds = new Set<string>();

        for (const placement of this.mapDef.npcs) {
            if (placement.condition && !evaluateDialogueCondition(placement.condition, evalCtx)) {
                continue;
            }
            const citizenId = getCitizenByNpcId(placement.npcId);
            if (
                citizenId &&
                evalCtx.completedObjectives.includes('speak_to_colleague') &&
                state.livingWorld.agents[citizenId].currentLocation !== this.mapDef.id
            ) {
                continue;
            }
            const npcDef = WORLD_NPCS[placement.npcId];
            if (!npcDef) continue;

            spawnedNpcIds.add(npcDef.id);
            registerCharacterAnimations(this.anims, npcDef.spriteKey);

            const npcSprite = this.physics.add
                .sprite(placement.tileX * ts + 8, placement.tileY * ts + 12, npcDef.spriteKey, 0)
                .setOrigin(0.5, 23 / 32)
                .setImmovable(true);
            npcSprite.setBodySize(12, 8).setOffset(10, 16);
            npcSprite.setDepth(computeDepthFromY(npcSprite.y));
            npcSprite.play(`${npcDef.spriteKey}-idle-${placement.facing}`);
            const npcShadow = this.add
                .ellipse(npcSprite.x, npcSprite.y + 1, 11, 5, 0x0b141a, 0.38)
                .setDepth(computeDepthFromY(npcSprite.y) - 1);

            this.npcs.push({
                npcId: npcDef.id,
                name: npcDef.name,
                spriteKey: npcDef.spriteKey,
                sprite: npcSprite,
                shadow: npcShadow,
                facing: placement.facing,
                interactionRadius: npcDef.interactionRadius ?? 32,
                waypoints: placement.waypoints,
                waypointIndex: 0,
                pauseRemainingMs: 400,
            });
        }

        // Dynamically spawn autonomous AI citizens whose schedule currently places them on this map
        for (const agent of getAutonomousCitizensInMap(state.livingWorld, this.mapDef.id)) {
            if (spawnedNpcIds.has(agent.npcId)) continue;
            const npcDef = WORLD_NPCS[agent.npcId];
            if (!npcDef) continue;

            spawnedNpcIds.add(npcDef.id);
            registerCharacterAnimations(this.anims, npcDef.spriteKey);
            const tileX = Math.max(2, Math.min(this.mapDef.width - 3, agent.currentTile.x));
            const tileY = Math.max(2, Math.min(this.mapDef.height - 3, agent.currentTile.y));

            const npcSprite = this.physics.add
                .sprite(tileX * ts + 8, tileY * ts + 12, npcDef.spriteKey, 0)
                .setOrigin(0.5, 23 / 32)
                .setImmovable(true);
            npcSprite.setBodySize(12, 8).setOffset(10, 16);
            npcSprite.setDepth(computeDepthFromY(npcSprite.y));
            npcSprite.play(`${npcDef.spriteKey}-idle-down`);
            const npcShadow = this.add
                .ellipse(npcSprite.x, npcSprite.y + 1, 11, 5, 0x0b141a, 0.38)
                .setDepth(computeDepthFromY(npcSprite.y) - 1);

            this.npcs.push({
                npcId: npcDef.id,
                name: npcDef.name,
                spriteKey: npcDef.spriteKey,
                sprite: npcSprite,
                shadow: npcShadow,
                facing: 'down',
                interactionRadius: npcDef.interactionRadius ?? 36,
                waypointIndex: 0,
                pauseRemainingMs: 400,
            });
        }

        // Spawn Player
        const worldW = this.mapDef.width * ts;
        const worldH = this.mapDef.height * ts;
        const startX = Math.max(16, Math.min(worldW - 16, state.playerPosition.x));
        const startY = Math.max(16, Math.min(worldH - 16, state.playerPosition.y));

        this.player = this.physics.add
            .sprite(startX, startY, this.playerSpriteKey, 0)
            .setOrigin(0.5, 23 / 32)
            .setCollideWorldBounds(true);
        this.player.setBodySize(10, 8).setOffset(11, 16);
        this.player.setDepth(computeDepthFromY(this.player.y));
        this.player.play(`${this.playerSpriteKey}-idle-${this.facing}`);
        this.playerShadow = this.add
            .ellipse(startX, startY + 1, 11, 5, 0x0b141a, 0.42)
            .setDepth(computeDepthFromY(startY) - 1);

        // Subtle zone-specific ambient atmosphere grading (preserves pixel clarity)
        const tintByAmbience: Record<
            WorldMapDefinition['ambience'],
            { color: number; alpha: number }
        > = {
            apartment: { color: 0xd7ac61, alpha: 0.045 },
            city: { color: 0x58b5a6, alpha: 0.025 },
            office: { color: 0xeee7d5, alpha: 0.02 },
            security: { color: 0x17252e, alpha: 0.085 },
        };
        const zoneTint = tintByAmbience[this.mapDef.ambience];
        this.add
            .rectangle(worldW / 2, worldH / 2, worldW, worldH, zoneTint.color, zoneTint.alpha)
            .setDepth(14000);

        this.lastSyncedPos = { x: Math.round(startX), y: Math.round(startY), facing: this.facing };

        this.physics.world.setBounds(0, 0, worldW, worldH);
        this.physics.add.collider(this.player, colliders);
        for (const npc of this.npcs) {
            this.physics.add.collider(this.player, npc.sprite);
        }

        // Camera follow
        this.cameras.main.setBounds(0, 0, worldW, worldH);
        this.cameras.main.startFollow(this.player, true, 0.16, 0.16);
        this.cameras.main.setRoundPixels(true);
        this.cameras.main.fadeIn(180, 23, 37, 46);
        useGameStore.getState().setTransitioning(false);

        // High-contrast world-space [E] prompt badge (unmistakable sans glyph)
        this.promptBg = this.add
            .rectangle(0, 0, 20, 15, 0x0f1c24, 0.96)
            .setStrokeStyle(1.5, 0xe2b568)
            .setOrigin(0.5, 1);
        this.promptText = this.add
            .text(0, -1.5, 'E', {
                fontFamily: 'Arial, Helvetica, sans-serif',
                fontStyle: 'bold',
                fontSize: '10px',
                color: '#F5EFE2',
                resolution: 3,
            })
            .setOrigin(0.5, 1);
        this.promptContainer = this.add
            .container(0, 0, [this.promptBg, this.promptText])
            .setDepth(15000)
            .setVisible(false);

        // Keyboard input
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
            };

            const onInteractKey = () => {
                const current = useGameStore.getState();
                if (
                    !this.transitionLock &&
                    current.screen === 'playing' &&
                    current.activeOverlay === 'none' &&
                    !current.isTransitioning &&
                    this.activeTargetId
                ) {
                    this.triggerInteraction(this.activeTargetId);
                }
            };
            this.input.keyboard.on('keydown-E', onInteractKey);
            this.input.keyboard.on('keydown-ENTER', onInteractKey);

            this.syncKeyboardLock();
        }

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

        // Wake-up intro on first entry into Apartment 4B
        if (this.mapDef.id === 'apartment' && !state.storyProgress.wokeUp) {
            this.time.delayedCall(260, () => {
                const current = useGameStore.getState();
                if (current.screen === 'playing' && !current.storyProgress.wokeUp) {
                    current.markWokeUp();
                    current.startDialogue(WORLD_DIALOGUES.wake_up_intro);
                }
            });
        }
    }

    private syncKeyboardLock(): void {
        if (!this.input.keyboard) return;
        const state = useGameStore.getState();
        const allowWorldInput =
            !this.transitionLock &&
            state.screen === 'playing' &&
            state.activeOverlay === 'none' &&
            !state.isTransitioning;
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
        if (this.player && !this.transitionLock) {
            useGameStore.getState().updatePlayerPosition(
                {
                    x: Math.round(this.player.x),
                    y: Math.round(this.player.y),
                    facing: this.facing,
                },
                true,
            );
        }
        this.input.keyboard?.removeAllListeners('keydown-E');
        this.input.keyboard?.removeAllListeners('keydown-ENTER');
        this.storeUnsubscribe?.();
        this.storeUnsubscribe = null;
    }

    update(_time: number, delta: number): void {
        const state = useGameStore.getState();
        if (this.portalBlockedCooldownMs > 0) {
            this.portalBlockedCooldownMs = Math.max(0, this.portalBlockedCooldownMs - delta);
        }

        if (
            this.transitionLock ||
            state.screen !== 'playing' ||
            state.activeOverlay !== 'none' ||
            state.isTransitioning
        ) {
            if (this.player.body) {
                this.player.setVelocity(0, 0);
                this.player.play(`${this.playerSpriteKey}-idle-${this.facing}`, true);
            }
            this.pauseNpcPatrols();
            this.promptContainer.setVisible(false);
            state.setInteractionPrompt(null);
            return;
        }

        this.updateNpcPatrols(delta);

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
        this.playerShadow.setPosition(this.player.x, this.player.y + 1);
        this.playerShadow.setDepth(computeDepthFromY(this.player.y) - 1);

        // Complete "Explore Nova City" naturally when walking along the main district avenue
        if (
            this.mapDef.id === 'nova_city' &&
            !state.completedObjectives.includes('explore_nova_city') &&
            this.player.x >= 20 * 16
        ) {
            state.completeObjective('explore_nova_city');
        }

        // Periodic position checkpoint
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

        // Step transition check
        if (this.portalBlockedCooldownMs <= 0) {
            const stepZone = worldManager.findStepTransition(
                this.mapDef.id,
                this.player.x,
                this.player.y,
            );
            if (stepZone) {
                this.attemptTransition(stepZone);
                return;
            }
        }

        // Nearest interaction prompt
        const candidates = this.buildInteractableCandidates(
            state.collectedItems.includes('acme_employee_id'),
            state.career,
        );
        const nearest = findNearestInteractable(
            this.player.x,
            this.player.y,
            this.facing,
            candidates,
            32,
        );

        if (nearest) {
            this.activeTargetId = nearest.id;
            this.promptText.setText('E');
            const worldW = this.mapDef.width * this.mapDef.tileSize;
            this.promptContainer.setPosition(
                Math.min(worldW - 14, Math.max(14, nearest.x)),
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

    private pauseNpcPatrols(): void {
        for (const npc of this.npcs) {
            if (npc.sprite.body) {
                npc.sprite.setVelocity(0, 0);
            }
            npc.sprite.play(`${npc.spriteKey}-idle-${npc.facing}`, true);
        }
    }

    private updateNpcPatrols(delta: number): void {
        const ts = this.mapDef.tileSize;
        for (const npc of this.npcs) {
            npc.sprite.setDepth(computeDepthFromY(npc.sprite.y));
            npc.shadow.setPosition(npc.sprite.x, npc.sprite.y + 1);
            npc.shadow.setDepth(computeDepthFromY(npc.sprite.y) - 1);
            if (!npc.waypoints || npc.waypoints.length < 2) continue;

            if (npc.pauseRemainingMs > 0) {
                npc.pauseRemainingMs -= delta;
                npc.sprite.setVelocity(0, 0);
                npc.sprite.play(`${npc.spriteKey}-idle-${npc.facing}`, true);
                continue;
            }

            const wp = npc.waypoints[npc.waypointIndex];
            const tx = wp.tileX * ts + 8;
            const ty = wp.tileY * ts + 12;
            const dx = tx - npc.sprite.x;
            const dy = ty - npc.sprite.y;
            const dist = Math.hypot(dx, dy);

            if (dist <= 3) {
                npc.sprite.setVelocity(0, 0);
                npc.pauseRemainingMs = wp.pauseMs ?? 1000;
                npc.waypointIndex = (npc.waypointIndex + 1) % npc.waypoints.length;
                npc.sprite.play(`${npc.spriteKey}-idle-${npc.facing}`, true);
                continue;
            }

            // Pause gently if player is standing right in front of patrolling NPC
            if (Math.hypot(this.player.x - npc.sprite.x, this.player.y - npc.sprite.y) < 22) {
                npc.sprite.setVelocity(0, 0);
                npc.sprite.play(`${npc.spriteKey}-idle-${npc.facing}`, true);
                continue;
            }

            const speed = 26;
            const vx = (dx / dist) * speed;
            const vy = (dy / dist) * speed;
            npc.sprite.setVelocity(vx, vy);
            npc.facing = resolveFacingDirection(vx, vy, npc.facing);
            npc.sprite.play(`${npc.spriteKey}-walk-${npc.facing}`, true);
        }
    }

    private buildInteractableCandidates(idCollected: boolean, career: string) {
        const ts = this.mapDef.tileSize;
        const list: Array<{ id: string; label: string; x: number; y: number }> = [];

        for (const npc of this.npcs) {
            if (
                Math.hypot(npc.sprite.x - this.player.x, npc.sprite.y - this.player.y) <=
                npc.interactionRadius
            ) {
                list.push({
                    id: npc.npcId,
                    label: `Talk: ${npc.name}`,
                    x: npc.sprite.x,
                    y: npc.sprite.y,
                });
            }
        }

        for (const spot of this.mapDef.interactables) {
            if (spot.id === 'item_employee_id' && idCollected) continue;
            if (spot.careerOnly && spot.careerOnly !== career) continue;
            const w = spot.widthTiles ?? 1;
            const h = spot.heightTiles ?? 1;
            list.push({
                id: spot.id,
                label: spot.label,
                x: spot.tileX * ts + (w * ts) / 2,
                y: spot.tileY * ts + (h * ts) / 2,
            });
        }

        for (const zone of this.mapDef.transitions) {
            if (zone.triggerMode !== 'interact') continue;
            list.push({
                id: `transition:${zone.id}`,
                label: zone.label,
                x: zone.tileX * ts + (zone.widthTiles * ts) / 2,
                y: zone.tileY * ts + (zone.heightTiles * ts) / 2,
            });
        }

        return list;
    }

    private triggerInteraction(targetId: string): void {
        const store = useGameStore.getState();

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
            store.openWorkstation('ws_apartment_pc');
            return;
        }

        if (targetId.startsWith('transition:')) {
            const zoneId = targetId.replace('transition:', '');
            const zone = this.mapDef.transitions.find((z) => z.id === zoneId);
            if (zone) {
                this.attemptTransition(zone);
            }
            return;
        }

        const npcMatch = this.npcs.find((n) => n.npcId === targetId);
        if (npcMatch) {
            const dx = this.player.x - npcMatch.sprite.x;
            const dy = this.player.y - npcMatch.sprite.y;
            npcMatch.facing =
                Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
            npcMatch.sprite.play(`${npcMatch.spriteKey}-idle-${npcMatch.facing}`, true);
            store.interactWithNpc(npcMatch.npcId);
            return;
        }

        const spot = this.mapDef.interactables.find((s) => s.id === targetId);
        if (!spot) return;

        if (spot.kind === 'workstation') {
            store.interactWithWorkstation(this.mapDef.id);
            return;
        }

        if (
            this.mapDef.id === 'nova_city' &&
            !store.completedObjectives.includes('explore_nova_city')
        ) {
            store.completeObjective('explore_nova_city');
        }

        if (spot.dialogueId && WORLD_DIALOGUES[spot.dialogueId]) {
            store.startDialogue(WORLD_DIALOGUES[spot.dialogueId]);
        }
    }

    private attemptTransition(zone: TransitionZone): void {
        const store = useGameStore.getState();

        if (zone.requiredObjectives) {
            const missing = zone.requiredObjectives.filter(
                (objId) => !store.completedObjectives.includes(objId),
            );
            if (missing.length > 0) {
                this.portalBlockedCooldownMs = 1400;
                const seq = zone.blockedDialogueId
                    ? WORLD_DIALOGUES[zone.blockedDialogueId]
                    : undefined;
                if (seq) {
                    store.startDialogue(seq);
                }
                return;
            }
        }

        if (zone.requiredCareer && zone.requiredCareer !== store.career) {
            this.portalBlockedCooldownMs = 1400;
            const wrongMsg: DialogueSequence = {
                id: `wrong_career_${zone.id}`,
                startNodeId: 'wc_1',
                nodes: {
                    wc_1: {
                        id: 'wc_1',
                        speaker: 'Department Door',
                        speakerRole: 'Badge Check',
                        portrait: '/assets/portraits/portrait-system.png',
                        text:
                            zone.wrongCareerDialogueText ??
                            'Your onboarding badge is assigned to the other department wing.',
                    },
                },
            };
            store.startDialogue(wrongMsg);
            return;
        }

        const residenceAccess = canPlayerEnterResidence(
            zone.targetMapId,
            store.livingWorld.clock,
            store.livingWorld.agents,
        );
        if (!residenceAccess.allowed) {
            this.portalBlockedCooldownMs = 1400;
            store.startDialogue({
                id: `residence_locked_${zone.id}`,
                startNodeId: 'rl_1',
                nodes: {
                    rl_1: {
                        id: 'rl_1',
                        speaker: 'Door Intercom',
                        speakerRole: 'Private Residence Access',
                        portrait: '/assets/portraits/portrait-system.png',
                        text:
                            residenceAccess.reason ??
                            'Visiting hours are closed right now. Try coming back during the day.',
                    },
                },
            });
            return;
        }

        this.transitionLock = true;
        store.setTransitioning(true);
        this.syncKeyboardLock();
        this.cameras.main.fadeOut(180, 23, 37, 46);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            useGameStore.getState().transitionToMap(zone.targetMapId, zone.targetSpawnId);
            this.scene.restart();
        });
    }
}
