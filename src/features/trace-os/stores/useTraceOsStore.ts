import { create } from 'zustand';
import { TRACE_OS_APPS } from '@/features/trace-os/registry/appRegistry';
import type {
    TraceOsAppId,
    WindowInstanceState,
    WorkstationId,
} from '@/features/trace-os/types/traceOs';
import {
    WindowManager,
    type DesktopViewportBounds,
} from '@/features/trace-os/windows/WindowManager';
import { WORKSTATIONS } from '@/game/systems/WorkstationManager';
import { playSfx } from '@/lib/audio/sfx';

interface TraceOsDesktopState {
    workstationId: WorkstationId | null;
    windows: WindowInstanceState[];
    viewport: DesktopViewportBounds;
    launcherOpen: boolean;
    notificationsOpen: boolean;
    terminalCwd: string;

    initSession: (
        workstationId: WorkstationId,
        appsToOpen: TraceOsAppId[],
        viewport?: DesktopViewportBounds,
    ) => void;
    clearSession: () => void;
    setViewport: (viewport: DesktopViewportBounds) => void;
    openApp: (appId: TraceOsAppId, payload?: WindowInstanceState['launchPayload']) => void;
    closeWindow: (windowId: string) => void;
    focusWindow: (windowId: string) => void;
    minimizeWindow: (windowId: string) => void;
    toggleMaximizeWindow: (windowId: string) => void;
    moveWindow: (windowId: string, x: number, y: number) => void;
    resizeWindow: (windowId: string, width: number, height: number) => void;
    toggleLauncher: (force?: boolean) => void;
    toggleNotifications: (force?: boolean) => void;
    setTerminalCwd: (cwd: string) => void;
}

export const useTraceOsStore = create<TraceOsDesktopState>((set, get) => ({
    workstationId: null,
    windows: [],
    viewport: { width: 1200, height: 680 },
    launcherOpen: false,
    notificationsOpen: false,
    terminalCwd: '/home/intern',

    initSession: (workstationId, appsToOpen, viewport) => {
        const ws = WORKSTATIONS[workstationId];
        const bounds = viewport ?? get().viewport;
        let windows: WindowInstanceState[] = [];
        for (const appId of appsToOpen) {
            const def = TRACE_OS_APPS[appId];
            if (def && ws.availableApps.includes(appId)) {
                windows = WindowManager.openWindow(windows, def, bounds);
            }
        }
        set({
            workstationId,
            windows,
            viewport: bounds,
            launcherOpen: false,
            notificationsOpen: false,
            terminalCwd: ws.homePath,
        });
    },

    clearSession: () => {
        set({
            workstationId: null,
            windows: [],
            launcherOpen: false,
            notificationsOpen: false,
        });
    },

    setViewport: (viewport) => {
        set({ viewport });
    },

    openApp: (appId, payload) => {
        const wsId = get().workstationId;
        if (!wsId) return;
        const ws = WORKSTATIONS[wsId];
        if (!ws.availableApps.includes(appId)) return;
        const def = TRACE_OS_APPS[appId];
        if (!def) return;
        playSfx('ui_click');
        set({
            windows: WindowManager.openWindow(get().windows, def, get().viewport, payload),
            launcherOpen: false,
            notificationsOpen: false,
        });
    },

    closeWindow: (windowId) => {
        playSfx('ui_click');
        set({ windows: WindowManager.closeWindow(get().windows, windowId) });
    },

    focusWindow: (windowId) => {
        set({
            windows: WindowManager.focusWindow(get().windows, windowId),
            launcherOpen: false,
            notificationsOpen: false,
        });
    },

    minimizeWindow: (windowId) => {
        playSfx('ui_click');
        set({ windows: WindowManager.minimizeWindow(get().windows, windowId) });
    },

    toggleMaximizeWindow: (windowId) => {
        playSfx('ui_click');
        set({ windows: WindowManager.toggleMaximizeWindow(get().windows, windowId) });
    },

    moveWindow: (windowId, x, y) => {
        set({ windows: WindowManager.moveWindow(get().windows, windowId, x, y, get().viewport) });
    },

    resizeWindow: (windowId, width, height) => {
        set({
            windows: WindowManager.resizeWindow(
                get().windows,
                windowId,
                width,
                height,
                get().viewport,
            ),
        });
    },

    toggleLauncher: (force) => {
        set({
            launcherOpen: force ?? !get().launcherOpen,
            notificationsOpen: false,
        });
    },

    toggleNotifications: (force) => {
        set({
            notificationsOpen: force ?? !get().notificationsOpen,
            launcherOpen: false,
        });
    },

    setTerminalCwd: (cwd) => set({ terminalCwd: cwd }),
}));
