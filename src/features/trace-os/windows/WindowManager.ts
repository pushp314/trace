import type { TraceOsAppDefinition, WindowInstanceState } from '@/features/trace-os/types/traceOs';

export interface DesktopViewportBounds {
    width: number;
    height: number;
}

const MIN_WIN_W = 360;
const MIN_WIN_H = 260;

export function clampWindowToViewport(
    win: WindowInstanceState,
    viewport: DesktopViewportBounds,
): WindowInstanceState {
    const safeW = Math.min(
        Math.max(MIN_WIN_W, win.width),
        Math.max(MIN_WIN_W, viewport.width - 16),
    );
    const safeH = Math.min(
        Math.max(MIN_WIN_H, win.height),
        Math.max(MIN_WIN_H, viewport.height - 64),
    );
    const maxX = Math.max(8, viewport.width - safeW - 8);
    const maxY = Math.max(8, viewport.height - safeH - 52);

    return {
        ...win,
        width: safeW,
        height: safeH,
        x: Math.min(Math.max(8, win.x), maxX),
        y: Math.min(Math.max(8, win.y), maxY),
    };
}

export class WindowManager {
    static nextZIndex(windows: WindowInstanceState[]): number {
        return windows.reduce((max, w) => Math.max(max, w.zIndex), 10) + 1;
    }

    static openWindow(
        windows: WindowInstanceState[],
        appDef: TraceOsAppDefinition,
        viewport: DesktopViewportBounds,
        payload?: WindowInstanceState['launchPayload'],
    ): WindowInstanceState[] {
        const topZ = this.nextZIndex(windows);

        if (appDef.singleton) {
            const existing = windows.find((w) => w.appId === appDef.id);
            if (existing) {
                return windows.map((w) =>
                    w.windowId === existing.windowId
                        ? {
                              ...w,
                              minimized: false,
                              zIndex: topZ,
                              launchPayload: payload ?? w.launchPayload,
                          }
                        : w,
                );
            }
        }

        const cascadeOffset = (windows.length % 5) * 24;
        const startX = Math.max(
            16,
            Math.round((viewport.width - appDef.defaultWidth) / 2) + cascadeOffset - 24,
        );
        const startY = Math.max(
            12,
            Math.round((viewport.height - appDef.defaultHeight) / 2) + cascadeOffset - 36,
        );

        const created = clampWindowToViewport(
            {
                windowId: `${appDef.id}_${Date.now()}_${windows.length + 1}`,
                appId: appDef.id,
                title: appDef.name,
                x: startX,
                y: startY,
                width: appDef.defaultWidth,
                height: appDef.defaultHeight,
                minimized: false,
                maximized: viewport.width < 768,
                zIndex: topZ,
                launchPayload: payload,
            },
            viewport,
        );

        return [...windows, created];
    }

    static closeWindow(windows: WindowInstanceState[], windowId: string): WindowInstanceState[] {
        return windows.filter((w) => w.windowId !== windowId);
    }

    static focusWindow(windows: WindowInstanceState[], windowId: string): WindowInstanceState[] {
        const topZ = this.nextZIndex(windows);
        return windows.map((w) =>
            w.windowId === windowId ? { ...w, minimized: false, zIndex: topZ } : w,
        );
    }

    static minimizeWindow(windows: WindowInstanceState[], windowId: string): WindowInstanceState[] {
        return windows.map((w) => (w.windowId === windowId ? { ...w, minimized: true } : w));
    }

    static toggleMaximizeWindow(
        windows: WindowInstanceState[],
        windowId: string,
    ): WindowInstanceState[] {
        const topZ = this.nextZIndex(windows);
        return windows.map((w) =>
            w.windowId === windowId
                ? { ...w, minimized: false, maximized: !w.maximized, zIndex: topZ }
                : w,
        );
    }

    static moveWindow(
        windows: WindowInstanceState[],
        windowId: string,
        x: number,
        y: number,
        viewport: DesktopViewportBounds,
    ): WindowInstanceState[] {
        return windows.map((w) =>
            w.windowId === windowId ? clampWindowToViewport({ ...w, x, y }, viewport) : w,
        );
    }

    static resizeWindow(
        windows: WindowInstanceState[],
        windowId: string,
        width: number,
        height: number,
        viewport: DesktopViewportBounds,
    ): WindowInstanceState[] {
        return windows.map((w) =>
            w.windowId === windowId ? clampWindowToViewport({ ...w, width, height }, viewport) : w,
        );
    }

    static getTopFocusedWindow(windows: WindowInstanceState[]): WindowInstanceState | null {
        const visible = windows.filter((w) => !w.minimized);
        if (visible.length === 0) return null;
        return visible.reduce((top, cur) => (cur.zIndex >= top.zIndex ? cur : top), visible[0]);
    }
}
