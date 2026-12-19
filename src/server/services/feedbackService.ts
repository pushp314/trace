import { z } from 'zod';
import { TRACE_VERSION } from '@/lib/version';
import { prisma } from '@/server/db/prisma';
import { ApiError } from '@/server/security/errors';

export const FEEDBACK_CATEGORIES = [
    'Gameplay',
    'Story',
    'Graphics and UI',
    'Technical learning',
    'AI citizens',
    'Economy',
    'Performance',
    'Bug',
    'Feature request',
] as const;

export const FEEDBACK_STATUSES = ['new', 'under_review', 'planned', 'fixed', 'closed'] as const;
export const FEEDBACK_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;

export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];
export type FeedbackSeverity = (typeof FEEDBACK_SEVERITIES)[number];

export const feedbackSubmissionSchema = z.object({
    rating: z.number().int().min(1).max(5),
    category: z.enum(FEEDBACK_CATEGORIES),
    message: z
        .string()
        .trim()
        .min(10, 'Feedback message must be at least 10 characters.')
        .max(2000, 'Feedback message must stay under 2000 characters.'),
    career: z.enum(['python_engineer', 'cybersecurity_engineer', 'undecided']).optional(),
    contactEmail: z
        .string()
        .trim()
        .max(120)
        .email('Please provide a valid email address or leave blank.')
        .optional()
        .or(z.literal('')),
    consentDiagnostics: z.boolean().default(false),
    diagnostics: z
        .object({
            viewport: z.string().max(32).optional(),
            currentMap: z.string().max(64).optional(),
            aiMode: z.string().max(32).optional(),
            appVersion: z.string().max(32).optional(),
        })
        .optional(),
    // Hidden spam honeypot field — must always remain empty
    website: z.string().max(80).optional(),
});

export const adminFeedbackPatchSchema = z.object({
    id: z.string().trim().min(1).max(64),
    status: z.enum(FEEDBACK_STATUSES).optional(),
    severity: z.enum(FEEDBACK_SEVERITIES).optional(),
    adminNotes: z.string().trim().max(1000).optional(),
});

export async function submitPlayerFeedback(rawInput: unknown, context: { userId?: string | null }) {
    const input = feedbackSubmissionSchema.parse(rawInput);

    // Reject automated spam bot fills silently/safely
    if (input.website && input.website.trim().length > 0) {
        throw new ApiError(400, 'SPAM_REJECTED', 'Invalid submission detected.');
    }

    const sanitizedMessage = input.message.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
    const cleanEmail = input.contactEmail?.trim() ? input.contactEmail.trim() : null;
    const safeDiagnostics =
        input.consentDiagnostics && input.diagnostics
            ? {
                  viewport: input.diagnostics.viewport?.slice(0, 32) ?? 'unknown',
                  currentMap: input.diagnostics.currentMap?.slice(0, 64) ?? 'menu',
                  aiMode: input.diagnostics.aiMode?.slice(0, 32) ?? 'PUBLIC_SIMULATION',
                  appVersion: TRACE_VERSION,
              }
            : undefined;

    const record = await prisma.feedbackSubmission.create({
        data: {
            userId: context.userId ?? null,
            isGuest: !context.userId,
            rating: input.rating,
            category: input.category,
            message: sanitizedMessage,
            career: input.career ?? null,
            contactEmail: cleanEmail,
            consentDiagnostics: Boolean(input.consentDiagnostics),
            diagnosticsJson: safeDiagnostics ?? undefined,
            appVersion: TRACE_VERSION,
            status: 'new',
            severity: input.category === 'Bug' ? 'high' : 'medium',
        },
        select: {
            id: true,
            category: true,
            rating: true,
            appVersion: true,
            createdAt: true,
        },
    });

    return record;
}

export async function listAdminFeedback(filters?: {
    category?: string;
    status?: string;
    search?: string;
    limit?: number;
}) {
    const take = Math.max(1, Math.min(200, filters?.limit ?? 100));
    const where: Record<string, unknown> = {};
    if (filters?.category && filters.category !== 'all') {
        where.category = filters.category;
    }
    if (filters?.status && filters.status !== 'all') {
        where.status = filters.status;
    }
    if (filters?.search && filters.search.trim().length > 0) {
        where.message = { contains: filters.search.trim(), mode: 'insensitive' };
    }

    const [items, totalCount, agg, byCategory] = await Promise.all([
        prisma.feedbackSubmission.findMany({
            where,
            orderBy: { createdAt: 'desc' },
            take,
        }),
        prisma.feedbackSubmission.count(),
        prisma.feedbackSubmission.aggregate({
            _avg: { rating: true },
        }),
        prisma.feedbackSubmission.groupBy({
            by: ['category'],
            _count: { _all: true },
        }),
    ]);

    return {
        summary: {
            totalSubmissions: totalCount,
            averageRating: Number((agg._avg.rating ?? 0).toFixed(2)),
            categoryDistribution: Object.fromEntries(
                byCategory.map((row) => [row.category, row._count._all]),
            ),
        },
        items,
    };
}

export async function updateAdminFeedbackStatus(rawInput: unknown) {
    const parsed = adminFeedbackPatchSchema.parse(rawInput);
    const existing = await prisma.feedbackSubmission.findUnique({
        where: { id: parsed.id },
        select: { id: true },
    });
    if (!existing) {
        throw new ApiError(404, 'FEEDBACK_NOT_FOUND', 'Feedback record not found.');
    }

    return prisma.feedbackSubmission.update({
        where: { id: parsed.id },
        data: {
            status: parsed.status,
            severity: parsed.severity,
            adminNotes: parsed.adminNotes,
        },
    });
}

function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
    const text = String(raw ?? '');
    // Neutralize formula injection in spreadsheet tools
    const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replace(/"/g, '""')}"`;
}

export async function exportAdminFeedbackCsv(): Promise<string> {
    const rows = await prisma.feedbackSubmission.findMany({
        orderBy: { createdAt: 'desc' },
        take: 1000,
    });
    const header = [
        'id',
        'createdAt',
        'rating',
        'category',
        'status',
        'severity',
        'career',
        'isGuest',
        'contactEmail',
        'appVersion',
        'message',
        'adminNotes',
    ].join(',');
    const lines = rows.map((r) =>
        [
            r.id,
            r.createdAt.toISOString(),
            r.rating,
            r.category,
            r.status,
            r.severity,
            r.career ?? '',
            r.isGuest,
            r.contactEmail ?? '',
            r.appVersion,
            r.message,
            r.adminNotes ?? '',
        ]
            .map(escapeCsvCell)
            .join(','),
    );
    return [header, ...lines].join('\n');
}
