'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { KNOWLEDGE_BASE_ARTICLES } from '@/content/knowledge-base/knowledgeBaseCatalog';
import { useGameStore } from '@/stores/gameStore';
import type { CareerId } from '@/types/game';

export function KnowledgeBaseApp({ initialArticleId }: { initialArticleId?: string }) {
    const career = useGameStore((s) => s.career);
    const [careerTab, setCareerTab] = useState<CareerId>(career);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedId, setSelectedId] = useState<string>(initialArticleId ?? '');

    useEffect(() => {
        if (initialArticleId) {
            const found = KNOWLEDGE_BASE_ARTICLES.find((a) => a.id === initialArticleId);
            if (found) {
                setCareerTab(found.career);
                setSelectedId(found.id);
            }
        }
    }, [initialArticleId]);

    const articles = KNOWLEDGE_BASE_ARTICLES.filter((a) => {
        if (a.career !== careerTab) return false;
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
            a.topic.toLowerCase().includes(q) ||
            a.title.toLowerCase().includes(q) ||
            a.explanation.toLowerCase().includes(q)
        );
    });

    const activeArticle = articles.find((a) => a.id === selectedId) ?? articles[0] ?? null;

    return (
        <div
            data-testid="trace-os-knowledge-base"
            className="flex h-full min-h-0 flex-col bg-midnight/70 text-cream"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cream/15 bg-midnight px-3 py-2">
                <div className="flex gap-1.5 font-mono text-xs">
                    <button
                        type="button"
                        onClick={() => setCareerTab('python_engineer')}
                        className={`border px-2.5 py-1 ${
                            careerTab === 'python_engineer'
                                ? 'border-teal bg-teal text-midnight font-semibold'
                                : 'border-cream/20 bg-slate text-cream'
                        }`}
                    >
                        Python Engineering (7)
                    </button>
                    <button
                        type="button"
                        onClick={() => setCareerTab('cybersecurity_engineer')}
                        className={`border px-2.5 py-1 ${
                            careerTab === 'cybersecurity_engineer'
                                ? 'border-amber bg-amber text-midnight font-semibold'
                                : 'border-cream/20 bg-slate text-cream'
                        }`}
                    >
                        Cybersecurity (7)
                    </button>
                </div>

                <div className="relative">
                    <Search className="pointer-events-none absolute top-2 left-2 h-3.5 w-3.5 text-sand/60" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter articles..."
                        className="w-44 border border-cream/25 bg-slate py-1 pr-2 pl-7 font-mono text-[11px] text-cream"
                    />
                </div>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[240px_1fr]">
                <div className="min-h-0 overflow-y-auto border-b border-cream/15 bg-midnight/90 p-2.5 md:border-r md:border-b-0">
                    <div className="space-y-1.5">
                        {articles.map((art) => (
                            <button
                                key={art.id}
                                type="button"
                                data-testid={`kb-article-${art.id}`}
                                onClick={() => setSelectedId(art.id)}
                                className={`w-full border p-2.5 text-left transition ${
                                    activeArticle?.id === art.id
                                        ? 'border-teal bg-slate text-cream'
                                        : 'border-cream/15 bg-midnight/60 text-cream/85 hover:border-teal/50'
                                }`}
                            >
                                <div className="font-mono text-[9px] uppercase text-teal">
                                    {art.topic}
                                </div>
                                <div className="mt-0.5 text-xs font-semibold">{art.title}</div>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="min-h-0 overflow-y-auto p-4">
                    {activeArticle ? (
                        <div className="space-y-3.5">
                            <div className="border-b border-cream/15 pb-2.5">
                                <div className="flex items-center justify-between font-mono text-[10px] text-teal">
                                    <span className="flex items-center gap-1">
                                        <BookOpen className="h-3.5 w-3.5" />
                                        {activeArticle.topic}
                                    </span>
                                    {activeArticle.relatedMissionId && (
                                        <span className="border border-amber/50 bg-amber/15 px-1.5 py-0.5 text-amber">
                                            Related: {activeArticle.relatedMissionId.toUpperCase()}
                                        </span>
                                    )}
                                </div>
                                <h3 className="mt-1 font-pixel text-sm text-amber">
                                    {activeArticle.title}
                                </h3>
                            </div>

                            <div>
                                <div className="font-mono text-[10px] uppercase text-teal">
                                    Core Concept
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-cream">
                                    {activeArticle.explanation}
                                </p>
                            </div>

                            <div className="border border-cream/15 bg-slate/50 p-3">
                                <div className="font-mono text-[10px] uppercase text-amber">
                                    Acme Labs Workplace Scenario
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-sand">
                                    {activeArticle.workplaceScenario}
                                </p>
                            </div>

                            <div>
                                <div className="font-mono text-[10px] uppercase text-teal">
                                    Example
                                </div>
                                <pre className="mt-1 overflow-x-auto border border-cream/15 bg-midnight p-3 font-mono text-xs text-cream">
                                    {activeArticle.codeOrLogExample}
                                </pre>
                            </div>

                            <div className="border border-grass/40 bg-forest/20 p-3">
                                <div className="font-mono text-[10px] uppercase text-grass">
                                    Why It Matters
                                </div>
                                <p className="mt-1 text-xs leading-relaxed text-cream/95">
                                    {activeArticle.whyItMatters}
                                </p>
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>
        </div>
    );
}
