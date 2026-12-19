import type { CitizenId } from '@/features/living-world/types';
import type { CareerId, ItemId } from '@/types/game';

export type AccountOwnerType = 'player' | 'citizen' | 'employer' | 'business' | 'system';
export type AccountType = 'current' | 'savings' | 'corporate' | 'treasury';

export interface EconomicAccountRecord {
    accountId: string;
    ownerType: AccountOwnerType;
    ownerId: string;
    accountType: AccountType;
    name: string;
    balance: number;
    status: 'active' | 'frozen';
}

export type LedgerCategory =
    | 'salary'
    | 'purchase'
    | 'service'
    | 'rent'
    | 'utilities'
    | 'transfer'
    | 'mission_reward'
    | 'business_revenue'
    | 'business_expense'
    | 'refund'
    | 'assistance';

export interface LedgerEntryRecord {
    accountId: string;
    direction: 'debit' | 'credit';
    amount: number;
}

export interface LedgerTransactionRecord {
    txId: string;
    idempotencyKey: string;
    category: LedgerCategory;
    sourceAccountId: string;
    destinationAccountId: string;
    amount: number;
    worldMinute: number;
    day: number;
    description: string;
    relatedEventId?: string;
    entries: LedgerEntryRecord[];
}

export type EmployerId = 'emp_acme' | 'emp_victor' | 'emp_novamart';

export interface EmployerRecord {
    employerId: EmployerId;
    name: string;
    industry: string;
    fundingAccountId: string;
    basePayrollBudget: number;
}

export interface EmploymentContractRecord {
    contractId: string;
    employeeId: string;
    employerId: EmployerId;
    jobTitle: string;
    department: string;
    monthlySalary: number;
    scheduleLabel: string;
    startDay: number;
    status: 'active' | 'on_leave' | 'resigned' | 'disciplinary_review';
    performanceScore: number;
    leaveRemaining: number;
    missedShifts: number;
    lastPaidDay: number;
    nextPaydayDay: number;
}

export interface CareerHubJobOffer {
    offerId: string;
    employerId: EmployerId;
    jobTitle: string;
    department: string;
    monthlySalary: number;
    scheduleLabel: string;
    minLevel: number;
    requiredSkills: string[];
    description: string;
    careerTrack: CareerId | 'any';
}

export interface PayrollRecordEntry {
    payrollId: string;
    contractId: string;
    day: number;
    worldMinute: number;
    grossAmount: number;
    status: 'paid' | 'skipped';
    ledgerTxId: string;
}

export interface ScheduledExpenseRecord {
    expenseId: string;
    accountId: string;
    category: 'rent' | 'utilities' | 'internet' | 'transport' | 'groceries' | 'education';
    label: string;
    amount: number;
    cadenceDays: number;
    nextDueDay: number;
    lastPaidDay: number;
    status: 'scheduled' | 'overdue' | 'paid';
}

export type ShopId = 'shop_victor' | 'shop_novamart';

export interface BusinessRecord {
    businessId: ShopId;
    name: string;
    ownerCitizenId?: CitizenId;
    cashAccountId: string;
    dailyRent: number;
    dailyWages: number;
    dailyUtilities: number;
    revenueTotal: number;
    expensesTotal: number;
    lastOperatingDay: number;
}

export type ProductCategory =
    | 'everyday_food'
    | 'drinks'
    | 'household_essentials'
    | 'stationery'
    | 'accessories'
    | 'monitors'
    | 'storage'
    | 'computers_laptops'
    | 'networking';

export type ProductBenefitType =
    | 'workstation_upgrade'
    | 'code_bonus_xp'
    | 'security_study_bonus'
    | 'grocery_discount'
    | 'inventory_tool'
    | 'decorative';

export interface ShopProductRecord {
    productId: string;
    shopId: ShopId;
    itemId: ItemId;
    name: string;
    category: ProductCategory;
    basePrice: number;
    currentPrice: number;
    minPrice: number;
    maxPrice: number;
    stock: number;
    maxStock: number;
    restockCost: number;
    lastRestockedDay: number;
    benefitType: ProductBenefitType;
    benefitSummary: string;
    decorative: boolean;
}

export interface PurchaseRecordEntry {
    purchaseId: string;
    buyerAccountId: string;
    shopId: ShopId;
    productId: string;
    quantity: number;
    unitPrice: number;
    totalAmount: number;
    worldMinute: number;
    day: number;
    ledgerTxId: string;
}

export interface EconomicEventRecord {
    eventId: string;
    kind: 'supply_dip' | 'seasonal_discount' | 'tech_demand' | 'audit_discrepancy' | 'relief_grant';
    title: string;
    summary: string;
    shopId?: ShopId;
    priceMultiplierBps: number;
    startDay: number;
    endDay: number;
    active: boolean;
}

export interface CitizenFinancialProfile {
    citizenId: CitizenId;
    checkingAccountId: string;
    incomeSource: string;
    savingsGoalLabel: string;
    savingsGoalAmount: number;
    dailyIncome: number;
    dailyLivingCost: number;
    preferredCategories: ProductCategory[];
}

export interface EconomySimulationState {
    currencyCode: 'NC';
    migratedLegacyCredits: boolean;
    accounts: Record<string, EconomicAccountRecord>;
    transactions: LedgerTransactionRecord[];
    employers: Record<EmployerId, EmployerRecord>;
    playerContract: EmploymentContractRecord;
    appliedOfferIds: string[];
    payrollRecords: PayrollRecordEntry[];
    scheduledExpenses: Record<string, ScheduledExpenseRecord>;
    businesses: Record<ShopId, BusinessRecord>;
    products: Record<string, ShopProductRecord>;
    purchases: PurchaseRecordEntry[];
    economicEvents: EconomicEventRecord[];
    citizenProfiles: Record<CitizenId, CitizenFinancialProfile>;
    lastAttendanceDay: number;
    lastReliefGrantDay: number;
    lastBankruptcyWarningDay: number;
    eco003DiscrepancyResolved: boolean;
}
