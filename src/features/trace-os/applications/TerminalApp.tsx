'use client';

import { useEffect, useRef, useState } from 'react';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import { executeTerminalCommand } from '@/features/trace-os/terminal/TerminalRegistry';
import { WORKSTATIONS } from '@/game/systems/WorkstationManager';
import { useGameStore } from '@/stores/gameStore';

interface TerminalLine {
    id: string;
    text: string;
    kind: 'prompt' | 'output' | 'system';
}

export function TerminalApp() {
    const storyProgress = useGameStore((s) => s.storyProgress);
    const virtualFileEdits = useGameStore((s) => s.virtualFileEdits);
    const terminalHistoryByWorkstation = useGameStore((s) => s.terminalHistoryByWorkstation);
    const settings = useGameStore((s) => s.settings);
    const recordTerminalCommand = useGameStore((s) => s.recordTerminalCommand);
    const openVirtualFile = useGameStore((s) => s.openVirtualFile);
    const workstationId = useTraceOsStore((s) => s.workstationId) ?? 'ws_engineering_b2';
    const cwd = useTraceOsStore((s) => s.terminalCwd);
    const setTerminalCwd = useTraceOsStore((s) => s.setTerminalCwd);

    const ws = WORKSTATIONS[workstationId];
    const history = terminalHistoryByWorkstation[workstationId] ?? [];

    const [input, setInput] = useState('');
    const [historyIndex, setHistoryIndex] = useState<number | null>(null);
    const [lines, setLines] = useState<TerminalLine[]>([
        {
            id: 'banner_1',
            kind: 'system',
            text: `${ws.welcomeBanner} — Type 'help' for supported commands.`,
        },
    ]);

    const bottomRef = useRef<HTMLDivElement | null>(null);
    const inputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'auto' });
    }, [lines]);

    const shortPrompt = `${ws.userAccountLabel.split('@')[0]}@acme:${cwd.replace(ws.homePath, '~')}$`;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const cmdText = input.trim();
        const promptLine: TerminalLine = {
            id: `p_${Date.now()}`,
            kind: 'prompt',
            text: `${shortPrompt} ${cmdText}`,
        };

        if (!cmdText) {
            setLines((prev) => [...prev, promptLine]);
            setInput('');
            return;
        }

        const result = executeTerminalCommand(cmdText, {
            workstation: ws,
            cwd,
            history,
            fsContext: {
                workstationId,
                storyProgress,
                fileEdits: virtualFileEdits,
            },
        });

        recordTerminalCommand(workstationId, cmdText);
        if (result.nextCwd) {
            setTerminalCwd(result.nextCwd);
        }
        if (result.openedFilePath) {
            openVirtualFile(result.openedFilePath, workstationId);
        }

        if (result.clearScreen) {
            setLines([]);
        } else {
            const outLines: TerminalLine[] = result.outputLines.map((text, i) => ({
                id: `o_${Date.now()}_${i}`,
                kind: 'output',
                text,
            }));
            setLines((prev) => [...prev, promptLine, ...outLines]);
        }

        setInput('');
        setHistoryIndex(null);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowUp') {
            if (history.length === 0) return;
            e.preventDefault();
            const nextIdx =
                historyIndex === null ? history.length - 1 : Math.max(0, historyIndex - 1);
            setHistoryIndex(nextIdx);
            setInput(history[nextIdx] ?? '');
        } else if (e.key === 'ArrowDown') {
            if (historyIndex === null) return;
            e.preventDefault();
            if (historyIndex >= history.length - 1) {
                setHistoryIndex(null);
                setInput('');
            } else {
                const nextIdx = historyIndex + 1;
                setHistoryIndex(nextIdx);
                setInput(history[nextIdx] ?? '');
            }
        }
    };

    return (
        <div
            data-testid="trace-os-terminal"
            onClick={() => inputRef.current?.focus()}
            className="flex h-full min-h-0 flex-col bg-midnight p-3 font-mono text-cream"
            style={{ fontSize: `${settings.terminalFontSize}px` }}
        >
            <div className="min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
                {lines.map((line) => (
                    <div
                        key={line.id}
                        className={`whitespace-pre-wrap break-words ${
                            line.kind === 'prompt'
                                ? 'text-teal'
                                : line.kind === 'system'
                                  ? 'text-amber'
                                  : 'text-cream/90'
                        }`}
                    >
                        {line.text}
                    </div>
                ))}
                <div ref={bottomRef} />
            </div>

            <form
                onSubmit={handleSubmit}
                className="mt-2 flex items-center gap-2 border-t border-cream/15 pt-2"
            >
                <span className="shrink-0 text-teal">{shortPrompt}</span>
                <input
                    ref={inputRef}
                    data-testid="terminal-input"
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type 'help', 'pwd', 'ls', or 'cat ...'"
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full bg-transparent text-cream placeholder:text-sand/40 focus:outline-none"
                />
            </form>
        </div>
    );
}
