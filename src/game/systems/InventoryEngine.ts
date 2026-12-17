import type { InventoryCategory, InventorySlot, ItemDefinition, ItemId } from '@/types/game';

export interface InventoryAddResult {
    inventory: InventorySlot[];
    addedQuantity: number;
}

export function addItemToInventory(
    inventory: InventorySlot[],
    catalog: Record<ItemId, ItemDefinition>,
    itemId: ItemId,
    quantity = 1,
    nowIso = new Date().toISOString(),
): InventoryAddResult {
    const def = catalog[itemId];
    if (!def) {
        return { inventory, addedQuantity: 0 };
    }

    const qty = Math.max(1, Math.floor(quantity));
    const existing = inventory.find((slot) => slot.itemId === itemId);

    if (existing) {
        if (!def.stackable) {
            return { inventory, addedQuantity: 0 };
        }
        return {
            inventory: inventory.map((slot) =>
                slot.itemId === itemId ? { ...slot, quantity: slot.quantity + qty } : slot,
            ),
            addedQuantity: qty,
        };
    }

    return {
        inventory: [
            ...inventory,
            {
                itemId,
                quantity: def.stackable ? qty : 1,
                acquiredAt: nowIso,
            },
        ],
        addedQuantity: def.stackable ? qty : 1,
    };
}

export function removeItemFromInventory(
    inventory: InventorySlot[],
    catalog: Record<ItemId, ItemDefinition>,
    itemId: ItemId,
    quantity = 1,
): { removed: boolean; reason?: string; inventory: InventorySlot[] } {
    const def = catalog[itemId];
    if (!def) {
        return { removed: false, reason: 'Unknown item.', inventory };
    }
    if (def.storyEssential) {
        return {
            removed: false,
            reason: 'Story-essential items cannot be discarded.',
            inventory,
        };
    }

    const existing = inventory.find((slot) => slot.itemId === itemId);
    if (!existing) {
        return { removed: false, reason: 'Item not in inventory.', inventory };
    }

    const qty = Math.max(1, Math.floor(quantity));
    if (existing.quantity <= qty) {
        return {
            removed: true,
            inventory: inventory.filter((slot) => slot.itemId !== itemId),
        };
    }

    return {
        removed: true,
        inventory: inventory.map((slot) =>
            slot.itemId === itemId ? { ...slot, quantity: slot.quantity - qty } : slot,
        ),
    };
}

export function filterInventoryByCategory(
    inventory: InventorySlot[],
    catalog: Record<ItemId, ItemDefinition>,
    category: InventoryCategory | 'all',
): InventorySlot[] {
    if (category === 'all') return inventory;
    return inventory.filter((slot) => catalog[slot.itemId]?.category === category);
}
