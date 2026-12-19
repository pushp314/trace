import Link from 'next/link';
import {
    ArrowLeft,
    Database,
    EyeOff,
    Lock,
    MessageSquare,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { TRACE_FULL_VERSION_LABEL } from '@/lib/version';

export const metadata = {
    title: 'Privacy, Data & Beta Disclosure | TRACE',
    description:
        'How TRACE handles local guest saves, optional cloud accounts, feedback submissions, AI simulation modes, and privacy controls.',
};

export default function PrivacyPage() {
    return (
        <main className="h-screen w-screen overflow-y-auto bg-midnight px-4 py-8 text-cream sm:px-6 lg:px-8">
            <div className="mx-auto max-w-3xl space-y-6 pb-12">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-teal/35 pb-4">
                    <div>
                        <p className="font-mono text-xs tracking-wider text-teal uppercase">
                            {TRACE_FULL_VERSION_LABEL} • Public Beta Disclosure
                        </p>
                        <h1
                            className="mt-1 text-xl font-bold text-amber sm:text-2xl"
                            style={{ fontFamily: 'var(--font-pixel)' }}
                        >
                            Privacy & Data Notice
                        </h1>
                    </div>
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2 border border-teal/50 bg-slate px-4 py-2 font-mono text-xs font-bold text-cream hover:border-teal hover:bg-teal/20"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to TRACE
                    </Link>
                </div>

                <section className="space-y-3 border border-teal/30 bg-slate/65 p-5">
                    <h2 className="flex items-center gap-2 text-base font-bold text-teal">
                        <Lock className="h-5 w-5" />
                        1. Play Without an Account (Local Guest Mode)
                    </h2>
                    <p className="text-sm leading-relaxed text-sand">
                        TRACE can be played from start to finish without registering or signing in.
                        In guest mode, your character profile, quest progress, inventory, and
                        in-game Python scripts stay inside your own browser&apos;s{' '}
                        <code className="text-cream">localStorage</code> under key{' '}
                        <code className="text-cream">trace_save_v6</code>.
                    </p>
                </section>

                <section className="space-y-3 border border-teal/30 bg-slate/65 p-5">
                    <h2 className="flex items-center gap-2 text-base font-bold text-teal">
                        <Database className="h-5 w-5" />
                        2. Optional Accounts & Cloud Saves
                    </h2>
                    <p className="text-sm leading-relaxed text-sand">
                        If you choose to sign in via GitHub or Google OAuth (where configured), we
                        store your account identifier, email address, display name, settings
                        preferences, and your explicitly saved character snapshots in PostgreSQL so
                        you can resume across devices. Player Python code executes inside a
                        browser-isolated Pyodide worker/sandbox and is never run on the server.
                    </p>
                </section>

                <section className="space-y-3 border border-teal/30 bg-slate/65 p-5">
                    <h2 className="flex items-center gap-2 text-base font-bold text-teal">
                        <MessageSquare className="h-5 w-5" />
                        3. Beta Feedback & Optional Diagnostics
                    </h2>
                    <p className="text-sm leading-relaxed text-sand">
                        When you submit the Feedback form, we store your rating, category, career
                        selection, message text, optional contact email (only if you choose to
                        provide one), and app version. If you check the optional diagnostics consent
                        box, we also record viewport size, current map ID, and AI operating mode (
                        <code className="text-cream">PUBLIC_SIMULATION</code> or{' '}
                        <code className="text-cream">LOCAL_AI</code>). We never collect source code,
                        personal passwords, IP geolocation profiles, or third-party ad trackers.
                    </p>
                </section>

                <section className="space-y-3 border border-teal/30 bg-slate/65 p-5">
                    <h2 className="flex items-center gap-2 text-base font-bold text-teal">
                        <EyeOff className="h-5 w-5" />
                        4. Minimal Gameplay Funnel Telemetry & Opt-Out
                    </h2>
                    <p className="text-sm leading-relaxed text-sand">
                        By default, TRACE records anonymous milestone counts (such as{' '}
                        <code className="text-cream">game_started</code>,{' '}
                        <code className="text-cream">career_selected</code>,{' '}
                        <code className="text-cream">first_mission_completed</code>, and{' '}
                        <code className="text-cream">campaign_completed</code>) to help evaluate
                        onboarding drop-off during the beta. You can disable this anytime under{' '}
                        <strong className="text-cream">Settings → Privacy & Beta Telemetry</strong>.
                    </p>
                </section>

                <section className="space-y-3 border border-teal/30 bg-slate/65 p-5">
                    <h2 className="flex items-center gap-2 text-base font-bold text-teal">
                        <ShieldCheck className="h-5 w-5" />
                        5. AI Operating Modes & Simulation Safety
                    </h2>
                    <p className="text-sm leading-relaxed text-sand">
                        Public beta deployments run in{' '}
                        <strong className="text-cream">Public Simulation Mode</strong> using a
                        deterministic memory-driven citizen engine so AI citizens react reliably to
                        city events without paid APIs or local workstation dependencies. Local
                        developer setups running Ollama on localhost use{' '}
                        <strong className="text-cream">Local AI Mode</strong>.
                    </p>
                </section>

                <section className="space-y-3 border border-amber/40 bg-slate/65 p-5">
                    <h2 className="flex items-center gap-2 text-base font-bold text-amber">
                        <Trash2 className="h-5 w-5" />
                        6. Deleting Saves & Known Beta Limitations
                    </h2>
                    <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-sand">
                        <li>
                            <strong className="text-cream">Local guest saves:</strong> Delete
                            anytime from your browser&apos;s site data / localStorage controls or by
                            starting a New Game.
                        </li>
                        <li>
                            <strong className="text-cream">Cloud characters & accounts:</strong>{' '}
                            Delete individual characters inside{' '}
                            <Link href="/account" className="text-teal underline">
                                My Profile
                            </Link>{' '}
                            or contact the maintainer via your submitted feedback contact note to
                            remove account or feedback records.
                        </li>
                        <li>
                            <strong className="text-cream">
                                Recommended browsers & screen size:
                            </strong>{' '}
                            Desktop Chromium, Firefox, or Safari at ≥ 1024px viewport width for full
                            TRACE OS multitasking and keyboard navigation.
                        </li>
                        <li>
                            <strong className="text-cream">Beta Scope:</strong> TRACE v1.0.0-beta.1
                            includes Act I (3 Python assignments and 3 Cybersecurity incidents, plus
                            Living World & NovaBank economy). Act II chapters and additional city
                            districts are planned for post-beta releases.
                        </li>
                    </ul>
                    <div className="pt-2">
                        <Link
                            href="/credits"
                            className="font-mono text-xs text-teal underline hover:text-amber"
                        >
                            View Open Source & CC0 Pixel-Art Credits →
                        </Link>
                    </div>
                </section>
            </div>
        </main>
    );
}
