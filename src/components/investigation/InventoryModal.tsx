'use client';

import { Backpack, X } from 'lucide-react';
import { ITEMS } from '@/content/quests/openingQuest';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';

export function InventoryModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const collectedItems = useGameStore((s) => s.collectedItems);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    if (activeOverlay !== 'inventory') return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Inventory"
            data-testid="inventory-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-midnight/80 p-4 backdrop-blur-xs"
        >
            <div className="w-full max-w-lg border-2 border-teal bg-slate p-6 text-cream shadow-2xl">
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div className="flex items-center gap-2">
                        <Backpack className="h-4 w-4 text-amber" />
                        <h2 className="font-pixel text-sm text-amber">INVENTORY</h2>
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close inventory"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {collectedItems.length === 0 ? (
                    <div className="border border-cream/15 bg-midnight/60 p-6 text-center text-xs text-sand">
                        Your bag is currently empty. Inspect your bedroom nightstand to grab your
                        Acme Labs Employee ID.
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        {collectedItems.map((itemId) => {
                            const item = ITEMS[itemId];
                            const col = item.iconTileIndex % 8;
                            const row = Math.floor(item.iconTileIndex / 8);
                            const scale = 3;
                            return (
                                <div
                                    key={item.id}
                                    className="flex items-start gap-3 border border-teal/50 bg-midnight/75 p-3"
                                >
                                    <div
                                        aria-hidden="true"
                                        className="pixelated shrink-0 border border-cream/20 bg-slate"
                                        style={{
                                            width: `${16 * scale}px`,
                                            height: `${16 * scale}px`,
                                            backgroundImage: `url('${resolveAssetUrl('/assets/tilesets/trace-apartment-extras.png')}')`,
                                            backgroundPosition: `-${col * 16 * scale}px -${row * 16 * scale}px`,
                                            backgroundSize: `${128 * scale}px ${64 * scale}px`,
                                        }}
                                    />
                                    <div>
                                        <div className="text-sm font-semibold text-cream">
                                            {item.name}
                                        </div>
                                        <div className="mt-0.5 font-mono text-[10px] uppercase text-teal">
                                            Key Item
                                        </div>
                                        <p className="mt-1 text-xs leading-relaxed text-sand">
                                            {item.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                <div className="mt-5 flex justify-end">
                    <button
                        type="button"
                        onClick={closeOverlay}
                        className="border border-teal bg-teal/20 px-4 py-1.5 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                    >
                        CLOSE [Esc]
                    </button>
                </div>
            </div>
        </div>
    );
}
