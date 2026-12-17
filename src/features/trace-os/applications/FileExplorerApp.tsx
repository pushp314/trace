'use client';

import { useEffect, useState } from 'react';
import {
    ChevronRight,
    Code2,
    FileCode2,
    FileSpreadsheet,
    FileText,
    Folder,
    Lock,
    Search,
    ShieldAlert,
} from 'lucide-react';
import {
    normalizeVirtualPath,
    VirtualFileSystem,
} from '@/features/trace-os/filesystem/VirtualFileSystem';
import { useTraceOsStore } from '@/features/trace-os/stores/useTraceOsStore';
import type { VirtualFileNode } from '@/features/trace-os/types/traceOs';
import { WORKSTATIONS } from '@/game/systems/WorkstationManager';
import { useGameStore } from '@/stores/gameStore';

function renderCsvTable(csv: string) {
    const lines = csv.trim().split('\n').filter(Boolean);
    if (lines.length === 0) return null;
    const rows = lines.map((line) => line.split(','));
    const [headers, ...body] = rows;

    return (
        <div className="overflow-x-auto border border-cream/20 bg-midnight">
            <table className="w-full border-collapse text-left font-mono text-[11px]">
                <thead>
                    <tr className="border-b border-teal/40 bg-slate/80 text-teal">
                        {headers.map((h, i) => (
                            <th key={i} className="px-2.5 py-1.5 font-semibold">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {body.map((cols, rIdx) => (
                        <tr key={rIdx} className="border-b border-cream/10 text-cream/90">
                            {cols.map((cell, cIdx) => (
                                <td key={cIdx} className="px-2.5 py-1.5">
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

export function FileExplorerApp({ initialFilePath }: { initialFilePath?: string }) {
    const storyProgress = useGameStore((s) => s.storyProgress);
    const virtualFileEdits = useGameStore((s) => s.virtualFileEdits);
    const openVirtualFile = useGameStore((s) => s.openVirtualFile);
    const workstationId = useTraceOsStore((s) => s.workstationId) ?? 'ws_engineering_b2';
    const openApp = useTraceOsStore((s) => s.openApp);

    const wsDef = WORKSTATIONS[workstationId];
    const fsCtx = {
        workstationId,
        storyProgress,
        fileEdits: virtualFileEdits,
    };

    const [currentDir, setCurrentDir] = useState<string>(wsDef.homePath);
    const [selectedPath, setSelectedPath] = useState<string | null>(initialFilePath ?? null);
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'name' | 'type'>('name');

    useEffect(() => {
        if (initialFilePath) {
            const node = VirtualFileSystem.getNode(initialFilePath, fsCtx);
            if (node) {
                setCurrentDir(node.kind === 'dir' ? node.path : node.parentPath);
                setSelectedPath(node.kind === 'file' ? node.path : null);
                openVirtualFile(node.path, workstationId);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialFilePath, workstationId]);

    const rawEntries = searchQuery.trim()
        ? VirtualFileSystem.searchFiles(searchQuery, fsCtx)
        : VirtualFileSystem.listDirectory(currentDir, fsCtx);

    const entries = [...rawEntries].sort((a, b) => {
        if (sortBy === 'type') {
            const extA = a.kind === 'dir' ? '' : (a.extension ?? '');
            const extB = b.kind === 'dir' ? '' : (b.extension ?? '');
            return extA.localeCompare(extB) || a.name.localeCompare(b.name);
        }
        if (a.kind !== b.kind) return a.kind === 'dir' ? -1 : 1;
        return a.name.localeCompare(b.name);
    });

    const selectedNode = selectedPath ? VirtualFileSystem.getNode(selectedPath, fsCtx) : null;

    const handleSelectNode = (node: VirtualFileNode) => {
        if (node.kind === 'dir') {
            setCurrentDir(node.path);
            setSelectedPath(null);
            setSearchQuery('');
            return;
        }
        setSelectedPath(node.path);
        openVirtualFile(node.path, workstationId);
    };

    const crumbs = currentDir.split('/').filter(Boolean);

    const renderIcon = (node: VirtualFileNode) => {
        if (node.kind === 'dir') return <Folder className="h-4 w-4 text-amber" />;
        if (node.extension === 'py') return <FileCode2 className="h-4 w-4 text-teal" />;
        if (node.extension === 'csv') return <FileSpreadsheet className="h-4 w-4 text-grass" />;
        if (node.extension === 'log') return <ShieldAlert className="h-4 w-4 text-amber" />;
        return <FileText className="h-4 w-4 text-cream/85" />;
    };

    return (
        <div
            data-testid="trace-os-file-explorer"
            className="flex h-full min-h-0 flex-col bg-midnight/65 text-cream"
        >
            {/* Top Toolbar: Breadcrumbs + Search + Sort */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/15 bg-midnight px-3 py-2">
                <div className="flex flex-wrap items-center gap-1 font-mono text-xs">
                    {crumbs.map((seg, idx) => {
                        const crumbPath = `/${crumbs.slice(0, idx + 1).join('/')}`;
                        const clickable = crumbPath !== '/home';
                        return (
                            <span key={crumbPath} className="flex items-center gap-1">
                                {idx > 0 && <ChevronRight className="h-3 w-3 text-sand/50" />}
                                <button
                                    type="button"
                                    disabled={!clickable}
                                    onClick={() => {
                                        if (clickable) {
                                            setCurrentDir(
                                                normalizeVirtualPath(
                                                    crumbPath,
                                                    currentDir,
                                                    wsDef.homePath,
                                                ),
                                            );
                                            setSearchQuery('');
                                        }
                                    }}
                                    className="text-teal hover:text-amber disabled:text-sand/60"
                                >
                                    /{seg}
                                </button>
                            </span>
                        );
                    })}
                </div>

                <div className="flex items-center gap-2">
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 text-sand/60" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search files..."
                            className="w-44 border border-cream/25 bg-slate py-1 pr-2 pl-7 font-mono text-[11px] text-cream placeholder:text-sand/45 focus:border-teal focus:outline-none"
                        />
                    </div>
                    <select
                        aria-label="Sort files"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as 'name' | 'type')}
                        className="border border-cream/25 bg-slate px-2 py-1 font-mono text-[11px] text-cream focus:border-teal focus:outline-none"
                    >
                        <option value="name">Sort: Name</option>
                        <option value="type">Sort: Type</option>
                    </select>
                </div>
            </div>

            {/* Split Explorer Body */}
            <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[260px_1fr]">
                {/* File List */}
                <div className="min-h-0 overflow-y-auto border-b border-cream/15 bg-midnight/85 p-2.5 md:border-r md:border-b-0">
                    {currentDir !== wsDef.homePath && !searchQuery.trim() && (
                        <button
                            type="button"
                            onClick={() =>
                                setCurrentDir(
                                    normalizeVirtualPath('..', currentDir, wsDef.homePath),
                                )
                            }
                            className="mb-1.5 flex w-full items-center gap-2 border border-cream/15 bg-slate/50 px-2.5 py-1.5 font-mono text-xs text-sand hover:border-teal"
                        >
                            <Folder className="h-3.5 w-3.5 text-amber" />
                            <span>.. (Parent Directory)</span>
                        </button>
                    )}

                    <div className="space-y-1">
                        {entries.length === 0 ? (
                            <div className="p-3 font-mono text-xs text-sand/70">
                                No matching virtual files found.
                            </div>
                        ) : (
                            entries.map((node) => {
                                const isSelected = selectedNode?.path === node.path;
                                return (
                                    <button
                                        key={node.id}
                                        type="button"
                                        data-testid={`vfs-item-${node.name}`}
                                        onClick={() => handleSelectNode(node)}
                                        className={`flex w-full items-center justify-between gap-2 border px-2.5 py-2 text-left transition ${
                                            isSelected
                                                ? 'border-teal bg-slate text-cream'
                                                : 'border-cream/10 bg-midnight/70 text-cream/90 hover:border-teal/50'
                                        }`}
                                    >
                                        <span className="flex min-w-0 items-center gap-2 font-mono text-xs">
                                            {renderIcon(node)}
                                            <span className="truncate">{node.name}</span>
                                        </span>
                                        {node.questId && (
                                            <span className="shrink-0 border border-amber/50 bg-amber/15 px-1 font-mono text-[9px] text-amber">
                                                QUEST
                                            </span>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* File Preview & Metadata */}
                <div className="flex min-h-0 flex-col justify-between overflow-y-auto p-4">
                    {selectedNode && selectedNode.kind === 'file' ? (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-cream/15 pb-3">
                                <div>
                                    <div className="font-mono text-xs font-semibold text-amber">
                                        {selectedNode.path}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10px] text-sand">
                                        <span>Owner: {selectedNode.owner}</span>
                                        <span>•</span>
                                        <span>
                                            {selectedNode.readOnly ? 'Read-Only' : 'Editable'}
                                        </span>
                                        {selectedNode.evidenceId && (
                                            <span className="border border-grass/60 bg-forest/30 px-1.5 py-0.5 text-grass">
                                                EVIDENCE RECORDED
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex gap-2">
                                    {selectedNode.readOnly && (
                                        <span className="flex items-center gap-1 border border-cream/25 bg-slate px-2 py-1 font-mono text-[10px] text-sand">
                                            <Lock className="h-3 w-3" /> READ ONLY
                                        </span>
                                    )}
                                    {selectedNode.extension === 'py' &&
                                        wsDef.availableApps.includes('code_studio') && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    openApp('code_studio', {
                                                        filePath: selectedNode.path,
                                                    })
                                                }
                                                className="flex items-center gap-1 border border-teal bg-teal/20 px-2.5 py-1 font-mono text-[11px] text-teal transition hover:bg-teal hover:text-midnight"
                                            >
                                                <Code2 className="h-3.5 w-3.5" />
                                                Open in Code Studio
                                            </button>
                                        )}
                                    {selectedNode.extension === 'log' &&
                                        wsDef.availableApps.includes('security_center') && (
                                            <button
                                                type="button"
                                                onClick={() => openApp('security_center')}
                                                className="flex items-center gap-1 border border-amber bg-amber/20 px-2.5 py-1 font-mono text-[11px] text-amber transition hover:bg-amber hover:text-midnight"
                                            >
                                                <ShieldAlert className="h-3.5 w-3.5" />
                                                Inspect in Security Center
                                            </button>
                                        )}
                                </div>
                            </div>

                            {selectedNode.description && (
                                <p className="text-xs text-sand">{selectedNode.description}</p>
                            )}

                            {selectedNode.extension === 'csv' ? (
                                renderCsvTable(selectedNode.content ?? '')
                            ) : (
                                <pre className="overflow-x-auto border border-cream/15 bg-midnight p-3.5 font-mono text-xs leading-relaxed text-cream">
                                    {selectedNode.content}
                                </pre>
                            )}
                        </div>
                    ) : (
                        <div className="flex h-full items-center justify-center border border-cream/15 bg-midnight/60 p-6 text-center font-mono text-xs text-sand">
                            Select any file on the left to preview synthetic data, logs, or source
                            code.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
