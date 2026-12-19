'use client';

import { useEffect, useRef } from 'react';
import {
    Bell,
    BookOpen,
    Briefcase,
    Code2,
    Compass,
    FileSearch,
    Folder,
    Grid,
    LogOut,
    Mail,
    Network,
    ShieldAlert,
    Sliders,
    Terminal,
    Wrench,
} from 'lucide-react';
import { CareerHubApp } from '@/features/trace-os/applications/CareerHubApp';
import { CodeStudioApp } from '@/features/trace-os/applications/CodeStudioApp';
import { CommerceApp } from '@/features/trace-os/applications/CommerceApp';
import { EvidenceApp } from '@/features/trace-os/applications/EvidenceApp';
import { FileExplorerApp } from '@/features/trace-os/applications/FileExplorerApp';
import { JournalApp } from '@/features/trace-os/applications/JournalApp';
import { KnowledgeBaseApp } from '@/features/trace-os/applications/KnowledgeBaseApp';
import { MessagesApp } from '@/features/trace-os/applications/MessagesApp';
import { NetworkLabApp } from '@/features/trace-os/applications/NetworkLabApp';
import { NovaBankApp } from '@/features/trace-os/applications/NovaBankApp';
import { PersonalFinanceApp } from '@/features/trace-os/applications/PersonalFinanceApp';
import { SecurityCenterApp } from '@/features/trace-os/applications/SecurityCenterApp';
import { SettingsApp } from '@/features/trace-os/applications/SettingsApp';
import { TerminalApp } from '@/features/trace-os/applications/TerminalApp';
import { ToolboxApp } from '@/features/trace-os/applications/ToolboxApp';
import { WorkPortalApp } from '@/features/trace-os/applications/WorkPortalApp';
import { WindowFrame } from '@/features/trace-os/components/WindowFrame';
import {
    getAvailableAppsForSession,
    TRACE_OS_APPS,
} from '@/features/trace-os/registry/appRegistry';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import type { TraceOsAppDefinition, WindowInstanceState } from '@/features/trace-os/types/traceOs';
import { WindowManager } from '@/features/trace-os/windows/WindowManager';
import { WORKSTATIONS } from '@/game/systems/WorkstationManager';
import { useGameStore } from '@/stores/gameStore';

function AppIconGlyph({
    iconName,
    className = 'h-5 w-5',
}: {
    iconName: TraceOsAppDefinition['iconName'];
    className?: string;
}) {
    switch (iconName) {
        case 'mail':
            return <Mail className={className} />;
        case 'folder':
            return <Folder className={className} />;
        case 'briefcase':
            return <Briefcase className={className} />;
        case 'terminal':
            return <Terminal className={className} />;
        case 'code':
            return <Code2 className={className} />;
        case 'shield':
            return <ShieldAlert className={className} />;
        case 'search':
            return <FileSearch className={className} />;
        case 'book':
            return <BookOpen className={className} />;
        case 'compass':
            return <Compass className={className} />;
        case 'sliders':
            return <Sliders className={className} />;
        case 'wrench':
            return <Wrench className={className} />;
        case 'network':
            return <Network className={className} />;
    }
}

function renderAppContent(win: WindowInstanceState) {
    switch (win.appId) {
        case 'messages':
            return <MessagesApp />;
        case 'file_explorer':
            return <FileExplorerApp initialFilePath={win.launchPayload?.filePath} />;
        case 'work_portal':
            return <WorkPortalApp />;
        case 'terminal':
            return <TerminalApp />;
        case 'code_studio':
            return <CodeStudioApp initialFilePath={win.launchPayload?.filePath} />;
        case 'toolbox':
            return <ToolboxApp initialToolId={win.launchPayload?.toolId} />;
        case 'security_center':
            return <SecurityCenterApp />;
        case 'network_lab':
            return <NetworkLabApp />;
        case 'evidence':
            return <EvidenceApp />;
        case 'knowledge_base':
            return <KnowledgeBaseApp initialArticleId={win.launchPayload?.articleId} />;
        case 'journal':
            return <JournalApp />;
        case 'settings':
            return <SettingsApp />;
        case 'novabank':
            return <NovaBankApp />;
        case 'finance':
            return <PersonalFinanceApp />;
        case 'careerhub':
            return <CareerHubApp />;
        case 'commerce':
            return <CommerceApp />;
    }
}

export function TraceOsDesktop() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const activeWorkstationId = useGameStore((s) => s.activeWorkstationId);
    const lastOpenAppsByWorkstation = useGameStore((s) => s.lastOpenAppsByWorkstation);
    const career = useGameStore((s) => s.career);
    const storyProgress = useGameStore((s) => s.storyProgress);
    const settings = useGameStore((s) => s.settings);
    const notifications = useGameStore((s) => s.notifications);
    const markNotificationsRead = useGameStore((s) => s.markNotificationsRead);
    const closeWorkstation = useGameStore((s) => s.closeWorkstation);

    const desktopRef = useRef<HTMLDivElement | null>(null);
    const windows = useTraceOsStore((s) => s.windows);
    const launcherOpen = useTraceOsStore((s) => s.launcherOpen);
    const notificationsOpen = useTraceOsStore((s) => s.notificationsOpen);
    const initSession = useTraceOsStore((s) => s.initSession);
    const clearSession = useTraceOsStore((s) => s.clearSession);
    const setViewport = useTraceOsStore((s) => s.setViewport);
    const openApp = useTraceOsStore((s) => s.openApp);
    const closeWindow = useTraceOsStore((s) => s.closeWindow);
    const focusWindow = useTraceOsStore((s) => s.focusWindow);
    const minimizeWindow = useTraceOsStore((s) => s.minimizeWindow);
    const toggleLauncher = useTraceOsStore((s) => s.toggleLauncher);
    const toggleNotifications = useTraceOsStore((s) => s.toggleNotifications);

    const isOpen = activeOverlay === 'trace_os' && activeWorkstationId !== null;

    // Initialize or clear desktop window session when workstation opens/closes
    useEffect(() => {
        if (!isOpen || !activeWorkstationId) {
            clearSession();
            return;
        }
        const ws = WORKSTATIONS[activeWorkstationId];
        const savedApps = lastOpenAppsByWorkstation[activeWorkstationId];
        const initialApps = savedApps && savedApps.length > 0 ? savedApps : ws.defaultOpenApps;
        const rect = desktopRef.current?.getBoundingClientRect();
        initSession(
            activeWorkstationId,
            initialApps,
            rect ? { width: rect.width, height: rect.height } : undefined,
        );
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen, activeWorkstationId]);

    // Track responsive desktop size
    useEffect(() => {
        if (!isOpen || !desktopRef.current) return;
        const updateBounds = () => {
            const rect = desktopRef.current?.getBoundingClientRect();
            if (rect) {
                setViewport({ width: rect.width, height: rect.height });
            }
        };
        updateBounds();
        const obs = new ResizeObserver(updateBounds);
        obs.observe(desktopRef.current);
        return () => obs.disconnect();
    }, [isOpen, setViewport]);

    const handleExitWorkstation = () => {
        if (!activeWorkstationId) return;
        const openApps = Array.from(new Set(windows.map((w) => w.appId)));
        closeWorkstation(activeWorkstationId, openApps);
    };

    // Capture Escape strictly cleanly: Popovers -> Top Active Window -> Exit Workstation
    const escHandlerRef = useRef<() => void>(() => {});
    escHandlerRef.current = () => {
        if (launcherOpen) {
            toggleLauncher(false);
            return;
        }
        if (notificationsOpen) {
            toggleNotifications(false);
            return;
        }
        const topWin = WindowManager.getTopFocusedWindow(windows);
        if (topWin) {
            closeWindow(topWin.windowId);
            return;
        }
        handleExitWorkstation();
    };

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                escHandlerRef.current();
            }
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [isOpen]);

    if (!isOpen || !activeWorkstationId) return null;

    const ws = WORKSTATIONS[activeWorkstationId];
    const availableApps = getAvailableAppsForSession(activeWorkstationId, career, storyProgress);
    const topWindow = WindowManager.getTopFocusedWindow(windows);
    const unreadNotifs = notifications.filter((n) => !n.read).length;

    const wallpaperBg =
        settings.theme === 'trace_slate'
            ? 'radial-gradient(circle at 20% 20%, rgba(88,181,166,0.16), transparent 45%), linear-gradient(135deg, #273B46 0%, #17252E 100%)'
            : 'radial-gradient(circle at 75% 25%, rgba(215,172,97,0.12), transparent 45%), linear-gradient(160deg, #17252E 0%, #1F313C 60%, #17252E 100%)';

    return (
        <div
            ref={desktopRef}
            role="application"
            aria-label="TRACE OS Desktop"
            data-testid="trace-os-desktop"
            style={{ background: wallpaperBg }}
            className="pointer-events-auto fixed inset-0 z-50 flex flex-col justify-between overflow-hidden text-cream select-none"
        >
            {/* Subtle Pixel Grid Wallpaper Accent & TRACE OS Emblem */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-15"
                style={{
                    backgroundImage:
                        'linear-gradient(to right, rgba(88,181,166,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(88,181,166,0.25) 1px, transparent 1px)',
                    backgroundSize: '32px 32px',
                }}
            />

            {/* Watermark Emblem */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-15">
                <div className="flex flex-col items-center text-center">
                    <div className="flex h-16 w-16 items-center justify-center border-2 border-teal bg-midnight/60">
                        <span className="font-pixel text-lg text-teal">T</span>
                    </div>
                    <span className="mt-3 font-pixel text-xs tracking-[0.28em] text-sand">
                        TRACE OS • {ws.hostname}
                    </span>
                </div>
            </div>

            {/* Desktop Shortcut Icons + Windows Canvas */}
            <div className="relative min-h-0 flex-1 overflow-hidden p-4">
                <div className="grid max-w-md grid-cols-2 gap-3 sm:grid-cols-3">
                    {availableApps.map((app) => (
                        <button
                            key={app.id}
                            type="button"
                            data-testid={`desktop-icon-${app.id}`}
                            onClick={() => openApp(app.id)}
                            className="flex flex-col items-center gap-1.5 border border-cream/15 bg-midnight/70 p-3 text-center transition hover:border-teal hover:bg-slate/85"
                        >
                            <div className="flex h-9 w-9 items-center justify-center border border-teal/50 bg-slate text-teal">
                                <AppIconGlyph iconName={app.iconName} />
                            </div>
                            <span className="font-mono text-[11px] font-medium text-cream">
                                {app.shortLabel}
                            </span>
                        </button>
                    ))}
                </div>

                {/* Open Window Instances */}
                {windows.map((win) => (
                    <WindowFrame
                        key={win.windowId}
                        win={win}
                        isFocused={topWindow?.windowId === win.windowId}
                    >
                        {renderAppContent(win)}
                    </WindowFrame>
                ))}
            </div>

            {/* Application Launcher Popover */}
            {launcherOpen && (
                <div
                    data-testid="trace-os-launcher"
                    className="absolute bottom-13 left-3 z-[9999] w-80 border-2 border-teal bg-midnight/95 p-3 shadow-2xl"
                >
                    <div className="mb-2 flex items-center justify-between border-b border-cream/15 pb-2">
                        <span className="font-pixel text-[10px] text-amber">APPLICATIONS</span>
                        <span className="font-mono text-[10px] text-teal">{ws.hostname}</span>
                    </div>
                    <div className="space-y-1">
                        {availableApps.map((app) => (
                            <button
                                key={app.id}
                                type="button"
                                data-testid={`launcher-app-${app.id}`}
                                onClick={() => openApp(app.id)}
                                className="flex w-full items-center gap-2.5 border border-transparent px-2.5 py-2 text-left transition hover:border-teal/60 hover:bg-slate"
                            >
                                <div className="text-teal">
                                    <AppIconGlyph iconName={app.iconName} className="h-4 w-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="font-mono text-xs font-semibold text-cream">
                                        {app.name}
                                    </div>
                                    <div className="truncate font-mono text-[10px] text-sand/75">
                                        {app.description}
                                    </div>
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Notification Center Popover */}
            {notificationsOpen && (
                <div
                    data-testid="trace-os-notifications-panel"
                    className="absolute right-3 bottom-13 z-[9999] w-80 border-2 border-amber bg-midnight/95 p-3 shadow-2xl"
                >
                    <div className="mb-2 flex items-center justify-between border-b border-cream/15 pb-2">
                        <span className="font-pixel text-[10px] text-amber">NOTIFICATIONS</span>
                        <button
                            type="button"
                            onClick={() => markNotificationsRead()}
                            className="font-mono text-[10px] text-teal hover:text-cream"
                        >
                            Mark all read
                        </button>
                    </div>
                    {notifications.length === 0 ? (
                        <div className="py-4 text-center font-mono text-xs text-sand">
                            No workstation alerts logged yet.
                        </div>
                    ) : (
                        <div className="max-h-64 space-y-1.5 overflow-y-auto">
                            {notifications.map((n) => (
                                <div
                                    key={n.id}
                                    className={`border p-2 text-xs ${
                                        n.read
                                            ? 'border-cream/15 bg-slate/45 text-sand'
                                            : 'border-amber/60 bg-amber/10 text-cream'
                                    }`}
                                >
                                    <div className="font-semibold text-amber">{n.title}</div>
                                    <div className="mt-0.5 text-[11px]">{n.body}</div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}

            {/* Bottom TRACE OS Taskbar / Dock */}
            <footer className="relative z-[9998] flex h-12 shrink-0 items-center justify-between gap-2 border-t-2 border-teal bg-midnight/95 px-3">
                <div className="flex min-w-0 items-center gap-2">
                    <button
                        type="button"
                        data-testid="trace-os-launcher-btn"
                        onClick={() => toggleLauncher()}
                        className={`flex items-center gap-1.5 border px-3 py-1.5 font-pixel text-[10px] transition ${
                            launcherOpen
                                ? 'border-amber bg-amber text-midnight'
                                : 'border-teal bg-teal/20 text-teal hover:bg-teal hover:text-midnight'
                        }`}
                    >
                        <Grid className="h-3.5 w-3.5" />
                        <span>TRACE OS</span>
                    </button>

                    {/* Open Window Taskbar Buttons */}
                    <div className="hidden items-center gap-1.5 overflow-x-auto sm:flex">
                        {windows.map((win) => {
                            const focused = topWindow?.windowId === win.windowId && !win.minimized;
                            const appDef = TRACE_OS_APPS[win.appId];
                            return (
                                <button
                                    key={win.windowId}
                                    type="button"
                                    data-testid={`taskbar-tab-${win.appId}`}
                                    onClick={() =>
                                        focused
                                            ? minimizeWindow(win.windowId)
                                            : focusWindow(win.windowId)
                                    }
                                    className={`flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[11px] transition ${
                                        focused
                                            ? 'border-teal bg-slate text-cream'
                                            : 'border-cream/20 bg-midnight text-sand hover:border-teal/60'
                                    }`}
                                >
                                    <AppIconGlyph
                                        iconName={appDef.iconName}
                                        className="h-3.5 w-3.5"
                                    />
                                    <span className="max-w-28 truncate">{appDef.shortLabel}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* System Tray */}
                <div className="flex shrink-0 items-center gap-2 font-mono text-[11px]">
                    <span className="hidden border border-cream/15 bg-slate/70 px-2 py-1 text-[10px] text-sand md:inline-block">
                        {ws.userAccountLabel}
                    </span>

                    <button
                        type="button"
                        data-testid="trace-os-notifications-btn"
                        aria-label="Notifications"
                        onClick={() => {
                            toggleNotifications();
                            if (!notificationsOpen) markNotificationsRead();
                        }}
                        className="relative flex items-center gap-1 border border-cream/25 bg-slate px-2 py-1 text-cream hover:border-amber"
                    >
                        <Bell className="h-3.5 w-3.5 text-amber" />
                        {unreadNotifs > 0 && (
                            <span className="bg-amber px-1 text-[9px] font-bold text-midnight">
                                {unreadNotifs}
                            </span>
                        )}
                    </button>

                    <span className="hidden text-[10px] text-teal lg:inline">09:04 AM • 2032</span>

                    <button
                        type="button"
                        data-testid="trace-os-exit-btn"
                        onClick={handleExitWorkstation}
                        className="flex items-center gap-1 border border-amber/70 bg-amber/15 px-2.5 py-1 text-[11px] text-amber transition hover:bg-amber hover:text-midnight"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Exit</span>
                    </button>
                </div>
            </footer>
        </div>
    );
}
