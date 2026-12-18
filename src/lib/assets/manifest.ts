import manifestJson from '../../../public/assets/asset-manifest.json';

export const ASSET_MANIFEST = manifestJson;

export interface ResolveAssetUrlOptions {
    /** Explicit base URL override (primarily for tests); defaults to NEXT_PUBLIC_ASSET_BASE_URL. */
    baseUrlOverride?: string;
    /** Optional content-hash / version prefix (e.g. `v3`) when using versioned CDN keys. */
    versionPrefix?: string;
}

function sanitizePublicBaseUrl(raw?: string): string | null {
    if (!raw || raw.trim().length === 0) return null;
    const trimmed = raw.trim().replace(/\/+$/, '');
    try {
        const parsed = new URL(trimmed);
        // Never allow embedded credentials inside public asset URLs.
        if (parsed.username || parsed.password) {
            return null;
        }
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
            return null;
        }
        return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, '');
    } catch {
        return null;
    }
}

export function resolveAssetUrl(localPath: string, opts?: ResolveAssetUrlOptions): string {
    const cleanPath = localPath.startsWith('/') ? localPath : `/${localPath}`;

    // Never redirect isolated Pyodide WebAssembly assets off the local same-origin boundary.
    if (cleanPath.startsWith('/pyodide/') || cleanPath === '/pyodide') {
        return cleanPath;
    }

    const base = sanitizePublicBaseUrl(
        opts?.baseUrlOverride ?? process.env.NEXT_PUBLIC_ASSET_BASE_URL,
    );
    if (!base) {
        return cleanPath;
    }

    const prefix = opts?.versionPrefix ? `/${opts.versionPrefix.replace(/^\/+|\/+$/g, '')}` : '';

    return `${base}${prefix}${cleanPath}`;
}

export function getManifestAssetPaths(): string[] {
    const paths = new Set<string>();
    const m = ASSET_MANIFEST as {
        version?: number;
        tilesets?: Array<{ path?: string; licensePath?: string }>;
        sprites?: Array<{ path?: string; licensePath?: string }>;
        ui?: Array<{ path?: string; licensePath?: string }>;
        portraits?: Array<{ path?: string; licensePath?: string }>;
        audio?: Array<{ path?: string; licensePath?: string }>;
    };

    for (const group of [m.tilesets, m.sprites, m.ui, m.portraits, m.audio]) {
        if (!Array.isArray(group)) continue;
        for (const item of group) {
            if (item?.path) paths.add(item.path);
            if (item?.licensePath) paths.add(item.licensePath);
        }
    }
    paths.add('/assets/asset-manifest.json');
    return [...paths].sort();
}
