'use client';

import { useEffect, useState } from 'react';
import { Lock, Mail, MailOpen, MessageSquareReply, Paperclip, ShieldAlert } from 'lucide-react';
import { getVisibleMessages } from '@/content/messages/traceOsMessages';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import { useGameStore } from '@/stores/gameStore';

export function MessagesApp() {
    const career = useGameStore((s) => s.career);
    const storyProgress = useGameStore((s) => s.storyProgress);
    const readMessageIds = useGameStore((s) => s.readMessageIds);
    const repliedMessageIds = useGameStore((s) => s.repliedMessageIds);
    const markMessageRead = useGameStore((s) => s.markMessageRead);
    const replyToTraceOsMessage = useGameStore((s) => s.replyToTraceOsMessage);
    const openVirtualFile = useGameStore((s) => s.openVirtualFile);
    const workstationId = useTraceOsStore((s) => s.workstationId);
    const openApp = useTraceOsStore((s) => s.openApp);

    const visibleMessages = getVisibleMessages({
        career,
        storyProgress,
        workstationId: workstationId ?? undefined,
    });

    const [selectedId, setSelectedId] = useState<string>(visibleMessages[0]?.id ?? '');

    const selectedMessage =
        visibleMessages.find((m) => m.id === selectedId) ?? visibleMessages[0] ?? null;

    useEffect(() => {
        if (selectedMessage && !readMessageIds.includes(selectedMessage.id)) {
            markMessageRead(selectedMessage.id);
        }
    }, [selectedMessage, readMessageIds, markMessageRead]);

    const handleOpenAttachment = (filePath: string) => {
        openVirtualFile(filePath, workstationId ?? 'ws_apartment_pc');
        if (filePath.endsWith('.py') && workstationId === 'ws_engineering_b2') {
            openApp('code_studio', { filePath });
        } else {
            openApp('file_explorer', { filePath });
        }
    };

    const unreadCount = visibleMessages.filter((m) => !readMessageIds.includes(m.id)).length;

    return (
        <div
            data-testid="trace-os-messages"
            className="grid h-full min-h-0 grid-cols-1 bg-midnight/60 text-cream md:grid-cols-[260px_1fr]"
        >
            {/* Inbox List */}
            <div className="min-h-0 overflow-y-auto border-b border-cream/15 bg-midnight/85 p-3 md:border-r md:border-b-0">
                <div className="mb-2 flex items-center justify-between px-1 font-pixel text-[9px] text-sand">
                    <span>INBOX ({visibleMessages.length})</span>
                    <span className={unreadCount === 0 ? 'text-grass' : 'text-amber'}>
                        {unreadCount === 0 ? 'ALL READ' : `${unreadCount} UNREAD`}
                    </span>
                </div>
                <div className="space-y-1.5">
                    {visibleMessages.map((msg) => {
                        const isRead = readMessageIds.includes(msg.id);
                        const isSelected = selectedMessage?.id === msg.id;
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
                                        : 'border-cream/15 bg-midnight/65 text-cream/85 hover:border-teal/50'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="flex items-center gap-1.5 text-xs font-semibold">
                                        {msg.tag === 'encrypted' ? (
                                            <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber" />
                                        ) : isRead ? (
                                            <MailOpen className="h-3.5 w-3.5 shrink-0 text-teal" />
                                        ) : (
                                            <Mail className="h-3.5 w-3.5 shrink-0 text-amber" />
                                        )}
                                        <span className="truncate">{msg.senderName}</span>
                                    </span>
                                    {!isRead && (
                                        <span className="bg-amber px-1.5 py-0.5 font-mono text-[9px] font-bold text-midnight">
                                            NEW
                                        </span>
                                    )}
                                </div>
                                <div className="mt-1 truncate text-xs text-sand">{msg.subject}</div>
                                <div className="mt-0.5 font-mono text-[10px] text-cream/55">
                                    {msg.timestamp}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Thread Reader */}
            <div className="flex min-h-0 flex-col justify-between overflow-y-auto p-4">
                {selectedMessage ? (
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-cream/15 pb-3">
                            <div>
                                <h3 className="text-base font-semibold text-cream">
                                    {selectedMessage.subject}
                                </h3>
                                <div className="mt-1 font-mono text-xs text-teal">
                                    {selectedMessage.senderName} ({selectedMessage.senderRole}) &lt;
                                    {selectedMessage.senderAddress}&gt;
                                </div>
                                <div className="mt-0.5 font-mono text-[10px] text-sand/75">
                                    {selectedMessage.timestamp}
                                </div>
                            </div>
                            {selectedMessage.tag === 'encrypted' && (
                                <span className="flex items-center gap-1 border border-amber/60 bg-amber/15 px-2 py-1 font-mono text-[10px] text-amber">
                                    <Lock className="h-3 w-3" />
                                    ENCRYPTED RELAY
                                </span>
                            )}
                        </div>

                        <div className="whitespace-pre-line border border-cream/15 bg-midnight/85 p-4 text-sm leading-relaxed text-cream">
                            {selectedMessage.body}
                        </div>

                        {selectedMessage.attachmentPaths &&
                            selectedMessage.attachmentPaths.length > 0 && (
                                <div className="border border-cream/15 bg-slate/45 p-3">
                                    <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase text-teal">
                                        <Paperclip className="h-3 w-3" />
                                        Virtual Workspace Attachments
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        {selectedMessage.attachmentPaths.map((attPath) => (
                                            <button
                                                key={attPath}
                                                type="button"
                                                onClick={() => handleOpenAttachment(attPath)}
                                                className="border border-teal/50 bg-midnight px-2.5 py-1 font-mono text-[11px] text-teal transition hover:border-amber hover:text-amber"
                                            >
                                                {attPath.split('/').pop()}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                        {selectedMessage.replyOptions &&
                            selectedMessage.replyOptions.length > 0 && (
                                <div className="border border-amber/35 bg-midnight/75 p-3">
                                    <div className="mb-2 flex items-center gap-1.5 font-mono text-[10px] uppercase text-amber">
                                        <MessageSquareReply className="h-3.5 w-3.5" />
                                        Quick Response
                                    </div>
                                    <div className="space-y-2">
                                        {selectedMessage.replyOptions.map((opt) => {
                                            const replied = repliedMessageIds.includes(opt.id);
                                            return (
                                                <div key={opt.id}>
                                                    {replied ? (
                                                        <div className="border border-grass/50 bg-forest/25 px-3 py-2 font-mono text-xs text-grass">
                                                            {opt.replyText}
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                replyToTraceOsMessage(
                                                                    selectedMessage.id,
                                                                    opt,
                                                                )
                                                            }
                                                            className="w-full border border-teal/60 bg-slate/80 px-3 py-2 text-left font-mono text-xs text-cream transition hover:border-amber hover:text-amber"
                                                        >
                                                            &gt; {opt.label}
                                                        </button>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                    </div>
                ) : (
                    <div className="text-xs text-sand">Select a message to inspect.</div>
                )}
            </div>
        </div>
    );
}
