import type { NpcDefinition } from '@/types/game';

export const WORLD_NPCS: Record<string, NpcDefinition> = {
    npc_caretaker: {
        id: 'npc_caretaker',
        name: 'Arthur Vance',
        role: 'Building Caretaker',
        personality: 'Warm, practical, quietly observant; remembers the player’s brother.',
        spriteKey: 'npc-caretaker',
        portrait: '/assets/portraits/portrait-arthur.png',
        defaultDialogueId: 'caretaker_first_meeting',
        conditionalDialogues: [
            {
                condition: {
                    requiredFlags: [
                        'talkedToCaretaker',
                        'collectedId',
                        'readWelcomeMessage',
                        'readNMessage',
                    ],
                },
                dialogueId: 'caretaker_follow_up_ready',
            },
            {
                condition: { requiredFlags: ['talkedToCaretaker'] },
                dialogueId: 'caretaker_follow_up_incomplete',
            },
        ],
    },
    npc_evelyn: {
        id: 'npc_evelyn',
        name: 'Evelyn Hart',
        role: 'Acme Labs Receptionist',
        personality: 'Professional, welcoming, and thorough about company procedures.',
        spriteKey: 'npc-evelyn',
        portrait: '/assets/portraits/portrait-evelyn.png',
        interactionRadius: 44,
        defaultDialogueId: 'evelyn_checkin',
        conditionalDialogues: [
            {
                condition: { completedObjectives: ['speak_to_evelyn'] },
                dialogueId: 'evelyn_follow_up',
            },
        ],
    },
    npc_marcus: {
        id: 'npc_marcus',
        name: 'Marcus Vale',
        role: 'Operations Director',
        personality: 'Charming, composed, and difficult to read.',
        spriteKey: 'npc-marcus',
        portrait: '/assets/portraits/portrait-marcus.png',
        defaultDialogueId: 'marcus_lobby_greeting',
        conditionalDialogues: [
            {
                condition: { requiredFlags: ['completedAlphaCampaign'] },
                dialogueId: 'marcus_alpha_cliffhanger',
            },
            {
                condition: { requiredFlags: ['metMarcusVale'] },
                dialogueId: 'marcus_lobby_follow_up',
            },
        ],
    },
    npc_adrian: {
        id: 'npc_adrian',
        name: 'Adrian Cole',
        role: 'Senior Python Engineer',
        personality: 'Direct, intelligent, pragmatic, and demanding.',
        spriteKey: 'npc-adrian',
        portrait: '/assets/portraits/portrait-adrian.png',
        defaultDialogueId: 'adrian_intro',
        conditionalDialogues: [
            {
                condition: { completedObjectives: ['locate_assigned_workstation'] },
                dialogueId: 'adrian_post_workstation',
            },
            {
                condition: { completedObjectives: ['meet_assigned_mentor'] },
                dialogueId: 'adrian_follow_up',
            },
        ],
    },
    npc_maya: {
        id: 'npc_maya',
        name: 'Maya Chen',
        role: 'Backend Engineer',
        personality: 'Friendly, technically sharp, curious, and observant.',
        spriteKey: 'npc-maya',
        portrait: '/assets/portraits/portrait-maya.png',
        defaultDialogueId: 'maya_wait_for_adrian',
        conditionalDialogues: [
            {
                condition: { completedObjectives: ['speak_to_colleague'] },
                dialogueId: 'maya_follow_up',
            },
            {
                condition: { completedObjectives: ['meet_assigned_mentor'] },
                dialogueId: 'maya_intro',
            },
        ],
    },
    npc_elena: {
        id: 'npc_elena',
        name: 'Elena Ward',
        role: 'Senior Security Engineer',
        personality: 'Analytical, disciplined, and skeptical; values evidence over assumptions.',
        spriteKey: 'npc-elena',
        portrait: '/assets/portraits/portrait-elena.png',
        defaultDialogueId: 'elena_intro',
        conditionalDialogues: [
            {
                condition: { completedObjectives: ['locate_assigned_workstation'] },
                dialogueId: 'elena_post_workstation',
            },
            {
                condition: { completedObjectives: ['meet_assigned_mentor'] },
                dialogueId: 'elena_follow_up',
            },
        ],
    },
    npc_daniel: {
        id: 'npc_daniel',
        name: 'Daniel Brooks',
        role: 'Security Analyst',
        personality: 'Experienced, approachable, and occasionally impatient with management.',
        spriteKey: 'npc-daniel',
        portrait: '/assets/portraits/portrait-daniel.png',
        defaultDialogueId: 'daniel_wait_for_elena',
        conditionalDialogues: [
            {
                condition: { completedObjectives: ['speak_to_colleague'] },
                dialogueId: 'daniel_follow_up',
            },
            {
                condition: { completedObjectives: ['meet_assigned_mentor'] },
                dialogueId: 'daniel_intro',
            },
        ],
    },
    npc_citizen_iris: {
        id: 'npc_citizen_iris',
        name: 'Iris Patel',
        role: 'District 01 Resident',
        personality: 'Energetic morning walker who knows the neighborhood layout.',
        spriteKey: 'npc-citizen-a',
        portrait: '/assets/portraits/portrait-citizen-a.png',
        defaultDialogueId: 'citizen_iris',
    },
    npc_citizen_omar: {
        id: 'npc_citizen_omar',
        name: 'Omar Reyes',
        role: 'Byte & Bean Regular',
        personality: 'Easygoing local freelancer waiting for the café to open.',
        spriteKey: 'npc-citizen-b',
        portrait: '/assets/portraits/portrait-citizen-b.png',
        defaultDialogueId: 'citizen_omar',
    },
    npc_citizen_nora: {
        id: 'npc_citizen_nora',
        name: 'Nora Cho',
        role: 'Transit Commuter',
        personality:
            'Guarded former contractor who reacts nervously to old Acme project questions.',
        spriteKey: 'npc-citizen-c',
        portrait: '/assets/portraits/portrait-citizen-c.png',
        defaultDialogueId: 'citizen_nora',
    },
    npc_citizen_samir: {
        id: 'npc_citizen_samir',
        name: 'Samir Gupta',
        role: 'City Photographer',
        personality: 'Reflective park regular observing Nova City’s changing skyline.',
        spriteKey: 'npc-citizen-d',
        portrait: '/assets/portraits/portrait-citizen-d.png',
        defaultDialogueId: 'citizen_samir',
    },
};
