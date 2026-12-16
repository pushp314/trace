import type { DialogueSequence, NpcDefinition } from '@/types/game';

export const APARTMENT_NPCS: NpcDefinition[] = [
    {
        id: 'npc_caretaker',
        name: 'Arthur Vance',
        role: 'Building Caretaker',
        spriteKey: 'npc-caretaker',
        tileX: 16,
        tileY: 13,
        facing: 'left',
    },
];

export const APARTMENT_DIALOGUES: Record<string, DialogueSequence> = {
    wake_up_intro: {
        id: 'wake_up_intro',
        startNodeId: 'wake_1',
        nodes: {
            wake_1: {
                id: 'wake_1',
                speaker: 'Internal Note',
                speakerRole: 'Nova City • 08:12 AM',
                text: 'First morning in Apartment 4B. The kettle is still warm, and orientation at Acme Labs starts at 9:00 AM.',
                nextNodeId: 'wake_2',
            },
            wake_2: {
                id: 'wake_2',
                speaker: 'Internal Note',
                speakerRole: 'Nova City • 08:12 AM',
                text: 'My employee badge should be on the nightstand, and my laptop has a glowing notification. Arthur, the caretaker, also knocked earlier about the hallway latch.',
            },
        },
    },
    caretaker_first_meeting: {
        id: 'caretaker_first_meeting',
        startNodeId: 'ct_1',
        nodes: {
            ct_1: {
                id: 'ct_1',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                text: 'Morning, neighbor! Up early for your big first day at Acme Labs, I take it? Just finished checking the smart-latch on your hallway door.',
                nextNodeId: 'ct_2',
            },
            ct_2: {
                id: 'ct_2',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                text: 'Since you just moved in last night, let me give you the quick tour: move around with WASD or the Arrow keys, and press E or Enter whenever you want to inspect your desk, pick something up, or talk.',
                nextNodeId: 'ct_3',
            },
            ct_3: {
                id: 'ct_3',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                text: 'If you want to review your notes, hit J for your Journal, I for your Inventory, or Tab for your current objectives. Escape opens the pause menu or closes any screen.',
                choices: [
                    {
                        label: 'Thanks, Arthur. Did you know my brother when he lived here?',
                        nextNodeId: 'ct_brother',
                    },
                    {
                        label: 'Got it. Anything else before I head to Acme Labs?',
                        nextNodeId: 'ct_ready',
                    },
                ],
            },
            ct_brother: {
                id: 'ct_brother',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                text: 'Quiet fellow, sharp eyes. Left late most nights with a notebook full of network diagrams. Never caused trouble—just stopped coming home one Tuesday. Keep your wits about you over at Acme.',
                nextNodeId: 'ct_ready',
            },
            ct_ready: {
                id: 'ct_ready',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                text: 'Make sure you grab your Employee ID off the bedroom nightstand and read your laptop messages before stepping out the front door. Have a good first shift!',
            },
        },
    },
    caretaker_follow_up_incomplete: {
        id: 'caretaker_follow_up_incomplete',
        startNodeId: 'ct_rem',
        nodes: {
            ct_rem: {
                id: 'ct_rem',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                text: 'Don’t forget—grab your Acme Labs ID from the nightstand and check your laptop messages before heading out. (Move: WASD/Arrows • Interact: E/Enter • Journal: J • Inventory: I)',
            },
        },
    },
    caretaker_follow_up_ready: {
        id: 'caretaker_follow_up_ready',
        startNodeId: 'ct_done',
        nodes: {
            ct_done: {
                id: 'ct_done',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                text: 'Looks like you’ve got your badge and checked in online. The streetcar to Acme Labs runs right down the avenue—head through the front door whenever you’re ready!',
            },
        },
    },
    inspect_bookshelf: {
        id: 'inspect_bookshelf',
        startNodeId: 'book_1',
        nodes: {
            book_1: {
                id: 'book_1',
                speaker: 'Bookshelf',
                speakerRole: 'Apartment 4B',
                text: 'Packed with systems engineering manuals, city transit maps, and one dog-eared notebook with your brother’s handwriting on the inside cover: "Follow the checksums."',
            },
        },
    },
    inspect_kitchen: {
        id: 'inspect_kitchen',
        startNodeId: 'kit_1',
        nodes: {
            kit_1: {
                id: 'kit_1',
                speaker: 'Kitchenette',
                speakerRole: 'Apartment 4B',
                text: 'A compact stove, clean ceramic mug, and a fresh pot of dark roast. Enough caffeine to survive onboarding.',
            },
        },
    },
    inspect_window: {
        id: 'inspect_window',
        startNodeId: 'win_1',
        nodes: {
            win_1: {
                id: 'win_1',
                speaker: 'Window',
                speakerRole: 'Nova City Skyline • 2032',
                text: 'Morning light filters across Nova City’s mid-rise towers. Far to the east, the glass spire of Acme Labs catches the sun.',
            },
        },
    },
    inspect_bed: {
        id: 'inspect_bed',
        startNodeId: 'bed_1',
        nodes: {
            bed_1: {
                id: 'bed_1',
                speaker: 'Bed',
                speakerRole: 'Apartment 4B',
                text: 'Still unmade from moving in last night. No time for a nap—orientation starts at 9:00 AM.',
            },
        },
    },
};
