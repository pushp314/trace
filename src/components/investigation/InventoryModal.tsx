'use client';

import { useState } from 'react';
import { Backpack, Lock, Sparkles, Trash2, X } from 'lucide-react';
import { ITEMS } from '@/content/items/itemCatalog';
import { filterInventoryByCategory } from '@/game/systems/InventoryEngine';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';
import type { InventoryCategory, ItemId } from '@/types/game';

const CATEGORY_TABS: Array<{ id: InventoryCategory | 'all'; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'identification', label: 'ID & Badges' },
    { id: 'personal', label: 'Personal' },
    { id: 'equipment', label: 'Equipment' },
    { id: 'software_tool', label: 'Software Tools' },
    { id: 'mission_item', label: 'Documents' },
    { id: 'access_permission', label: 'Permissions' },
    { id: 'learning_material', label: 'Learning' },
];

export function InventoryModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const inventory = useGameStore((s) => s.inventory);
    const activateInventoryItem = useGameStore((s) => s.activateInventoryItem);
    const discardInventoryItem = useGameStore((s) => s.discardInventoryItem);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    const [category, setCategory] = useState<InventoryCategory | 'all'>('all');
    const [selectedItemId, setSelectedItemId] = useState<ItemId | null>(null);
    const [actionMessage, setActionMessage] = useState<string | null>(null);

    if (activeOverlay !== 'inventory') return null;

    const visibleSlots = filterInventoryByCategory(inventory, ITEMS, category);
    const activeSlot =
        visibleSlots.find((s) => s.itemId === selectedItemId) ?? visibleSlots[0] ?? null;
    const activeDef = activeSlot ? ITEMS[activeSlot.itemId] : null;

    const handleDiscard = () => {
        if (!activeDef) return;
        const res = discardInventoryItem(activeDef.id);
        if (!res.removed) {
            setActionMessage(res.reason ?? 'Cannot discard this item.');
        } else {
            setActionMessage(null);
        }
    };

    const handleUse = () => {
        if (!activeDef) return;
        activateInventoryItem(activeDef.id);
        if (activeDef.useSummary) {
            setActionMessage(activeDef.useSummary);
        }
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Inventory"
            data-testid="inventory-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[88vh] w-full max-w-4xl flex-col border-2 border-teal bg-[#1A2C37] p-5 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                {/* Header */}
                <div className="mb-3 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div className="flex items-center gap-2.5">
                        <Backpack className="h-5 w-5 text-amber" />
                        <div>
                            <h2 className="font-pixel text-sm text-amber">INVENTORY &amp; TOOLS</h2>
                            <p className="mt-0.5 font-mono text-[11px] text-teal">
                                Items Carried: {inventory.length}
                            </p>
                        </div>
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

                {/* Category Filter Tabs */}
                <div className="mb-3 flex flex-wrap gap-1.5">
                    {CATEGORY_TABS.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                                setCategory(tab.id);
                                setActionMessage(null);
                            }}
                            className={`border px-2.5 py-1 font-mono text-[11px] transition ${
                                category === tab.id
                                    ? 'border-teal bg-teal text-midnight font-semibold'
                                    : 'border-cream/20 bg-midnight/75 text-cream hover:border-teal/60'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto pr-1 md:grid-cols-12">
                    {/* Grid Slots */}
                    <div className="md:col-span-7">
                        {visibleSlots.length === 0 ? (
                            <div className="border border-cream/15 bg-midnight/70 p-6 text-center text-xs text-sand">
                                No items in this category yet.
                            </div>
                        ) : (
                            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                                {visibleSlots.map((slot) => {
                                    const def = ITEMS[slot.itemId];
                                    if (!def) return null;
                                    const col = def.iconIndex % 8;
                                    const row = Math.floor(def.iconIndex / 8);
                                    const scale = 3;
                                    const isSelected = activeDef?.id === def.id;

                                    return (
                                        <button
                                            key={slot.itemId}
                                            type="button"
                                            data-testid={`inventory-slot-${slot.itemId}`}
                                            onClick={() => {
                                                setSelectedItemId(slot.itemId);
                                                setActionMessage(null);
                                            }}
                                            className={`flex flex-col items-center border p-2.5 text-center transition ${
                                                isSelected
                                                    ? 'border-amber bg-midnight ring-2 ring-amber'
                                                    : 'border-cream/20 bg-midnight/75 hover:border-teal'
                                            }`}
                                        >
                                            <div className="relative">
                                                <div
                                                    aria-hidden="true"
                                                    className="pixelated border border-cream/20 bg-slate"
                                                    style={{
                                                        width: `${16 * scale}px`,
                                                        height: `${16 * scale}px`,
                                                        backgroundImage: `url('${resolveAssetUrl('/assets/ui/trace-item-icons.png')}')`,
                                                        backgroundPosition: `-${col * 16 * scale}px -${row * 16 * scale}px`,
                                                        backgroundSize: `${128 * scale}px ${64 * scale}px`,
                                                    }}
                                                />
                                                {slot.quantity > 1 && (
                                                    <span className="absolute -right-1.5 -bottom-1.5 border border-amber bg-midnight px-1 font-mono text-[10px] text-amber">
                                                        x{slot.quantity}
                                                    </span>
                                                )}
                                                {def.storyEssential && (
                                                    <Lock
                                                        aria-label="Story essential"
                                                        className="absolute -top-1.5 -right-1.5 h-3.5 w-3.5 bg-midnight p-0.5 text-teal"
                                                    />
                                                )}
                                            </div>
                                            <span className="mt-2 line-clamp-2 font-mono text-[10px] leading-tight text-cream">
                                                {def.name}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* Selected Item Details */}
                    <div className="flex flex-col justify-between border border-teal/50 bg-midnight/85 p-4 md:col-span-5">
                        {activeDef && activeSlot ? (
                            <div className="space-y-3">
                                <div className="flex items-start gap-3">
                                    <div
                                        aria-hidden="true"
                                        className="pixelated shrink-0 border border-amber/60 bg-slate"
                                        style={{
                                            width: '48px',
                                            height: '48px',
                                            backgroundImage: `url('${resolveAssetUrl('/assets/ui/trace-item-icons.png')}')`,
                                            backgroundPosition: `-${(activeDef.iconIndex % 8) * 48}px -${Math.floor(activeDef.iconIndex / 8) * 48}px`,
                                            backgroundSize: '384px 192px',
                                        }}
                                    />
                                    <div>
                                        <div className="font-mono text-[10px] uppercase text-teal">
                                            {activeDef.category.replace('_', ' ')} • Qty{' '}
                                            {activeSlot.quantity}
                                        </div>
                                        <h3 className="mt-0.5 font-pixel text-xs text-amber">
                                            {activeDef.name}
                                        </h3>
                                        {activeDef.storyEssential && (
                                            <div className="mt-1 inline-flex items-center gap-1 border border-teal/50 bg-teal/10 px-1.5 py-0.5 font-mono text-[9px] text-teal">
                                                <Lock className="h-2.5 w-2.5" />
                                                STORY ESSENTIAL
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <p className="text-xs leading-relaxed text-cream/95">
                                    {activeDef.description}
                                </p>

                                {activeDef.metadata && (
                                    <div className="space-y-1 border-t border-cream/15 pt-2.5 font-mono text-[11px]">
                                        {Object.entries(activeDef.metadata).map(([k, v]) => (
                                            <div key={k} className="flex justify-between gap-2">
                                                <span className="text-sand/70">{k}:</span>
                                                <span className="text-cream">{v}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {actionMessage && (
                                    <div
                                        data-testid="inventory-action-feedback"
                                        className="border border-amber/60 bg-amber/10 p-2.5 font-mono text-[11px] text-amber"
                                    >
                                        {actionMessage}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="text-xs text-sand">
                                Select an item slot to inspect its details and properties.
                            </p>
                        )}

                        {activeDef && (
                            <div className="mt-4 flex gap-2 border-t border-cream/15 pt-3">
                                {activeDef.usable && (
                                    <button
                                        type="button"
                                        data-testid="inventory-use-btn"
                                        onClick={handleUse}
                                        className="flex flex-1 items-center justify-center gap-1.5 border border-teal bg-teal px-3 py-1.5 font-pixel text-[10px] text-midnight transition hover:border-amber hover:bg-amber"
                                    >
                                        <Sparkles className="h-3.5 w-3.5" />
                                        {activeDef.useLabel ?? 'USE'}
                                    </button>
                                )}
                                <button
                                    type="button"
                                    data-testid="inventory-discard-btn"
                                    onClick={handleDiscard}
                                    className="flex items-center justify-center gap-1 border border-cream/25 bg-slate px-3 py-1.5 font-mono text-[11px] text-sand transition hover:border-amber hover:text-amber"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    Drop
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mt-4 flex justify-end border-t border-cream/15 pt-3">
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
