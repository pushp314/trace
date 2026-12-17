'use client';

import { useEffect, useRef } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import type { WindowInstanceState } from '@/features/trace-os/types/traceOs';

interface WindowFrameProps {
    win: WindowInstanceState;
    isFocused: boolean;
    children: React.ReactNode;
}

export function WindowFrame({ win, isFocused, children }: WindowFrameProps) {
    const focusWindow = useTraceOsStore((s) => s.focusWindow);
    const closeWindow = useTraceOsStore((s) => s.closeWindow);
    const minimizeWindow = useTraceOsStore((s) => s.minimizeWindow);
    const toggleMaximizeWindow = useTraceOsStore((s) => s.toggleMaximizeWindow);
    const moveWindow = useTraceOsStore((s) => s.moveWindow);
    const resizeWindow = useTraceOsStore((s) => s.resizeWindow);
    const viewport = useTraceOsStore((s) => s.viewport);

    const dragRef = useRef<{
        mode: 'move' | 'resize';
        startX: number;
        startY: number;
        origX: number;
        origY: number;
        origW: number;
        origH: number;
    } | null>(null);

    useEffect(() => {
        const onPointerMove = (e: PointerEvent) => {
            const drag = dragRef.current;
            if (!drag) return;
            const dx = e.clientX - drag.startX;
            const dy = e.clientY - drag.startY;
            if (drag.mode === 'move') {
                moveWindow(win.windowId, drag.origX + dx, drag.origY + dy);
            } else {
                resizeWindow(win.windowId, drag.origW + dx, drag.origH + dy);
            }
        };
        const onPointerUp = () => {
            dragRef.current = null;
        };
        window.addEventListener('pointermove', onPointerMove);
        window.addEventListener('pointerup', onPointerUp);
        return () => {
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
        };
    }, [win.windowId, moveWindow, resizeWindow]);

    if (win.minimized) return null;

    const forceMaximized = win.maximized || viewport.width < 768;

    const style: React.CSSProperties = forceMaximized
        ? {
              left: 8,
              top: 8,
              width: Math.max(300, viewport.width - 16),
              height: Math.max(260, viewport.height - 62),
              zIndex: win.zIndex,
          }
        : {
              left: win.x,
              top: win.y,
              width: win.width,
              height: win.height,
              zIndex: win.zIndex,
          };

    return (
        <section
            role="dialog"
            aria-label={win.title}
            data-testid={`trace-window-${win.appId}`}
            onPointerDown={() => focusWindow(win.windowId)}
            style={style}
            className={`pointer-events-auto absolute flex flex-col overflow-hidden border-2 bg-slate shadow-2xl ${
                isFocused ? 'border-teal' : 'border-cream/30'
            }`}
        >
            {/* Titlebar */}
            <header
                onPointerDown={(e) => {
                    if (forceMaximized) return;
                    if ((e.target as HTMLElement).closest('button')) return;
                    focusWindow(win.windowId);
                    dragRef.current = {
                        mode: 'move',
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: win.x,
                        origY: win.y,
                        origW: win.width,
                        origH: win.height,
                    };
                }}
                className={`flex shrink-0 cursor-move items-center justify-between border-b px-3 py-1.5 select-none ${
                    isFocused
                        ? 'border-teal bg-midnight text-cream'
                        : 'border-cream/20 bg-midnight/90 text-sand'
                }`}
            >
                <div className="flex items-center gap-2">
                    <span
                        className={`h-2 w-2 rounded-full ${isFocused ? 'bg-teal' : 'bg-sand/40'}`}
                    />
                    <span className="font-pixel text-[10px] tracking-wide">{win.title}</span>
                </div>

                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        aria-label={`Minimize ${win.title}`}
                        data-testid={`win-min-${win.appId}`}
                        onClick={() => minimizeWindow(win.windowId)}
                        className="border border-cream/20 bg-slate p-1 text-cream/80 hover:border-teal hover:text-teal"
                    >
                        <Minus className="h-3 w-3" />
                    </button>
                    <button
                        type="button"
                        aria-label={`Maximize ${win.title}`}
                        data-testid={`win-max-${win.appId}`}
                        onClick={() => toggleMaximizeWindow(win.windowId)}
                        className="border border-cream/20 bg-slate p-1 text-cream/80 hover:border-teal hover:text-teal"
                    >
                        {forceMaximized ? (
                            <Minimize2 className="h-3 w-3" />
                        ) : (
                            <Maximize2 className="h-3 w-3" />
                        )}
                    </button>
                    <button
                        type="button"
                        aria-label={`Close ${win.title}`}
                        data-testid={`win-close-${win.appId}`}
                        onClick={() => closeWindow(win.windowId)}
                        className="border border-cream/20 bg-slate p-1 text-cream/80 hover:border-amber hover:text-amber"
                    >
                        <X className="h-3 w-3" />
                    </button>
                </div>
            </header>

            {/* Body */}
            <div className="relative min-h-0 flex-1 overflow-hidden">{children}</div>

            {/* Bottom-right Resize Handle */}
            {!forceMaximized && (
                <div
                    role="separator"
                    aria-label={`Resize ${win.title}`}
                    onPointerDown={(e) => {
                        e.stopPropagation();
                        focusWindow(win.windowId);
                        dragRef.current = {
                            mode: 'resize',
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: win.x,
                            origY: win.y,
                            origW: win.width,
                            origH: win.height,
                        };
                    }}
                    className="absolute right-0 bottom-0 h-3.5 w-3.5 cursor-nwse-resize border-t border-l border-teal/50 bg-slate/90"
                />
            )}
        </section>
    );
}
