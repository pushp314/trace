'use client';

import { useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Package, ShoppingBag } from 'lucide-react';
import { getBusinessProfitLossSummary } from '@/features/economy/BusinessAccountingService';
import { getAuthoritativePlayerCreditsNc } from '@/features/economy/EconomyEngine';
import { isShopOpenAtHour } from '@/features/economy/ShopEngine';
import type { ShopId } from '@/features/economy/types';
import { useGameStore } from '@/stores/gameStore';

export function CommerceApp({ initialShopId = 'shop_victor' }: { initialShopId?: ShopId }) {
    const economy = useGameStore((s) => s.economy);
    const livingWorld = useGameStore((s) => s.livingWorld);
    const purchaseProductInShop = useGameStore((s) => s.purchaseProductInShop);

    const [shopId, setShopId] = useState<ShopId>(initialShopId);
    const [feedback, setFeedback] = useState<string | null>(null);

    const hour24 = Math.floor(livingWorld.clock.minuteOfDay / 60);
    const isOpen = isShopOpenAtHour(shopId, hour24);
    const biz = economy.businesses[shopId];
    const pl = getBusinessProfitLossSummary(biz);
    const shopCash = economy.accounts[biz.cashAccountId]?.balance ?? 0;
    const playerFunds = getAuthoritativePlayerCreditsNc(economy);

    const products = Object.values(economy.products).filter((p) => p.shopId === shopId);

    const handleBuy = (productId: string) => {
        const res = purchaseProductInShop(productId, 1);
        setFeedback(res.message);
    };

    return (
        <div
            data-testid="trace-os-commerce"
            className="flex h-full flex-col gap-3 overflow-y-auto bg-[#0D1A22] p-4 font-sans text-cream"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal/30 pb-3">
                <div className="flex items-center gap-2.5">
                    <ShoppingBag className="h-5 w-5 text-amber" />
                    <div>
                        <h3 className="font-pixel text-xs text-amber">{biz.name.toUpperCase()}</h3>
                        <p className="text-xs text-sand">
                            Supply-Aware NC Pricing &amp; Business Inventory Terminal
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="border border-amber/50 bg-[#132530] px-2.5 py-1 font-mono text-xs text-amber">
                        Your Funds: {playerFunds.toLocaleString()} NC
                    </span>
                    <span
                        className={`flex items-center gap-1 border px-2 py-1 text-[11px] font-semibold ${
                            isOpen
                                ? 'border-grass/60 bg-grass/15 text-grass'
                                : 'border-amber/50 bg-amber/15 text-amber'
                        }`}
                    >
                        <Clock className="h-3 w-3" />
                        {shopId === 'shop_novamart' ? '07:00-22:00' : '09:00-20:00'} (
                        {isOpen ? 'Open' : 'Counter Closed'})
                    </span>
                </div>
            </div>

            <div className="flex gap-2">
                {(
                    [
                        ['shop_victor', "Victor's Electronics"],
                        ['shop_novamart', 'NovaMart Grocery'],
                    ] as const
                ).map(([id, label]) => (
                    <button
                        key={id}
                        type="button"
                        data-testid={`shop-tab-${id}`}
                        onClick={() => {
                            setShopId(id);
                            setFeedback(null);
                        }}
                        className={`border px-3 py-1.5 text-xs font-bold transition ${
                            shopId === id
                                ? 'border-teal bg-teal text-midnight'
                                : 'border-cream/30 bg-[#132530] text-cream hover:border-amber'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            {feedback && (
                <div
                    data-testid="shop-feedback"
                    className="flex items-center gap-2 border border-amber/60 bg-amber/15 px-3 py-2 text-xs text-amber"
                >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{feedback}</span>
                </div>
            )}

            {/* Business Accounting Snapshot */}
            <div className="grid grid-cols-2 gap-2 border border-cream/20 bg-[#132530] p-2.5 text-xs md:grid-cols-4">
                <div>
                    <div className="flex items-center gap-1 text-[10px] text-sand uppercase">
                        <BarChart3 className="h-3 w-3 text-teal" />
                        Shop Cash
                    </div>
                    <div className="font-mono font-bold text-cream">
                        {shopCash.toLocaleString()} NC
                    </div>
                </div>
                <div>
                    <div className="text-[10px] text-sand uppercase">Sales Revenue</div>
                    <div className="font-mono font-bold text-grass">
                        +{pl.revenueTotal.toLocaleString()} NC
                    </div>
                </div>
                <div>
                    <div className="text-[10px] text-sand uppercase">Rent / Wages / Restock</div>
                    <div className="font-mono font-bold text-amber">
                        -{pl.expensesTotal.toLocaleString()} NC
                    </div>
                </div>
                <div>
                    <div className="text-[10px] text-sand uppercase">Operating Net</div>
                    <div
                        className={`font-mono font-bold ${
                            pl.netProfit >= 0 ? 'text-teal' : 'text-amber'
                        }`}
                    >
                        {pl.netProfit >= 0 ? '+' : ''}
                        {pl.netProfit.toLocaleString()} NC
                    </div>
                </div>
            </div>

            {/* Product Catalog */}
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {products.map((prod) => {
                    const canAfford = playerFunds >= prod.currentPrice;
                    const inStock = prod.stock > 0;
                    const discountDelta = prod.currentPrice - prod.basePrice;

                    return (
                        <div
                            key={prod.productId}
                            data-testid={`shop-product-${prod.productId}`}
                            className="flex flex-col justify-between gap-2 border border-cream/20 bg-[#132530] p-3"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <div className="text-sm font-bold text-cream">
                                            {prod.name}
                                        </div>
                                        <div className="text-[10px] text-teal uppercase">
                                            {prod.category.replace('_', ' ')} •{' '}
                                            {prod.decorative ? 'Decorative' : 'Functional Item'}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <div className="font-mono text-sm font-bold text-amber">
                                            {prod.currentPrice.toLocaleString()} NC
                                        </div>
                                        {discountDelta !== 0 && (
                                            <div className="font-mono text-[10px] text-sand">
                                                Base {prod.basePrice} NC
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <p className="mt-1.5 text-xs text-sand">{prod.benefitSummary}</p>
                            </div>

                            <div className="flex items-center justify-between border-t border-cream/10 pt-2">
                                <span className="flex items-center gap-1 font-mono text-[11px] text-cream/85">
                                    <Package className="h-3.5 w-3.5 text-teal" />
                                    Stock: {prod.stock}/{prod.maxStock}
                                </span>
                                <button
                                    type="button"
                                    data-testid={`shop-buy-${prod.productId}`}
                                    disabled={!inStock || !canAfford}
                                    onClick={() => handleBuy(prod.productId)}
                                    className={`border px-3 py-1 text-xs font-bold transition ${
                                        inStock && canAfford
                                            ? 'border-teal bg-teal text-midnight hover:bg-amber'
                                            : 'cursor-not-allowed border-cream/20 bg-[#0D1820] text-sand/50'
                                    }`}
                                >
                                    {!inStock ? 'Out of Stock' : !canAfford ? 'Need NC' : 'Buy (1)'}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
