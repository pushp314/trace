'use client';

import { X } from 'lucide-react';

interface CreditsModalProps {
    onClose: () => void;
}

export function CreditsModal({ onClose }: CreditsModalProps) {
    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Credits and Asset Attribution"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="w-full max-w-xl border-2 border-teal bg-[#1A2C37] p-6 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                <div className="mb-4 flex items-center justify-between border-b border-cream/20 pb-3">
                    <h2 className="font-pixel text-sm tracking-wide text-amber">
                        CREDITS &amp; ATTRIBUTION
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close credits"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="max-h-[65vh] space-y-4 overflow-y-auto pr-1 text-sm leading-relaxed text-cream/90">
                    <div>
                        <h3 className="font-pixel text-[11px] text-teal">
                            TRACE v1.0 Alpha — The Art of Investigation
                        </h3>
                        <p className="mt-1 text-xs text-sand">
                            Original technological investigation RPG. Nova City, 2032.
                        </p>
                    </div>

                    <div className="border border-cream/15 bg-midnight/70 p-3">
                        <h4 className="font-pixel text-[10px] text-amber">
                            Pixel Art &amp; Sprite Packs
                        </h4>
                        <ul className="mt-2 space-y-2 text-xs">
                            <li>
                                <span className="font-semibold text-cream">Roguelike Indoors</span>{' '}
                                — Kenney Vleugels (<span className="text-teal">kenney.nl</span>) •
                                License: CC0 1.0 Public Domain
                            </li>
                            <li>
                                <span className="font-semibold text-cream">
                                    Roguelike Modern City
                                </span>{' '}
                                — Kenney Vleugels (<span className="text-teal">kenney.nl</span>) •
                                License: CC0 1.0 Public Domain
                            </li>
                            <li>
                                <span className="font-semibold text-cream">
                                    Roguelike Characters
                                </span>{' '}
                                — Kenney Vleugels (<span className="text-teal">kenney.nl</span>) •
                                License: CC0 1.0 Public Domain
                            </li>
                            <li>
                                <span className="font-semibold text-cream">Pixel UI Pack</span> —
                                Kenney &amp; Lynn Evers (
                                <span className="text-teal">kenney.nl</span>) • License: CC0 1.0
                                Public Domain
                            </li>
                            <li>
                                <span className="font-semibold text-cream">Puny Characters</span> —
                                Shade (
                                <span className="text-teal">
                                    opengameart.org/content/puny-characters
                                </span>
                                ) • CC0 1.0 (caretaker variant palette-adapted for TRACE)
                            </li>
                            <li>
                                <span className="font-semibold text-cream">
                                    TRACE Original Pixel Art
                                </span>{' '}
                                — Custom 16×16 apartment, corporate lobby, engineering &amp; SOC
                                tilesets, plus 32×32 character portraits authored for TRACE
                            </li>
                            <li>
                                <span className="font-semibold text-cream">
                                    Procedural WebAudio Ambience &amp; SFX
                                </span>{' '}
                                — Synthesized locally in-browser (no external copyrighted audio)
                            </li>
                        </ul>
                    </div>

                    <div className="border border-cream/15 bg-midnight/70 p-3 text-xs text-sand">
                        Built with Next.js App Router, TypeScript, Phaser, Tailwind CSS, Zustand,
                        PostgreSQL + Prisma, Auth.js, Monaco Editor, and browser-isolated Pyodide.
                    </div>
                </div>

                <div className="mt-5 flex justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        className="border border-teal bg-teal/20 px-4 py-2 font-pixel text-[10px] text-cream transition hover:bg-teal hover:text-midnight"
                    >
                        CLOSE
                    </button>
                </div>
            </div>
        </div>
    );
}
