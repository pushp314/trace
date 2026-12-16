import type { CareerDefinition, CareerId } from '@/types/game';

export const CAREERS: Record<CareerId, CareerDefinition> = {
    python_engineer: {
        id: 'python_engineer',
        title: 'Python Engineer',
        startingRank: 'Intern',
        department: 'Software Engineering Department',
        mentorName: 'Adrian Cole',
        mentorTitle: 'Senior Software Engineer',
        description:
            'Analyze data pipelines, build backend tools, and trace anomalies inside Acme Labs services using Python.',
        progressionPath: [
            'Intern',
            'Junior Developer',
            'Software Engineer',
            'Backend Engineer',
            'Automation Engineer',
            'Senior Engineer',
            'Principal Engineer',
        ],
        spriteKey: 'player-python',
        accentColor: '#58B5A6',
    },
    cybersecurity_engineer: {
        id: 'cybersecurity_engineer',
        title: 'Cybersecurity Engineer',
        startingRank: 'Intern',
        department: 'Security Department',
        mentorName: 'Elena Ward',
        mentorTitle: 'Senior Security Engineer',
        description:
            'Investigate access logs, audit suspicious permissions, and uncover hidden digital footprints across Acme Labs.',
        progressionPath: [
            'Intern',
            'Junior Analyst',
            'Security Analyst',
            'Security Engineer',
            'Incident Investigator',
            'Senior Engineer',
            'Principal Investigator',
        ],
        spriteKey: 'player-security',
        accentColor: '#D7AC61',
    },
};

export const CAREER_LIST: CareerDefinition[] = [
    CAREERS.python_engineer,
    CAREERS.cybersecurity_engineer,
];
