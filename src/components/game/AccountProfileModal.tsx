'use client';

import { useState } from 'react';
import {
    Cloud,
    CloudUpload,
    Edit3,
    LogIn,
    LogOut,
    Play,
    Plus,
    RefreshCw,
    Shield,
    Terminal,
    Trash2,
    UserCheck,
    X,
} from 'lucide-react';
import { CAREERS, CAREER_LIST } from '@/content/careers';
import { PixelSpritePreview } from '@/components/game/PixelSpritePreview';
import { useGameStore } from '@/stores/gameStore';
import type { CareerId } from '@/types/game';

interface AccountProfileModalProps {
    onClose: () => void;
    initialTab?: 'profile' | 'load';
}

export function AccountProfileModal({ onClose, initialTab = 'profile' }: AccountProfileModalProps) {
    const authUser = useGameStore((s) => s.authUser);
    const configuredProviders = useGameStore((s) => s.configuredProviders);
    const cloudCharacters = useGameStore((s) => s.cloudCharacters);
    const activeCloudCharacterId = useGameStore((s) => s.activeCloudCharacterId);
    const syncStatus = useGameStore((s) => s.syncStatus);
    const pendingGuestImportPreview = useGameStore((s) => s.pendingGuestImportPreview);
    const savedPreview = useGameStore((s) => s.savedPreview);

    const refreshAuthSession = useGameStore((s) => s.refreshAuthSession);
    const createAndPlayCloudCharacter = useGameStore((s) => s.createAndPlayCloudCharacter);
    const loadAndPlayCloudCharacter = useGameStore((s) => s.loadAndPlayCloudCharacter);
    const renameAccountCharacter = useGameStore((s) => s.renameAccountCharacter);
    const deleteAccountCharacter = useGameStore((s) => s.deleteAccountCharacter);
    const importGuestProgressToAccount = useGameStore((s) => s.importGuestProgressToAccount);
    const dismissGuestImportPrompt = useGameStore((s) => s.dismissGuestImportPrompt);
    const signOutAccount = useGameStore((s) => s.signOutAccount);
    const continueSavedGame = useGameStore((s) => s.continueSavedGame);
    const goToCharacterSelect = useGameStore((s) => s.goToCharacterSelect);

    const [activeSection, setActiveSection] = useState<'profile' | 'load'>(initialTab);
    const [showCreateForm, setShowCreateForm] = useState(false);
    const [newName, setNewName] = useState('');
    const [newCareer, setNewCareer] = useState<CareerId>('python_engineer');
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editDraft, setEditDraft] = useState('');
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [importNameDraft, setImportNameDraft] = useState(
        pendingGuestImportPreview?.playerName ?? '',
    );
    const [busy, setBusy] = useState(false);
    const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

    const startOAuthFlow = async (provider: 'github' | 'google') => {
        setBusy(true);
        try {
            const csrfRes = await fetch('/api/auth/csrf');
            const csrfData = (await csrfRes.json()) as { csrfToken?: string };
            if (!csrfData.csrfToken) {
                setFeedback({ ok: false, text: 'Could not initialize authentication session.' });
                setBusy(false);
                return;
            }
            const form = document.createElement('form');
            form.method = 'POST';
            form.action = `/api/auth/signin/${provider}`;

            const csrfInput = document.createElement('input');
            csrfInput.type = 'hidden';
            csrfInput.name = 'csrfToken';
            csrfInput.value = csrfData.csrfToken;
            form.appendChild(csrfInput);

            const cbInput = document.createElement('input');
            cbInput.type = 'hidden';
            cbInput.name = 'callbackUrl';
            cbInput.value = '/';
            form.appendChild(cbInput);

            document.body.appendChild(form);
            form.submit();
        } catch {
            setFeedback({ ok: false, text: 'Failed to contact authentication endpoint.' });
            setBusy(false);
        }
    };

    const handleCreateCharacter = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newName.trim().length < 2) {
            setFeedback({ ok: false, text: 'Enter a name with at least 2 characters.' });
            return;
        }
        setBusy(true);
        setFeedback(null);
        const res = await createAndPlayCloudCharacter(newName.trim(), newCareer);
        setBusy(false);
        if (!res.ok) {
            setFeedback({ ok: false, text: res.message ?? 'Could not create character.' });
            return;
        }
        onClose();
    };

    const handleResumeCharacter = async (charId: string) => {
        setBusy(true);
        setFeedback(null);
        const res = await loadAndPlayCloudCharacter(charId);
        setBusy(false);
        if (!res.ok) {
            setFeedback({ ok: false, text: res.message ?? 'Could not load cloud save.' });
            return;
        }
        onClose();
    };

    const handleSaveRename = async (charId: string) => {
        if (editDraft.trim().length < 2) {
            setFeedback({ ok: false, text: 'Character name must be at least 2 characters.' });
            return;
        }
        setBusy(true);
        const res = await renameAccountCharacter(charId, editDraft.trim());
        setBusy(false);
        if (!res.ok) {
            setFeedback({ ok: false, text: res.message ?? 'Rename failed.' });
            return;
        }
        setEditingId(null);
        setFeedback({ ok: true, text: 'Character renamed cleanly.' });
    };

    const handleDeleteConfirmed = async (charId: string) => {
        setBusy(true);
        const res = await deleteAccountCharacter(charId);
        setBusy(false);
        setConfirmDeleteId(null);
        if (!res.ok) {
            setFeedback({ ok: false, text: res.message ?? 'Delete failed.' });
            return;
        }
        setFeedback({ ok: true, text: 'Character removed from cloud account.' });
    };

    const handleImportGuest = async () => {
        setBusy(true);
        setFeedback(null);
        const res = await importGuestProgressToAccount(
            importNameDraft.trim() || pendingGuestImportPreview?.playerName,
        );
        setBusy(false);
        if (!res.ok) {
            setFeedback({ ok: false, text: res.message ?? 'Guest import failed.' });
            return;
        }
        setFeedback({
            ok: true,
            text: 'Local guest progress imported safely into PostgreSQL cloud storage!',
        });
    };

    const hasConfiguredOAuth = configuredProviders.github || configuredProviders.google;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Account & Character Profiles"
            data-testid="account-profile-modal"
            className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[90vh] w-full max-w-3xl flex-col border-2 border-teal bg-[#1A2C37] text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/20 bg-midnight/85 px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                        <Cloud className="h-4 w-4 text-teal" />
                        <h2 className="font-pixel text-xs text-amber sm:text-sm">
                            {authUser ? 'AGENT ACCOUNT & CLOUD PROFILES' : 'LOAD GAME & ACCOUNT'}
                        </h2>
                    </div>
                    <div className="flex items-center gap-2">
                        {authUser && (
                            <button
                                type="button"
                                data-testid="account-refresh-btn"
                                onClick={() => void refreshAuthSession()}
                                className="flex items-center gap-1 border border-cream/25 bg-midnight px-2.5 py-1 font-mono text-[11px] text-sand hover:border-teal hover:text-teal"
                            >
                                <RefreshCw className="h-3 w-3" /> Sync
                            </button>
                        )}
                        <button
                            type="button"
                            data-testid="account-close-btn"
                            onClick={onClose}
                            aria-label="Close account modal"
                            className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5 text-xs">
                    {feedback && (
                        <div
                            data-testid="account-feedback"
                            className={`border p-3 font-mono text-[11px] ${
                                feedback.ok
                                    ? 'border-grass bg-forest/25 text-grass'
                                    : 'border-amber bg-amber/15 text-amber'
                            }`}
                        >
                            {feedback.text}
                        </div>
                    )}

                    {/* Auth Banner */}
                    {authUser ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 border border-teal/50 bg-midnight/90 p-3.5">
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center border border-teal bg-slate text-teal">
                                    <UserCheck className="h-5 w-5" />
                                </div>
                                <div>
                                    <div className="font-pixel text-[11px] text-cream">
                                        {authUser.displayName ??
                                            authUser.email ??
                                            'Signed-In Investigator'}
                                    </div>
                                    <div className="mt-0.5 font-mono text-[11px] text-sand">
                                        {authUser.email ?? 'Authenticated Session'} • Slots:{' '}
                                        <span className="text-teal">
                                            {cloudCharacters.length}/{authUser.maxCharacters}
                                        </span>{' '}
                                        • Status: <span className="text-grass">{syncStatus}</span>
                                    </div>
                                </div>
                            </div>
                            <button
                                type="button"
                                data-testid="account-signout-btn"
                                disabled={busy}
                                onClick={() => void signOutAccount()}
                                className="flex items-center gap-1.5 border border-cream/30 bg-slate px-3 py-1.5 font-pixel text-[10px] text-cream transition hover:border-amber hover:text-amber"
                            >
                                <LogOut className="h-3.5 w-3.5" />
                                SIGN OUT
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-3 border border-cream/20 bg-midnight/85 p-4">
                            <div className="flex items-center justify-between">
                                <span className="font-pixel text-[10px] text-teal">
                                    {activeSection === 'load'
                                        ? 'GUEST LOCAL SAVE & CLOUD SIGN-IN'
                                        : 'AUTHENTICATION STATUS: GUEST MODE'}
                                </span>
                                <div className="flex gap-1.5">
                                    <button
                                        type="button"
                                        onClick={() => setActiveSection('load')}
                                        className={`border px-2 py-0.5 font-mono text-[10px] ${
                                            activeSection === 'load'
                                                ? 'border-teal bg-teal/20 text-teal'
                                                : 'border-cream/20 text-sand'
                                        }`}
                                    >
                                        Local Save
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setActiveSection('profile')}
                                        className={`border px-2 py-0.5 font-mono text-[10px] ${
                                            activeSection === 'profile'
                                                ? 'border-teal bg-teal/20 text-teal'
                                                : 'border-cream/20 text-sand'
                                        }`}
                                    >
                                        Sign In
                                    </button>
                                </div>
                            </div>

                            {hasConfiguredOAuth ? (
                                <div className="flex flex-wrap gap-2.5 pt-1">
                                    {configuredProviders.github && (
                                        <button
                                            type="button"
                                            data-testid="oauth-signin-github"
                                            disabled={busy}
                                            onClick={() => void startOAuthFlow('github')}
                                            className="flex items-center gap-2 border-2 border-teal bg-slate px-4 py-2 font-pixel text-[10px] text-cream transition hover:bg-teal hover:text-midnight"
                                        >
                                            <LogIn className="h-3.5 w-3.5" />
                                            SIGN IN WITH GITHUB
                                        </button>
                                    )}
                                    {configuredProviders.google && (
                                        <button
                                            type="button"
                                            data-testid="oauth-signin-google"
                                            disabled={busy}
                                            onClick={() => void startOAuthFlow('google')}
                                            className="flex items-center gap-2 border-2 border-amber bg-slate px-4 py-2 font-pixel text-[10px] text-cream transition hover:bg-amber hover:text-midnight"
                                        >
                                            <LogIn className="h-3.5 w-3.5" />
                                            SIGN IN WITH GOOGLE
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div
                                    data-testid="oauth-not-configured-notice"
                                    className="border border-amber/40 bg-amber/10 p-3 font-mono text-[11px] text-sand"
                                >
                                    OAuth sign-in providers (GitHub / Google) are not configured in{' '}
                                    <code>.env</code> yet. TRACE runs locally in Guest Mode using
                                    browser saves. See <code>.env.example</code> and{' '}
                                    <code>docs/AUTHENTICATION.md</code> to enable OAuth.
                                </div>
                            )}

                            {/* Guest Local Slot */}
                            <div className="border-t border-cream/15 pt-3">
                                <div className="mb-2 font-pixel text-[9px] text-amber">
                                    LOCAL GUEST SAVE SLOT
                                </div>
                                {savedPreview ? (
                                    <div className="flex flex-wrap items-center justify-between gap-3 border border-cream/20 bg-slate/70 p-3">
                                        <div className="flex items-center gap-3">
                                            <div className="flex h-14 w-14 items-center justify-center overflow-hidden border border-cream/20 bg-midnight">
                                                <PixelSpritePreview
                                                    spriteKey={
                                                        CAREERS[savedPreview.career].spriteKey
                                                    }
                                                    scale={1.5}
                                                />
                                            </div>
                                            <div>
                                                <div className="font-pixel text-[11px] text-cream">
                                                    {savedPreview.playerName}
                                                </div>
                                                <div className="mt-0.5 font-mono text-[10px] text-teal">
                                                    {CAREERS[savedPreview.career].title} •{' '}
                                                    {savedPreview.rank} • Lv. {savedPreview.level}
                                                </div>
                                                <div className="font-mono text-[10px] text-sand/80">
                                                    Location: {savedPreview.currentMap} • Saved
                                                    locally
                                                </div>
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            data-testid="guest-resume-btn"
                                            onClick={() => {
                                                continueSavedGame();
                                                onClose();
                                            }}
                                            className="flex items-center gap-1.5 border border-amber bg-amber px-3 py-1.5 font-pixel text-[10px] text-midnight hover:bg-teal hover:border-teal"
                                        >
                                            <Play className="h-3.5 w-3.5" />
                                            RESUME GUEST
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-wrap items-center justify-between gap-2 border border-cream/15 bg-slate/45 p-3">
                                        <span className="text-sand">
                                            No local guest character saved yet.
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onClose();
                                                goToCharacterSelect();
                                            }}
                                            className="border border-teal bg-teal/20 px-3 py-1 font-pixel text-[10px] text-teal hover:bg-teal hover:text-midnight"
                                        >
                                            CREATE GUEST AGENT
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Authenticated Guest-to-Cloud Import Preview */}
                    {authUser && pendingGuestImportPreview && (
                        <div
                            data-testid="guest-import-card"
                            className="border-2 border-amber bg-midnight/95 p-4"
                        >
                            <div className="flex items-center gap-2 font-pixel text-[10px] text-amber">
                                <CloudUpload className="h-4 w-4" />
                                LOCAL GUEST SAVE DETECTED — IMPORT TO ACCOUNT?
                            </div>
                            <p className="mt-1.5 text-sand">
                                Preserve your existing local progress by importing it as an
                                independent cloud character. Existing cloud characters will never be
                                overwritten.
                            </p>
                            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-cream/15 bg-slate/55 p-3">
                                <div className="flex items-center gap-3">
                                    <div className="flex h-14 w-14 items-center justify-center overflow-hidden border border-cream/20 bg-midnight">
                                        <PixelSpritePreview
                                            spriteKey={
                                                CAREERS[pendingGuestImportPreview.career].spriteKey
                                            }
                                            scale={1.5}
                                        />
                                    </div>
                                    <div>
                                        <div className="font-mono text-xs font-semibold text-cream">
                                            {pendingGuestImportPreview.playerName} • Lv.{' '}
                                            {pendingGuestImportPreview.level} (
                                            {CAREERS[pendingGuestImportPreview.career].title})
                                        </div>
                                        <div className="font-mono text-[10px] text-teal">
                                            Map: {pendingGuestImportPreview.currentMap} • Completed
                                            missions:{' '}
                                            {pendingGuestImportPreview.completedMissions.length} •
                                            Objectives:{' '}
                                            {pendingGuestImportPreview.completedObjectives.length}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <input
                                        type="text"
                                        maxLength={32}
                                        value={importNameDraft}
                                        onChange={(e) => setImportNameDraft(e.target.value)}
                                        placeholder="Agent name..."
                                        aria-label="Imported character name"
                                        className="w-36 border border-cream/25 bg-midnight px-2 py-1 font-mono text-[11px] text-cream"
                                    />
                                    <button
                                        type="button"
                                        data-testid="guest-import-confirm-btn"
                                        disabled={busy}
                                        onClick={() => void handleImportGuest()}
                                        className="border border-grass bg-grass px-3 py-1 font-pixel text-[10px] text-midnight hover:bg-teal"
                                    >
                                        IMPORT TO CLOUD
                                    </button>
                                    <button
                                        type="button"
                                        data-testid="guest-import-dismiss-btn"
                                        disabled={busy}
                                        onClick={dismissGuestImportPrompt}
                                        className="border border-cream/25 bg-midnight px-2.5 py-1 font-mono text-[10px] text-sand hover:border-amber hover:text-amber"
                                    >
                                        Keep Local Only
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Authenticated Character Roster */}
                    {authUser && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-pixel text-[10px] text-teal">
                                    CLOUD CHARACTER PROFILES ({cloudCharacters.length}/
                                    {authUser.maxCharacters})
                                </span>
                                {cloudCharacters.length < authUser.maxCharacters && (
                                    <button
                                        type="button"
                                        data-testid="cloud-new-character-toggle"
                                        onClick={() => setShowCreateForm((v) => !v)}
                                        className="flex items-center gap-1 border border-teal bg-teal px-3 py-1 font-pixel text-[9px] text-midnight hover:bg-amber"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        NEW CHARACTER
                                    </button>
                                )}
                            </div>

                            {showCreateForm && cloudCharacters.length < authUser.maxCharacters && (
                                <form
                                    onSubmit={(e) => void handleCreateCharacter(e)}
                                    data-testid="cloud-create-character-form"
                                    className="space-y-3 border border-teal bg-midnight/95 p-4"
                                >
                                    <div className="font-pixel text-[10px] text-amber">
                                        CREATE NEW CLOUD CHARACTER
                                    </div>
                                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                        <div>
                                            <label className="mb-1 block font-mono text-[10px] text-sand">
                                                CHARACTER NAME
                                            </label>
                                            <input
                                                type="text"
                                                maxLength={32}
                                                data-testid="cloud-char-name-input"
                                                value={newName}
                                                onChange={(e) => setNewName(e.target.value)}
                                                placeholder="e.g. Jordan Vale"
                                                className="w-full border border-cream/30 bg-slate px-3 py-1.5 font-mono text-xs text-cream focus:border-teal focus:outline-none"
                                            />
                                        </div>
                                        <div>
                                            <label className="mb-1 block font-mono text-[10px] text-sand">
                                                DIVISION CAREER
                                            </label>
                                            <div className="grid grid-cols-2 gap-2">
                                                {CAREER_LIST.map((car) => {
                                                    const active = newCareer === car.id;
                                                    const Icon =
                                                        car.id === 'python_engineer'
                                                            ? Terminal
                                                            : Shield;
                                                    return (
                                                        <button
                                                            key={car.id}
                                                            type="button"
                                                            data-testid={`cloud-career-${car.id}`}
                                                            onClick={() => setNewCareer(car.id)}
                                                            className={`flex items-center justify-center gap-1.5 border px-2 py-1.5 font-mono text-[10px] ${
                                                                active
                                                                    ? 'border-teal bg-teal/20 text-teal'
                                                                    : 'border-cream/20 bg-slate text-sand'
                                                            }`}
                                                        >
                                                            <Icon className="h-3.5 w-3.5" />
                                                            {car.id === 'python_engineer'
                                                                ? 'Python'
                                                                : 'Security'}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex justify-end gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setShowCreateForm(false)}
                                            className="border border-cream/25 px-3 py-1 font-mono text-[10px] text-sand"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={busy}
                                            data-testid="cloud-create-submit-btn"
                                            className="border border-teal bg-teal px-4 py-1 font-pixel text-[10px] text-midnight hover:bg-amber"
                                        >
                                            CREATE &amp; PLAY
                                        </button>
                                    </div>
                                </form>
                            )}

                            {cloudCharacters.length === 0 ? (
                                <div className="border border-cream/15 bg-midnight/70 p-4 text-center text-sand">
                                    No cloud characters created yet. Click{' '}
                                    <strong>NEW CHARACTER</strong> above or import a local guest
                                    save.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {cloudCharacters.map((char) => {
                                        const isCurrent = activeCloudCharacterId === char.id;
                                        const careerDef = CAREERS[char.career];
                                        return (
                                            <div
                                                key={char.id}
                                                data-testid={`cloud-character-card-${char.id}`}
                                                className={`flex flex-wrap items-center justify-between gap-3 border p-3.5 ${
                                                    isCurrent
                                                        ? 'border-teal bg-midnight'
                                                        : 'border-cream/20 bg-midnight/80'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-cream/20 bg-slate/80">
                                                        <PixelSpritePreview
                                                            spriteKey={careerDef.spriteKey}
                                                            scale={2}
                                                        />
                                                    </div>
                                                    <div>
                                                        {editingId === char.id ? (
                                                            <div className="flex items-center gap-1.5">
                                                                <input
                                                                    type="text"
                                                                    maxLength={32}
                                                                    data-testid={`rename-input-${char.id}`}
                                                                    value={editDraft}
                                                                    onChange={(e) =>
                                                                        setEditDraft(e.target.value)
                                                                    }
                                                                    className="border border-teal bg-slate px-2 py-0.5 font-mono text-xs text-cream"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    data-testid={`rename-save-${char.id}`}
                                                                    onClick={() =>
                                                                        void handleSaveRename(
                                                                            char.id,
                                                                        )
                                                                    }
                                                                    className="border border-grass bg-grass px-2 py-0.5 font-mono text-[10px] text-midnight"
                                                                >
                                                                    Save
                                                                </button>
                                                            </div>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <span className="font-pixel text-xs text-cream">
                                                                    {char.displayName}
                                                                </span>
                                                                <span className="border border-amber/40 bg-amber/15 px-1.5 py-0.5 font-mono text-[10px] text-amber">
                                                                    Lv. {char.level}
                                                                </span>
                                                            </div>
                                                        )}
                                                        <div className="mt-1 font-mono text-[11px] text-teal">
                                                            {careerDef.title} • {char.rank}
                                                        </div>
                                                        <div className="mt-0.5 font-mono text-[10px] text-sand/85">
                                                            Location: {char.currentMap} • Cases:{' '}
                                                            {char.completedCasesCount} • Python
                                                            Missions:{' '}
                                                            {char.completedEngineeringCount} • Rev.
                                                            {char.revision}
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex flex-wrap items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        data-testid={`cloud-resume-${char.id}`}
                                                        disabled={busy}
                                                        onClick={() =>
                                                            void handleResumeCharacter(char.id)
                                                        }
                                                        className="flex items-center gap-1 border border-teal bg-teal px-3 py-1.5 font-pixel text-[10px] text-midnight hover:bg-amber"
                                                    >
                                                        <Play className="h-3.5 w-3.5" />
                                                        RESUME
                                                    </button>
                                                    <button
                                                        type="button"
                                                        data-testid={`cloud-rename-btn-${char.id}`}
                                                        onClick={() => {
                                                            setEditingId(char.id);
                                                            setEditDraft(char.displayName);
                                                        }}
                                                        aria-label={`Rename ${char.displayName}`}
                                                        className="border border-cream/25 bg-slate p-1.5 text-sand hover:border-teal hover:text-teal"
                                                    >
                                                        <Edit3 className="h-3.5 w-3.5" />
                                                    </button>
                                                    {confirmDeleteId === char.id ? (
                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                data-testid={`cloud-delete-confirm-${char.id}`}
                                                                disabled={busy}
                                                                onClick={() =>
                                                                    void handleDeleteConfirmed(
                                                                        char.id,
                                                                    )
                                                                }
                                                                className="border border-red-400 bg-red-900/60 px-2 py-1 font-mono text-[10px] text-red-100"
                                                            >
                                                                Confirm Delete
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setConfirmDeleteId(null)
                                                                }
                                                                className="border border-cream/25 px-2 py-1 font-mono text-[10px] text-sand"
                                                            >
                                                                No
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            data-testid={`cloud-delete-btn-${char.id}`}
                                                            onClick={() =>
                                                                setConfirmDeleteId(char.id)
                                                            }
                                                            aria-label={`Delete ${char.displayName}`}
                                                            className="border border-cream/25 bg-slate p-1.5 text-sand hover:border-red-400 hover:text-red-300"
                                                        >
                                                            <Trash2 className="h-3.5 w-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
