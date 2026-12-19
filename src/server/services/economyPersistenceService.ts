import { z } from 'zod';
import type { EconomySimulationState } from '@/features/economy/types';
import { prisma } from '@/server/db/prisma';
import { ApiError } from '@/server/security/errors';

export const dbTransferSchema = z.object({
    characterId: z.string().trim().min(1).max(64),
    fromAccountId: z.string().trim().min(1).max(64),
    toAccountId: z.string().trim().min(1).max(64),
    amount: z.number().int().min(1).max(1_000_000),
    day: z.number().int().min(1).max(10_000),
    worldMinute: z.number().int().min(0).max(10_000_000),
    memo: z.string().trim().max(120).optional(),
    idempotencyKey: z.string().trim().min(1).max(120),
});

export const dbPurchaseSchema = z.object({
    characterId: z.string().trim().min(1).max(64),
    productId: z.string().trim().min(1).max(64),
    quantity: z.number().int().min(1).max(20).default(1),
    day: z.number().int().min(1).max(10_000),
    worldMinute: z.number().int().min(0).max(10_000_000),
    idempotencyKey: z.string().trim().min(1).max(120),
});

async function assertOwnedCharacter(userId: string, characterId: string): Promise<void> {
    const owned = await prisma.character.findFirst({
        where: { id: characterId, ownerId: userId },
        select: { id: true },
    });
    if (!owned) {
        throw new ApiError(404, 'CHARACTER_NOT_FOUND', 'Character does not exist.');
    }
}

export async function loadEconomyStateFromDb(userId: string, characterId: string) {
    await assertOwnedCharacter(userId, characterId);
    const [
        accounts,
        transactions,
        employers,
        contracts,
        payrollRecords,
        scheduledExpenses,
        businesses,
        products,
        shopInventories,
        purchases,
        economicEvents,
    ] = await Promise.all([
        prisma.economicAccount.findMany({ where: { characterId }, orderBy: { accountId: 'asc' } }),
        prisma.ledgerTransaction.findMany({
            where: { characterId },
            include: { entries: true },
            orderBy: [{ day: 'desc' }, { worldMinute: 'desc' }],
            take: 120,
        }),
        prisma.employer.findMany({ where: { characterId } }),
        prisma.employmentContract.findMany({ where: { characterId } }),
        prisma.payrollRecord.findMany({
            where: { characterId },
            orderBy: { day: 'desc' },
            take: 30,
        }),
        prisma.scheduledExpense.findMany({ where: { characterId } }),
        prisma.business.findMany({ where: { characterId } }),
        prisma.product.findMany({ where: { characterId } }),
        prisma.shopInventory.findMany({ where: { characterId } }),
        prisma.purchaseRecord.findMany({
            where: { characterId },
            orderBy: { day: 'desc' },
            take: 60,
        }),
        prisma.economicEvent.findMany({ where: { characterId } }),
    ]);

    return {
        accounts,
        transactions,
        employers,
        contracts,
        payrollRecords,
        scheduledExpenses,
        businesses,
        products,
        shopInventories,
        purchases,
        economicEvents,
    };
}

export async function syncEconomyStateToDb(
    userId: string,
    characterId: string,
    economy: EconomySimulationState,
): Promise<void> {
    await assertOwnedCharacter(userId, characterId);

    await prisma.$transaction(async (tx) => {
        for (const acct of Object.values(economy.accounts)) {
            await tx.economicAccount.upsert({
                where: { characterId_accountId: { characterId, accountId: acct.accountId } },
                create: {
                    characterId,
                    accountId: acct.accountId,
                    ownerType: acct.ownerType,
                    ownerId: acct.ownerId,
                    accountType: acct.accountType,
                    name: acct.name,
                    balance: Math.max(0, Math.round(acct.balance)),
                    status: acct.status,
                },
                update: {
                    balance: Math.max(0, Math.round(acct.balance)),
                    status: acct.status,
                },
            });
        }

        for (const emp of Object.values(economy.employers)) {
            await tx.employer.upsert({
                where: { characterId_employerId: { characterId, employerId: emp.employerId } },
                create: {
                    characterId,
                    employerId: emp.employerId,
                    name: emp.name,
                    industry: emp.industry,
                    fundingAccountId: emp.fundingAccountId,
                    basePayrollBudget: emp.basePayrollBudget,
                },
                update: { basePayrollBudget: emp.basePayrollBudget },
            });
        }

        const c = economy.playerContract;
        await tx.employmentContract.upsert({
            where: { characterId_contractId: { characterId, contractId: c.contractId } },
            create: {
                characterId,
                contractId: c.contractId,
                employeeId: c.employeeId,
                employerId: c.employerId,
                jobTitle: c.jobTitle,
                department: c.department,
                monthlySalary: c.monthlySalary,
                scheduleLabel: c.scheduleLabel,
                startDay: c.startDay,
                status: c.status,
                performanceScore: c.performanceScore,
                leaveRemaining: c.leaveRemaining,
                missedShifts: c.missedShifts,
                lastPaidDay: c.lastPaidDay,
                nextPaydayDay: c.nextPaydayDay,
            },
            update: {
                employerId: c.employerId,
                jobTitle: c.jobTitle,
                department: c.department,
                monthlySalary: c.monthlySalary,
                scheduleLabel: c.scheduleLabel,
                status: c.status,
                performanceScore: c.performanceScore,
                leaveRemaining: c.leaveRemaining,
                missedShifts: c.missedShifts,
                lastPaidDay: c.lastPaidDay,
                nextPaydayDay: c.nextPaydayDay,
            },
        });

        for (const pr of economy.payrollRecords.slice(0, 20)) {
            await tx.payrollRecord.upsert({
                where: { characterId_payrollId: { characterId, payrollId: pr.payrollId } },
                create: {
                    characterId,
                    payrollId: pr.payrollId,
                    contractId: pr.contractId,
                    day: pr.day,
                    worldMinute: pr.worldMinute,
                    grossAmount: pr.grossAmount,
                    status: pr.status,
                    ledgerTxId: pr.ledgerTxId,
                },
                update: {},
            });
        }

        for (const exp of Object.values(economy.scheduledExpenses)) {
            await tx.scheduledExpense.upsert({
                where: { characterId_expenseId: { characterId, expenseId: exp.expenseId } },
                create: {
                    characterId,
                    expenseId: exp.expenseId,
                    accountId: exp.accountId,
                    category: exp.category,
                    label: exp.label,
                    amount: exp.amount,
                    cadenceDays: exp.cadenceDays,
                    nextDueDay: exp.nextDueDay,
                    lastPaidDay: exp.lastPaidDay,
                    status: exp.status,
                },
                update: {
                    amount: exp.amount,
                    nextDueDay: exp.nextDueDay,
                    lastPaidDay: exp.lastPaidDay,
                    status: exp.status,
                },
            });
        }

        for (const biz of Object.values(economy.businesses)) {
            await tx.business.upsert({
                where: { characterId_businessId: { characterId, businessId: biz.businessId } },
                create: {
                    characterId,
                    businessId: biz.businessId,
                    name: biz.name,
                    ownerCitizenId: biz.ownerCitizenId ?? null,
                    cashAccountId: biz.cashAccountId,
                    dailyRent: biz.dailyRent,
                    dailyWages: biz.dailyWages,
                    dailyUtilities: biz.dailyUtilities,
                    revenueTotal: biz.revenueTotal,
                    expensesTotal: biz.expensesTotal,
                },
                update: {
                    revenueTotal: biz.revenueTotal,
                    expensesTotal: biz.expensesTotal,
                },
            });
        }

        for (const prod of Object.values(economy.products)) {
            await tx.product.upsert({
                where: { characterId_productId: { characterId, productId: prod.productId } },
                create: {
                    characterId,
                    productId: prod.productId,
                    shopId: prod.shopId,
                    name: prod.name,
                    category: prod.category,
                    basePrice: prod.basePrice,
                    currentPrice: prod.currentPrice,
                    minPrice: prod.minPrice,
                    maxPrice: prod.maxPrice,
                    benefitType: prod.benefitType,
                    benefitSummary: prod.benefitSummary,
                    decorative: prod.decorative,
                },
                update: {
                    currentPrice: prod.currentPrice,
                },
            });

            await tx.shopInventory.upsert({
                where: {
                    characterId_shopId_productId: {
                        characterId,
                        shopId: prod.shopId,
                        productId: prod.productId,
                    },
                },
                create: {
                    characterId,
                    shopId: prod.shopId,
                    productId: prod.productId,
                    stock: prod.stock,
                    maxStock: prod.maxStock,
                    restockCost: prod.restockCost,
                    lastRestockedDay: prod.lastRestockedDay,
                },
                update: {
                    stock: prod.stock,
                    lastRestockedDay: prod.lastRestockedDay,
                },
            });
        }

        for (const ev of economy.economicEvents) {
            await tx.economicEvent.upsert({
                where: { characterId_eventId: { characterId, eventId: ev.eventId } },
                create: {
                    characterId,
                    eventId: ev.eventId,
                    kind: ev.kind,
                    title: ev.title,
                    summary: ev.summary,
                    priceMultiplierBps: ev.priceMultiplierBps,
                    startDay: ev.startDay,
                    endDay: ev.endDay,
                    active: ev.active,
                },
                update: { active: ev.active },
            });
        }

        for (const ltx of economy.transactions.slice(0, 60)) {
            const exists = await tx.ledgerTransaction.findFirst({
                where: {
                    characterId,
                    OR: [{ idempotencyKey: ltx.idempotencyKey }, { txId: ltx.txId }],
                },
                select: { id: true },
            });
            if (exists) continue;
            await tx.ledgerTransaction.create({
                data: {
                    characterId,
                    txId: ltx.txId,
                    idempotencyKey: ltx.idempotencyKey,
                    category: ltx.category,
                    sourceAccountId: ltx.sourceAccountId,
                    destinationAccountId: ltx.destinationAccountId,
                    amount: ltx.amount,
                    worldMinute: ltx.worldMinute,
                    day: ltx.day,
                    description: ltx.description,
                    relatedEventId: ltx.relatedEventId ?? null,
                    entries: {
                        create: ltx.entries.map((e) => ({
                            accountId: e.accountId,
                            direction: e.direction,
                            amount: e.amount,
                        })),
                    },
                },
            });
        }

        for (const pur of economy.purchases.slice(0, 40)) {
            const exists = await tx.purchaseRecord.findUnique({
                where: { characterId_purchaseId: { characterId, purchaseId: pur.purchaseId } },
                select: { id: true },
            });
            if (exists) continue;
            await tx.purchaseRecord.create({
                data: {
                    characterId,
                    purchaseId: pur.purchaseId,
                    buyerAccountId: pur.buyerAccountId,
                    shopId: pur.shopId,
                    productId: pur.productId,
                    quantity: pur.quantity,
                    unitPrice: pur.unitPrice,
                    totalAmount: pur.totalAmount,
                    worldMinute: pur.worldMinute,
                    day: pur.day,
                    ledgerTxId: pur.ledgerTxId,
                },
            });
        }
    });
}

export async function executeAuthoritativeBankTransferInDb(userId: string, rawInput: unknown) {
    const input = dbTransferSchema.parse(rawInput);
    if (input.fromAccountId === input.toAccountId) {
        throw new ApiError(400, 'INVALID_TRANSFER', 'Source and destination accounts must differ.');
    }
    await assertOwnedCharacter(userId, input.characterId);

    return prisma.$transaction(async (tx) => {
        const dup = await tx.ledgerTransaction.findUnique({
            where: {
                characterId_idempotencyKey: {
                    characterId: input.characterId,
                    idempotencyKey: input.idempotencyKey,
                },
            },
            include: { entries: true },
        });
        if (dup) {
            return { duplicate: true, transaction: dup };
        }

        const [fromAcct, toAcct] = await Promise.all([
            tx.economicAccount.findUnique({
                where: {
                    characterId_accountId: {
                        characterId: input.characterId,
                        accountId: input.fromAccountId,
                    },
                },
            }),
            tx.economicAccount.findUnique({
                where: {
                    characterId_accountId: {
                        characterId: input.characterId,
                        accountId: input.toAccountId,
                    },
                },
            }),
        ]);

        if (!fromAcct || !toAcct) {
            throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'One or both accounts were not found.');
        }
        if (fromAcct.ownerType !== 'player' || toAcct.ownerType !== 'player') {
            throw new ApiError(
                403,
                'FORBIDDEN_ACCOUNT',
                'Self-transfers require player-owned accounts.',
            );
        }
        if (fromAcct.balance < input.amount) {
            throw new ApiError(
                409,
                'INSUFFICIENT_FUNDS',
                'Insufficient NC funds in source account.',
            );
        }

        const updatedFrom = await tx.economicAccount.update({
            where: { id: fromAcct.id },
            data: { balance: { decrement: input.amount } },
        });
        const updatedTo = await tx.economicAccount.update({
            where: { id: toAcct.id },
            data: { balance: { increment: input.amount } },
        });

        const txId = `ltx_db_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const createdTx = await tx.ledgerTransaction.create({
            data: {
                characterId: input.characterId,
                txId,
                idempotencyKey: input.idempotencyKey,
                category: 'transfer',
                sourceAccountId: input.fromAccountId,
                destinationAccountId: input.toAccountId,
                amount: input.amount,
                worldMinute: input.worldMinute,
                day: input.day,
                description: input.memo || `NovaBank transfer: ${fromAcct.name} -> ${toAcct.name}`,
                entries: {
                    create: [
                        {
                            accountId: input.fromAccountId,
                            direction: 'debit',
                            amount: input.amount,
                        },
                        { accountId: input.toAccountId, direction: 'credit', amount: input.amount },
                    ],
                },
            },
            include: { entries: true },
        });

        return {
            duplicate: false,
            transaction: createdTx,
            fromBalance: updatedFrom.balance,
            toBalance: updatedTo.balance,
        };
    });
}
