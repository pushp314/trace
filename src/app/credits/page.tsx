import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ASSET_MANIFEST } from '@/lib/assets/manifest';

export default function CreditsPage() {
    return (
        <main className="min-h-screen overflow-y-auto bg-midnight px-4 py-8 text-cream">
            <div className="mx-auto max-w-3xl border-2 border-teal bg-slate p-6 shadow-2xl">
                <div className="mb-6 flex items-center justify-between border-b border-cream/20 pb-4">
                    <div>
                        <h1 className="font-pixel text-base text-amber">
                            TRACE — CREDITS &amp; ASSETS
                        </h1>
                        <p className="mt-1 text-xs text-sand">
                            Normalized asset manifest and license attribution for Milestone 1.
                        </p>
                    </div>
                    <Link
                        href="/"
                        className="flex items-center gap-1.5 border border-teal bg-teal/20 px-3 py-1.5 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                    >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        BACK TO GAME
                    </Link>
                </div>

                <section className="space-y-4">
                    <div>
                        <h2 className="mb-2 font-pixel text-xs text-teal">TILESETS</h2>
                        <div className="space-y-2">
                            {ASSET_MANIFEST.tilesets.map((ts) => (
                                <div
                                    key={ts.id}
                                    className="border border-cream/15 bg-midnight/70 p-3 text-xs"
                                >
                                    <div className="font-semibold text-cream">{ts.id}</div>
                                    <div className="mt-0.5 text-sand">
                                        {ts.author} • {ts.license}
                                    </div>
                                    <div className="mt-1 font-mono text-[11px] text-cream/70">
                                        {ts.path} ({ts.width}×{ts.height}, {ts.tileWidth}×
                                        {ts.tileHeight} tiles)
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h2 className="mb-2 font-pixel text-xs text-teal">
                            CHARACTER SPRITESHEETS
                        </h2>
                        <div className="space-y-2">
                            {ASSET_MANIFEST.spritesheets.map((sp) => (
                                <div
                                    key={sp.id}
                                    className="border border-cream/15 bg-midnight/70 p-3 text-xs"
                                >
                                    <div className="font-semibold text-cream">{sp.id}</div>
                                    <div className="mt-0.5 text-sand">
                                        {sp.author} • {sp.license}
                                    </div>
                                    <div className="mt-1 font-mono text-[11px] text-cream/70">
                                        {sp.path} ({sp.width}×{sp.height}, {sp.frameWidth}×
                                        {sp.frameHeight} frames)
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>
            </div>
        </main>
    );
}
