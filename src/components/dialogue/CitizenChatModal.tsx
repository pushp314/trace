'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
    Activity,
    Briefcase,
    Coins,
    HeartHandshake,
    Home,
    MessageSquare,
    Send,
    Volume2,
    VolumeX,
    X,
} from 'lucide-react';
import { CITIZEN_IDS, CITIZEN_PROFILES } from '@/features/living-world/citizensCatalog';
import { describeRelationshipBand } from '@/features/living-world/RelationshipEngine';
import type { CitizenId } from '@/features/living-world/types';
import { formatWorldClock } from '@/features/living-world/WorldClock';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { speakNarration, stopSpeechNarration } from '@/lib/audio/voice';
import { WORLD_NPCS } from '@/content/npcs/worldNpcs';
import { useGameStore } from '@/stores/gameStore';

const QUICK_TOPICS = [
    'How is your day going?',
    'Tell me about your family and personal goals.',
    'Have you noticed anything unusual around Acme Labs or Project MIRROR?',
    'Do you need help with anything today?',
];

export function CitizenChatModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const activeCitizenChatId = useGameStore((s) => s.activeCitizenChatId);
    const citizenChatBusy = useGameStore((s) => s.citizenChatBusy);
    const livingWorld = useGameStore((s) => s.livingWorld);
    const settings = useGameStore((s) => s.settings);
    const ollamaStatus = useGameStore((s) => s.ollamaStatus);

    const openCitizenChat = useGameStore((s) => s.openCitizenChat);
    const closeCitizenChat = useGameStore((s) => s.closeCitizenChat);
    const sendCitizenChatMessage = useGameStore((s) => s.sendCitizenChatMessage);
    const updateSettings = useGameStore((s) => s.updateSettings);

    const [draft, setDraft] = useState('');
    const scrollRef = useRef<HTMLDivElement | null>(null);

    const citizenId: CitizenId = activeCitizenChatId ?? 'maya_chen';
    const agent = livingWorld.agents[citizenId];
    const profile = CITIZEN_PROFILES[citizenId];
    const npcDef = WORLD_NPCS[profile.npcId];
    const messages = useMemo(
        () => livingWorld.conversationsByAgent[citizenId] ?? [],
        [livingWorld.conversationsByAgent, citizenId],
    );
    const voiceEnabled = settings.voiceNarrationEnabled !== false;

    useEffect(() => {
        if (activeOverlay !== 'citizen_chat') {
            stopSpeechNarration();
            return;
        }
        const el = scrollRef.current;
        if (el) {
            el.scrollTop = el.scrollHeight;
        }
    }, [activeOverlay, messages.length, citizenId]);

    useEffect(() => {
        if (activeOverlay !== 'citizen_chat') return;
        const last = messages[messages.length - 1];
        if (!last || last.speaker !== 'citizen') return;
        if (voiceEnabled && settings.sfxEnabled) {
            speakNarration(last.text, {
                speaker: last.speakerName,
                fast: settings.textSpeed === 'fast',
                volume: settings.voiceVolume ?? 0.9,
                rate: settings.voiceRate ?? 1.0,
                voiceUri: settings.preferredVoiceUri,
            });
        }
    }, [
        activeOverlay,
        messages,
        voiceEnabled,
        settings.sfxEnabled,
        settings.textSpeed,
        settings.voiceVolume,
        settings.voiceRate,
        settings.preferredVoiceUri,
    ]);

    if (activeOverlay !== 'citizen_chat' || !agent) return null;

    const trustScore = agent.relationships.player ?? 0;
    const trustLabel = describeRelationshipBand(trustScore);

    const handleSend = async (textToSend?: string) => {
        const clean = (textToSend ?? draft).trim();
        if (!clean || citizenChatBusy) return;
        if (!textToSend) setDraft('');
        await sendCitizenChatMessage(citizenId, clean);
    };

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Living World Citizen Conversation"
            data-testid="citizen-chat-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex h-[min(88vh,680px)] w-full max-w-5xl flex-col border-2 border-teal bg-[#1A2C37] text-cream shadow-[0_24px_70px_rgba(0,0,0,0.85)]">
                {/* Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/20 bg-[#0F1B23] px-5 py-3.5">
                    <div className="flex items-center gap-3">
                        <MessageSquare className="h-5 w-5 text-amber" />
                        <div>
                            <h2 className="font-pixel text-xs text-amber sm:text-sm">
                                NOVA CITY LIVING CITIZENS • {formatWorldClock(livingWorld.clock)}
                            </h2>
                            <p
                                data-testid="citizen-ai-mode-badge"
                                className="mt-0.5 text-xs text-sand"
                            >
                                AI Mode:{' '}
                                {ollamaStatus.aiMode === 'LOCAL_AI' &&
                                settings.aiInferenceEnabled !== false &&
                                ollamaStatus.reachable
                                    ? `Local AI (${ollamaStatus.model})`
                                    : 'Public Simulation (Deterministic Persona Engine)'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => {
                                const next = !voiceEnabled;
                                if (!next) stopSpeechNarration();
                                updateSettings({ voiceNarrationEnabled: next });
                            }}
                            className={`flex items-center gap-1 border px-2.5 py-1 text-xs font-semibold transition ${
                                voiceEnabled
                                    ? 'border-amber bg-amber/20 text-amber'
                                    : 'border-cream/30 bg-[#192D38] text-sand'
                            }`}
                        >
                            {voiceEnabled ? (
                                <>
                                    <Volume2 className="h-3.5 w-3.5" /> Voice ON
                                </>
                            ) : (
                                <>
                                    <VolumeX className="h-3.5 w-3.5" /> Voice OFF
                                </>
                            )}
                        </button>
                        <button
                            type="button"
                            data-testid="citizen-chat-close-btn"
                            onClick={() => {
                                stopSpeechNarration();
                                closeCitizenChat();
                            }}
                            className="flex items-center gap-1.5 border border-cream/35 bg-[#192D38] px-3 py-1 text-xs font-semibold text-cream transition hover:border-amber hover:text-amber"
                        >
                            <X className="h-4 w-4" />
                            <span>End Chat [Esc]</span>
                        </button>
                    </div>
                </div>

                {/* Split Roster + Conversation */}
                <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[270px_1fr]">
                    {/* Left Roster */}
                    <div className="space-y-2 overflow-y-auto border-b border-cream/20 bg-[#101C24] p-3 md:border-r md:border-b-0">
                        <div className="px-1 font-sans text-xs font-bold tracking-wider text-sand uppercase">
                            Autonomous Citizens (5)
                        </div>
                        {CITIZEN_IDS.map((id) => {
                            const c = livingWorld.agents[id];
                            const p = CITIZEN_PROFILES[id];
                            const active = id === citizenId;
                            return (
                                <button
                                    key={id}
                                    type="button"
                                    data-testid={`citizen-select-${id}`}
                                    onClick={() => openCitizenChat(id)}
                                    className={`w-full border p-2.5 text-left transition ${
                                        active
                                            ? 'border-teal bg-[#1E3340] text-cream'
                                            : 'border-cream/15 bg-[#14232C] text-sand hover:border-teal/60'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-bold text-cream">
                                            {c.name}
                                        </span>
                                        <span className="font-mono text-[11px] text-amber">
                                            {c.balance} Cr
                                        </span>
                                    </div>
                                    <div className="text-xs text-teal">{p.occupation}</div>
                                    <div className="mt-1 truncate text-xs text-sand/90">
                                        @ {c.currentLocation.replace(/_/g, ' ')}
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {/* Right Active Citizen Conversation */}
                    <div className="flex min-h-0 flex-col bg-[#14232C]">
                        {/* Citizen Profile Header */}
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-cream/20 bg-[#112029] p-4">
                            <div className="flex items-start gap-3">
                                <div className="h-14 w-14 shrink-0 overflow-hidden border-2 border-amber/75 bg-[#1E3340]">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={resolveAssetUrl(
                                            npcDef?.portrait ??
                                                '/assets/portraits/portrait-citizen-a.png',
                                        )}
                                        alt={agent.name}
                                        className="pixelated h-full w-full object-cover"
                                    />
                                </div>
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-pixel text-xs text-amber sm:text-sm">
                                            {agent.name}
                                        </h3>
                                        <span className="border border-teal/50 bg-teal/15 px-2 py-0.5 text-xs font-semibold text-teal">
                                            {trustLabel} ({trustScore})
                                        </span>
                                    </div>
                                    <p className="mt-1 text-xs text-cream">
                                        {profile.occupation} • Traits: {agent.traits.join(', ')}
                                    </p>
                                    <p className="mt-0.5 text-xs text-sand">
                                        Goal: {agent.personalGoals[0]}
                                    </p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 border border-cream/15 bg-[#0D1820] px-3 py-2 text-xs text-sand">
                                <span className="flex items-center gap-1">
                                    <Home className="h-3 w-3 text-teal" /> {profile.homeLabel}
                                </span>
                                <span className="flex items-center gap-1">
                                    <Activity className="h-3 w-3 text-grass" /> Energy{' '}
                                    {agent.energy}%
                                </span>
                                <span className="flex items-center gap-1">
                                    <Briefcase className="h-3 w-3 text-amber" /> Stress{' '}
                                    {agent.stress}%
                                </span>
                                <span className="flex items-center gap-1">
                                    <Coins className="h-3 w-3 text-amber" /> {agent.balance} Credits
                                </span>
                            </div>
                        </div>

                        {/* Activity & Recent Memory Strip */}
                        <div className="border-b border-cream/15 bg-[#0F1B23] px-4 py-2 text-xs text-sand">
                            <span className="font-semibold text-teal">Current Activity:</span>{' '}
                            {agent.currentActivity} •{' '}
                            <span className="font-semibold text-amber">Memories:</span>{' '}
                            {agent.recentMemories.length} recorded
                        </div>

                        {/* Scrollable Chat Transcript */}
                        <div
                            ref={scrollRef}
                            data-testid="citizen-chat-history"
                            className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
                        >
                            {messages.length === 0 ? (
                                <div className="border border-cream/15 bg-[#0F1B23] p-4 text-sm text-sand">
                                    <p className="font-semibold text-cream">
                                        Start a free-text conversation with {agent.name}.
                                    </p>
                                    <p className="mt-1 text-xs">
                                        {profile.familySummary} Responses reflect their personality,
                                        schedule, finances, and only the facts they have observed.
                                    </p>
                                </div>
                            ) : (
                                messages.map((m) => (
                                    <div
                                        key={m.id}
                                        className={`border p-3 text-sm leading-relaxed ${
                                            m.speaker === 'player'
                                                ? 'ml-8 border-amber/50 bg-[#1D2F3A] text-cream'
                                                : 'mr-8 border-teal/55 bg-[#0F1C24] text-cream'
                                        }`}
                                    >
                                        <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                                            <span
                                                className={
                                                    m.speaker === 'player'
                                                        ? 'font-bold text-amber'
                                                        : 'font-bold text-teal'
                                                }
                                            >
                                                {m.speakerName}
                                            </span>
                                            <div className="flex items-center gap-2">
                                                {m.provider && (
                                                    <span className="font-mono text-[10px] text-sand/85">
                                                        [
                                                        {m.provider === 'ollama'
                                                            ? 'Qwen AI'
                                                            : 'Fallback'}
                                                        ]
                                                    </span>
                                                )}
                                                {m.speaker === 'citizen' && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            speakNarration(m.text, {
                                                                speaker: m.speakerName,
                                                                volume: settings.voiceVolume ?? 0.9,
                                                                rate: settings.voiceRate ?? 1.0,
                                                                voiceUri:
                                                                    settings.preferredVoiceUri,
                                                                manual: true,
                                                            })
                                                        }
                                                        aria-label="Replay citizen line aloud"
                                                        className="border border-cream/25 px-1.5 py-0.5 text-[11px] text-teal hover:border-amber hover:text-amber"
                                                    >
                                                        <Volume2 className="h-3 w-3" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <p>{m.text}</p>
                                        {m.actionSummary && (
                                            <div className="mt-1.5 flex items-center gap-1 font-mono text-[11px] text-sand">
                                                <HeartHandshake className="h-3 w-3 text-amber" />
                                                <span>Action: {m.actionSummary}</span>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                            {citizenChatBusy && (
                                <div className="border border-teal/40 bg-[#0F1C24] px-3 py-2 font-mono text-xs text-teal">
                                    {agent.name} is thinking...
                                </div>
                            )}
                        </div>

                        {/* Quick Topic Chips + Free-Text Form */}
                        <div className="border-t border-cream/20 bg-[#0F1B23] p-3">
                            <div className="mb-2 flex flex-wrap gap-1.5">
                                {QUICK_TOPICS.map((topic) => (
                                    <button
                                        key={topic}
                                        type="button"
                                        disabled={citizenChatBusy}
                                        onClick={() => void handleSend(topic)}
                                        className="border border-teal/45 bg-[#182B36] px-2.5 py-1 text-xs text-sand transition hover:border-amber hover:text-amber disabled:opacity-50"
                                    >
                                        {topic}
                                    </button>
                                ))}
                            </div>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    void handleSend();
                                }}
                                className="flex gap-2"
                            >
                                <input
                                    type="text"
                                    data-testid="citizen-chat-input"
                                    value={draft}
                                    maxLength={240}
                                    disabled={citizenChatBusy}
                                    onChange={(e) => setDraft(e.target.value)}
                                    placeholder={`Ask ${agent.name} anything...`}
                                    className="flex-1 border border-cream/30 bg-[#0A1319] px-3 py-2 text-sm text-cream placeholder:text-sand/60 focus:border-teal focus:outline-none"
                                />
                                <button
                                    type="submit"
                                    data-testid="citizen-chat-send"
                                    disabled={citizenChatBusy || !draft.trim()}
                                    className="flex items-center gap-1.5 border border-teal bg-teal px-4 py-2 text-xs font-bold text-midnight transition hover:border-amber hover:bg-amber disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    <Send className="h-3.5 w-3.5" />
                                    <span>Send</span>
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
