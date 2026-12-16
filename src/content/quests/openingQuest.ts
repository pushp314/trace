import type { ItemDefinition, ItemId, QuestDefinition } from '@/types/game';

export const OPENING_QUEST: QuestDefinition = {
    id: 'quest_a_new_beginning',
    title: 'A New Beginning',
    summary:
        'Your first morning in Nova City. Gather your Acme Labs badge, check your messages, speak with the building caretaker, and head out for orientation.',
    objectives: [
        {
            id: 'collect_employee_id',
            label: 'Collect your employee ID',
            hint: 'Your Acme Labs badge is resting on the bedroom nightstand beside the bed.',
            xpReward: 20,
        },
        {
            id: 'inspect_messages',
            label: 'Inspect your messages',
            hint: 'Check your laptop on the desk in the study corner to read incoming messages.',
            xpReward: 25,
        },
        {
            id: 'speak_to_caretaker',
            label: 'Speak to the building caretaker',
            hint: 'Arthur Vance is checking the apartment radiator near the entrance hall.',
            xpReward: 25,
        },
        {
            id: 'leave_apartment',
            label: 'Leave the apartment',
            hint: 'Head out through the entrance door once you have your ID, read your messages, and spoken to Arthur.',
            xpReward: 30,
        },
    ],
    completionXp: 50,
};

export const ITEMS: Record<ItemId, ItemDefinition> = {
    acme_employee_id: {
        id: 'acme_employee_id',
        name: 'Acme Labs Employee ID',
        category: 'key_item',
        description:
            'A laminated smart-badge issued for your Nova City onboarding at Acme Labs. Includes lobby turnstile clearance.',
        iconTileIndex: 11,
    },
};
