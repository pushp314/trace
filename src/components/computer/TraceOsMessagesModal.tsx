'use client';

import { useEffect, useState } from 'react';
import { Lock, Mail, MailOpen, ShieldAlert, Volume2, X } from 'lucide-react';
import { OPENING_MESSAGES } from '@/content/messages/openingMessages';
import { speakNarration, stopSpeechNarration } from '@/lib/audio/voice';
import { useGameStore } from '@/stores/gameStore';

export function TraceOsMessagesModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const readMessageIds = useGameStore((s) => s.readMessageIds);
    const markMessageRead = useGameStore((s) => s.markMessageRead);
    const closeOverlay = useGameStore((s) => s.closeOverlay);
    const setOverlay = useGameStore((s) => s.setOverlay);
    const settings = useGameStore((s) => s.settings);
    const playerName = useGameStore((s) => s.playerName);

    const [selectedId, setSelectedId] = useState<string>(OPENING_MESSAGES[0].id);

    const isOpen = activeOverlay === 'messages';

    // Mark the currently viewed message as read when Messages is open
    useEffect(() => {
        if (isOpen && selectedId) {
            markMessageRead(selectedId);
        }
    }, [isOpen, selectedId, markMessageRead]);

    if (!isOpen) return null;

    const selectedMessage =
        OPENING_MESSAGES.find((m) => m.id === selectedId) ?? OPENING_MESSAGES[0];

    const allRead = OPENING_MESSAGES.every((m) => readMessageIds.includes(m.id));

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="TRACE OS Messages"
            data-testid="trace-os-messages"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex w-full max-w-3xl flex-col border-2 border-teal bg-[#1A2C37] text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                {/* TRACE OS Window Bar */}
                <div className="flex items-center justify-between border-b-2 border-teal bg-[#0F1B23] px-4 py-3">
                    <div className="flex items-center gap-3">
                        <span className="border border-teal bg-teal/20 px-2 py-0.5 font-pixel text-[10px] text-teal">
                            TRACE OS
                        </span>
                        <span className="font-mono text-xs text-sand">
                            MESSAGES • {playerName || 'Investigator'}@novacity
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close TRACE OS Messages"
                        className="flex items-center gap-1 border border-cream/30 bg-slate px-2 py-1 text-xs text-cream transition hover:border-amber hover:text-amber"
                    >
                        <X className="h-3.5 w-3.5" />
                        <span>[Esc]</span>
                    </button>
                </div>

                {/* Split Inbox + Reader */}
                <div className="grid min-h-[340px] grid-cols-1 md:grid-cols-[260px_1fr]">
                    {/* Inbox list */}
                    <div className="border-b border-cream/15 bg-midnight/50 p-3 md:border-r md:border-b-0">
                        <div className="mb-2 flex items-center justify-between px-1 font-pixel text-[9px] text-sand">
                            <span>INBOX ({OPENING_MESSAGES.length})</span>
                            <span className={allRead ? 'text-grass' : 'text-amber'}>
                                {allRead ? 'ALL READ' : 'UNREAD'}
                            </span>
                        </div>
                        <div className="space-y-2">
                            {OPENING_MESSAGES.map((msg) => {
                                const isRead = readMessageIds.includes(msg.id);
                                const isSelected = msg.id === selectedMessage.id;
                                return (
                                    <button
                                        key={msg.id}
                                        type="button"
                                        data-testid={`message-item-${msg.id}`}
                                        onClick={() => {
                                            setSelectedId(msg.id);
                                            markMessageRead(msg.id);
                                        }}
                                        className={`w-full border p-2.5 text-left transition ${
                                            isSelected
                                                ? 'border-teal bg-slate text-cream'
                                                : 'border-cream/15 bg-midnight/70 text-cream/85 hover:border-cream/40'
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="flex items-center gap-1.5 text-xs font-semibold">
                                                {msg.tag === 'encrypted' ? (
                                                    <ShieldAlert className="h-3.5 w-3.5 text-amber" />
                                                ) : isRead ? (
                                                    <MailOpen className="h-3.5 w-3.5 text-teal" />
                                                ) : (
                                                    <Mail className="h-3.5 w-3.5 text-amber" />
                                                )}
                                                {msg.senderName}
                                            </span>
                                            {!isRead && (
                                                <span className="bg-amber px-1.5 py-0.5 font-mono text-[9px] font-bold text-midnight">
                                                    NEW
                                                </span>
                                            )}
                                        </div>
                                        <div className="mt-1 truncate text-xs text-sand">
                                            {msg.subject}
                                        </div>
                                        <div className="mt-1 font-mono text-[10px] text-cream/55">
                                            {msg.timestamp}
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Message reader */}
                    <div className="flex flex-col justify-between bg-[#101C24]/90 p-5">
                        <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/20 pb-3">
                                <div>
                                    <h3 className="text-base font-bold text-cream">
                                        {selectedMessage.subject}
                                    </h3>
                                    <div className="mt-1 font-mono text-xs text-teal">
                                        From: {selectedMessage.senderName} &lt;
                                        {selectedMessage.senderAddress}&gt;
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            speakNarration(
                                                `${selectedMessage.subject}. From ${selectedMessage.senderName}. ${selectedMessage.body}`,
                                                {
                                                    speaker: selectedMessage.senderName,
                                                    fast: settings.textSpeed === 'fast',
                                                    manual: true,
                                                },
                                            )
                                        }
                                        className="flex items-center gap-1 border border-teal/60 bg-[#182B36] px-2.5 py-1 font-sans text-xs font-semibold text-teal transition hover:border-amber hover:text-amber"
                                    >
                                        <Volume2 className="h-3.5 w-3.5" />
                                        <span>Read Aloud</span>
                                    </button>
                                    {selectedMessage.tag === 'encrypted' && (
                                        <span className="flex items-center gap-1 border border-amber/70 bg-amber/15 px-2.5 py-1 font-mono text-xs font-semibold text-amber">
                                            <Lock className="h-3.5 w-3.5" />
                                            ENCRYPTED RELAY
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="mt-4 border border-cream/20 bg-[#0C161D] p-4 text-[15px] leading-relaxed text-cream">
                                {selectedMessage.body}
                            </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-cream/20 pt-3 text-xs text-sand">
                            <span>
                                {allRead
                                    ? 'All incoming messages inspected.'
                                    : 'Select every unread message in your inbox to complete inspection.'}
                            </span>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        stopSpeechNarration();
                                        setOverlay('journal');
                                    }}
                                    className="border border-amber/70 bg-amber/15 px-3 py-1.5 font-sans text-xs font-bold text-amber transition hover:bg-amber hover:text-midnight"
                                >
                                    Open Journal / Map
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        stopSpeechNarration();
                                        closeOverlay();
                                    }}
                                    className="border border-teal bg-teal px-4 py-1.5 font-sans text-xs font-bold text-midnight transition hover:border-amber hover:bg-amber"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
