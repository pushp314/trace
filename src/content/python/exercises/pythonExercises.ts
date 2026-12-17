import type { PythonExerciseTestCase } from '@/features/python-runtime/types/runtime';
import type { ItemId, MissionId, RewardBundle } from '@/types/game';

export interface SoftwareToolDatasetPreset {
    id: string;
    label: string;
    description: string;
    syntheticInput: unknown;
}

export interface SoftwareToolDefinition {
    toolId: string;
    itemId: ItemId;
    name: string;
    description: string;
    sourceMissionId: MissionId;
    version: string;
    capabilityId: string;
    entryFunctionName: string;
    entryFilePath: string;
    inputSchema: string;
    outputSchema: string;
    datasetPresets: SoftwareToolDatasetPreset[];
}

export interface PythonExerciseDefinition {
    exerciseId: string;
    missionId: MissionId;
    code: string;
    title: string;
    difficulty: 'Beginner' | 'Beginner–Intermediate' | 'Intermediate';
    assignedBy: string;
    workplaceProblem: string;
    entryFilePath: string;
    starterFiles: Record<string, string>;
    editableFilePaths: string[];
    readOnlyFixturePaths: string[];
    expectedFunctionName: string;
    functionSignature: string;
    acceptanceRules: string[];
    engineeringNote: string;
    learningObjectives: string[];
    relatedKbIds: string[];
    testCases: PythonExerciseTestCase[];
    softwareToolId: string;
    completionFeedback: string;
    storyRevealTitle: string;
    storyRevealSummary: string;
    submitObjectivesToComplete: string[];
    rewards: RewardBundle;
}

export const PY_001_STARTER_CODE = `def calculate_total(amounts):
    total = 0

    for amount in amounts:
        total += amount

    return total

print(calculate_total(["250", "180", "120"]))
`;

export const LEGACY_TRACE004_PY_001_CODE = `amounts = ["250", "180", "120"]
total = 0

for amount in amounts:
    total += amount

print(total)
`;

export const PY_002_STARTER_CODE = `def process_records(records):
    accepted = []
    rejected = []
    skipped_inactive = []
    total = 0

    for record in records:
        status = record.get("status", "")
        if status == "inactive":
            skipped_inactive.append(record)
            continue

        # Bug: silently assumes 'amount' always exists and fails on strings like "N/A" or "".
        amount = record["amount"]
        if amount:
            accepted.append(record)
            total += amount

    return {
        "accepted": accepted,
        "rejected": rejected,
        "skipped_inactive": skipped_inactive,
        "total": total,
    }


SAMPLE_RECORDS = [
    {"id": "REC-401", "customer": "Northwind Transit", "amount": "250", "status": "active"},
    {"id": "REC-402", "customer": "Civic Power Co.", "amount": "0", "status": "active"},
    {"id": "REC-403", "customer": "Harbor Clinic", "status": "active"},
    {"id": "REC-404", "customer": "Metro Rail", "amount": "", "status": "active"},
    {"id": "REC-405", "customer": "Old Archive Vendor", "amount": "400", "status": "inactive"},
    {"id": "REC-409", "customer": "MIRROR-SYNC // BLDG-B", "amount": "PENDING-AUTH", "status": "active"},
]

print(process_records(SAMPLE_RECORDS))
`;

export const PY_003_STARTER_CODE = `def compare_employee_records(primary_records, legacy_records):
    """Identify duplicate employee_id entries and conflicting attributes without assuming fraud."""
    # TODO: Combine primary_records and legacy_records carefully,
    # detect duplicate_ids, list conflicting_attributes, and flag manual_review IDs.
    return {
        "duplicate_ids": [],
        "conflicting_attributes": [],
        "manual_review": [],
    }


PRIMARY = [
    {"employee_id": "E-0412", "name": "Liam Hayes", "department": "Systems", "badge_id": "OLD-412", "status": "archived"},
    {"employee_id": "E-0510", "name": "Maya Chen", "department": "Engineering", "badge_id": "ACM-0510", "status": "active"},
]

LEGACY = [
    {"employee_id": "E-0412", "name": "Liam Hayes", "department": "Building-B Ops", "badge_id": "MIRR-412", "status": "reassigned"},
    {"employee_id": "E-0603", "name": "Noah Diaz", "department": "Facilities", "badge_id": "ACM-0603", "status": "active"},
]

print(compare_employee_records(PRIMARY, LEGACY))
`;

export const PY_002_FIXTURE_JSON = JSON.stringify(
    [
        { id: 'REC-401', customer: 'Northwind Transit', amount: '250', status: 'active' },
        { id: 'REC-402', customer: 'Civic Power Co.', amount: '0', status: 'active' },
        { id: 'REC-403', customer: 'Harbor Clinic', status: 'active' },
        { id: 'REC-404', customer: 'Metro Rail', amount: '', status: 'active' },
        { id: 'REC-405', customer: 'Old Archive Vendor', amount: '400', status: 'inactive' },
        { id: 'REC-406', customer: 'Nova Fiber LLC', amount: 175, status: 'active' },
        {
            id: 'REC-409',
            customer: 'MIRROR-SYNC // BLDG-B',
            amount: 'PENDING-AUTH',
            status: 'active',
            archive_ref: 'MIRR-SYNC-2029',
        },
    ],
    null,
    2,
);

export const PY_003_FIXTURE_JSON = JSON.stringify(
    {
        primary_records: [
            {
                employee_id: 'E-0412',
                name: 'Liam Hayes',
                department: 'Systems Engineering',
                badge_id: 'OLD-412',
                status: 'archived',
            },
            {
                employee_id: 'E-0510',
                name: 'Maya Chen',
                department: 'Engineering',
                badge_id: 'ACM-0510',
                status: 'active',
            },
        ],
        legacy_records: [
            {
                employee_id: 'E-0412',
                name: 'Liam Hayes',
                department: 'Building-B Operations',
                badge_id: 'MIRR-412',
                status: 'reassigned',
            },
            {
                employee_id: 'E-0603',
                name: 'Noah Diaz',
                department: 'Facilities',
                badge_id: 'ACM-0603',
                status: 'active',
            },
        ],
    },
    null,
    2,
);

export const SOFTWARE_TOOL_DEFINITIONS: Record<string, SoftwareToolDefinition> = {
    tool_transaction_calculator: {
        toolId: 'tool_transaction_calculator',
        itemId: 'tool_transaction_calculator',
        name: 'Transaction Calculator',
        description:
            'Reusable ledger summation utility authored during PY-001. Safely coerces valid numeric strings and integers before totaling.',
        sourceMissionId: 'py_001',
        version: '1.0.0',
        capabilityId: 'ability_transaction_calculator',
        entryFunctionName: 'calculate_total',
        entryFilePath: '/home/intern/engineering/report.py',
        inputSchema: 'list[str | int] — Whole numeric transaction amounts',
        outputSchema: 'int — Settled total sum',
        datasetPresets: [
            {
                id: 'tx_morning_batch',
                label: 'Morning Settlement Batch',
                description: 'Three settled invoice entries from transactions.csv.',
                syntheticInput: { __args__: [['250', '180', '120']] },
            },
            {
                id: 'tx_audit_zero',
                label: 'Zero-Balance Audit Check',
                description: 'Mixed zero entries and positive settlements.',
                syntheticInput: { __args__: [['0', '310', '90', '0']] },
            },
            {
                id: 'tx_q3_rollup',
                label: 'Department Expense Rollup',
                description: 'Five Nova City vendor transfers.',
                syntheticInput: { __args__: [['140', '85', '215', '60', '500']] },
            },
        ],
    },
    tool_data_validator: {
        toolId: 'tool_data_validator',
        itemId: 'tool_data_validator',
        name: 'Data Validator',
        description:
            'Structured record triage filter authored during PY-002. Separates active valid rows, malformed rejects, and inactive skips without dropping anomalies.',
        sourceMissionId: 'py_002',
        version: '1.0.0',
        capabilityId: 'ability_data_validator',
        entryFunctionName: 'process_records',
        entryFilePath: '/home/intern/engineering/record_validator.py',
        inputSchema: 'list[dict] — Records with id, customer, amount, status',
        outputSchema: '{ accepted: list, rejected: list, skipped_inactive: list, total: int }',
        datasetPresets: [
            {
                id: 'val_customer_sample',
                label: 'Export Batch #409 (With Anomalies)',
                description:
                    'Customer export including valid, zero, empty, missing, and MIRROR-SYNC rows.',
                syntheticInput: { __args__: [JSON.parse(PY_002_FIXTURE_JSON)] },
            },
            {
                id: 'val_clean_settlements',
                label: 'Afternoon Clean Settlements',
                description: 'Verified active rows plus one archived vendor.',
                syntheticInput: {
                    __args__: [
                        [
                            {
                                id: 'A-10',
                                customer: 'Solstice Cafe',
                                amount: '120',
                                status: 'active',
                            },
                            {
                                id: 'A-11',
                                customer: 'GridOps Ltd',
                                amount: '380',
                                status: 'active',
                            },
                            {
                                id: 'A-12',
                                customer: 'Decommissioned Lab',
                                amount: '90',
                                status: 'inactive',
                            },
                        ],
                    ],
                },
            },
        ],
    },
    tool_record_comparator: {
        toolId: 'tool_record_comparator',
        itemId: 'tool_record_comparator',
        name: 'Record Comparator',
        description:
            'Cross-directory reconciliation tool built in PY-003. Flags duplicate employee IDs and conflicting metadata for manual review.',
        sourceMissionId: 'py_003',
        version: '1.0.0',
        capabilityId: 'ability_record_comparator',
        entryFunctionName: 'compare_employee_records',
        entryFilePath: '/home/intern/engineering/employee_comparator.py',
        inputSchema: '(primary_records: list[dict], legacy_records: list[dict])',
        outputSchema:
            '{ duplicate_ids: list[str], conflicting_attributes: list[dict], manual_review: list[str] }',
        datasetPresets: [
            {
                id: 'cmp_directory_audit',
                label: '2029–2032 Directory Snapshot',
                description: 'Compares active HR snapshot against Building-B legacy roster.',
                syntheticInput: {
                    __args__: [
                        JSON.parse(PY_003_FIXTURE_JSON).primary_records,
                        JSON.parse(PY_003_FIXTURE_JSON).legacy_records,
                    ],
                },
            },
        ],
    },
};

export const PYTHON_EXERCISES: Record<string, PythonExerciseDefinition> = {
    ex_py_001: {
        exerciseId: 'ex_py_001',
        missionId: 'py_001',
        code: 'PY-001',
        title: 'The Broken Routine',
        difficulty: 'Beginner',
        assignedBy: 'Adrian Cole & Maya Chen',
        workplaceProblem:
            'Finance needs the daily settled total calculated by `calculate_total(amounts)`. Incoming amounts arrive from CSV as quoted text strings (`"250"`), causing a runtime `TypeError` when added directly to `total = 0`.',
        entryFilePath: '/home/intern/engineering/report.py',
        starterFiles: {
            '/home/intern/engineering/report.py': PY_001_STARTER_CODE,
        },
        editableFilePaths: ['/home/intern/engineering/report.py'],
        readOnlyFixturePaths: [
            '/home/intern/engineering/transactions.csv',
            '/home/intern/engineering/README.md',
        ],
        expectedFunctionName: 'calculate_total',
        functionSignature: 'def calculate_total(amounts: list[str | int]) -> int:',
        acceptanceRules: [
            'Define `calculate_total(amounts)` inside `/home/intern/engineering/report.py`.',
            'Return the integer sum of all whole-number amounts supplied (e.g., `["250", "180", "120"]` -> `550`).',
            'Handle empty lists (`[]` -> `0`), single-item lists, and zero-valued entries (`"0"` -> `0`).',
            'Do not suppress genuine invalid records outside this introductory integer-string scope.',
        ],
        engineeringNote:
            'In production financial software, amounts are validated against schemas and represented in integer minor units (cents) or fixed-point `Decimal`, never raw floats.',
        learningObjectives: [
            'Python variables & integers vs strings',
            'Lists & loops',
            'Explicit type conversion with `int()`',
            'Reading tracebacks & running deterministic tests',
        ],
        relatedKbIds: [
            'kb_py_data_types',
            'kb_py_strings_ints',
            'kb_py_type_conversion',
            'kb_py_tracebacks',
        ],
        testCases: [
            {
                id: 'py001_standard',
                title: 'Settled transaction strings',
                description: 'Calculates ["250", "180", "120"] -> 550',
                functionName: 'calculate_total',
                args: [['250', '180', '120']],
                expected: 550,
                comparisonStrategy: 'exact',
                failureHint: 'Convert each string amount using int(...) before adding to total.',
            },
            {
                id: 'py001_empty',
                title: 'Empty transaction batch',
                description: 'Returns 0 when amounts list is empty ([])',
                functionName: 'calculate_total',
                args: [[]],
                expected: 0,
                comparisonStrategy: 'exact',
                failureHint: 'Initialize total = 0 before the loop and return total.',
            },
            {
                id: 'py001_single',
                title: 'Single transaction entry',
                description: 'Returns exact numeric sum for one item (["420"])',
                functionName: 'calculate_total',
                args: [['420']],
                expected: 420,
                comparisonStrategy: 'exact',
            },
            {
                id: 'py001_zero',
                title: 'Zero-valued entries',
                description: 'Handles ["0", "125", "0", "75"] -> 200 without dropping values',
                functionName: 'calculate_total',
                args: [['0', '125', '0', '75']],
                expected: 200,
                comparisonStrategy: 'exact',
            },
            {
                id: 'py001_mixed_int_str',
                title: 'Consistent int() handling on ints and numeric strings',
                description: 'Handles [100, "250", "50"] -> 400',
                functionName: 'calculate_total',
                args: [[100, '250', '50']],
                expected: 400,
                comparisonStrategy: 'exact',
                failureHint: 'Remember int(100) cleanly returns 100 as well as int("100").',
            },
        ],
        softwareToolId: 'tool_transaction_calculator',
        completionFeedback:
            'Finance batch verified cleanly. Converting input strings explicitly at ingestion eliminated the TypeError and turned `calculate_total` into your reusable Transaction Calculator.',
        storyRevealTitle: 'Archived Observation Log: mirror_0172.json',
        storyRevealSummary:
            'While verifying old report paths, Maya surfaced a frozen archive file tied to your badge identifier (`ACM-0172`)—created on `2029-04-17`, three years before your start date.',
        submitObjectivesToComplete: [
            'py_001_repair_script',
            'py_001_validate_report',
            'py_001_submit_assignment',
        ],
        rewards: {
            xp: 150,
            credits: 250,
            skillPoints: 1,
            items: [{ itemId: 'tool_transaction_calculator', quantity: 1 }],
            evidenceIds: ['ev_mirror_0172'],
            reputation: {
                acmeReputation: 25,
                mentorTrust: 20,
                colleagueTrust: 15,
                npcRelationships: {
                    npc_adrian: 20,
                    npc_maya: 15,
                },
            },
            unlockQuestIds: ['py_002'],
            unlockAbilityIds: ['ability_transaction_calculator'],
            setFlags: ['completedPy001'],
        },
    },

    ex_py_002: {
        exerciseId: 'ex_py_002',
        missionId: 'py_002',
        code: 'PY-002',
        title: 'The Missing Records',
        difficulty: 'Beginner–Intermediate',
        assignedBy: 'Maya Chen',
        workplaceProblem:
            'Several customer records vanished from an exported report because the reporting script crashed on malformed strings or silently dropped zero-valued and incomplete rows.',
        entryFilePath: '/home/intern/engineering/record_validator.py',
        starterFiles: {
            '/home/intern/engineering/record_validator.py': PY_002_STARTER_CODE,
        },
        editableFilePaths: ['/home/intern/engineering/record_validator.py'],
        readOnlyFixturePaths: ['/home/intern/engineering/customer_records.json'],
        expectedFunctionName: 'process_records',
        functionSignature: 'def process_records(records: list[dict]) -> dict:',
        acceptanceRules: [
            'Rule 1 (Inactive): If `str(record.get("status", "")).strip().lower() == "inactive"`, append the record to `"skipped_inactive"` and do NOT add it to `"accepted"`, `"rejected"`, or `"total"`.',
            'Rule 2 (Valid Amount): Active records must contain `"amount"` whose value is a non-boolean `int` >= 0 OR a string representing a whole integer >= 0 (after `.strip()`). Note: `"0"` and `0` ARE valid and belong in `"accepted"`.',
            'Rule 3 (Rejected): Active records missing `"amount"`, having `None`, empty `""`, booleans, negative values, or non-integer text like `"PENDING-AUTH"` must be preserved in `"rejected"`.',
            'Rule 4 (Output): Return `{"accepted": [...], "rejected": [...], "skipped_inactive": [...], "total": int}`.',
        ],
        engineeringNote:
            'Never discard invalid records silently. Preserving malformed records separately lets engineers audit why an export broke.',
        learningObjectives: [
            'Dictionaries & safe `.get()` key access',
            'Input validation on missing/empty/malformed fields',
            'Exception handling with `try / except`',
            'Separating accepted, rejected, and skipped pipelines cleanly',
        ],
        relatedKbIds: [
            'kb_py_lists_dicts',
            'kb_py_exceptions',
            'kb_py_data_validation',
            'kb_py_csv_json',
        ],
        testCases: [
            {
                id: 'py002_empty',
                title: 'Empty dataset',
                description: 'Returns empty buckets and total 0',
                functionName: 'process_records',
                args: [[]],
                expected: {
                    accepted: [],
                    rejected: [],
                    skipped_inactive: [],
                    total: 0,
                },
                comparisonStrategy: 'json_equal',
            },
            {
                id: 'py002_zero_accepted',
                title: 'Preserves zero-valued active records',
                description:
                    'Zero amounts ("0" and 0) are accepted rather than dropped by truthiness checks',
                functionName: 'process_records',
                args: [
                    [
                        { id: 'Z-1', customer: 'Civic Power Co.', amount: '0', status: 'active' },
                        { id: 'Z-2', customer: 'Harbor Grid', amount: 0, status: 'active' },
                    ],
                ],
                expected: {
                    accepted: [
                        { id: 'Z-1', customer: 'Civic Power Co.', amount: '0', status: 'active' },
                        { id: 'Z-2', customer: 'Harbor Grid', amount: 0, status: 'active' },
                    ],
                    rejected: [],
                    skipped_inactive: [],
                    total: 0,
                },
                comparisonStrategy: 'json_equal',
                failureHint: 'Avoid `if amount:` truthiness checks! Zero (`0`) is falsy in Python.',
            },
            {
                id: 'py002_mixed_and_mirror',
                title: 'Mixed valid, missing, empty, invalid, inactive, and MIRROR-SYNC rows',
                description:
                    'Routes every record accurately without raising KeyError or ValueError',
                functionName: 'process_records',
                args: [JSON.parse(PY_002_FIXTURE_JSON)],
                expected: {
                    accepted: [
                        {
                            id: 'REC-401',
                            customer: 'Northwind Transit',
                            amount: '250',
                            status: 'active',
                        },
                        {
                            id: 'REC-402',
                            customer: 'Civic Power Co.',
                            amount: '0',
                            status: 'active',
                        },
                        {
                            id: 'REC-406',
                            customer: 'Nova Fiber LLC',
                            amount: 175,
                            status: 'active',
                        },
                    ],
                    rejected: [
                        { id: 'REC-403', customer: 'Harbor Clinic', status: 'active' },
                        { id: 'REC-404', customer: 'Metro Rail', amount: '', status: 'active' },
                        {
                            id: 'REC-409',
                            customer: 'MIRROR-SYNC // BLDG-B',
                            amount: 'PENDING-AUTH',
                            status: 'active',
                            archive_ref: 'MIRR-SYNC-2029',
                        },
                    ],
                    skipped_inactive: [
                        {
                            id: 'REC-405',
                            customer: 'Old Archive Vendor',
                            amount: '400',
                            status: 'inactive',
                        },
                    ],
                    total: 425,
                },
                comparisonStrategy: 'json_equal',
                failureHint:
                    'Check status == "inactive" first, then safely read record.get("amount"), guard against bool/None/empty, and catch ValueError/TypeError around int().',
            },
            {
                id: 'py002_rejects_booleans_and_negatives',
                title: 'Rejects boolean and negative amounts',
                description: 'Treats True/False and "-50" as rejected',
                functionName: 'process_records',
                args: [
                    [
                        { id: 'B-1', customer: 'Flagged', amount: true, status: 'active' },
                        { id: 'N-1', customer: 'Negative', amount: '-50', status: 'active' },
                    ],
                ],
                expected: {
                    accepted: [],
                    rejected: [
                        { id: 'B-1', customer: 'Flagged', amount: true, status: 'active' },
                        { id: 'N-1', customer: 'Negative', amount: '-50', status: 'active' },
                    ],
                    skipped_inactive: [],
                    total: 0,
                },
                comparisonStrategy: 'json_equal',
                failureHint:
                    'In Python, isinstance(True, int) is True—explicitly exclude bools (`not isinstance(raw, bool)`).',
            },
        ],
        softwareToolId: 'tool_data_validator',
        completionFeedback:
            'Data validation pipeline verified. Your utility now preserves anomalous rejected rows instead of burying them—unlocking Data Validator in Toolbox.',
        storyRevealTitle: 'Rejected Export Anomaly: REC-409 (MIRROR-SYNC)',
        storyRevealSummary:
            'Preserving the rejected records revealed `REC-409` (`MIRROR-SYNC // BLDG-B`, ref `MIRR-SYNC-2029`) hidden inside ordinary customer billing exports.',
        submitObjectivesToComplete: [
            'py_002_build_validator',
            'py_002_validate_tests',
            'py_002_submit_assignment',
        ],
        rewards: {
            xp: 250,
            credits: 350,
            skillPoints: 1,
            items: [{ itemId: 'tool_data_validator', quantity: 1 }],
            evidenceIds: ['ev_mirror_sync_row'],
            reputation: {
                acmeReputation: 30,
                mentorTrust: 25,
                colleagueTrust: 25,
                npcRelationships: {
                    npc_adrian: 20,
                    npc_maya: 30,
                },
            },
            unlockQuestIds: ['py_003'],
            unlockAbilityIds: ['ability_data_validator'],
            setFlags: ['completedPy002'],
        },
    },

    ex_py_003: {
        exerciseId: 'ex_py_003',
        missionId: 'py_003',
        code: 'PY-003',
        title: 'The Duplicate Employee',
        difficulty: 'Intermediate',
        assignedBy: 'Adrian Cole & Maya Chen',
        workplaceProblem:
            'Two employee snapshots list conflicting departments and badge IDs under the same employee identifier. Build a neutral reconciliation utility that reports duplicate IDs and attribute conflicts for human review—without assuming misconduct.',
        entryFilePath: '/home/intern/engineering/employee_comparator.py',
        starterFiles: {
            '/home/intern/engineering/employee_comparator.py': PY_003_STARTER_CODE,
        },
        editableFilePaths: ['/home/intern/engineering/employee_comparator.py'],
        readOnlyFixturePaths: ['/home/intern/engineering/employee_directory_snapshot.json'],
        expectedFunctionName: 'compare_employee_records',
        functionSignature:
            'def compare_employee_records(primary_records: list[dict], legacy_records: list[dict]) -> dict:',
        acceptanceRules: [
            'Combine `primary_records` and `legacy_records` and group records by `"employee_id"`.',
            '`"duplicate_ids"`: sorted list of `employee_id` strings appearing more than once across the combined records.',
            '`"conflicting_attributes"`: for each duplicate ID and each checked field in `("name", "department", "badge_id", "status")`, if >1 distinct values exist across its records, append `{"employee_id": emp_id, "field": field, "values": sorted_unique_values}` (ordered by `(employee_id, field)`).',
            '`"manual_review"`: sorted list of unique `employee_id` strings having duplicate occurrences or attribute conflicts. Never auto-assign guilt.',
        ],
        engineeringNote:
            'Record conflicts often stem from legacy migrations, badge re-issuance, or unmerged directory tables—never auto-accuse employees based solely on raw diffs.',
        learningObjectives: [
            'Sets for unique value detection',
            'Grouping records in dictionaries by key',
            'Structured conflict reporting without bias',
        ],
        relatedKbIds: ['kb_py_lists_dicts', 'kb_py_unit_testing', 'kb_py_data_validation'],
        testCases: [
            {
                id: 'py003_empty',
                title: 'No records supplied',
                description: 'Returns empty report structure',
                functionName: 'compare_employee_records',
                args: [[], []],
                expected: {
                    duplicate_ids: [],
                    conflicting_attributes: [],
                    manual_review: [],
                },
                comparisonStrategy: 'json_equal',
            },
            {
                id: 'py003_directory_conflict',
                title: 'Detects E-0412 duplicate & conflicting metadata',
                description: 'Identifies conflicts between Building-B legacy roster and HR archive',
                functionName: 'compare_employee_records',
                args: [
                    JSON.parse(PY_003_FIXTURE_JSON).primary_records,
                    JSON.parse(PY_003_FIXTURE_JSON).legacy_records,
                ],
                expected: {
                    duplicate_ids: ['E-0412'],
                    conflicting_attributes: [
                        {
                            employee_id: 'E-0412',
                            field: 'badge_id',
                            values: ['MIRR-412', 'OLD-412'],
                        },
                        {
                            employee_id: 'E-0412',
                            field: 'department',
                            values: ['Building-B Operations', 'Systems Engineering'],
                        },
                        {
                            employee_id: 'E-0412',
                            field: 'status',
                            values: ['archived', 'reassigned'],
                        },
                    ],
                    manual_review: ['E-0412'],
                },
                comparisonStrategy: 'json_equal',
                failureHint:
                    'Group all records by employee_id, inspect distinct values per field using a set, and sort keys/values deterministically.',
            },
        ],
        softwareToolId: 'tool_record_comparator',
        completionFeedback:
            'Directory comparison verified cleanly. Record Comparator is now available in your Toolbox without false-accusation bias.',
        storyRevealTitle: 'Former Cohort Match: E-0412 (Liam Hayes)',
        storyRevealSummary:
            'Record `E-0412` was quietly reassigned from Systems Engineering into Building-B Operations under a `MIRR-412` badge tag—identifying a former colleague of your missing brother.',
        submitObjectivesToComplete: [
            'py_003_build_comparator',
            'py_003_validate_tests',
            'py_003_submit_assignment',
        ],
        rewards: {
            xp: 300,
            credits: 400,
            skillPoints: 1,
            items: [{ itemId: 'tool_record_comparator', quantity: 1 }],
            evidenceIds: ['ev_brother_cohort_record'],
            reputation: {
                acmeReputation: 35,
                mentorTrust: 30,
                colleagueTrust: 30,
                npcRelationships: {
                    npc_adrian: 30,
                    npc_maya: 30,
                },
            },
            unlockAbilityIds: ['ability_record_comparator'],
            setFlags: ['completedPy003'],
        },
    },
};

export const PYTHON_EXERCISE_LIST: PythonExerciseDefinition[] = [
    PYTHON_EXERCISES.ex_py_001,
    PYTHON_EXERCISES.ex_py_002,
    PYTHON_EXERCISES.ex_py_003,
];

export const PYTHON_EXERCISE_BY_MISSION: Partial<Record<MissionId, PythonExerciseDefinition>> = {
    py_001: PYTHON_EXERCISES.ex_py_001,
    py_002: PYTHON_EXERCISES.ex_py_002,
    py_003: PYTHON_EXERCISES.ex_py_003,
};

export function getPythonExerciseByFilePath(
    filePath: string,
): PythonExerciseDefinition | undefined {
    return PYTHON_EXERCISE_LIST.find((ex) => ex.entryFilePath === filePath);
}
