import manifestJson from '../../../public/assets/asset-manifest.json';

export const ASSET_MANIFEST = manifestJson;

export function resolveAssetUrl(localPath: string): string {
    const baseUrl = process.env.NEXT_PUBLIC_ASSET_BASE_URL;
    if (baseUrl && baseUrl.trim().length > 0) {
        const cleanBase = baseUrl.replace(/\/+$/, '');
        const cleanPath = localPath.startsWith('/') ? localPath : `/${localPath}`;
        return `${cleanBase}${cleanPath}`;
    }
    return localPath;
}
