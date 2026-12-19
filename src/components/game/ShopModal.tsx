'use client';

import { X } from 'lucide-react';
import { CommerceApp } from '@/features/trace-os/applications/CommerceApp';
import { useGameStore } from '@/stores/gameStore';

export function ShopModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const activeShopId = useGameStore((s) => s.activeShopId);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    if (activeOverlay !== 'shop') return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Storefront Counter"
            data-testid="shop-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex h-[84vh] w-full max-w-4xl flex-col border-2 border-teal bg-[#0D1A22] shadow-2xl">
                <div className="flex items-center justify-between border-b border-cream/20 bg-[#132530] px-4 py-2.5">
                    <span className="font-pixel text-xs text-amber">
                        DISTRICT 01 STOREFRONT COUNTER
                    </span>
                    <button
                        type="button"
                        data-testid="shop-modal-close-btn"
                        onClick={closeOverlay}
                        aria-label="Close storefront"
                        className="flex items-center gap-1 border border-cream/30 bg-[#0D1820] px-2.5 py-1 font-sans text-xs text-cream hover:border-amber hover:text-amber"
                    >
                        <X className="h-3.5 w-3.5" />
                        <span>Close [Esc]</span>
                    </button>
                </div>
                <div className="min-h-0 flex-1">
                    <CommerceApp initialShopId={activeShopId ?? 'shop_victor'} />
                </div>
            </div>
        </div>
    );
}
