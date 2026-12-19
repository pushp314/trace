import { CAREERS } from '@/content/careers';
import {
    CAREERHUB_JOB_OFFERS,
    PAYROLL_CYCLE_DAYS,
    resolveSalaryForRankTitle,
} from '@/features/economy/economyCatalog';
import type {
    CareerHubJobOffer,
    EconomySimulationState,
    EmploymentContractRecord,
} from '@/features/economy/types';
import type { CareerId } from '@/types/game';

export function buildDefaultPlayerContract(
    career: CareerId,
    rankTitle: string,
    employeeId: string,
): EmploymentContractRecord {
    const careerDef = CAREERS[career];
    return {
        contractId: `contract_${employeeId.toLowerCase()}_acme`,
        employeeId,
        employerId: 'emp_acme',
        jobTitle: rankTitle,
        department: careerDef.department,
        monthlySalary: resolveSalaryForRankTitle(rankTitle),
        scheduleLabel: 'Mon-Fri 09:00 AM - 05:00 PM',
        startDay: 1,
        status: 'active',
        performanceScore: 82,
        leaveRemaining: 5,
        missedShifts: 0,
        lastPaidDay: 0,
        // Day 2 marks first onboarding payday cycle so new hires experience real payroll cleanly
        nextPaydayDay: 2,
    };
}

export function syncContractWithCareerRank(
    state: EconomySimulationState,
    career: CareerId,
    rankTitle: string,
): EconomySimulationState {
    if (
        state.playerContract.employerId !== 'emp_acme' ||
        state.playerContract.status === 'resigned'
    ) {
        return state;
    }
    const targetSalary = resolveSalaryForRankTitle(rankTitle);
    const targetDept = CAREERS[career].department;
    if (
        state.playerContract.jobTitle === rankTitle &&
        state.playerContract.monthlySalary === targetSalary &&
        state.playerContract.department === targetDept
    ) {
        return state;
    }

    return {
        ...state,
        playerContract: {
            ...state.playerContract,
            jobTitle: rankTitle,
            department: targetDept,
            monthlySalary: Math.max(state.playerContract.monthlySalary, targetSalary),
        },
    };
}

export function checkOfferEligibility(
    offer: CareerHubJobOffer,
    playerLevel: number,
    unlockedSkills: string[],
): { eligible: boolean; reasons: string[] } {
    const reasons: string[] = [];
    if (playerLevel < offer.minLevel) {
        reasons.push(`Requires Level ${offer.minLevel} (currently Lv. ${playerLevel}).`);
    }
    const missingSkills = offer.requiredSkills.filter((sk) => !unlockedSkills.includes(sk));
    if (missingSkills.length > 0) {
        reasons.push(`Missing required skills: ${missingSkills.join(', ')}.`);
    }
    return { eligible: reasons.length === 0, reasons };
}

export function applyAndAcceptCareerHubOffer(
    state: EconomySimulationState,
    offerId: string,
    playerLevel: number,
    unlockedSkills: string[],
    currentDay: number,
): { applied: boolean; reason: string; state: EconomySimulationState } {
    const offer = CAREERHUB_JOB_OFFERS.find((o) => o.offerId === offerId);
    if (!offer) {
        return { applied: false, reason: 'Job offer not found in CareerHub.', state };
    }

    const check = checkOfferEligibility(offer, playerLevel, unlockedSkills);
    if (!check.eligible) {
        return { applied: false, reason: check.reasons.join(' '), state };
    }

    const nextApplied = state.appliedOfferIds.includes(offer.offerId)
        ? state.appliedOfferIds
        : [...state.appliedOfferIds, offer.offerId];

    const updatedContract: EmploymentContractRecord = {
        ...state.playerContract,
        employerId: offer.employerId,
        jobTitle: offer.jobTitle,
        department: offer.department,
        monthlySalary: offer.monthlySalary,
        scheduleLabel: offer.scheduleLabel,
        status: 'active',
        missedShifts: 0,
        nextPaydayDay: Math.max(currentDay + 1, state.playerContract.nextPaydayDay),
    };

    return {
        applied: true,
        reason: `Accepted ${offer.jobTitle} at ${state.employers[offer.employerId].name} (${offer.monthlySalary.toLocaleString()} NC/mo).`,
        state: {
            ...state,
            appliedOfferIds: nextApplied,
            playerContract: updatedContract,
        },
    };
}

export function requestApprovedLeaveDay(state: EconomySimulationState): {
    applied: boolean;
    reason: string;
    state: EconomySimulationState;
} {
    const contract = state.playerContract;
    if (contract.status === 'resigned') {
        return { applied: false, reason: 'No active employment contract.', state };
    }
    if (contract.leaveRemaining <= 0) {
        return { applied: false, reason: 'No remaining paid leave days on this contract.', state };
    }

    return {
        applied: true,
        reason: 'Approved 1 leave day. Your shift attendance record will remain protected.',
        state: {
            ...state,
            playerContract: {
                ...contract,
                status: 'on_leave',
                leaveRemaining: contract.leaveRemaining - 1,
            },
        },
    };
}

export function resignCurrentEmployment(state: EconomySimulationState): {
    applied: boolean;
    reason: string;
    state: EconomySimulationState;
} {
    if (state.playerContract.status === 'resigned') {
        return { applied: false, reason: 'Already resigned from active contract.', state };
    }
    return {
        applied: true,
        reason: `Resigned cleanly from ${state.employers[state.playerContract.employerId].name}. Mandatory storylines remain playable, and you may accept a new CareerHub offer anytime.`,
        state: {
            ...state,
            playerContract: {
                ...state.playerContract,
                status: 'resigned',
            },
        },
    };
}

export function recordEmployeeShiftEvaluation(
    state: EconomySimulationState,
    day: number,
    attendedWorkplaceToday: boolean,
    isWeekdayWorkday: boolean,
): { state: EconomySimulationState; note?: string } {
    if (state.lastAttendanceDay >= day) {
        return { state };
    }
    const contract = state.playerContract;
    if (contract.status === 'resigned' || !isWeekdayWorkday) {
        return { state: { ...state, lastAttendanceDay: day } };
    }

    if (contract.status === 'on_leave') {
        return {
            state: {
                ...state,
                lastAttendanceDay: day,
                playerContract: {
                    ...contract,
                    status: 'active',
                },
            },
            note: 'Approved leave day completed without attendance penalty.',
        };
    }

    if (attendedWorkplaceToday) {
        const nextPerf = Math.min(100, contract.performanceScore + 2);
        return {
            state: {
                ...state,
                lastAttendanceDay: day,
                playerContract: {
                    ...contract,
                    status: 'active',
                    performanceScore: nextPerf,
                },
            },
        };
    }

    // Missed shift without leave during simulated workday -> mild warning or review, never soft-locking storylines
    const nextMissed = contract.missedShifts + 1;
    const nextPerf = Math.max(30, contract.performanceScore - 6);
    const nextStatus = nextMissed >= 3 ? 'disciplinary_review' : contract.status;

    return {
        state: {
            ...state,
            lastAttendanceDay: day,
            playerContract: {
                ...contract,
                missedShifts: nextMissed,
                performanceScore: nextPerf,
                status: nextStatus,
            },
        },
        note:
            nextStatus === 'disciplinary_review'
                ? 'HR Flagged Repeated Absences: report to your Acme Labs workstation or apply for leave.'
                : 'Unexcused absence noted on attendance log (-6 Performance).',
    };
}

export function advancePaydaySchedule(lastDay: number): number {
    return lastDay + PAYROLL_CYCLE_DAYS;
}
