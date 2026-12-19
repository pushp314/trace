'use client';

import { useState } from 'react';
import {
    BookOpen,
    CheckCircle2,
    Circle,
    Clock,
    Compass,
    Crosshair,
    Eye,
    Lock,
    MapPin,
    Users,
    X,
} from 'lucide-react';
import { CAREERS } from '@/content/careers';
import { WORLD_MAP_LIST, WORLD_MAPS } from '@/content/maps/worldMaps';
import { OPENING_MESSAGES } from '@/content/messages/openingMessages';
import { WORLD_NPCS } from '@/content/npcs/worldNpcs';
import {
    OBSERVATIONS,
    OPENING_QUEST,
    QUESTS_BY_ID,
    QUESTS_CATALOG,
} from '@/content/quests/openingQuest';
import { evaluateQuestState } from '@/game/systems/QuestEngine';
import { resolveAssetUrl } from '@/lib/assets/manifest';
import { useGameStore } from '@/stores/gameStore';
import type { MapId, QuestCategory } from '@/types/game';

type JournalTab = 'quest' | 'map' | 'characters' | 'notes';
type QuestFilter = 'all' | 'active' | 'available' | 'completed';
type CategoryFilter = 'all' | QuestCategory;

const CATEGORY_LABELS: Record<QuestCategory, { label: string; style: string }> = {
    main_story: {
        label: 'Main Story',
        style: 'border-amber/70 bg-amber/15 text-amber',
    },
    career_assignment: {
        label: 'Career Assignment',
        style: 'border-teal/70 bg-teal/15 text-teal',
    },
    side_investigation: {
        label: 'Side Investigation',
        style: 'border-cream/50 bg-slate text-cream',
    },
    learning: {
        label: 'Learning Mission',
        style: 'border-grass/70 bg-forest/30 text-grass',
    },
    personal: {
        label: 'Personal Objective',
        style: 'border-sand/60 bg-midnight text-sand',
    },
};

const MAP_NODE_POSITIONS: Record<MapId, { x: number; y: number; short: string }> = {
    apartment: { x: 75, y: 120, short: 'Apartment 4B' },
    nova_city: { x: 225, y: 120, short: 'Nova City D01' },
    acme_reception: { x: 375, y: 120, short: 'Acme Reception' },
    security_dept: { x: 525, y: 55, short: 'Security Dept.' },
    forensics_lab: { x: 645, y: 55, short: 'Forensics Lab' },
    engineering_dept: { x: 525, y: 185, short: 'Engineering Dept.' },
    residence_chen: { x: 120, y: 205, short: 'Chen Apt 2A' },
    residence_brooks: { x: 200, y: 215, short: 'Brooks #4' },
    residence_hale_shop: { x: 275, y: 215, short: 'Hale Shop' },
    residence_bennett: { x: 350, y: 205, short: 'Bennett #8' },
    residence_mercer: { x: 225, y: 40, short: 'Mercer Loft' },
    novabank: { x: 310, y: 45, short: 'NovaBank' },
    novamart: { x: 140, y: 45, short: 'NovaMart' },
};

const MAP_EDGES: Array<[MapId, MapId]> = [
    ['apartment', 'nova_city'],
    ['nova_city', 'acme_reception'],
    ['acme_reception', 'security_dept'],
    ['security_dept', 'forensics_lab'],
    ['acme_reception', 'engineering_dept'],
    ['nova_city', 'residence_chen'],
    ['nova_city', 'residence_brooks'],
    ['nova_city', 'residence_hale_shop'],
    ['nova_city', 'residence_bennett'],
    ['nova_city', 'residence_mercer'],
    ['nova_city', 'novabank'],
    ['nova_city', 'novamart'],
];

export function JournalModal() {
    const activeOverlay = useGameStore((s) => s.activeOverlay);
    const career = useGameStore((s) => s.career);
    const currentMap = useGameStore((s) => s.currentMap);
    const discoveredLocations = useGameStore((s) => s.discoveredLocations);
    const completedObjectives = useGameStore((s) => s.completedObjectives);
    const completedMissions = useGameStore((s) => s.completedMissions);
    const questStates = useGameStore((s) => s.questStates);
    const trackedQuestId = useGameStore((s) => s.trackedQuestId);
    const knownNpcIds = useGameStore((s) => s.knownNpcIds);
    const collectedObservations = useGameStore((s) => s.collectedObservations);
    const readMessageIds = useGameStore((s) => s.readMessageIds);
    const unlockedMissions = useGameStore((s) => s.unlockedMissions);
    const setTrackedQuest = useGameStore((s) => s.setTrackedQuest);
    const closeOverlay = useGameStore((s) => s.closeOverlay);

    const [tab, setTab] = useState<JournalTab>('quest');
    const [statusFilter, setStatusFilter] = useState<QuestFilter>('all');
    const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
    const [selectedQuestId, setSelectedQuestId] = useState<string>(OPENING_QUEST.id);

    const isOpen = activeOverlay === 'journal' || activeOverlay === 'objectives';
    if (!isOpen) return null;

    const isObjectivesMode = activeOverlay === 'objectives';
    const activeTab: JournalTab = isObjectivesMode && tab === 'quest' ? 'quest' : tab;
    const careerDef = CAREERS[career];

    const tabs: Array<{ id: JournalTab; label: string; icon: typeof BookOpen }> = [
        { id: 'quest', label: 'Quest', icon: BookOpen },
        { id: 'map', label: 'World Map', icon: Compass },
        { id: 'characters', label: 'Characters', icon: Users },
        { id: 'notes', label: 'Observations', icon: Eye },
    ];

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={isObjectivesMode ? 'Case Objectives' : 'Investigator Journal'}
            data-testid="journal-modal"
            className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#081015]/88 p-4 backdrop-blur-sm"
        >
            <div className="flex max-h-[88vh] w-full max-w-3xl flex-col border-2 border-teal bg-[#1A2C37] p-5 text-cream shadow-[0_20px_60px_rgba(0,0,0,0.85)]">
                {/* Header */}
                <div className="mb-3 flex items-center justify-between border-b border-cream/20 pb-3">
                    <div>
                        <h2 className="font-pixel text-sm text-amber">
                            {isObjectivesMode
                                ? 'CASE OBJECTIVES & WORLD MAP'
                                : 'INVESTIGATOR JOURNAL'}
                        </h2>
                        {(() => {
                            const tracked = QUESTS_BY_ID[trackedQuestId] ?? OPENING_QUEST;
                            const reqObjs = tracked.objectives.filter((o) => !o.optional);
                            const doneCount = reqObjs.filter((o) =>
                                completedObjectives.includes(o.id),
                            ).length;
                            return (
                                <p className="mt-1 font-mono text-xs text-teal">
                                    Tracked Quest: {tracked.title} ({doneCount}/{reqObjs.length})
                                </p>
                            );
                        })()}
                    </div>
                    <button
                        type="button"
                        onClick={closeOverlay}
                        aria-label="Close journal"
                        className="border border-cream/30 bg-midnight p-1.5 text-cream transition hover:border-teal hover:text-teal"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                {/* Navigation Tabs */}
                <div className="mb-4 flex flex-wrap gap-2">
                    {tabs.map((item) => {
                        const Icon = item.icon;
                        const active = activeTab === item.id;
                        return (
                            <button
                                key={item.id}
                                type="button"
                                data-testid={`journal-tab-${item.id}`}
                                onClick={() => setTab(item.id)}
                                className={`flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs transition ${
                                    active
                                        ? 'border-teal bg-teal text-midnight font-semibold'
                                        : 'border-cream/25 bg-midnight/70 text-cream hover:border-teal/70'
                                }`}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                <span>{item.label}</span>
                            </button>
                        );
                    })}
                </div>

                {/* Tab Content */}
                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                    {activeTab === 'quest' &&
                        (() => {
                            const evalCtx = {
                                career,
                                completedObjectives,
                                completedMissions,
                                questStates,
                                unlockedMissions,
                            };
                            const evaluatedQuests = QUESTS_CATALOG.filter(
                                (q) => !q.careerRequirement || q.careerRequirement === career,
                            ).map((q) => evaluateQuestState(q, evalCtx));

                            const visibleQuests = evaluatedQuests.filter((entry) => {
                                if (statusFilter !== 'all' && entry.state !== statusFilter) {
                                    return false;
                                }
                                if (
                                    categoryFilter !== 'all' &&
                                    entry.quest.category !== categoryFilter
                                ) {
                                    return false;
                                }
                                return true;
                            });

                            const activeEntry =
                                visibleQuests.find((q) => q.quest.id === selectedQuestId) ??
                                evaluatedQuests.find((q) => q.quest.id === trackedQuestId) ??
                                visibleQuests[0] ??
                                evaluatedQuests[0];
                            const catBadge = activeEntry
                                ? CATEGORY_LABELS[activeEntry.quest.category]
                                : null;

                            return (
                                <div className="space-y-3">
                                    {/* Status + Category Filters */}
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex flex-wrap gap-1">
                                            {(
                                                [
                                                    ['all', 'All'],
                                                    ['active', 'Active'],
                                                    ['available', 'Available'],
                                                    ['completed', 'Completed'],
                                                ] as const
                                            ).map(([fId, fLabel]) => (
                                                <button
                                                    key={fId}
                                                    type="button"
                                                    onClick={() => setStatusFilter(fId)}
                                                    className={`border px-2 py-0.5 font-mono text-[10px] ${
                                                        statusFilter === fId
                                                            ? 'border-teal bg-teal text-midnight font-semibold'
                                                            : 'border-cream/20 bg-midnight/75 text-sand hover:border-teal'
                                                    }`}
                                                >
                                                    {fLabel}
                                                </button>
                                            ))}
                                        </div>
                                        <div className="flex flex-wrap gap-1">
                                            {(
                                                [
                                                    ['all', 'All Categories'],
                                                    ['main_story', 'Main Story'],
                                                    ['career_assignment', 'Career'],
                                                    ['side_investigation', 'Side'],
                                                    ['learning', 'Learning'],
                                                    ['personal', 'Personal'],
                                                ] as const
                                            ).map(([cId, cLabel]) => (
                                                <button
                                                    key={cId}
                                                    type="button"
                                                    onClick={() => setCategoryFilter(cId)}
                                                    className={`border px-2 py-0.5 font-mono text-[10px] ${
                                                        categoryFilter === cId
                                                            ? 'border-amber bg-amber text-midnight font-semibold'
                                                            : 'border-cream/20 bg-midnight/75 text-sand hover:border-amber'
                                                    }`}
                                                >
                                                    {cLabel}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="grid gap-3 md:grid-cols-12">
                                        {/* Left Quest List */}
                                        <div className="space-y-1.5 md:col-span-5">
                                            {visibleQuests.map((entry) => {
                                                const isTracked = trackedQuestId === entry.quest.id;
                                                const isSelected =
                                                    activeEntry?.quest.id === entry.quest.id;
                                                const cStyle =
                                                    CATEGORY_LABELS[entry.quest.category];
                                                return (
                                                    <button
                                                        key={entry.quest.id}
                                                        type="button"
                                                        data-testid={`journal-quest-${entry.quest.id}`}
                                                        onClick={() =>
                                                            setSelectedQuestId(entry.quest.id)
                                                        }
                                                        className={`w-full border p-2.5 text-left transition ${
                                                            isSelected
                                                                ? 'border-amber bg-midnight ring-1 ring-amber'
                                                                : 'border-cream/20 bg-midnight/75 hover:border-teal/70'
                                                        }`}
                                                    >
                                                        <div className="flex items-center justify-between gap-1">
                                                            <span
                                                                className={`border px-1.5 py-0.5 font-mono text-[9px] ${cStyle.style}`}
                                                            >
                                                                {entry.quest.code
                                                                    ? `${entry.quest.code}`
                                                                    : cStyle.label}
                                                            </span>
                                                            <span className="font-mono text-[10px] uppercase text-sand">
                                                                {entry.state}
                                                            </span>
                                                        </div>
                                                        <div className="mt-1 flex items-center justify-between gap-1">
                                                            <span className="text-xs font-semibold text-cream">
                                                                {entry.quest.title}
                                                            </span>
                                                            {isTracked && (
                                                                <span className="font-mono text-[9px] text-amber">
                                                                    TRACKED
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className="mt-0.5 font-mono text-[10px] text-teal">
                                                            {entry.completedCount}/
                                                            {entry.totalCount} objectives
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        {/* Right Quest Details */}
                                        {activeEntry && (
                                            <div className="space-y-3 border border-cream/20 bg-midnight/80 p-3.5 md:col-span-7">
                                                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-cream/15 pb-2.5">
                                                    <div>
                                                        {catBadge && (
                                                            <span
                                                                className={`inline-block border px-1.5 py-0.5 font-mono text-[9px] ${catBadge.style}`}
                                                            >
                                                                {catBadge.label} • Ch.{' '}
                                                                {activeEntry.quest.chapter} •{' '}
                                                                {activeEntry.quest.difficulty}
                                                            </span>
                                                        )}
                                                        <h3 className="mt-1 font-pixel text-xs text-cream">
                                                            {activeEntry.quest.code
                                                                ? `${activeEntry.quest.code} — `
                                                                : ''}
                                                            {activeEntry.quest.title}
                                                        </h3>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        data-testid={`track-quest-${activeEntry.quest.id}`}
                                                        onClick={() =>
                                                            setTrackedQuest(activeEntry.quest.id)
                                                        }
                                                        disabled={activeEntry.state === 'locked'}
                                                        className={`flex items-center gap-1 border px-2.5 py-1 font-mono text-[10px] transition ${
                                                            trackedQuestId === activeEntry.quest.id
                                                                ? 'border-amber bg-amber text-midnight font-semibold'
                                                                : 'border-teal bg-teal/20 text-teal hover:bg-teal hover:text-midnight disabled:cursor-not-allowed disabled:opacity-40'
                                                        }`}
                                                    >
                                                        <Crosshair className="h-3 w-3" />
                                                        {trackedQuestId === activeEntry.quest.id
                                                            ? 'TRACKING IN HUD'
                                                            : 'TRACK QUEST'}
                                                    </button>
                                                </div>

                                                <p className="text-xs leading-relaxed text-sand">
                                                    {activeEntry.quest.summary}
                                                </p>

                                                <div className="flex flex-wrap gap-3 font-mono text-[10px] text-cream/85">
                                                    <span>
                                                        NPCs:{' '}
                                                        {activeEntry.quest.relatedCharacters.join(
                                                            ', ',
                                                        )}
                                                    </span>
                                                    <span>
                                                        Locations:{' '}
                                                        {activeEntry.quest.relatedLocations
                                                            .map(
                                                                (loc) =>
                                                                    WORLD_MAPS[loc]?.displayName ??
                                                                    loc,
                                                            )
                                                            .join(', ')}
                                                    </span>
                                                </div>

                                                {activeEntry.quest.rewards && (
                                                    <div className="border border-amber/40 bg-amber/10 px-2.5 py-1.5 font-mono text-[10px] text-amber">
                                                        Rewards:{' '}
                                                        {activeEntry.quest.rewards.xp
                                                            ? `+${activeEntry.quest.rewards.xp} XP `
                                                            : ''}
                                                        {activeEntry.quest.rewards.credits
                                                            ? `• +${activeEntry.quest.rewards.credits} Credits `
                                                            : ''}
                                                        {activeEntry.quest.rewards.skillPoints
                                                            ? `• +${activeEntry.quest.rewards.skillPoints} SP`
                                                            : ''}
                                                    </div>
                                                )}

                                                <div className="space-y-1.5">
                                                    {activeEntry.quest.objectives.map(
                                                        (obj, index) => {
                                                            const done =
                                                                completedObjectives.includes(
                                                                    obj.id,
                                                                );
                                                            const pendingFuture =
                                                                obj.supportedInMilestone === false;
                                                            return (
                                                                <div
                                                                    key={obj.id}
                                                                    className={`flex items-start gap-2 border p-2 ${
                                                                        done
                                                                            ? 'border-grass/40 bg-forest/20 text-cream/75'
                                                                            : 'border-cream/15 bg-slate/60 text-cream'
                                                                    }`}
                                                                >
                                                                    {done ? (
                                                                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-grass" />
                                                                    ) : pendingFuture ? (
                                                                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sand/70" />
                                                                    ) : (
                                                                        <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber" />
                                                                    )}
                                                                    <div className="flex-1">
                                                                        <div
                                                                            className={`text-xs font-semibold ${
                                                                                done
                                                                                    ? 'line-through'
                                                                                    : ''
                                                                            }`}
                                                                        >
                                                                            {index + 1}. {obj.label}
                                                                        </div>
                                                                        {!done && (
                                                                            <div className="mt-0.5 text-[11px] text-sand">
                                                                                {obj.hint}
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                    {obj.xpReward > 0 && (
                                                                        <span className="font-mono text-[10px] text-amber">
                                                                            +{obj.xpReward} XP
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            );
                                                        },
                                                    )}
                                                </div>

                                                {activeEntry.quest.prerequisites.length > 0 && (
                                                    <div className="font-mono text-[10px] text-sand/75">
                                                        Prerequisites:{' '}
                                                        {activeEntry.quest.prerequisites
                                                            .map(
                                                                (pId) =>
                                                                    QUESTS_BY_ID[pId]?.title ?? pId,
                                                            )
                                                            .join(', ')}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })()}

                    {activeTab === 'map' && (
                        <div data-testid="world-map-panel" className="space-y-3">
                            <div className="border border-cream/15 bg-midnight/85 p-3">
                                <div className="mb-2 flex items-center justify-between text-xs">
                                    <span className="font-pixel text-[10px] text-teal">
                                        NOVA CITY DISTRICT 01 SCHEMATIC
                                    </span>
                                    <span className="font-mono text-[11px] text-sand">
                                        Discovered: {discoveredLocations.length}/
                                        {WORLD_MAP_LIST.length}
                                    </span>
                                </div>

                                <svg
                                    viewBox="0 0 600 240"
                                    className="w-full border border-cream/10 bg-midnight"
                                >
                                    {MAP_EDGES.map(([a, b]) => {
                                        const pa = MAP_NODE_POSITIONS[a];
                                        const pb = MAP_NODE_POSITIONS[b];
                                        const bothDiscovered =
                                            discoveredLocations.includes(a) &&
                                            discoveredLocations.includes(b);
                                        return (
                                            <line
                                                key={`${a}-${b}`}
                                                x1={pa.x}
                                                y1={pa.y}
                                                x2={pb.x}
                                                y2={pb.y}
                                                stroke={bothDiscovered ? '#58B5A6' : '#354D5B'}
                                                strokeWidth={2}
                                                strokeDasharray={bothDiscovered ? undefined : '5 4'}
                                            />
                                        );
                                    })}

                                    {WORLD_MAP_LIST.map((mapDef) => {
                                        const pos = MAP_NODE_POSITIONS[mapDef.id];
                                        const isCurrent = currentMap === mapDef.id;
                                        const isDiscovered = discoveredLocations.includes(
                                            mapDef.id,
                                        );
                                        const isOtherCareerDept =
                                            (mapDef.id === 'engineering_dept' ||
                                                mapDef.id === 'security_dept') &&
                                            mapDef.id !== careerDef.departmentMapId;

                                        const fill = isCurrent
                                            ? '#58B5A6'
                                            : isDiscovered
                                              ? '#273B46'
                                              : '#17252E';
                                        const stroke = isCurrent
                                            ? '#D7AC61'
                                            : isDiscovered
                                              ? '#58B5A6'
                                              : '#4A5D68';

                                        return (
                                            <g key={mapDef.id}>
                                                <rect
                                                    x={pos.x - 58}
                                                    y={pos.y - 24}
                                                    width={116}
                                                    height={48}
                                                    fill={fill}
                                                    stroke={stroke}
                                                    strokeWidth={2}
                                                />
                                                <text
                                                    x={pos.x}
                                                    y={pos.y - 3}
                                                    textAnchor="middle"
                                                    fill={
                                                        isCurrent
                                                            ? '#17252E'
                                                            : isDiscovered
                                                              ? '#EEE7D5'
                                                              : '#7E9099'
                                                    }
                                                    fontSize="10"
                                                    fontFamily="monospace"
                                                    fontWeight="bold"
                                                >
                                                    {isDiscovered
                                                        ? pos.short
                                                        : isOtherCareerDept
                                                          ? 'Restricted Wing'
                                                          : 'Undiscovered'}
                                                </text>
                                                <text
                                                    x={pos.x}
                                                    y={pos.y + 13}
                                                    textAnchor="middle"
                                                    fill={isCurrent ? '#17252E' : '#D7AC61'}
                                                    fontSize="8"
                                                    fontFamily="monospace"
                                                >
                                                    {isCurrent
                                                        ? '● YOU ARE HERE'
                                                        : isOtherCareerDept
                                                          ? 'OTHER DIVISION'
                                                          : isDiscovered
                                                            ? 'DISCOVERED'
                                                            : 'LOCKED / UNVISITED'}
                                                </text>
                                            </g>
                                        );
                                    })}
                                </svg>
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {WORLD_MAP_LIST.map((mapDef) => {
                                    const isCurrent = currentMap === mapDef.id;
                                    const isDiscovered = discoveredLocations.includes(mapDef.id);
                                    const isOtherDept =
                                        (mapDef.id === 'engineering_dept' ||
                                            mapDef.id === 'security_dept') &&
                                        mapDef.id !== careerDef.departmentMapId;
                                    return (
                                        <div
                                            key={mapDef.id}
                                            className={`flex items-start gap-2 border p-2.5 text-xs ${
                                                isCurrent
                                                    ? 'border-amber bg-amber/10'
                                                    : isDiscovered
                                                      ? 'border-teal/40 bg-midnight/60'
                                                      : 'border-cream/10 bg-midnight/40 text-cream/50'
                                            }`}
                                        >
                                            {isDiscovered ? (
                                                <MapPin
                                                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${isCurrent ? 'text-amber' : 'text-teal'}`}
                                                />
                                            ) : (
                                                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cream/40" />
                                            )}
                                            <div>
                                                <div className="font-semibold">
                                                    {isDiscovered
                                                        ? mapDef.displayName
                                                        : '??? (Undiscovered)'}
                                                </div>
                                                <div className="text-[11px] text-sand">
                                                    {isCurrent
                                                        ? 'Current Location'
                                                        : isOtherDept
                                                          ? `Clearance assigned to ${careerDef.department} only`
                                                          : isDiscovered
                                                            ? mapDef.subtitle
                                                            : 'Explore Nova City & Acme Labs to chart'}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {activeTab === 'characters' && (
                        <div className="space-y-2.5">
                            {knownNpcIds.length === 0 ? (
                                <div className="border border-cream/15 bg-midnight/60 p-5 text-center text-xs text-sand">
                                    Speak with people around Nova City and Acme Labs to record their
                                    profiles here.
                                </div>
                            ) : (
                                knownNpcIds.map((npcId) => {
                                    const npc = WORLD_NPCS[npcId];
                                    if (!npc) return null;
                                    return (
                                        <div
                                            key={npc.id}
                                            className="flex items-start gap-3 border border-teal/40 bg-midnight/70 p-3"
                                        >
                                            <div className="h-12 w-12 shrink-0 overflow-hidden border border-amber/60 bg-slate">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                    src={resolveAssetUrl(npc.portrait)}
                                                    alt={npc.name}
                                                    className="pixelated h-full w-full object-cover"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-baseline gap-2">
                                                    <span className="font-semibold text-cream">
                                                        {npc.name}
                                                    </span>
                                                    <span className="font-mono text-[11px] text-teal">
                                                        {npc.role}
                                                    </span>
                                                </div>
                                                <p className="mt-1 text-xs text-sand">
                                                    {npc.personality}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}

                    {activeTab === 'notes' && (
                        <div className="space-y-4">
                            <div>
                                <div className="mb-2 font-pixel text-[10px] text-amber">
                                    COLLECTED OBSERVATIONS ({collectedObservations.length})
                                </div>
                                {collectedObservations.length === 0 ? (
                                    <div className="border border-cream/15 bg-midnight/60 p-4 text-xs text-sand">
                                        Inspect notices, photographs, restricted doors, and
                                        department clues to log field observations.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {collectedObservations.map((obsId) => {
                                            const obs = OBSERVATIONS[obsId];
                                            if (!obs) return null;
                                            return (
                                                <div
                                                    key={obs.id}
                                                    className="border border-amber/50 bg-midnight/75 p-3 text-xs"
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-semibold text-amber">
                                                            {obs.title}
                                                        </span>
                                                        <span className="font-mono text-[10px] text-teal">
                                                            {obs.locationName}
                                                        </span>
                                                    </div>
                                                    <p className="mt-1 leading-relaxed text-cream/90">
                                                        {obs.summary}
                                                    </p>
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <div>
                                <div className="mb-2 font-pixel text-[10px] text-teal">
                                    IMPORTANT MESSAGES
                                </div>
                                {readMessageIds.length === 0 ? (
                                    <div className="border border-cream/15 bg-midnight/60 p-4 text-xs text-sand">
                                        Check your apartment laptop to log incoming messages.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {OPENING_MESSAGES.filter((m) =>
                                            readMessageIds.includes(m.id),
                                        ).map((msg) => (
                                            <div
                                                key={msg.id}
                                                className="border border-teal/40 bg-midnight/75 p-3 text-xs"
                                            >
                                                <div className="font-semibold text-cream">
                                                    {msg.senderName} —{' '}
                                                    <span className="text-teal">{msg.subject}</span>
                                                </div>
                                                <p className="mt-1 text-sand">{msg.body}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                <div className="mt-4 flex justify-end border-t border-cream/15 pt-3">
                    <button
                        type="button"
                        onClick={closeOverlay}
                        className="border border-teal bg-teal/20 px-4 py-1.5 font-pixel text-[10px] text-teal transition hover:bg-teal hover:text-midnight"
                    >
                        CLOSE [Esc]
                    </button>
                </div>
            </div>
        </div>
    );
}
