import type { DialogueSequence } from '@/types/game';

const PORTRAITS = {
    system: '/assets/portraits/portrait-system.png',
    arthur: '/assets/portraits/portrait-arthur.png',
    evelyn: '/assets/portraits/portrait-evelyn.png',
    marcus: '/assets/portraits/portrait-marcus.png',
    adrian: '/assets/portraits/portrait-adrian.png',
    maya: '/assets/portraits/portrait-maya.png',
    elena: '/assets/portraits/portrait-elena.png',
    daniel: '/assets/portraits/portrait-daniel.png',
    iris: '/assets/portraits/portrait-citizen-a.png',
    omar: '/assets/portraits/portrait-citizen-b.png',
    nora: '/assets/portraits/portrait-citizen-c.png',
    samir: '/assets/portraits/portrait-citizen-d.png',
} as const;

export const WORLD_DIALOGUES: Record<string, DialogueSequence> = {
    // === APARTMENT ===
    wake_up_intro: {
        id: 'wake_up_intro',
        startNodeId: 'wake_1',
        nodes: {
            wake_1: {
                id: 'wake_1',
                speaker: 'Internal Note',
                speakerRole: 'Apartment 4B • 08:12 AM',
                portrait: PORTRAITS.system,
                text: 'First morning in Nova City. The kettle is still warm, and orientation at Acme Labs starts at 9:00 AM.',
                nextNodeId: 'wake_2',
            },
            wake_2: {
                id: 'wake_2',
                speaker: 'Internal Note',
                speakerRole: 'Apartment 4B • 08:12 AM',
                portrait: PORTRAITS.system,
                text: 'My employee badge should be on the nightstand, and my laptop has unread messages. Arthur, the building caretaker, is waiting near the hall door too.',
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
                portrait: PORTRAITS.arthur,
                text: 'Morning, neighbor! Up early for your first day at Acme Labs, I take it? Just finished checking the smart-latch on your hallway door.',
                nextNodeId: 'ct_2',
            },
            ct_2: {
                id: 'ct_2',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                portrait: PORTRAITS.arthur,
                text: 'Since you moved in late last night, a quick tip: move with WASD or the Arrow keys, and press E or Enter to inspect your desk, pick up items, or talk.',
                nextNodeId: 'ct_3',
            },
            ct_3: {
                id: 'ct_3',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                portrait: PORTRAITS.arthur,
                text: 'Keep J handy for your Journal and World Map, I for your Inventory, and Escape to pause. Anything on your mind before heading out?',
                choices: [
                    {
                        id: 'ask_arthur_brother',
                        label: 'Did you know my brother when he lived here?',
                        nextNodeId: 'ct_brother',
                        effects: { recordChoiceId: 'ask_arthur_brother' },
                    },
                    {
                        id: 'ask_arthur_acme',
                        label: 'Where exactly is Acme Labs from here?',
                        nextNodeId: 'ct_directions',
                    },
                ],
            },
            ct_brother: {
                id: 'ct_brother',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                portrait: PORTRAITS.arthur,
                text: 'Quiet fellow, sharp eyes. Left late most nights with a notebook full of network diagrams. Never caused trouble—just stopped coming home one Tuesday. Keep your wits about you over at Acme.',
                nextNodeId: 'ct_ready',
            },
            ct_directions: {
                id: 'ct_directions',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                portrait: PORTRAITS.arthur,
                text: 'Step outside and head east along the avenue past Byte & Bean Café—you can’t miss the glass-and-slate Acme Labs tower.',
                nextNodeId: 'ct_ready',
            },
            ct_ready: {
                id: 'ct_ready',
                speaker: 'Arthur Vance',
                speakerRole: 'Building Caretaker',
                portrait: PORTRAITS.arthur,
                text: 'Grab your Employee ID off the nightstand and read both messages on your laptop before leaving. Have a good first shift!',
                effects: {
                    completeObjectives: ['speak_to_caretaker'],
                    setFlags: ['talkedToCaretaker'],
                    rewardTxId: 'tx_caretaker_intro',
                    rewardBundle: {
                        credits: 25,
                        reputation: { npcRelationships: { npc_caretaker: 10 } },
                    },
                },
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
                portrait: PORTRAITS.arthur,
                text: 'Don’t forget—grab your Acme Labs ID from the nightstand and check both messages on your laptop before heading out.',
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
                portrait: PORTRAITS.arthur,
                text: 'Badge secured and messages checked? Head through the front door and walk east down the avenue to reach Acme Labs.',
            },
        },
    },
    apartment_door_locked: {
        id: 'apartment_door_locked',
        startNodeId: 'door_lock',
        nodes: {
            door_lock: {
                id: 'door_lock',
                speaker: 'Apartment Door',
                speakerRole: 'Before Heading Out',
                portrait: PORTRAITS.system,
                text: 'Wait—before leaving for Acme Labs, make sure you collect your Employee ID from the nightstand, read both messages on your laptop, and speak with Arthur Vance.',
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
                portrait: PORTRAITS.system,
                text: 'Packed with systems engineering manuals, city transit maps, and one dog-eared notebook with your brother’s handwriting inside: "Follow the checksums."',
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
                portrait: PORTRAITS.system,
                text: 'A compact stove, clean ceramic mug, and a fresh pot of dark roast. Enough caffeine to survive orientation.',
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
                speakerRole: 'Nova City • 2032',
                portrait: PORTRAITS.system,
                text: 'Morning light filters across Nova City’s mid-rise towers. Farther east down the avenue, the glass spire of Acme Labs catches the sun.',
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
                portrait: PORTRAITS.system,
                text: 'Still unmade from moving in. You can rest here to advance the Living World clock cleanly to 07:30 AM tomorrow.',
                choices: [
                    {
                        id: 'bed_sleep_advance',
                        label: 'Sleep until 07:30 AM tomorrow (Advance World Clock)',
                        effects: { sleepToMorning: true },
                    },
                    {
                        id: 'bed_stay_awake',
                        label: 'Stay awake and keep investigating',
                    },
                ],
            },
        },
    },

    // === NOVA CITY DISTRICT 01 ===
    cafe_closed_door: {
        id: 'cafe_closed_door',
        startNodeId: 'cafe_1',
        nodes: {
            cafe_1: {
                id: 'cafe_1',
                speaker: 'Byte & Bean Café',
                speakerRole: 'Closed Until 10:00 AM',
                portrait: PORTRAITS.system,
                text: 'The glass door is locked for morning inventory. A hand-lettered chalkboard inside says: "House Espresso & Cold Brew — Open 10:00 AM."',
            },
        },
    },
    sign_avenue_west: {
        id: 'sign_avenue_west',
        startNodeId: 'sw_1',
        nodes: {
            sw_1: {
                id: 'sw_1',
                speaker: 'District 01 Signpost',
                speakerRole: 'Avenue Wayfinder',
                portrait: PORTRAITS.system,
                text: 'NORTH: Residence 4B & Byte & Bean Café • EAST: Acme Labs Plaza • SOUTH: Nova City Park.',
            },
        },
    },
    sign_acme_plaza: {
        id: 'sign_acme_plaza',
        startNodeId: 'sa_1',
        nodes: {
            sa_1: {
                id: 'sa_1',
                speaker: 'Corporate Directory',
                speakerRole: 'Acme Labs Plaza',
                portrait: PORTRAITS.system,
                text: 'ACME LABS — Software Engineering & Information Security Divisions. Visitors and new hires please check in at Reception.',
            },
        },
    },
    sign_park: {
        id: 'sign_park',
        startNodeId: 'sp_1',
        nodes: {
            sp_1: {
                id: 'sp_1',
                speaker: 'Park Plaque',
                speakerRole: 'Nova City Park',
                portrait: PORTRAITS.system,
                text: 'Nova District Commons — Established 2024. Please keep paths clear for cyclists and pedestrians.',
            },
        },
    },
    citizen_iris: {
        id: 'citizen_iris',
        startNodeId: 'iris_1',
        nodes: {
            iris_1: {
                id: 'iris_1',
                speaker: 'Iris Patel',
                speakerRole: 'District 01 Resident',
                portrait: PORTRAITS.iris,
                text: 'Morning! Heading east toward Acme Labs? Cross at the avenue crosswalk—traffic picks up fast near nine.',
                effects: {
                    completeObjectives: ['explore_nova_city'],
                    setFlags: ['exploredNovaCity'],
                },
            },
        },
    },
    citizen_omar: {
        id: 'citizen_omar',
        startNodeId: 'omar_1',
        nodes: {
            omar_1: {
                id: 'omar_1',
                speaker: 'Omar Reyes',
                speakerRole: 'Byte & Bean Regular',
                portrait: PORTRAITS.omar,
                text: 'Byte & Bean opens at ten, so I’m stuck waiting on the sidewalk. Half the Acme Labs engineers live off their espresso by noon.',
                effects: {
                    completeObjectives: ['explore_nova_city'],
                    setFlags: ['exploredNovaCity'],
                },
            },
        },
    },
    citizen_nora: {
        id: 'citizen_nora',
        startNodeId: 'nora_1',
        nodes: {
            nora_1: {
                id: 'nora_1',
                speaker: 'Nora Cho',
                speakerRole: 'Transit Commuter',
                portrait: PORTRAITS.nora,
                text: 'Streetcar runs every eight minutes down the avenue. Oh—you’re starting at Acme Labs today?',
                effects: {
                    completeObjectives: ['explore_nova_city'],
                    setFlags: ['exploredNovaCity'],
                },
                choices: [
                    {
                        label: 'Yes—have you worked with Acme Labs before?',
                        nextNodeId: 'nora_acme',
                    },
                    {
                        label: 'Just passing through. Have a good morning.',
                        nextNodeId: 'nora_bye',
                    },
                ],
            },
            nora_acme: {
                id: 'nora_acme',
                speaker: 'Nora Cho',
                speakerRole: 'Transit Commuter',
                portrait: PORTRAITS.nora,
                text: 'Briefly, as a data contractor two years ago. Look, I don’t know anything about their older archival systems anymore, okay? Better not to ask around out here.',
                effects: {
                    addObservations: ['obs_nora_reaction'],
                    completeObjectives: ['side_talk_nora'],
                },
            },
            nora_bye: {
                id: 'nora_bye',
                speaker: 'Nora Cho',
                speakerRole: 'Transit Commuter',
                portrait: PORTRAITS.nora,
                text: 'Take care. Stay sharp on your first day.',
            },
        },
    },
    citizen_samir: {
        id: 'citizen_samir',
        startNodeId: 'samir_1',
        nodes: {
            samir_1: {
                id: 'samir_1',
                speaker: 'Samir Gupta',
                speakerRole: 'City Photographer',
                portrait: PORTRAITS.samir,
                text: 'The light off the Acme Labs tower looks peaceful from the park bench, doesn’t it? Funny how quiet a building can seem from the street.',
                effects: {
                    completeObjectives: ['explore_nova_city'],
                    setFlags: ['exploredNovaCity'],
                },
            },
        },
    },

    // === ACME LABS RECEPTION ===
    evelyn_checkin: {
        id: 'evelyn_checkin',
        startNodeId: 'ev_1',
        nodes: {
            ev_1: {
                id: 'ev_1',
                speaker: 'Evelyn Hart',
                speakerRole: 'Acme Labs Receptionist',
                portrait: PORTRAITS.evelyn,
                text: 'Good morning, and welcome to Acme Labs! May I verify your Employee ID before signing you into the lobby log?',
                nextNodeId: 'ev_py',
            },
            ev_py: {
                id: 'ev_py',
                speaker: 'Evelyn Hart',
                speakerRole: 'Acme Labs Receptionist',
                portrait: PORTRAITS.evelyn,
                condition: { career: 'python_engineer' },
                text: 'Verified—thank you! You’re scheduled with Adrian Cole in the Software Engineering Department. Take the east glass doors on the right side of the lobby.',
                effects: {
                    grantItems: ['office_access_card', 'starter_python_toolkit'],
                },
                nextNodeId: 'ev_sec',
            },
            ev_sec: {
                id: 'ev_sec',
                speaker: 'Evelyn Hart',
                speakerRole: 'Acme Labs Receptionist',
                portrait: PORTRAITS.evelyn,
                condition: { career: 'cybersecurity_engineer' },
                text: 'Verified—thank you! You’re scheduled with Elena Ward in the Security Department. Take the west security doors on the left side of the lobby.',
                effects: {
                    grantItems: ['office_access_card', 'starter_security_notebook'],
                },
                nextNodeId: 'ev_end',
            },
            ev_end: {
                id: 'ev_end',
                speaker: 'Evelyn Hart',
                speakerRole: 'Acme Labs Receptionist',
                portrait: PORTRAITS.evelyn,
                text: 'Operations Directorate rooms near the northeast wing require Level 4 clearance, so please stick to your department wing today.',
                effects: {
                    completeObjectives: ['speak_to_evelyn'],
                    setFlags: ['spokeToEvelyn'],
                    rewardTxId: 'tx_evelyn_badge_clearance',
                    rewardBundle: {
                        credits: 50,
                        reputation: {
                            acmeReputation: 10,
                            npcRelationships: { npc_evelyn: 10 },
                        },
                    },
                },
            },
        },
    },
    evelyn_follow_up: {
        id: 'evelyn_follow_up',
        startNodeId: 'ev_f_py',
        conditionalStartNodes: [
            { condition: { career: 'cybersecurity_engineer' }, nodeId: 'ev_f_sec' },
        ],
        nodes: {
            ev_f_py: {
                id: 'ev_f_py',
                speaker: 'Evelyn Hart',
                speakerRole: 'Acme Labs Receptionist',
                portrait: PORTRAITS.evelyn,
                text: 'Your badge is cleared for the Software Engineering wing through the east doors on the right. Adrian Cole is expecting you.',
            },
            ev_f_sec: {
                id: 'ev_f_sec',
                speaker: 'Evelyn Hart',
                speakerRole: 'Acme Labs Receptionist',
                portrait: PORTRAITS.evelyn,
                text: 'Your badge is cleared for the Security wing through the west doors on the left. Elena Ward is expecting you.',
            },
        },
    },
    marcus_lobby_greeting: {
        id: 'marcus_lobby_greeting',
        startNodeId: 'mv_1',
        nodes: {
            mv_1: {
                id: 'mv_1',
                speaker: 'Marcus Vale',
                speakerRole: 'Operations Director',
                portrait: PORTRAITS.marcus,
                text: 'Ah, one of today’s new hires. Welcome to Acme Labs. I’m Marcus Vale—I oversee operations across both divisions.',
                nextNodeId: 'mv_2',
            },
            mv_2: {
                id: 'mv_2',
                speaker: 'Marcus Vale',
                speakerRole: 'Operations Director',
                portrait: PORTRAITS.marcus,
                text: 'We value precision and discretion here. Settle into your department first; we’ll speak again once your orientation is underway.',
                effects: { setFlags: ['metMarcusVale'] },
            },
        },
    },
    marcus_lobby_follow_up: {
        id: 'marcus_lobby_follow_up',
        startNodeId: 'mv_f',
        nodes: {
            mv_f: {
                id: 'mv_f',
                speaker: 'Marcus Vale',
                speakerRole: 'Operations Director',
                portrait: PORTRAITS.marcus,
                text: 'Your department leads will have your onboarding work ready. Have a productive first day.',
            },
        },
    },
    marcus_alpha_cliffhanger: {
        id: 'marcus_alpha_cliffhanger',
        startNodeId: 'mv_c1',
        nodes: {
            mv_c1: {
                id: 'mv_c1',
                speaker: 'Marcus Vale',
                speakerRole: 'Operations Director',
                portrait: PORTRAITS.marcus,
                text: 'Word travels quickly from your division leads. You’ve been asking questions about old Building B cohort records and dates from 2029.',
                nextNodeId: 'mv_c2',
            },
            mv_c2: {
                id: 'mv_c2',
                speaker: 'Marcus Vale',
                speakerRole: 'Operations Director',
                portrait: PORTRAITS.marcus,
                text: 'Those directories were sealed by Directorate decree long before you arrived. Focus on your assigned queue—or you may discover why your brother stopped asking.',
            },
        },
    },
    lobby_need_evelyn: {
        id: 'lobby_need_evelyn',
        startNodeId: 'lne_1',
        nodes: {
            lne_1: {
                id: 'lne_1',
                speaker: 'Security Turnstile',
                speakerRole: 'Acme Labs Reception',
                portrait: PORTRAITS.system,
                text: 'Please check in with Evelyn Hart at the reception desk so she can activate your department access.',
            },
        },
    },
    lobby_noticeboard: {
        id: 'lobby_noticeboard',
        startNodeId: 'lnb_1',
        nodes: {
            lnb_1: {
                id: 'lnb_1',
                speaker: 'Company Noticeboard',
                speakerRole: 'Acme Labs Lobby',
                portrait: PORTRAITS.system,
                text: '"Notice: Discontinued Research Initiative — Archival access to Building B records remains suspended pending Operations Directorate review."',
                effects: {
                    addObservations: ['obs_noticeboard'],
                    completeObjectives: ['side_inspect_noticeboard'],
                },
            },
        },
    },
    lobby_company_photo: {
        id: 'lobby_company_photo',
        startNodeId: 'lcp_1',
        nodes: {
            lcp_1: {
                id: 'lcp_1',
                speaker: 'Framed Photograph',
                speakerRole: 'Acme Labs Founding Cohort, 2027',
                portrait: PORTRAITS.system,
                text: 'Four engineers stand beside a glowing rack cluster. Under the fourth figure, the brass name plaque has been scratched completely bare.',
                effects: {
                    addObservations: ['obs_old_photo'],
                    completeObjectives: ['side_inspect_photo'],
                },
            },
        },
    },
    lobby_restricted_door: {
        id: 'lobby_restricted_door',
        startNodeId: 'lrd_1',
        nodes: {
            lrd_1: {
                id: 'lrd_1',
                speaker: 'Restricted Operations Door',
                speakerRole: 'Clearance Level 4 Required',
                portrait: PORTRAITS.system,
                text: 'The badge reader flashes amber: "ACCESS DENIED — Operations Directorate Only." Along the lower bezel, a worn sticker reads: "MIRR-0X".',
                effects: {
                    addObservations: ['obs_restricted_door'],
                    completeObjectives: ['side_inspect_restricted'],
                },
            },
        },
    },

    // === ENGINEERING DEPARTMENT (PYTHON) ===
    adrian_intro: {
        id: 'adrian_intro',
        startNodeId: 'ad_1',
        nodes: {
            ad_1: {
                id: 'ad_1',
                speaker: 'Adrian Cole',
                speakerRole: 'Senior Python Engineer',
                portrait: PORTRAITS.adrian,
                text: "Welcome to Acme Labs. You're not here to memorize programming syntax. You're here to solve problems.",
                nextNodeId: 'ad_2',
            },
            ad_2: {
                id: 'ad_2',
                speaker: 'Adrian Cole',
                speakerRole: 'Senior Python Engineer',
                portrait: PORTRAITS.adrian,
                text: "Our systems process thousands of records every day. When something goes wrong, we investigate the cause, repair it and make sure it doesn't happen again.",
                nextNodeId: 'ad_3',
            },
            ad_3: {
                id: 'ad_3',
                speaker: 'Adrian Cole',
                speakerRole: 'Senior Python Engineer',
                portrait: PORTRAITS.adrian,
                text: 'Maya will show you your workstation. Check in with her right away—she’s over by the center engineering pod.',
                effects: {
                    completeObjectives: ['meet_assigned_mentor'],
                    setFlags: ['metMentor'],
                    rewardTxId: 'tx_adrian_intro',
                    rewardBundle: {
                        reputation: { mentorTrust: 10, npcRelationships: { npc_adrian: 15 } },
                    },
                },
            },
        },
    },
    adrian_follow_up: {
        id: 'adrian_follow_up',
        startNodeId: 'ad_f',
        nodes: {
            ad_f: {
                id: 'ad_f',
                speaker: 'Adrian Cole',
                speakerRole: 'Senior Python Engineer',
                portrait: PORTRAITS.adrian,
                text: 'Talk to Maya Chen if you haven’t already, then settle in at your workstation. Don’t guess about data types—verify them.',
            },
        },
    },
    adrian_post_workstation: {
        id: 'adrian_post_workstation',
        startNodeId: 'ad_pw',
        nodes: {
            ad_pw: {
                id: 'ad_pw',
                speaker: 'Adrian Cole',
                speakerRole: 'Senior Python Engineer',
                portrait: PORTRAITS.adrian,
                text: 'You’ve got PY-001 queued at your terminal. Take your time reading the traceback and input format before touching a line of code.',
            },
        },
    },
    maya_wait_for_adrian: {
        id: 'maya_wait_for_adrian',
        startNodeId: 'mw_1',
        nodes: {
            mw_1: {
                id: 'mw_1',
                speaker: 'Maya Chen',
                speakerRole: 'Backend Engineer',
                portrait: PORTRAITS.maya,
                text: 'Hey! Glad you made it—Adrian’s over at the lead desk in the northeast corner and asked to greet you first before I hand over your ticket.',
            },
        },
    },
    maya_intro: {
        id: 'maya_intro',
        startNodeId: 'my_1',
        nodes: {
            my_1: {
                id: 'my_1',
                speaker: 'Maya Chen',
                speakerRole: 'Backend Engineer',
                portrait: PORTRAITS.maya,
                text: 'Finally, another engineer. Finance has been complaining about a broken transaction reporting script all morning.',
                nextNodeId: 'my_2',
            },
            my_2: {
                id: 'my_2',
                speaker: 'Maya Chen',
                speakerRole: 'Backend Engineer',
                portrait: PORTRAITS.maya,
                text: "Adrian wants you to investigate it. I've placed the work ticket—PY-001, The Broken Routine—on your computer.",
                choices: [
                    {
                        label: 'Where is my assigned workstation?',
                        nextNodeId: 'my_ws',
                    },
                    {
                        label: 'Have there been any other strange failures lately?',
                        nextNodeId: 'my_odd',
                    },
                ],
            },
            my_ws: {
                id: 'my_ws',
                speaker: 'Maya Chen',
                speakerRole: 'Backend Engineer',
                portrait: PORTRAITS.maya,
                text: 'Just southwest of here, marked with the glowing teal desk mat. Walk over and inspect your terminal to confirm the ticket!',
                effects: {
                    completeObjectives: ['speak_to_colleague'],
                    unlockMissions: ['py_001'],
                    setFlags: ['spokeToColleague', 'missionPy001Unlocked'],
                    rewardTxId: 'tx_maya_intro',
                    rewardBundle: {
                        reputation: { colleagueTrust: 10, npcRelationships: { npc_maya: 15 } },
                    },
                },
            },
            my_odd: {
                id: 'my_odd',
                speaker: 'Maya Chen',
                speakerRole: 'Backend Engineer',
                portrait: PORTRAITS.maya,
                text: 'Honestly? A couple of legacy batch logs had mismatched timestamps last week, though Ops told us not to touch them. Anyway—your workstation is just southwest of here!',
                effects: {
                    completeObjectives: ['speak_to_colleague'],
                    unlockMissions: ['py_001'],
                    setFlags: ['spokeToColleague', 'missionPy001Unlocked'],
                    rewardTxId: 'tx_maya_intro',
                    rewardBundle: {
                        reputation: { colleagueTrust: 10, npcRelationships: { npc_maya: 15 } },
                    },
                },
            },
        },
    },
    maya_follow_up: {
        id: 'maya_follow_up',
        startNodeId: 'my_f',
        nodes: {
            my_f: {
                id: 'my_f',
                speaker: 'Maya Chen',
                speakerRole: 'Backend Engineer',
                portrait: PORTRAITS.maya,
                text: 'Your desk is southwest of here with the teal mat. Whenever you want a break from tickets, ask me openly about startup architecture or District 01.',
                choices: [
                    {
                        id: 'maya_open_ai_chat',
                        label: 'Have an open conversation with Maya',
                        effects: { openCitizenChat: 'maya_chen' },
                    },
                    {
                        id: 'maya_back_to_work',
                        label: 'Back to the workstation',
                    },
                ],
            },
        },
    },
    eng_whiteboard: {
        id: 'eng_whiteboard',
        startNodeId: 'ew_1',
        nodes: {
            ew_1: {
                id: 'ew_1',
                speaker: 'Engineering Whiteboard',
                speakerRole: 'Sprint Architecture',
                portrait: PORTRAITS.system,
                text: 'Diagrams trace an ingestion queue feeding Finance batch reports. In the margin, someone circled: "String vs. float coercion in parser?"',
            },
        },
    },
    eng_printer_memo: {
        id: 'eng_printer_memo',
        startNodeId: 'epm_1',
        nodes: {
            epm_1: {
                id: 'epm_1',
                speaker: 'Spool Printout',
                speakerRole: 'Engineering Printer',
                portrait: PORTRAITS.system,
                text: 'A half-crumpled printout catches your eye: "Archive batch // MIRROR-sync checksum mismatch — DO NOT RE-RUN."',
                effects: { addObservations: ['obs_eng_printout'] },
            },
        },
    },

    // === SECURITY DEPARTMENT (CYBERSECURITY) ===
    elena_intro: {
        id: 'elena_intro',
        startNodeId: 'el_1',
        nodes: {
            el_1: {
                id: 'el_1',
                speaker: 'Elena Ward',
                speakerRole: 'Senior Security Engineer',
                portrait: PORTRAITS.elena,
                text: 'Welcome to the security team. Remember one thing: suspicious activity is not the same as confirmed compromise.',
                nextNodeId: 'el_2',
            },
            el_2: {
                id: 'el_2',
                speaker: 'Elena Ward',
                speakerRole: 'Senior Security Engineer',
                portrait: PORTRAITS.elena,
                text: 'Our responsibility is to understand what happened, establish evidence and protect the organization.',
                nextNodeId: 'el_3',
            },
            el_3: {
                id: 'el_3',
                speaker: 'Elena Ward',
                speakerRole: 'Senior Security Engineer',
                portrait: PORTRAITS.elena,
                text: 'Speak with Daniel Brooks at the monitoring pod next—he has your first incident file ready.',
                effects: {
                    completeObjectives: ['meet_assigned_mentor'],
                    setFlags: ['metMentor'],
                    rewardTxId: 'tx_elena_intro',
                    rewardBundle: {
                        reputation: { mentorTrust: 10, npcRelationships: { npc_elena: 15 } },
                    },
                },
            },
        },
    },
    elena_follow_up: {
        id: 'elena_follow_up',
        startNodeId: 'el_f',
        nodes: {
            el_f: {
                id: 'el_f',
                speaker: 'Elena Ward',
                speakerRole: 'Senior Security Engineer',
                portrait: PORTRAITS.elena,
                text: 'Check in with Daniel Brooks at the monitoring pod, then locate your assigned SOC workstation.',
            },
        },
    },
    elena_post_workstation: {
        id: 'elena_post_workstation',
        startNodeId: 'el_pw',
        nodes: {
            el_pw: {
                id: 'el_pw',
                speaker: 'Elena Ward',
                speakerRole: 'Senior Security Engineer',
                portrait: PORTRAITS.elena,
                text: 'SEC-001 is staged on your terminal. Verify every timestamp before concluding whether credentials were stolen or misused.',
            },
        },
    },
    daniel_wait_for_elena: {
        id: 'daniel_wait_for_elena',
        startNodeId: 'dw_1',
        nodes: {
            dw_1: {
                id: 'dw_1',
                speaker: 'Daniel Brooks',
                speakerRole: 'Security Analyst',
                portrait: PORTRAITS.daniel,
                text: 'Hey, welcome aboard! Elena Ward wants to give you the security briefing first—she’s at the lead incident desk just north of here.',
            },
        },
    },
    daniel_intro: {
        id: 'daniel_intro',
        startNodeId: 'dn_1',
        nodes: {
            dn_1: {
                id: 'dn_1',
                speaker: 'Daniel Brooks',
                speakerRole: 'Security Analyst',
                portrait: PORTRAITS.daniel,
                text: "We've received a report about an unusual employee login last night.",
                nextNodeId: 'dn_2',
            },
            dn_2: {
                id: 'dn_2',
                speaker: 'Daniel Brooks',
                speakerRole: 'Security Analyst',
                portrait: PORTRAITS.daniel,
                text: 'The employee thinks someone accessed his account. The logs tell a more complicated story.',
                nextNodeId: 'dn_3',
            },
            dn_3: {
                id: 'dn_3',
                speaker: 'Daniel Brooks',
                speakerRole: 'Security Analyst',
                portrait: PORTRAITS.daniel,
                text: 'Your first assignment—SEC-001, The Midnight Login—is waiting at your workstation in the southwest pod.',
                choices: [
                    {
                        label: 'Why does management push back on deeper audits?',
                        nextNodeId: 'dn_mgmt',
                    },
                    {
                        label: 'Got it. I’ll head to my workstation.',
                        nextNodeId: 'dn_ws',
                    },
                ],
            },
            dn_mgmt: {
                id: 'dn_mgmt',
                speaker: 'Daniel Brooks',
                speakerRole: 'Security Analyst',
                portrait: PORTRAITS.daniel,
                text: 'Ops hates delays. Whenever an alert brushes close to legacy archival hosts, suddenly it’s "out of scope." Still—we follow the logs. Your desk has the glowing teal mat southwest of here.',
                effects: {
                    completeObjectives: ['speak_to_colleague'],
                    unlockMissions: ['sec_001'],
                    setFlags: ['spokeToColleague', 'missionSec001Unlocked'],
                    rewardTxId: 'tx_daniel_intro',
                    rewardBundle: {
                        reputation: { colleagueTrust: 10, npcRelationships: { npc_daniel: 15 } },
                    },
                },
            },
            dn_ws: {
                id: 'dn_ws',
                speaker: 'Daniel Brooks',
                speakerRole: 'Security Analyst',
                portrait: PORTRAITS.daniel,
                text: 'Head to the southwest pod with the glowing teal mat and inspect your workstation to open the briefing.',
                effects: {
                    completeObjectives: ['speak_to_colleague'],
                    unlockMissions: ['sec_001'],
                    setFlags: ['spokeToColleague', 'missionSec001Unlocked'],
                    rewardTxId: 'tx_daniel_intro',
                    rewardBundle: {
                        reputation: { colleagueTrust: 10, npcRelationships: { npc_daniel: 15 } },
                    },
                },
            },
        },
    },
    daniel_follow_up: {
        id: 'daniel_follow_up',
        startNodeId: 'dn_f',
        nodes: {
            dn_f: {
                id: 'dn_f',
                speaker: 'Daniel Brooks',
                speakerRole: 'Security Analyst',
                portrait: PORTRAITS.daniel,
                text: 'Your SOC terminal is in the southwest pod with the teal mat. Want to talk shop about incident patterns or household life on Maple Row?',
                choices: [
                    {
                        id: 'daniel_open_ai_chat',
                        label: 'Have an open conversation with Daniel',
                        effects: { openCitizenChat: 'daniel_brooks' },
                    },
                    {
                        id: 'daniel_close',
                        label: 'Return to triage',
                    },
                ],
            },
        },
    },
    sec_evidence_board: {
        id: 'sec_evidence_board',
        startNodeId: 'seb_1',
        nodes: {
            seb_1: {
                id: 'seb_1',
                speaker: 'SOC Evidence Board',
                speakerRole: 'Security Department',
                portrait: PORTRAITS.system,
                text: 'Red thread connects midnight badge swipes to an unindexed terminal. A yellow sticky note covers a blurred service tag: "Cross-check MIRR* service account."',
                effects: { addObservations: ['obs_sec_board'] },
            },
        },
    },
    sec_server_bay: {
        id: 'sec_server_bay',
        startNodeId: 'ssb_1',
        nodes: {
            ssb_1: {
                id: 'ssb_1',
                speaker: 'SOC Telemetry Rack',
                speakerRole: 'Security Department',
                portrait: PORTRAITS.system,
                text: 'Local SIEM ingest nodes blink steadily. Synthetic audit logs are mirrored here every sixty seconds.',
            },
        },
    },
    workstation_wait_colleague: {
        id: 'workstation_wait_colleague',
        startNodeId: 'wwc_1',
        nodes: {
            wwc_1: {
                id: 'wwc_1',
                speaker: 'Assigned Workstation',
                speakerRole: 'Terminal Locked',
                portrait: PORTRAITS.system,
                text: 'No active ticket queued yet. Speak with your mentor and department colleague first so they can assign your onboarding mission.',
            },
        },
    },
    forensics_cabinet_inspect: {
        id: 'forensics_cabinet_inspect',
        startNodeId: 'fci_1',
        nodes: {
            fci_1: {
                id: 'fci_1',
                speaker: 'Forensics Vault Cabinet',
                speakerRole: 'Evidence Storage',
                portrait: PORTRAITS.system,
                text: 'Inside the humidity-controlled vault rests an LTO backup tape dated 2029-04-17: "BLDG-B // MIRR-0X Checksum — Held per Operations Directive."',
                effects: { addObservations: ['obs_forensics_cabinet'] },
            },
        },
    },
    forensics_board_inspect: {
        id: 'forensics_board_inspect',
        startNodeId: 'fbi_1',
        nodes: {
            fbi_1: {
                id: 'fbi_1',
                speaker: 'Forensics Timeline Wall',
                speakerRole: 'Security Wing',
                portrait: PORTRAITS.system,
                text: 'Pinned incident cards compare reported employee memories against immutable SIEM telemetry and subnet boundaries.',
            },
        },
    },

    // === AUTONOMOUS CITIZENS & RESIDENCES (TRACE-009) ===
    victor_greeting: {
        id: 'victor_greeting',
        startNodeId: 'vh_1',
        nodes: {
            vh_1: {
                id: 'vh_1',
                speaker: 'Victor Hale',
                speakerRole: 'Hale Electronics Owner',
                portrait: PORTRAITS.omar,
                text: 'Welcome to Hale Electronics! Cables, logic probes, auxiliary monitors, and workstation kits—everything an Acme engineer needs off the clock.',
                choices: [
                    {
                        id: 'victor_open_shop',
                        label: "Browse Victor's Electronics Store (NC)",
                        effects: {
                            openShop: 'shop_victor',
                            completeObjectives: ['eco002_visit_shop'],
                        },
                    },
                    {
                        id: 'victor_open_chat',
                        label: 'Talk freely with Victor Hale',
                        effects: { openCitizenChat: 'victor_hale' },
                    },
                    {
                        id: 'victor_ask_inv409',
                        label: 'Ask about unmatched Invoice #INV-409 (ECO-003)',
                        nextNodeId: 'vh_eco003',
                    },
                    {
                        id: 'victor_browse',
                        label: 'Just browsing for now',
                    },
                ],
            },
            vh_eco003: {
                id: 'vh_eco003',
                speaker: 'Victor Hale',
                speakerRole: 'Hale Electronics Owner',
                portrait: PORTRAITS.omar,
                text: 'That #INV-409 line baffled me too—our shelf showed one fewer monitor until NovaBank flagged the clearing hold. Cross-check the receipt counter and NovaBank if you want the full audit trail!',
                effects: {
                    completeObjectives: ['eco003_question_victor'],
                    addObservations: ['obs_victor_inv409'],
                },
            },
        },
    },
    sofia_greeting: {
        id: 'sofia_greeting',
        startNodeId: 'sb_1',
        nodes: {
            sb_1: {
                id: 'sb_1',
                speaker: 'Sofia Bennett',
                speakerRole: 'CS University Student',
                portrait: PORTRAITS.iris,
                text: 'Oh—hello! Sorry, I was reviewing recursion notes for my Acme internship portfolio. Do you work in District 01?',
                choices: [
                    {
                        id: 'sofia_open_chat',
                        label: 'Chat openly with Sofia Bennett',
                        effects: { openCitizenChat: 'sofia_bennett' },
                    },
                    {
                        id: 'sofia_good_luck',
                        label: 'Good luck studying!',
                    },
                ],
            },
        },
    },
    noah_greeting: {
        id: 'noah_greeting',
        startNodeId: 'nm_1',
        nodes: {
            nm_1: {
                id: 'nm_1',
                speaker: 'Noah Mercer',
                speakerRole: 'Freelance Journalist',
                portrait: PORTRAITS.samir,
                text: 'Off the record? Half the city thinks Acme’s 2029 vendor ledger closed cleanly. I keep finding footnotes that say otherwise.',
                choices: [
                    {
                        id: 'noah_open_chat',
                        label: 'Talk freely with Noah Mercer',
                        effects: { openCitizenChat: 'noah_mercer' },
                    },
                    {
                        id: 'noah_move_along',
                        label: 'Keep moving',
                    },
                ],
            },
        },
    },
    family_liam_greeting: {
        id: 'family_liam_greeting',
        startNodeId: 'fl_1',
        nodes: {
            fl_1: {
                id: 'fl_1',
                speaker: 'Liam Chen',
                speakerRole: 'Maya’s Younger Brother',
                portrait: PORTRAITS.omar,
                text: 'Hey! Maya stays up half the night sketching backend startup diagrams right at that desk. I keep telling her she needs more sleep!',
            },
        },
    },
    family_claire_greeting: {
        id: 'family_claire_greeting',
        startNodeId: 'fc_1',
        nodes: {
            fc_1: {
                id: 'fc_1',
                speaker: 'Claire Brooks',
                speakerRole: 'Daniel’s Wife • Clinic Coordinator',
                portrait: PORTRAITS.nora,
                text: 'Daniel puts so much pressure on himself for that Senior Analyst promotion. Just reminding him every evening that Sam and I are proud of him already.',
            },
        },
    },
    family_jules_greeting: {
        id: 'family_jules_greeting',
        startNodeId: 'fj_1',
        nodes: {
            fj_1: {
                id: 'fj_1',
                speaker: 'Jules Rivera',
                speakerRole: 'Victor’s Partner • Hardware Restorer',
                portrait: PORTRAITS.nora,
                text: 'Victor dreams about scaling this shop across all three districts. Somebody has to balance the parts ledger while he pitches every passerby.',
                choices: [
                    {
                        id: 'jules_open_shop',
                        label: "Open Victor's Electronics Checkout (NC)",
                        effects: {
                            openShop: 'shop_victor',
                            completeObjectives: ['eco002_visit_shop'],
                        },
                    },
                    {
                        id: 'jules_done',
                        label: 'Keep looking around',
                    },
                ],
            },
        },
    },
    family_hannah_greeting: {
        id: 'family_hannah_greeting',
        startNodeId: 'fh_1',
        nodes: {
            fh_1: {
                id: 'fh_1',
                speaker: 'Hannah Bennett',
                speakerRole: 'Sofia’s Mother • Librarian',
                portrait: PORTRAITS.iris,
                text: 'Sofia gets overwhelmed around big corporate lobbies, yet she studies harder than anyone on Maple Row. Thank you for being kind to her.',
            },
        },
    },
    sign_residential_quarter: {
        id: 'sign_residential_quarter',
        startNodeId: 'srq_1',
        nodes: {
            srq_1: {
                id: 'srq_1',
                speaker: 'Maple Row & Shops Directory',
                speakerRole: 'South District 01',
                portrait: PORTRAITS.system,
                text: 'Maple Row #4: Brooks Residence • Shopfront: Hale Electronics (09:00–20:00) • Maple Row #8: Bennett Townhouse • East Brick Building: Chen Apt 2A & Mercer Loft.',
            },
        },
    },
    residence_chen_desk: {
        id: 'residence_chen_desk',
        startNodeId: 'rcd_1',
        nodes: {
            rcd_1: {
                id: 'rcd_1',
                speaker: 'Chen Study Desk',
                speakerRole: 'Chen Residence',
                portrait: PORTRAITS.system,
                text: 'A neat stack of startup wireframes sits beside Liam’s microcontroller breadboard.',
            },
        },
    },
    residence_brooks_table: {
        id: 'residence_brooks_table',
        startNodeId: 'rbt_1',
        nodes: {
            rbt_1: {
                id: 'rbt_1',
                speaker: 'Family Calendar',
                speakerRole: 'Brooks Family Home',
                portrait: PORTRAITS.system,
                text: 'Pinned notes list Claire’s clinic shifts, Sam’s parent-teacher evening, and a highlighted sticky note: "Senior Analyst review — Friday."',
            },
        },
    },
    residence_hale_counter: {
        id: 'residence_hale_counter',
        startNodeId: 'rhc_1',
        nodes: {
            rhc_1: {
                id: 'rhc_1',
                speaker: "Victor's Electronics Counter",
                speakerRole: 'Authorized NC Commerce Terminal',
                portrait: PORTRAITS.system,
                text: 'Workstation displays, mechanical keyboards, 2 TB NVMe drives, RAM kits, and network labs are stocked and priced dynamically in Nova Credits (NC). Also pinned on the clipboard: Receipt #INV-409.',
                choices: [
                    {
                        id: 'hale_open_store',
                        label: 'Open Store Catalog & Purchase Hardware',
                        effects: {
                            openShop: 'shop_victor',
                            completeObjectives: ['eco002_visit_shop'],
                        },
                    },
                    {
                        id: 'hale_inspect_inv409',
                        label: 'Inspect Shelf Count vs Receipt #INV-409 (ECO-003)',
                        nextNodeId: 'rhc_inv409',
                    },
                    {
                        id: 'hale_leave_counter',
                        label: 'Step away',
                    },
                ],
            },
            rhc_inv409: {
                id: 'rhc_inv409',
                speaker: 'Receipt #INV-409 Audit Note',
                speakerRole: 'Shop Inventory Log',
                portrait: PORTRAITS.system,
                text: 'Shelf barcode count: 5 monitors. Ledger invoice #INV-409 recorded 1 pending escrow transfer to an Acme procurement shell before settlement bounced—confirm at NovaBank.',
                effects: {
                    completeObjectives: ['eco003_inspect_stock'],
                },
            },
        },
    },
    residence_bennett_notes: {
        id: 'residence_bennett_notes',
        startNodeId: 'rbn_1',
        nodes: {
            rbn_1: {
                id: 'rbn_1',
                speaker: 'Algorithm Flashcards',
                speakerRole: 'Bennett Townhouse',
                portrait: PORTRAITS.system,
                text: 'Color-coded cards covering BFS graph traversal, hash-map invariants, and breathing exercises before technical interviews.',
            },
        },
    },
    residence_mercer_board: {
        id: 'residence_mercer_board',
        startNodeId: 'rmb_1',
        nodes: {
            rmb_1: {
                id: 'rmb_1',
                speaker: 'Civic Audit Clippings',
                speakerRole: 'Mercer Alley Loft',
                portrait: PORTRAITS.system,
                text: 'Newspaper cutouts circle a 2029 zoning variance granted to Acme Labs Building B alongside a scribbled question mark: "Who signed MIRR-0X waivers?"',
            },
        },
    },
    npc_bank_teller_intro: {
        id: 'npc_bank_teller_intro',
        startNodeId: 'nbt_1',
        nodes: {
            nbt_1: {
                id: 'nbt_1',
                speaker: 'Nadia Vance',
                speakerRole: 'Senior Financial Associate • NovaBank',
                portrait: PORTRAITS.evelyn,
                text: 'Welcome to NovaBank District 01. Your Current Account clears Acme Labs payroll deposits in integer Nova Credits (NC), and your Savings Reserve helps shield bills against unexpected expenses.',
                effects: {
                    completeObjectives: ['eco001_visit_novabank'],
                },
                choices: [
                    {
                        id: 'nbt_open_terminal',
                        label: 'Access NovaBank Terminal (Accounts & Transfers)',
                        effects: {
                            openNovaBank: true,
                        },
                    },
                    {
                        id: 'nbt_check_eco003',
                        label: 'Audit Receipt #INV-409 Clearing Hold (ECO-003)',
                        nextNodeId: 'nbt_eco003',
                    },
                    {
                        id: 'nbt_close',
                        label: 'Thank you, Nadia',
                    },
                ],
            },
            nbt_eco003: {
                id: 'nbt_eco003',
                speaker: 'Nadia Vance',
                speakerRole: 'NovaBank Audit Desk',
                portrait: PORTRAITS.evelyn,
                text: 'Checked! Invoice #INV-409 was flagged by our double-entry clearing guard—an automated Acme Labs procurement retry tried to double-bill the same idempotency key and was safely rejected. No NC left the vault.',
                effects: {
                    completeObjectives: ['eco003_verify_bank'],
                    resolveEco003: true,
                },
            },
        },
    },
    novabank_atm_prompt: {
        id: 'novabank_atm_prompt',
        startNodeId: 'nba_1',
        nodes: {
            nba_1: {
                id: 'nba_1',
                speaker: 'NovaBank ATM Terminal',
                speakerRole: '24/7 Self-Service Terminal',
                portrait: PORTRAITS.system,
                text: 'Check Current & Savings Nova Credit (NC) balances, move funds cleanly, or settle upcoming rent and utility bills.',
                effects: {
                    completeObjectives: ['eco001_visit_novabank'],
                },
                choices: [
                    {
                        id: 'nba_open_bank',
                        label: 'Launch NovaBank Interface',
                        effects: { openNovaBank: true },
                    },
                    {
                        id: 'nba_cancel',
                        label: 'Step back',
                    },
                ],
            },
        },
    },
    novabank_kiosk_prompt: {
        id: 'novabank_kiosk_prompt',
        startNodeId: 'nbk_1',
        nodes: {
            nbk_1: {
                id: 'nbk_1',
                speaker: 'NovaBank Client Workstation',
                speakerRole: 'TRACE OS Banking Session',
                portrait: PORTRAITS.system,
                text: 'Connected to NovaBank Clearinghouse. Inspect your auditable ledger, upcoming bills, and CareerHub compensation schedule.',
                effects: {
                    completeObjectives: ['eco001_visit_novabank'],
                },
                choices: [
                    {
                        id: 'nbk_open_bank',
                        label: 'Open NovaBank Application',
                        effects: { openNovaBank: true },
                    },
                    {
                        id: 'nbk_cancel',
                        label: 'Close',
                    },
                ],
            },
        },
    },
    novabank_noticeboard: {
        id: 'novabank_noticeboard',
        startNodeId: 'nbn_1',
        nodes: {
            nbn_1: {
                id: 'nbn_1',
                speaker: 'NovaBank Customer Charter',
                speakerRole: 'Deposit & Ledger Integrity Notice',
                portrait: PORTRAITS.system,
                text: 'Every Nova Credit transfer uses balanced debit/credit entries and strict idempotency keys. Households dropping below 200 NC may claim temporary Civic Assistance.',
            },
        },
    },
    novamart_checkout_prompt: {
        id: 'novamart_checkout_prompt',
        startNodeId: 'nmc_1',
        nodes: {
            nmc_1: {
                id: 'nmc_1',
                speaker: 'Samira Patel',
                speakerRole: 'Shift Lead • NovaMart District 01',
                portrait: PORTRAITS.nora,
                text: 'Welcome to NovaMart! Stocked up on fresh bentos, sparkling cold brew, weekly grocery baskets (saves 200 NC on your weekly food bill!), household supplies, and stationery.',
                choices: [
                    {
                        id: 'nmc_open_shop',
                        label: 'Open NovaMart Storefront (Buy with NC)',
                        effects: { openShop: 'shop_novamart' },
                    },
                    {
                        id: 'nmc_cancel',
                        label: 'Browse aisles later',
                    },
                ],
            },
        },
    },
};
