import type { MissionId } from '@/types/game';

export interface MentorHintStep {
    level: 1 | 2 | 3 | 4 | 5;
    stageKey: 'concept' | 'root_cause' | 'suggestion' | 'example' | 'reference_solution';
    title: string;
    speaker: string;
    explanation: string;
    codeSnippet?: string;
}

export const MENTOR_HINTS_BY_MISSION: Partial<Record<MissionId, MentorHintStep[]>> = {
    py_001: [
        {
            level: 1,
            stageKey: 'concept',
            title: '1. Concept — Types at Ingestion',
            speaker: 'Adrian Cole',
            explanation:
                'CSV files and JSON payloads often represent numeric values as text strings (`"250"` instead of `250`). In Python, `int + int` adds numbers, whereas `int + str` immediately raises `TypeError` rather than guessing.',
            codeSnippet: `# Unrelated example:\nscore = 10\nbonus_text = "5"\nprint(score + int(bonus_text))  # 15`,
        },
        {
            level: 2,
            stageKey: 'root_cause',
            title: '2. Root Cause — Why report.py Crashed',
            speaker: 'Adrian Cole',
            explanation:
                'Look at the traceback from running the starter code: `total` starts as integer `0`, while `amount` in `amounts = ["250", "180", "120"]` is a `str`. The expression `total += amount` attempts `0 + "250"`.',
        },
        {
            level: 3,
            stageKey: 'suggestion',
            title: '3. Implementation Guidance',
            speaker: 'Adrian Cole',
            explanation:
                'Convert each `amount` to an integer using `int(amount)` inside the `for` loop before adding it to `total`. Remember to keep `return total` at the end of `calculate_total` so empty lists still return `0`.',
        },
        {
            level: 4,
            stageKey: 'example',
            title: '4. Partial Pattern',
            speaker: 'Maya Chen',
            explanation:
                'Inside the loop, coerce the element cleanly and accumulate it into `total`:',
            codeSnippet: `for item in items:\n    numeric_value = int(item)\n    total += numeric_value`,
        },
        {
            level: 5,
            stageKey: 'reference_solution',
            title: '5. Reference Solution & Walkthrough',
            speaker: 'Adrian Cole',
            explanation:
                'Calling `int(amount)` handles both numeric strings (`"250"`) and integers (`100`). Empty lists skip the loop and return `0`, matching every acceptance rule.',
            codeSnippet: `def calculate_total(amounts):\n    total = 0\n\n    for amount in amounts:\n        total += int(amount)\n\n    return total\n\nprint(calculate_total(["250", "180", "120"]))`,
        },
    ],

    py_002: [
        {
            level: 1,
            stageKey: 'concept',
            title: '1. Concept — Safe Key Lookup & Validation',
            speaker: 'Maya Chen',
            explanation:
                'Real exports frequently omit keys (`record.get("amount")`) or send placeholders like `""` or `"N/A"`. Indexing `record["amount"]` crashes with `KeyError`, while `int("N/A")` raises `ValueError`.',
            codeSnippet: `# Safe lookup + validation example:\nraw = row.get("count")\ntry:\n    value = int(raw)\nexcept (TypeError, ValueError):\n    value = None`,
        },
        {
            level: 2,
            stageKey: 'root_cause',
            title: '2. Root Cause — Three Hidden Bugs in Starter Code',
            speaker: 'Adrian Cole',
            explanation:
                'First, `record["amount"]` throws `KeyError` when `"amount"` is missing (`REC-403`). Second, `if amount:` drops valid zero-valued entries because `0` is falsy. Third, invalid strings never get routed to `rejected`.',
        },
        {
            level: 3,
            stageKey: 'suggestion',
            title: '3. Implementation Guidance',
            speaker: 'Maya Chen',
            explanation:
                '1) Check `status == "inactive"` first and append to `skipped_inactive`. 2) Read `raw = record.get("amount")`. 3) Reject `None`, booleans (`isinstance(raw, bool)`), floats, negatives, and empty stripped strings. 4) Parse with `int()` inside `try/except`; append invalid rows to `rejected` instead of discarding them.',
        },
        {
            level: 4,
            stageKey: 'example',
            title: '4. Partial Parsing Helper',
            speaker: 'Adrian Cole',
            explanation:
                'A small helper function keeps `process_records` easy to read and prevents edge-case slips:',
            codeSnippet: `def parse_non_negative_int(raw):\n    if raw is None or isinstance(raw, (bool, float)):\n        return None\n    if isinstance(raw, int):\n        return raw if raw >= 0 else None\n    if isinstance(raw, str):\n        cleaned = raw.strip()\n        if not cleaned:\n            return None\n        try:\n            parsed = int(cleaned)\n            return parsed if parsed >= 0 else None\n        except ValueError:\n            return None\n    return None`,
        },
        {
            level: 5,
            stageKey: 'reference_solution',
            title: '5. Reference Solution & Walkthrough',
            speaker: 'Maya Chen',
            explanation:
                'Using `parse_non_negative_int` explicitly preserves zero amounts (`"0"` / `0`), routes `REC-409` (`MIRROR-SYNC`) safely into `rejected`, and isolates inactive rows.',
            codeSnippet: `def _parse_amount(raw):\n    if raw is None or isinstance(raw, (bool, float)):\n        return None\n    if isinstance(raw, int):\n        return raw if raw >= 0 else None\n    if isinstance(raw, str):\n        text = raw.strip()\n        if not text:\n            return None\n        try:\n            val = int(text)\n            return val if val >= 0 else None\n        except ValueError:\n            return None\n    return None\n\ndef process_records(records):\n    accepted = []\n    rejected = []\n    skipped_inactive = []\n    total = 0\n\n    for record in records:\n        status = str(record.get("status", "")).strip().lower()\n        if status == "inactive":\n            skipped_inactive.append(record)\n            continue\n\n        parsed = _parse_amount(record.get("amount"))\n        if parsed is None:\n            rejected.append(record)\n        else:\n            accepted.append(record)\n            total += parsed\n\n    return {\n        "accepted": accepted,\n        "rejected": rejected,\n        "skipped_inactive": skipped_inactive,\n        "total": total,\n    }`,
        },
    ],

    py_003: [
        {
            level: 1,
            stageKey: 'concept',
            title: '1. Concept — Grouping & Sets for Reconciliation',
            speaker: 'Adrian Cole',
            explanation:
                'To compare records from two sources fairly, group all rows into a dictionary keyed by `employee_id`, then inspect distinct attribute values with Python `set()` objects.',
            codeSnippet: `grouped = {}\nfor row in rows:\n    grouped.setdefault(row["employee_id"], []).append(row)`,
        },
        {
            level: 2,
            stageKey: 'root_cause',
            title: '2. Root Cause — Incomplete Comparison Stub',
            speaker: 'Maya Chen',
            explanation:
                'The stub returns empty lists for every directory input. Simply checking exact row equality would miss partial badge/department mismatches across migrations.',
        },
        {
            level: 3,
            stageKey: 'suggestion',
            title: '3. Implementation Guidance',
            speaker: 'Adrian Cole',
            explanation:
                'Combine `primary_records + legacy_records`, group by `employee_id`, collect IDs where `len(rows) > 1` into `duplicate_ids`, then check `("name", "department", "badge_id", "status")` in sorted order. Whenever `len(distinct_values) > 1`, record `{ "employee_id", "field", "values": sorted(distinct_values) }` and mark `employee_id` in `manual_review`.',
        },
        {
            level: 4,
            stageKey: 'example',
            title: '4. Partial Field Comparison',
            speaker: 'Maya Chen',
            explanation: 'Inspecting distinct attribute values per duplicate ID:',
            codeSnippet: `for field in ("name", "department", "badge_id", "status"):\n    values = sorted({str(r.get(field, "")) for r in rows})\n    if len(values) > 1:\n        conflicts.append({"employee_id": emp_id, "field": field, "values": values})`,
        },
        {
            level: 5,
            stageKey: 'reference_solution',
            title: '5. Reference Solution & Walkthrough',
            speaker: 'Adrian Cole',
            explanation:
                'Deterministic sorting guarantees identical output regardless of input ordering while keeping conflict flagging factual and non-accusatory.',
            codeSnippet: `def compare_employee_records(primary_records, legacy_records):\n    grouped = {}\n    for record in [*primary_records, *legacy_records]:\n        emp_id = str(record.get("employee_id", ""))\n        grouped.setdefault(emp_id, []).append(record)\n\n    duplicate_ids = sorted(emp_id for emp_id, rows in grouped.items() if len(rows) > 1)\n    conflicting_attributes = []\n    review_set = set(duplicate_ids)\n\n    for emp_id in duplicate_ids:\n        rows = grouped[emp_id]\n        for field in ("name", "department", "badge_id", "status"):\n            values = sorted({str(row.get(field, "")) for row in rows})\n            if len(values) > 1:\n                conflicting_attributes.append({\n                    "employee_id": emp_id,\n                    "field": field,\n                    "values": values,\n                })\n                review_set.add(emp_id)\n\n    return {\n        "duplicate_ids": duplicate_ids,\n        "conflicting_attributes": conflicting_attributes,\n        "manual_review": sorted(review_set),\n    }`,
        },
    ],
};
