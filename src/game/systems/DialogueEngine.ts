import type {
    CareerId,
    DialogueChoice,
    DialogueCondition,
    DialogueNode,
    DialogueSequence,
    ItemId,
    MapId,
    ObjectiveId,
    StoryFlags,
} from '@/types/game';

export interface DialogueEvalContext {
    career: CareerId;
    completedObjectives: ObjectiveId[];
    collectedItems: ItemId[];
    discoveredLocations: MapId[];
    storyProgress: StoryFlags;
    selectedChoices: string[];
}

export function evaluateDialogueCondition(
    condition: DialogueCondition | undefined,
    ctx: DialogueEvalContext,
): boolean {
    if (!condition) return true;

    if (condition.career && condition.career !== ctx.career) {
        return false;
    }

    if (condition.completedObjectives) {
        for (const objId of condition.completedObjectives) {
            if (!ctx.completedObjectives.includes(objId)) return false;
        }
    }

    if (condition.missingObjectives) {
        for (const objId of condition.missingObjectives) {
            if (ctx.completedObjectives.includes(objId)) return false;
        }
    }

    if (condition.collectedItems) {
        for (const itemId of condition.collectedItems) {
            if (!ctx.collectedItems.includes(itemId)) return false;
        }
    }

    if (condition.discoveredLocations) {
        for (const mapId of condition.discoveredLocations) {
            if (!ctx.discoveredLocations.includes(mapId)) return false;
        }
    }

    if (condition.requiredFlags) {
        for (const flag of condition.requiredFlags) {
            if (!ctx.storyProgress[flag]) return false;
        }
    }

    if (condition.forbiddenFlags) {
        for (const flag of condition.forbiddenFlags) {
            if (ctx.storyProgress[flag]) return false;
        }
    }

    if (condition.selectedChoices) {
        for (const choiceId of condition.selectedChoices) {
            if (!ctx.selectedChoices.includes(choiceId)) return false;
        }
    }

    return true;
}

export function resolveStartNodeId(sequence: DialogueSequence, ctx: DialogueEvalContext): string {
    if (sequence.conditionalStartNodes) {
        for (const entry of sequence.conditionalStartNodes) {
            if (evaluateDialogueCondition(entry.condition, ctx) && sequence.nodes[entry.nodeId]) {
                return entry.nodeId;
            }
        }
    }
    return sequence.startNodeId;
}

export function resolveNodeChoices(node: DialogueNode, ctx: DialogueEvalContext): DialogueChoice[] {
    if (!node.choices) return [];
    return node.choices.filter((choice) => evaluateDialogueCondition(choice.condition, ctx));
}

export function resolveNextNodeId(
    sequence: DialogueSequence,
    node: DialogueNode,
    ctx: DialogueEvalContext,
): string | null {
    if (!node.nextNodeId) return null;
    const candidate = sequence.nodes[node.nextNodeId];
    if (!candidate) return null;

    if (evaluateDialogueCondition(candidate.condition, ctx)) {
        return candidate.id;
    }

    // Skip conditional nodes whose conditions evaluate to false
    let cursor: DialogueNode | undefined = candidate;
    const visited = new Set<string>([node.id]);
    while (cursor && !visited.has(cursor.id)) {
        visited.add(cursor.id);
        if (evaluateDialogueCondition(cursor.condition, ctx)) {
            return cursor.id;
        }
        cursor = cursor.nextNodeId ? sequence.nodes[cursor.nextNodeId] : undefined;
    }
    return null;
}

export function validateDialogueCatalog(catalog: Record<string, DialogueSequence>): string[] {
    const errors: string[] = [];

    for (const [id, seq] of Object.entries(catalog)) {
        if (!seq.nodes[seq.startNodeId]) {
            errors.push(`Dialogue "${id}" missing startNodeId "${seq.startNodeId}".`);
        }
        if (seq.conditionalStartNodes) {
            for (const entry of seq.conditionalStartNodes) {
                if (!seq.nodes[entry.nodeId]) {
                    errors.push(
                        `Dialogue "${id}" conditional start references missing node "${entry.nodeId}".`,
                    );
                }
            }
        }
        for (const [nodeId, node] of Object.entries(seq.nodes)) {
            if (node.nextNodeId && !seq.nodes[node.nextNodeId]) {
                errors.push(
                    `Dialogue "${id}" node "${nodeId}" has broken nextNodeId "${node.nextNodeId}".`,
                );
            }
            if (node.choices) {
                for (const choice of node.choices) {
                    if (choice.nextNodeId && !seq.nodes[choice.nextNodeId]) {
                        errors.push(
                            `Dialogue "${id}" node "${nodeId}" choice "${choice.label}" references missing node "${choice.nextNodeId}".`,
                        );
                    }
                }
            }
        }
    }

    return errors;
}
