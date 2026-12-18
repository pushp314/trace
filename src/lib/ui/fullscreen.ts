// Clean fullscreen helpers for gameplay canvas + HUD container.

export function isFullscreenSupported(): boolean {
    if (typeof document === 'undefined') return false;
    return Boolean(document.fullscreenEnabled && document.documentElement?.requestFullscreen);
}

export function isFullscreenActive(): boolean {
    if (typeof document === 'undefined') return false;
    return Boolean(document.fullscreenElement);
}

export async function toggleDocumentFullscreen(): Promise<boolean> {
    if (typeof document === 'undefined') return false;
    try {
        if (document.fullscreenElement) {
            await document.exitFullscreen();
            return false;
        }
        if (document.documentElement?.requestFullscreen) {
            await document.documentElement.requestFullscreen();
            return true;
        }
    } catch {
        // Ignore headless or gesture-restricted browser fullscreen rejections
    }
    return isFullscreenActive();
}
