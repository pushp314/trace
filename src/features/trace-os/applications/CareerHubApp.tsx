'use client';

import { useEffect, useState } from 'react';
import { Award, Briefcase, CheckCircle2, Lock, UserCheck } from 'lucide-react';
import { CAREERHUB_JOB_OFFERS, SALARY_SCHEDULE_NC } from '@/features/economy/economyCatalog';
import { checkOfferEligibility } from '@/features/economy/EmploymentEngine';
import { useGameStore } from '@/stores/gameStore';

export function CareerHubApp() {
    const economy = useGameStore((s) => s.economy);
    const level = useGameStore((s) => s.level);
    const unlockedSkills = useGameStore((s) => s.unlockedSkills);
    const applyForJobOffer = useGameStore((s) => s.applyForJobOffer);
    const requestLeaveDay = useGameStore((s) => s.requestLeaveDay);
    const resignJobContract = useGameStore((s) => s.resignJobContract);
    const completeObjective = useGameStore((s) => s.completeObjective);

    const [feedback, setFeedback] = useState<string | null>(null);

    useEffect(() => {
        completeObjective('eco004_open_careerhub');
    }, [completeObjective]);

    const contract = economy.playerContract;
    const employer = economy.employers[contract.employerId];

    return (
        <div
            data-testid="trace-os-careerhub"
            className="flex h-full flex-col gap-3 overflow-y-auto bg-[#0D1A22] p-4 font-sans text-cream"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-teal/30 pb-3">
                <div className="flex items-center gap-2.5">
                    <Briefcase className="h-5 w-5 text-amber" />
                    <div>
                        <h3 className="font-pixel text-xs text-amber">
                            CAREERHUB • NOVA CITY EMPLOYMENT REGISTRY
                        </h3>
                        <p className="text-xs text-sand">
                            Contracts, Attendance Record, Salary Tiers &amp; Employer Openings
                        </p>
                    </div>
                </div>
                <span className="border border-teal/50 bg-[#132530] px-2.5 py-1 font-mono text-xs text-teal">
                    Employee ID: {contract.employeeId}
                </span>
            </div>

            {feedback && (
                <div
                    data-testid="careerhub-feedback"
                    className="flex items-center gap-2 border border-amber/60 bg-amber/15 px-3 py-2 text-xs text-amber"
                >
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{feedback}</span>
                </div>
            )}

            {/* Active Contract Card */}
            <div className="border border-teal/40 bg-[#132530] p-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <div className="text-[11px] text-teal uppercase">Current Contract</div>
                        <div className="mt-0.5 text-sm font-bold text-cream">
                            {contract.jobTitle} • {employer.name}
                        </div>
                        <div className="text-xs text-sand">
                            {contract.department} • {contract.scheduleLabel}
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[11px]">
                            <span className="border border-amber/40 bg-[#0D1820] px-2 py-0.5 text-amber">
                                {contract.monthlySalary.toLocaleString()} NC / month
                            </span>
                            <span className="border border-cream/25 bg-[#0D1820] px-2 py-0.5 text-cream">
                                Performance: {contract.performanceScore}/100
                            </span>
                            <span className="border border-cream/25 bg-[#0D1820] px-2 py-0.5 text-sand">
                                Leave: {contract.leaveRemaining}d • Absences:{' '}
                                {contract.missedShifts}
                            </span>
                            <span className="border border-teal/40 bg-[#0D1820] px-2 py-0.5 text-teal">
                                Status: {contract.status.toUpperCase()}
                            </span>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setFeedback(requestLeaveDay().message)}
                            className="border border-teal px-2.5 py-1 text-xs font-semibold text-teal hover:bg-teal hover:text-midnight"
                        >
                            Request Leave Day
                        </button>
                        <button
                            type="button"
                            onClick={() => setFeedback(resignJobContract().message)}
                            className="border border-amber/60 px-2.5 py-1 text-xs font-semibold text-amber hover:bg-amber hover:text-midnight"
                        >
                            Resign Role
                        </button>
                    </div>
                </div>
            </div>

            {/* Salary Ladder Overview */}
            <div className="border border-cream/20 bg-[#132530] p-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-amber uppercase">
                    <Award className="h-4 w-4" />
                    <span>Acme Labs Configurable Salary Schedule (Monthly NC)</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-3 md:grid-cols-6">
                    {[
                        ['Intern', SALARY_SCHEDULE_NC.intern],
                        ['Junior Eng.', SALARY_SCHEDULE_NC.junior_engineer],
                        ['Engineer', SALARY_SCHEDULE_NC.engineer],
                        ['Senior Eng.', SALARY_SCHEDULE_NC.senior_engineer],
                        ['Principal', SALARY_SCHEDULE_NC.principal_engineer],
                        ['Director', SALARY_SCHEDULE_NC.department_director],
                    ].map(([label, amt]) => (
                        <div
                            key={String(label)}
                            className="border border-cream/15 bg-[#0F1B23] p-2 text-center"
                        >
                            <div className="text-[10px] text-sand">{label}</div>
                            <div className="mt-0.5 font-mono text-xs font-bold text-amber">
                                {Number(amt).toLocaleString()} NC
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Available Job Offers */}
            <div className="space-y-2">
                <div className="text-xs font-bold text-teal uppercase">
                    Available Employer Openings ({CAREERHUB_JOB_OFFERS.length})
                </div>
                {CAREERHUB_JOB_OFFERS.map((offer) => {
                    const emp = economy.employers[offer.employerId];
                    const elig = checkOfferEligibility(offer, level, unlockedSkills);
                    const isCurrent =
                        contract.employerId === offer.employerId &&
                        contract.jobTitle === offer.jobTitle &&
                        contract.status !== 'resigned';

                    return (
                        <div
                            key={offer.offerId}
                            className="flex flex-wrap items-center justify-between gap-3 border border-cream/20 bg-[#132530] p-3"
                        >
                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-bold text-cream">
                                        {offer.jobTitle}
                                    </span>
                                    <span className="border border-cream/25 bg-[#0F1B23] px-1.5 py-0.5 text-[10px] text-teal">
                                        {emp.name}
                                    </span>
                                    <span className="font-mono text-xs font-bold text-amber">
                                        {offer.monthlySalary.toLocaleString()} NC/mo
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-sand">{offer.description}</p>
                                <div className="mt-1 text-[11px] text-cream/75">
                                    Schedule: {offer.scheduleLabel} • Min Lv.{offer.minLevel}
                                    {offer.requiredSkills.length > 0
                                        ? ` • Skills: ${offer.requiredSkills.join(', ')}`
                                        : ''}
                                </div>
                                {!elig.eligible && (
                                    <div className="mt-1 flex items-center gap-1 text-[11px] text-amber">
                                        <Lock className="h-3 w-3" />
                                        <span>{elig.reasons.join(' ')}</span>
                                    </div>
                                )}
                            </div>
                            <button
                                type="button"
                                disabled={isCurrent || !elig.eligible}
                                data-testid={`careerhub-apply-${offer.offerId}`}
                                onClick={() => setFeedback(applyForJobOffer(offer.offerId).message)}
                                className={`flex items-center gap-1 border px-3 py-1.5 text-xs font-bold transition ${
                                    isCurrent
                                        ? 'border-grass/60 bg-grass/15 text-grass'
                                        : elig.eligible
                                          ? 'border-teal bg-teal text-midnight hover:bg-amber'
                                          : 'cursor-not-allowed border-cream/20 bg-[#0D1820] text-sand/50'
                                }`}
                            >
                                <UserCheck className="h-3.5 w-3.5" />
                                <span>{isCurrent ? 'Active Role' : 'Accept Offer'}</span>
                            </button>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
