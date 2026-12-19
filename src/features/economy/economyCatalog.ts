import type {
    CareerHubJobOffer,
    CitizenFinancialProfile,
    EconomicEventRecord,
    EmployerId,
    EmployerRecord,
    ScheduledExpenseRecord,
    ShopProductRecord,
} from '@/features/economy/types';
import type { CitizenId } from '@/features/living-world/types';

/**
 * Configurable monthly salary tiers (Nova Credits, integer units).
 * Keep centralized here for transparent balancing (see docs/ECONOMY_BALANCING.md).
 */
export const SALARY_SCHEDULE_NC = {
    intern: 22_000,
    junior_engineer: 35_000,
    engineer: 55_000,
    senior_engineer: 85_000,
    principal_engineer: 140_000,
    department_director: 200_000,
} as const;

export const PAYROLL_CYCLE_DAYS = 30;
export const EMERGENCY_RELIEF_AMOUNT_NC = 500;
export const PLAYER_CHECKING_ACCOUNT_ID = 'acct_player_checking';
export const PLAYER_SAVINGS_ACCOUNT_ID = 'acct_player_savings';
export const SYSTEM_TREASURY_ACCOUNT_ID = 'acct_city_treasury';

export function resolveSalaryForRankTitle(rankTitle: string): number {
    const lower = rankTitle.toLowerCase();
    if (lower.includes('director')) return SALARY_SCHEDULE_NC.department_director;
    if (lower.includes('principal')) return SALARY_SCHEDULE_NC.principal_engineer;
    if (lower.includes('senior')) return SALARY_SCHEDULE_NC.senior_engineer;
    if (lower.includes('junior')) return SALARY_SCHEDULE_NC.junior_engineer;
    if (lower.includes('intern')) return SALARY_SCHEDULE_NC.intern;
    if (
        lower.includes('engineer') ||
        lower.includes('analyst') ||
        lower.includes('investigator') ||
        lower.includes('developer')
    ) {
        return SALARY_SCHEDULE_NC.engineer;
    }
    return SALARY_SCHEDULE_NC.intern;
}

export const INITIAL_EMPLOYERS: Record<EmployerId, EmployerRecord> = {
    emp_acme: {
        employerId: 'emp_acme',
        name: 'Acme Labs',
        industry: 'Enterprise Software & Security Operations',
        fundingAccountId: 'acct_emp_acme',
        basePayrollBudget: 1_500_000,
    },
    emp_victor: {
        employerId: 'emp_victor',
        name: "Victor's Electronics",
        industry: 'Hardware Retail & Bench Diagnostics',
        fundingAccountId: 'acct_shop_victor',
        basePayrollBudget: 120_000,
    },
    emp_novamart: {
        employerId: 'emp_novamart',
        name: 'NovaMart',
        industry: 'Neighborhood Grocery & Everyday Essentials',
        fundingAccountId: 'acct_shop_novamart',
        basePayrollBudget: 160_000,
    },
};

export const CAREERHUB_JOB_OFFERS: CareerHubJobOffer[] = [
    {
        offerId: 'offer_acme_junior_py',
        employerId: 'emp_acme',
        jobTitle: 'Junior Python Developer',
        department: 'Software Engineering Department',
        monthlySalary: SALARY_SCHEDULE_NC.junior_engineer,
        scheduleLabel: 'Mon-Fri 09:00 AM - 05:00 PM',
        minLevel: 6,
        requiredSkills: ['py_data_types', 'py_control_flow'],
        description:
            'Promotion track inside Acme Labs Software Engineering building ETL validators and internal API tooling.',
        careerTrack: 'python_engineer',
    },
    {
        offerId: 'offer_acme_junior_sec',
        employerId: 'emp_acme',
        jobTitle: 'Junior Security Analyst',
        department: 'Security Department',
        monthlySalary: SALARY_SCHEDULE_NC.junior_engineer,
        scheduleLabel: 'Mon-Fri 09:00 AM - 05:00 PM',
        minLevel: 6,
        requiredSkills: ['sec_auth_logs', 'sec_access_control'],
        description:
            'Promotion track in Acme Labs SOC monitoring login telemetry, RBAC boundaries, and incident audits.',
        careerTrack: 'cybersecurity_engineer',
    },
    {
        offerId: 'offer_victor_tech',
        employerId: 'emp_victor',
        jobTitle: 'Part-Time Bench Technician',
        department: 'Hardware Workshop',
        monthlySalary: 14_000,
        scheduleLabel: 'Sat-Sun 10:00 AM - 04:00 PM',
        minLevel: 1,
        requiredSkills: [],
        description:
            'Assist Victor Hale testing refurbished monitors, USB logic probes, and customer workstation rigs.',
        careerTrack: 'any',
    },
    {
        offerId: 'offer_novamart_clerk',
        employerId: 'emp_novamart',
        jobTitle: 'Inventory & POS Associate',
        department: 'District 01 Storefront',
        monthlySalary: 12_000,
        scheduleLabel: 'Flexible Evening Shift',
        minLevel: 1,
        requiredSkills: [],
        description:
            'Reliable backup retail position handling evening grocery restocking and point-of-sale checkout.',
        careerTrack: 'any',
    },
];

export function createInitialScheduledExpenses(): Record<string, ScheduledExpenseRecord> {
    return {
        exp_rent: {
            expenseId: 'exp_rent',
            accountId: PLAYER_CHECKING_ACCOUNT_ID,
            category: 'rent',
            label: 'Apartment 4B Monthly Lease',
            amount: 4_500,
            cadenceDays: 30,
            nextDueDay: 5,
            lastPaidDay: 0,
            status: 'scheduled',
        },
        exp_utilities: {
            expenseId: 'exp_utilities',
            accountId: PLAYER_CHECKING_ACCOUNT_ID,
            category: 'utilities',
            label: 'Electricity & Water Utilities',
            amount: 850,
            cadenceDays: 14,
            nextDueDay: 4,
            lastPaidDay: 0,
            status: 'scheduled',
        },
        exp_internet: {
            expenseId: 'exp_internet',
            accountId: PLAYER_CHECKING_ACCOUNT_ID,
            category: 'internet',
            label: 'NovaMesh Fiber Internet',
            amount: 450,
            cadenceDays: 14,
            nextDueDay: 6,
            lastPaidDay: 0,
            status: 'scheduled',
        },
        exp_transport: {
            expenseId: 'exp_transport',
            accountId: PLAYER_CHECKING_ACCOUNT_ID,
            category: 'transport',
            label: 'District 01 Transit Pass',
            amount: 300,
            cadenceDays: 10,
            nextDueDay: 7,
            lastPaidDay: 0,
            status: 'scheduled',
        },
        exp_groceries: {
            expenseId: 'exp_groceries',
            accountId: PLAYER_CHECKING_ACCOUNT_ID,
            category: 'groceries',
            label: 'Weekly Food & Household Budget',
            amount: 600,
            cadenceDays: 7,
            nextDueDay: 3,
            lastPaidDay: 0,
            status: 'scheduled',
        },
    };
}

export function createInitialShopProducts(): Record<string, ShopProductRecord> {
    return {
        // NovaMart products
        prod_nm_bento: {
            productId: 'prod_nm_bento',
            shopId: 'shop_novamart',
            itemId: 'novamart_bento_meal',
            name: 'NovaMart Bento Meal',
            category: 'everyday_food',
            basePrice: 85,
            currentPrice: 85,
            minPrice: 65,
            maxPrice: 120,
            stock: 18,
            maxStock: 24,
            restockCost: 40,
            lastRestockedDay: 1,
            benefitType: 'inventory_tool',
            benefitSummary:
                'Prepared lunch box stored in Bag; cuts afternoon fatigue during long shifts.',
            decorative: false,
        },
        prod_nm_coldbrew: {
            productId: 'prod_nm_coldbrew',
            shopId: 'shop_novamart',
            itemId: 'sparkling_cold_brew',
            name: 'Sparkling Cold Brew',
            category: 'drinks',
            basePrice: 45,
            currentPrice: 45,
            minPrice: 35,
            maxPrice: 70,
            stock: 24,
            maxStock: 30,
            restockCost: 20,
            lastRestockedDay: 1,
            benefitType: 'inventory_tool',
            benefitSummary: 'Bottled coffee kept in Bag for quick workstation review sessions.',
            decorative: false,
        },
        prod_nm_groceries: {
            productId: 'prod_nm_groceries',
            shopId: 'shop_novamart',
            itemId: 'fresh_groceries_basket',
            name: 'Fresh Groceries Basket',
            category: 'everyday_food',
            basePrice: 260,
            currentPrice: 260,
            minPrice: 200,
            maxPrice: 340,
            stock: 12,
            maxStock: 16,
            restockCost: 140,
            lastRestockedDay: 1,
            benefitType: 'grocery_discount',
            benefitSummary:
                'Settles 200 NC off your upcoming Apartment Grocery Bill immediately on purchase.',
            decorative: false,
        },
        prod_nm_cleanpack: {
            productId: 'prod_nm_cleanpack',
            shopId: 'shop_novamart',
            itemId: 'household_essentials_pack',
            name: 'Household Essentials Pack',
            category: 'household_essentials',
            basePrice: 140,
            currentPrice: 140,
            minPrice: 110,
            maxPrice: 190,
            stock: 15,
            maxStock: 20,
            restockCost: 75,
            lastRestockedDay: 1,
            benefitType: 'decorative',
            benefitSummary:
                'Decorative & apartment upkeep supplies stored in inventory (no gameplay stat bonus).',
            decorative: true,
        },
        prod_nm_fieldpad: {
            productId: 'prod_nm_fieldpad',
            shopId: 'shop_novamart',
            itemId: 'archival_stationery_pad',
            name: 'Archival Grid Stationery Pad',
            category: 'stationery',
            basePrice: 60,
            currentPrice: 60,
            minPrice: 45,
            maxPrice: 85,
            stock: 20,
            maxStock: 25,
            restockCost: 28,
            lastRestockedDay: 1,
            benefitType: 'inventory_tool',
            benefitSummary: 'Field stationery item inspectable inside your Bag.',
            decorative: false,
        },

        // Victor's Electronics products
        prod_ve_keyboard: {
            productId: 'prod_ve_keyboard',
            shopId: 'shop_victor',
            itemId: 'external_mechanical_keyboard',
            name: 'External Mechanical Keyboard',
            category: 'accessories',
            basePrice: 650,
            currentPrice: 650,
            minPrice: 520,
            maxPrice: 840,
            stock: 8,
            maxStock: 10,
            restockCost: 390,
            lastRestockedDay: 1,
            benefitType: 'code_bonus_xp',
            benefitSummary:
                'Tactile workstation peripheral; grants +10 XP bonus on assignment completions.',
            decorative: false,
        },
        prod_ve_monitor: {
            productId: 'prod_ve_monitor',
            shopId: 'shop_victor',
            itemId: 'auxiliary_monitor_24',
            name: 'Dual-View Auxiliary Monitor',
            category: 'monitors',
            basePrice: 1_850,
            currentPrice: 1_850,
            minPrice: 1_550,
            maxPrice: 2_300,
            stock: 5,
            maxStock: 8,
            restockCost: 1_200,
            lastRestockedDay: 1,
            benefitType: 'workstation_upgrade',
            benefitSummary:
                'High-contrast secondary display satisfying ECO-002 workstation upgrade.',
            decorative: false,
        },
        prod_ve_ssd: {
            productId: 'prod_ve_ssd',
            shopId: 'shop_victor',
            itemId: 'portable_nvme_drive',
            name: 'NVMe Portable Storage Drive (2 TB)',
            category: 'storage',
            basePrice: 950,
            currentPrice: 950,
            minPrice: 780,
            maxPrice: 1_200,
            stock: 7,
            maxStock: 10,
            restockCost: 580,
            lastRestockedDay: 1,
            benefitType: 'inventory_tool',
            benefitSummary: 'Encrypted external drive stored in Bag for forensic log archiving.',
            decorative: false,
        },
        prod_ve_notebook: {
            productId: 'prod_ve_notebook',
            shopId: 'shop_victor',
            itemId: 'engineering_notebook_pro',
            name: 'Engineering Notebook Pro',
            category: 'accessories',
            basePrice: 180,
            currentPrice: 180,
            minPrice: 140,
            maxPrice: 240,
            stock: 12,
            maxStock: 15,
            restockCost: 90,
            lastRestockedDay: 1,
            benefitType: 'inventory_tool',
            benefitSummary: 'Reference drafting notebook with system diagram templates.',
            decorative: false,
        },
        prod_ve_laptop_upgrade: {
            productId: 'prod_ve_laptop_upgrade',
            shopId: 'shop_victor',
            itemId: 'laptop_ram_thermal_kit',
            name: 'Laptop RAM & Thermal Upgrade',
            category: 'computers_laptops',
            basePrice: 3_200,
            currentPrice: 3_200,
            minPrice: 2_700,
            maxPrice: 3_900,
            stock: 4,
            maxStock: 6,
            restockCost: 2_100,
            lastRestockedDay: 1,
            benefitType: 'code_bonus_xp',
            benefitSummary:
                '32 GB workstation memory & copper cooling module (+15 XP mission completion bonus).',
            decorative: false,
        },
        prod_ve_netkit: {
            productId: 'prod_ve_netkit',
            shopId: 'shop_victor',
            itemId: 'networking_study_kit',
            name: 'Networking Study Equipment Kit',
            category: 'networking',
            basePrice: 1_450,
            currentPrice: 1_450,
            minPrice: 1_200,
            maxPrice: 1_850,
            stock: 6,
            maxStock: 8,
            restockCost: 900,
            lastRestockedDay: 1,
            benefitType: 'security_study_bonus',
            benefitSummary:
                'Managed switch & packet-capture lab kit (+15 XP security investigation bonus).',
            decorative: false,
        },
    };
}

export function createInitialEconomicEvents(): EconomicEventRecord[] {
    return [
        {
            eventId: 'ecoev_welcome_sale',
            kind: 'seasonal_discount',
            title: 'District 01 Tech Cohort Week',
            summary:
                "Victor's Electronics is offering modest 5% cohort pricing on starter peripherals.",
            shopId: 'shop_victor',
            priceMultiplierBps: 9500,
            startDay: 1,
            endDay: 4,
            active: true,
        },
        {
            eventId: 'ecoev_receipt_audit',
            kind: 'audit_discrepancy',
            title: 'Maple Row Unmatched Hardware Invoice',
            summary:
                "An auxiliary monitor invoice (#INV-409) in Victor's ledger doesn't match shelf count (supports ECO-003).",
            shopId: 'shop_victor',
            priceMultiplierBps: 10000,
            startDay: 1,
            endDay: 999,
            active: true,
        },
    ];
}

export function createCitizenFinancialProfiles(): Record<CitizenId, CitizenFinancialProfile> {
    return {
        maya_chen: {
            citizenId: 'maya_chen',
            checkingAccountId: 'acct_citizen_maya_chen',
            incomeSource: 'Acme Labs Backend Engineering Payroll',
            savingsGoalLabel: 'Bootstrapped Developer-Tooling Startup Fund',
            savingsGoalAmount: 60_000,
            dailyIncome: 1_800,
            dailyLivingCost: 420,
            preferredCategories: ['accessories', 'computers_laptops', 'drinks'],
        },
        daniel_brooks: {
            citizenId: 'daniel_brooks',
            checkingAccountId: 'acct_citizen_daniel_brooks',
            incomeSource: 'Acme Labs Security Operations Salary',
            savingsGoalLabel: 'Family Education & Household Reserve',
            savingsGoalAmount: 45_000,
            dailyIncome: 1_750,
            dailyLivingCost: 680,
            preferredCategories: ['everyday_food', 'household_essentials', 'networking'],
        },
        victor_hale: {
            citizenId: 'victor_hale',
            checkingAccountId: 'acct_citizen_victor_hale',
            incomeSource: "Victor's Electronics & Repair Revenue",
            savingsGoalLabel: 'Second Workshop Bay Expansion',
            savingsGoalAmount: 95_000,
            dailyIncome: 1_200,
            dailyLivingCost: 450,
            preferredCategories: ['storage', 'monitors', 'accessories'],
        },
        sofia_bennett: {
            citizenId: 'sofia_bennett',
            checkingAccountId: 'acct_citizen_sofia_bennett',
            incomeSource: 'NovaMart Part-Time Shift + University Stipend',
            savingsGoalLabel: 'CS Senior Tuition & Internship Relocation',
            savingsGoalAmount: 18_000,
            dailyIncome: 520,
            dailyLivingCost: 260,
            preferredCategories: ['stationery', 'everyday_food', 'drinks'],
        },
        noah_mercer: {
            citizenId: 'noah_mercer',
            checkingAccountId: 'acct_citizen_noah_mercer',
            incomeSource: 'Freelance Investigative Journalism Commissions',
            savingsGoalLabel: 'Independent Archive Hosting & Press Reserve',
            savingsGoalAmount: 25_000,
            dailyIncome: 780,
            dailyLivingCost: 340,
            preferredCategories: ['drinks', 'stationery', 'storage'],
        },
    };
}
