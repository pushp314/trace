import type { TraceMessage } from '@/types/game';

export const OPENING_MESSAGES: TraceMessage[] = [
    {
        id: 'msg_acme_onboarding',
        senderName: 'Acme Labs Onboarding',
        senderAddress: 'onboarding@acmelabs.novacity',
        timestamp: '08:05 AM • 2032-09-14',
        subject: 'Welcome to Acme Labs — Orientation Schedule',
        body: 'Welcome to Acme Labs. Please report to your assigned department by 9:00 AM.',
        tag: 'work',
    },
    {
        id: 'msg_informant_n',
        senderName: 'N',
        senderAddress: 'relay://encrypted-0x4f',
        timestamp: '08:11 AM • UNVERIFIED RELAY',
        subject: 'Do not share this channel',
        body: 'Your brother discovered something. His last program is still running somewhere inside Acme Labs. Trust the evidence, not the people. — N',
        tag: 'encrypted',
    },
];
