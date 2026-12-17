import { VIRTUAL_FILES_CATALOG } from '@/content/virtual-files/virtualFilesCatalog';
import type { VirtualFileNode, WorkstationId } from '@/features/trace-os/types/traceOs';

export interface VirtualFsContext {
    workstationId: WorkstationId;
    storyProgress: Record<string, boolean>;
    fileEdits: Record<string, string>;
}

/**
 * Normalizes a POSIX-like virtual path within the simulated TRACE OS sandbox.
 * Prevents traversal above `/home` (virtual root) and resolves `.` / `..` cleanly.
 */
export function normalizeVirtualPath(
    rawPath: string,
    currentDir = '/home',
    rootPath = '/home',
): string {
    const trimmed = rawPath.trim();
    const baseParts =
        trimmed === ''
            ? currentDir.split('/').filter(Boolean)
            : trimmed.startsWith('/')
              ? trimmed.split('/').filter(Boolean)
              : [...currentDir.split('/').filter(Boolean), ...trimmed.split('/').filter(Boolean)];

    const resolved: string[] = [];
    for (const part of baseParts) {
        if (part === '.' || part === '') continue;
        if (part === '..') {
            if (resolved.length > 0) resolved.pop();
            continue;
        }
        resolved.push(part);
    }

    const candidate = `/${resolved.join('/')}`;
    const cleanRoot =
        rootPath.endsWith('/') && rootPath.length > 1 ? rootPath.slice(0, -1) : rootPath;
    if (candidate !== cleanRoot && !candidate.startsWith(`${cleanRoot}/`)) {
        return cleanRoot;
    }
    return candidate;
}

export class VirtualFileSystem {
    static isNodeVisible(node: VirtualFileNode, ctx: VirtualFsContext): boolean {
        if (!node.workstations.includes(ctx.workstationId)) return false;
        if (node.requiredFlags && node.requiredFlags.some((flag) => !ctx.storyProgress[flag])) {
            return false;
        }
        return true;
    }

    static getNode(path: string, ctx: VirtualFsContext): VirtualFileNode | null {
        const normalized = normalizeVirtualPath(path, '/home', '/home');
        const match = VIRTUAL_FILES_CATALOG.find(
            (n) => n.path === normalized && this.isNodeVisible(n, ctx),
        );
        if (!match) return null;
        if (match.kind === 'file' && !match.readOnly && ctx.fileEdits[match.path] !== undefined) {
            return {
                ...match,
                content: ctx.fileEdits[match.path],
            };
        }
        return match;
    }

    static listDirectory(dirPath: string, ctx: VirtualFsContext): VirtualFileNode[] {
        const normalized = normalizeVirtualPath(dirPath, '/home', '/home');
        return VIRTUAL_FILES_CATALOG.filter(
            (n) => n.parentPath === normalized && this.isNodeVisible(n, ctx),
        )
            .map((n) =>
                n.kind === 'file' && !n.readOnly && ctx.fileEdits[n.path] !== undefined
                    ? { ...n, content: ctx.fileEdits[n.path] }
                    : n,
            )
            .sort((a, b) => {
                if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
                return a.name.localeCompare(b.name);
            });
    }

    static searchFiles(query: string, ctx: VirtualFsContext): VirtualFileNode[] {
        const needle = query.trim().toLowerCase();
        if (!needle) return [];
        return VIRTUAL_FILES_CATALOG.filter(
            (n) =>
                this.isNodeVisible(n, ctx) &&
                (n.name.toLowerCase().includes(needle) ||
                    n.path.toLowerCase().includes(needle) ||
                    (n.content ?? '').toLowerCase().includes(needle)),
        ).map((n) =>
            n.kind === 'file' && !n.readOnly && ctx.fileEdits[n.path] !== undefined
                ? { ...n, content: ctx.fileEdits[n.path] }
                : n,
        );
    }

    static getAllEditableFiles(ctx: VirtualFsContext): VirtualFileNode[] {
        return VIRTUAL_FILES_CATALOG.filter(
            (n) => n.kind === 'file' && !n.readOnly && this.isNodeVisible(n, ctx),
        ).map((n) =>
            ctx.fileEdits[n.path] !== undefined ? { ...n, content: ctx.fileEdits[n.path] } : n,
        );
    }
}
