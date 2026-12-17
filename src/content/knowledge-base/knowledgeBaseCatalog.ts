import type { KnowledgeArticleDefinition } from '@/features/trace-os/types/traceOs';

export const KNOWLEDGE_BASE_ARTICLES: KnowledgeArticleDefinition[] = [
    // ================= PYTHON ARTICLES (14) =================
    {
        id: 'kb_py_execution_runtime',
        career: 'python_engineer',
        topic: 'Python Execution & Syntax',
        title: 'How Python Parses, Compiles, and Executes Source Code',
        relatedMissionId: 'py_001',
        explanation:
            'Python first checks syntax and indentation across the entire script before executing top-to-bottom. A SyntaxError halts immediately before line 1 runs, whereas TypeError or ValueError occur at runtime on the offending line.',
        workplaceScenario:
            'In Code Studio, Pyodide runs real CPython bytecode inside an isolated browser worker—so syntax rules, indentation, and runtime tracebacks behave like a real engineering host.',
        codeOrLogExample: `# SyntaxErrors fail before any line prints:\nprint("starting")  # skipped if later line has missing ':'\n\ndef add(a, b):\n    return a + b`,
        whyItMatters:
            'Separating parse-time syntax errors from runtime logic errors speeds up debugging and clarifies where to look first.',
    },
    {
        id: 'kb_py_variables_references',
        career: 'python_engineer',
        topic: 'Variables and Object References',
        title: 'Names, Mutability, and Shared References',
        relatedMissionId: 'py_001',
        explanation:
            'Python variables bind names to objects in memory. Reassigning a name points it at a new value, whereas mutating a list or dict changes the underlying object seen by any other reference to it.',
        workplaceScenario:
            'Inside PY-002 and PY-003, copying or appending original record dictionaries directly without mutating caller inputs keeps raw audit data intact.',
        codeOrLogExample: `raw = {"amount": "250"}\ncopy_list = [raw]  # holds reference to dict`,
        whyItMatters:
            'Understanding object references avoids accidental mutation of input fixtures across independent tests.',
    },
    {
        id: 'kb_py_data_types',
        career: 'python_engineer',
        topic: 'Python Data Types',
        title: 'Strings vs. Numbers at Service Boundaries',
        relatedMissionId: 'py_001',
        explanation:
            'Every Python value carries an explicit runtime type such as int, float, or str. The + operator behaves differently depending on those types: int + int performs numeric addition, whereas int + str raises TypeError.',
        workplaceScenario:
            'CSV exports and JSON forms frequently pass numbers as quoted strings ("250"). Mixing them directly with an integer accumulator total = 0 crashes batch scripts.',
        codeOrLogExample: `raw_amount = "250"\ntotal = 0\n# Raises TypeError: total += raw_amount\nprint(type(raw_amount))  # <class 'str'>`,
        whyItMatters:
            'Validating and converting data types at ingestion guarantees nightly financial totals never fail silently or abort mid-batch.',
    },
    {
        id: 'kb_py_strings_ints',
        career: 'python_engineer',
        topic: 'Strings and Integers',
        title: 'Working Safely with Numeric Text Data',
        relatedMissionId: 'py_001',
        explanation:
            'Strings store character sequences even when every character is a digit ("180"). Integers represent whole numbers usable in sums, thresholds, and counts.',
        workplaceScenario:
            'When Finance opens transactions.csv in spreadsheet tools, numbers appear normal visually, yet Python reads raw text fields unless explicitly parsed.',
        codeOrLogExample: `print("250" + "180")  # "250180" (concatenation!)\nprint(250 + 180)      # 430 (addition)`,
        whyItMatters:
            'Concatenating two numeric strings produces wildly wrong totals instead of raising an error—far more dangerous than an obvious crash.',
    },
    {
        id: 'kb_py_type_conversion',
        career: 'python_engineer',
        topic: 'Type Conversion',
        title: 'Converting Input Values Explicitly with int() & float()',
        relatedMissionId: 'py_001',
        explanation:
            'Use int(value) for whole numeric counts/cents or float(value) / Decimal for fractional currency after stripping surrounding whitespace.',
        workplaceScenario:
            'Inside PY-001 (report.py), amounts = ["250", "180", "120"] can be summed cleanly once each element is converted to int before adding to total.',
        codeOrLogExample: `for amount in amounts:\n    total += int(amount.strip())`,
        whyItMatters:
            'Explicit conversion keeps business calculations predictable and catches malformed rows early rather than corrupting downstream ledgers.',
    },
    {
        id: 'kb_py_control_flow',
        career: 'python_engineer',
        topic: 'Variables and Control Flow',
        title: 'Loops, Guards, and Accumulation Patterns',
        relatedMissionId: 'py_001',
        explanation:
            'Loops iterate deterministically over records while conditional guards filter empty or non-settled rows before state updates happen.',
        workplaceScenario:
            'Production batch jobs filter out voided or pending transactions before totaling settled revenue.',
        codeOrLogExample: `total = 0\nfor row in rows:\n    if row["status"] != "settled":\n        continue\n    total += int(row["amount"])`,
        whyItMatters:
            'Clear early-continue guards prevent nested conditionals and reduce off-by-one accounting defects.',
    },
    {
        id: 'kb_py_tracebacks',
        career: 'python_engineer',
        topic: 'Reading Tracebacks',
        title: 'Decoding Python Tracebacks from Bottom to Top',
        relatedMissionId: 'py_001',
        explanation:
            'A Python traceback shows the exception class and message at the very bottom, preceded by the file name, line number, and offending expression.',
        workplaceScenario:
            'Reading report.py’s TypeError bottom line immediately reveals int vs str incompatibility inside calculate_total.',
        codeOrLogExample: `Traceback (most recent call last):\n  File "main.py", line 5, in calculate_total\n    total += amount\nTypeError: unsupported operand type(s) for +=: 'int' and 'str'`,
        whyItMatters:
            'Engineers who read tracebacks carefully pinpoint root causes in seconds instead of guessing blindly.',
    },
    {
        id: 'kb_py_lists_dicts',
        career: 'python_engineer',
        topic: 'Lists and Dictionaries',
        title: 'Structuring Records with Key-Value Mappings',
        relatedMissionId: 'py_002',
        explanation:
            'Lists preserve ordered sequences of records, while dictionaries map named fields (`"id"`, `"amount"`, `"status"`). Prefer `record.get("amount")` over `record["amount"]` when keys may be omitted.',
        workplaceScenario:
            'In PY-002, malformed exports omit `"amount"` altogether on `REC-403`. Direct bracket indexing raises `KeyError`, hiding downstream anomalies.',
        codeOrLogExample: `raw_amount = record.get("amount")  # None if missing\nif raw_amount is None:\n    rejected.append(record)`,
        whyItMatters:
            'Safe dictionary access stops missing optional fields from crashing entire batch exports.',
    },
    {
        id: 'kb_py_exceptions',
        career: 'python_engineer',
        topic: 'Exception Handling',
        title: 'Handling Expected Conversion Failures with try / except',
        relatedMissionId: 'py_002',
        explanation:
            'Wrap narrow operations that can fail on dirty external data—such as `int(text)`—inside `try / except ValueError:` rather than catching broad `Exception` over an entire function.',
        workplaceScenario:
            'When `REC-409` carries `"PENDING-AUTH"`, catching `ValueError` lets `process_records` isolate that row into `rejected` cleanly.',
        codeOrLogExample: `try:\n    parsed = int(cleaned)\nexcept ValueError:\n    parsed = None`,
        whyItMatters:
            'Narrow exception handling prevents real coding mistakes (`NameError`, `SyntaxError`) from being swallowed silently.',
    },
    {
        id: 'kb_py_csv_json',
        career: 'python_engineer',
        topic: 'CSV and JSON Fundamentals',
        title: 'Structured Data Exchange Across Company Systems',
        relatedMissionId: 'py_002',
        explanation:
            'CSV stores flat tabular strings cleanly in columns, while JSON represents nested dictionaries, lists, booleans, numbers, and `null` (`None` in Python) across service boundaries.',
        workplaceScenario:
            'Finance sends `transactions.csv` as text, while directory snapshots (`employee_directory_snapshot.json`) arrive as JSON objects and lists.',
        codeOrLogExample: `import json\npayload = json.loads('{"status": "ACTIVE"}')\nprint(payload["status"])`,
        whyItMatters:
            'Knowing how CSV and JSON encode values clarifies why strings, missing keys, and `None` appear at service boundaries.',
    },
    {
        id: 'kb_py_data_validation',
        career: 'python_engineer',
        topic: 'Data Validation',
        title: 'Separating Valid, Malformed, and Skipped Records Cleanly',
        relatedMissionId: 'py_002',
        explanation:
            'Validation checks type, presence, and domain rules explicitly (`not isinstance(val, bool)`, `val >= 0`) instead of relying on Python truthiness (`if amount:`) which misclassifies `0` as missing.',
        workplaceScenario:
            'In PY-002, zero-valued transactions (`"0"`) are legal active records and must not be dropped alongside `"PENDING-AUTH"`.',
        codeOrLogExample: `if isinstance(val, bool):\n    return None  # True is an int subclass in Python!`,
        whyItMatters:
            'Explicit validation rules turn brittle scripts into auditable software equipment.',
    },
    {
        id: 'kb_py_unit_testing',
        career: 'python_engineer',
        topic: 'Unit Testing & Behavioural Assertions',
        title: 'Why Running Cleanly Is Not Passing Behavioural Tests',
        relatedMissionId: 'py_001',
        explanation:
            'A script that executes `print(...)` without exceptions can still fail on empty inputs, zero values, or conflicting fields. Behavioural unit tests invoke functions directly across edge cases and check exact return values.',
        workplaceScenario:
            'Code Studio distinguishes Run (your program stdout) from Run Tests (behavioural cases across empty, zero, mixed, and malformed fixtures).',
        codeOrLogExample: `assert calculate_total([]) == 0\nassert calculate_total(["0", "125"]) == 125`,
        whyItMatters:
            'Automated behavioural verification guarantees any clean implementation—whether loop or comprehension—passes fairly.',
    },
    {
        id: 'kb_py_debugging',
        career: 'python_engineer',
        topic: 'Debugging Fundamentals',
        title: 'Reproduce, Inspect Inputs, Verify Expected Output',
        relatedMissionId: 'py_001',
        explanation:
            'Effective debugging starts by inspecting the smallest failing input dataset, observing intermediate values, and checking the expected answer.',
        workplaceScenario:
            'With ["250", "180", "120"], hand-calculating the expected sum (550) gives an unambiguous check once Pyodide executes your fix in TRACE-005.',
        codeOrLogExample: `assert summarize(["250", "180", "120"]) == 550`,
        whyItMatters:
            'Hypothesis-driven debugging replaces trial-and-error edits with repeatable engineering evidence.',
    },
    {
        id: 'kb_py_functions',
        career: 'python_engineer',
        topic: 'Functions and Reusable Code',
        title: 'Turning Ad-Hoc Scripts into Reusable Tools',
        relatedMissionId: 'py_001',
        explanation:
            'Wrapping parsing logic inside a named function with clear inputs and return values turns one-off fixes into reusable equipment across future incidents.',
        workplaceScenario:
            'In TRACE, validated functions you build become reusable Python software tools in your Engineering inventory.',
        codeOrLogExample: `def sum_amounts(raw_values: list[str]) -> int:\n    return sum(int(v) for v in raw_values)`,
        whyItMatters:
            'Reusable pure functions can be tested in isolation and composed safely across multiple Acme Labs datasets.',
    },

    // ================= CYBERSECURITY ARTICLES (7) =================
    {
        id: 'kb_sec_auth_authz',
        career: 'cybersecurity_engineer',
        topic: 'Authentication and Authorization',
        title: 'Verifying Identity vs. Enforcing Access Rights',
        relatedMissionId: 'sec_001',
        explanation:
            'Authentication proves who a caller or device is (badges, passwords, MFA, device tokens). Authorization verifies what that verified principal is allowed to access.',
        workplaceScenario:
            'At Acme Reception, your badge authenticates you, yet Evelyn’s wing clearance restricts you from Level 4 Operations rooms.',
        codeOrLogExample: `# Authentication: valid MFA session for t.bennett\n# Authorization: Finance subnet allowed, Ops Building B denied`,
        whyItMatters:
            'Confusing authentication with authorization leads to broken access control vulnerabilities.',
    },
    {
        id: 'kb_sec_http',
        career: 'cybersecurity_engineer',
        topic: 'HTTP Requests and Responses',
        title: 'Reading Synthetic Request Metadata & Status Codes',
        relatedMissionId: 'sec_001',
        explanation:
            'Web services log request paths, origin IPs, session cookies, and HTTP status codes (200 OK, 401 Unauthorized, 403 Forbidden).',
        workplaceScenario:
            'Distinguishing 401 (unauthenticated/expired token) from 403 (forbidden resource) clarifies whether credentials failed or access policy blocked a request.',
        codeOrLogExample: `POST /api/auth/refresh -> 401 expired_session_token\nPOST /api/auth/login   -> 200 mfa_verified`,
        whyItMatters:
            'Accurate status interpretation keeps analysts from mistaking routine token expiry for active brute-force attacks.',
    },
    {
        id: 'kb_sec_auth_logs',
        career: 'cybersecurity_engineer',
        topic: 'Understanding Authentication Logs',
        title: 'Anatomy of an Auth Gateway Log Line',
        relatedMissionId: 'sec_001',
        explanation:
            'Every structured authentication log entry carries an ISO-8601 timestamp, actor identifier, event category, source IP/subnet, and hardware device ID.',
        workplaceScenario:
            'In SEC-001, matching device=DEV-8841 and ip=10.42.8.19 against Acme asset records proves the traffic originated from inside Finance’s corporate subnet.',
        codeOrLogExample: `[2032-09-14T00:12:31Z] INFO auth.gateway user=t.bennett event=successful_login ip=10.42.8.19 device=DEV-8841 mfa=verified`,
        whyItMatters:
            'Individual fields mean little in isolation; correlation across timestamp, subnet, and device asset registry reveals the full story.',
    },
    {
        id: 'kb_sec_failed_vs_success',
        career: 'cybersecurity_engineer',
        topic: 'Failed vs. Successful Login Events',
        title: 'Why Single Failures Followed by Recognized MFA Matter',
        relatedMissionId: 'sec_001',
        explanation:
            'One expired-token failure followed seconds later by an MFA-verified login from the employee’s own recognized laptop rarely looks like external password guessing.',
        workplaceScenario:
            'Employee T. Bennett saw a midnight notification and panicked, yet the logs point toward a scheduled corporate laptop sync token refresh.',
        codeOrLogExample: `00:12:04Z failed_login  (expired_session_token)\n00:12:31Z successful_login (DEV-8841, mfa=verified)`,
        whyItMatters:
            'Evaluating full sequences avoids false-positive lockouts and wasted incident escalations.',
    },
    {
        id: 'kb_sec_classification',
        career: 'cybersecurity_engineer',
        topic: 'Security Incident Classification',
        title: 'Suspicious Activity Is Not Confirmed Compromise',
        relatedMissionId: 'sec_001',
        explanation:
            'Security triage classifies alerts along a spectrum: informational baseline, benign anomaly, policy deviation, or confirmed unauthorized intrusion.',
        workplaceScenario:
            'Elena Ward emphasizes establishing verified facts before escalating SEC-001 as an external compromise.',
        codeOrLogExample: `Classification Guide:\n- False Positive / Benign Sync\n- Policy / Config Misconfiguration\n- Confirmed Unauthorized Access`,
        whyItMatters:
            'Premature incident declarations erode engineering trust and hide real threats behind alert noise.',
    },
    {
        id: 'kb_sec_evidence_reliability',
        career: 'cybersecurity_engineer',
        topic: 'Evidence Reliability',
        title: 'Separating Witness Statements from Technical Telemetry',
        relatedMissionId: 'sec_001',
        explanation:
            'Witness statements reflect what someone remembers or believes ("I was asleep at home"), whereas signed device registries and gateway logs reflect direct technical events.',
        workplaceScenario:
            'Even honest employees forget they left a docked laptop powered on at the office running scheduled maintenance.',
        codeOrLogExample: `Witness Claim: "Someone outside Acme stole my password"\nTechnical Fact: ip=10.42.8.19 internal VPN, device=DEV-8841 docked`,
        whyItMatters:
            'TRACE investigations require distinguishing direct observations, unverified claims, and working hypotheses.',
    },
    {
        id: 'kb_sec_investigation_fundamentals',
        career: 'cybersecurity_engineer',
        topic: 'Security Investigation Fundamentals',
        title: 'Preserve, Correlate, Conclude, Document',
        relatedMissionId: 'sec_001',
        explanation:
            'Never alter original logs. Gather relevant records onto the Evidence Board, note alternate hypotheses, and document verifiable reasoning.',
        workplaceScenario:
            'Use Security Center + File Explorer to pin authentication.log and employee-statement.txt onto your Evidence Board side by side.',
        codeOrLogExample: `1. Collect immutable telemetry\n2. Check asset ownership\n3. Draft & test hypotheses\n4. Document findings cleanly`,
        whyItMatters:
            'Repeatable forensic hygiene prepares you for deeper institutional mysteries like Project MIRROR.',
    },
    {
        id: 'kb_sec_cookies_sessions',
        career: 'cybersecurity_engineer',
        topic: 'Cookies and Sessions',
        title: 'Session Identifiers, Expiration, and Server Verification',
        relatedMissionId: 'sec_001',
        explanation:
            'HTTP is stateless, so servers maintain login state using opaque session tokens stored in HttpOnly, Secure, SameSite cookies. Expired tokens trigger re-authentication or automated refresh prompts.',
        workplaceScenario:
            'In SEC-001, `expired_session_token` at 00:12:04Z followed by an MFA-verified session from recognized laptop DEV-8841 indicates a timed renewal rather than stolen cookies.',
        codeOrLogExample: `Set-Cookie: trace_sid=opaque_v1; HttpOnly; Secure; SameSite=Lax`,
        whyItMatters:
            'Properly scoped and expiring session tokens shrink the impact window of device or token exposure.',
    },
    {
        id: 'kb_sec_access_control_policies',
        career: 'cybersecurity_engineer',
        topic: 'Access-Control Policies & Least Privilege',
        title: 'Enforcing Resource Ownership at Server Boundaries',
        relatedMissionId: 'sec_002',
        explanation:
            'Role-Based Access Control (RBAC) restricts actions by role, while Object-Level Ownership checks ensure a customer can read only records whose `ownerId` matches their authenticated identity (preventing IDOR / Broken Object Level Authorization per OWASP API Security Top 10).',
        workplaceScenario:
            'In SEC-002, Engineering checked `role == "customer"`, omitting `enforceOwnership`. Any signed-in customer could request `/api/v1/customers/C-1089/invoices`.',
        codeOrLogExample: `# Broken:\nif user.role == "customer": return allow()\n# Fixed (Least Privilege + Ownership):\nif user.role == "customer" and invoice.owner_id == user.id:\n    return allow()`,
        whyItMatters:
            'Authentication alone never protects tenant privacy; least-privilege ownership checks must run server-side on every object lookup.',
    },
    {
        id: 'kb_sec_network_segmentation',
        career: 'cybersecurity_engineer',
        topic: 'Network Segmentation',
        title: 'Trust Boundaries, Firewalls, and Decommissioned Hosts',
        relatedMissionId: 'sec_003',
        explanation:
            'Network segmentation isolates workstations, application APIs, primary databases, monitoring nodes, and legacy zones behind explicit allow/deny firewall policies so a compromise or stale host cannot pivot freely.',
        workplaceScenario:
            'In SEC-003, forgotten host `ARCHIVE-MIRR-02` sat on a Building-B subnet with `ALLOW` routes directly into the App Server and Primary Database.',
        codeOrLogExample: `Rule Check:\nDENY 10.42.99.77 (ARCHIVE-MIRR-02) -> ANY internal DB/API`,
        whyItMatters:
            'Default-deny segmentation enforces defense-in-depth and shrinks lateral movement blast radius.',
    },
    {
        id: 'kb_sec_vulnerability_management',
        career: 'cybersecurity_engineer',
        topic: 'Vulnerability & Configuration Management',
        title: 'Asset Inventory, Remediation & Secure Defaults',
        relatedMissionId: 'sec_003',
        explanation:
            'You cannot defend assets missing from inventory. Vulnerability and configuration management tracks every active host, service port, and policy setting through discovery, risk prioritization, remediation, and verification.',
        workplaceScenario:
            'Decommissioned Building-B servers removed from HR spreadsheets but left routable on firewalls become invisible blind spots.',
        codeOrLogExample: `1. Inventory asset (IP, owner, purpose)\n2. Audit exposure & config drift\n3. Patch or isolate\n4. Verify removal`,
        whyItMatters:
            'Zombie servers and forgotten test bypasses (`MIRR-ACL-BYPASS`) bypass modern controls elsewhere.',
    },
    {
        id: 'kb_sec_detection_engineering',
        career: 'cybersecurity_engineer',
        topic: 'Detection Engineering',
        title: 'Balancing Coverage Against False Positives & Alert Fatigue',
        relatedMissionId: 'sec_003',
        explanation:
            'Good detection rules combine event category, meaningful thresholds, and time windows so real anomalies trigger high-signal alerts (True Positives) without drowning analysts in benign noise (False Positives).',
        workplaceScenario:
            'Alerting on every single failed login floods the SOC during routine token expirations, whereas 5+ failures in 5 minutes or explicit `policy_override` events highlight genuine risk.',
        codeOrLogExample: `Rule: eventType == "failed_login" AND count >= 3 within 5m\nAvoid: threshold = 1 (causes routine token alert fatigue)`,
        whyItMatters:
            'High-precision detections keep analysts alert and uncover subtle manipulation such as unauthorized legacy overrides.',
    },
    {
        id: 'kb_sec_containment_regression',
        career: 'cybersecurity_engineer',
        topic: 'Incident Containment & Regression Testing',
        title: 'Proportional Containment and Security Regression Suites',
        relatedMissionId: 'sec_002',
        explanation:
            'Containment stops active harm proportionately (scoping session revocations or isolating a specific subnet) without breaking healthy business operations, and security regression tests encode the fix so broken access controls never quietly return.',
        workplaceScenario:
            'After toggling `enforceOwnership: true` in SEC-002, running automated regression tests proves `C-1042` keeps own-invoice access while cross-tenant `C-1089` requests return `403 DENY`.',
        codeOrLogExample: `assert evaluate(actor="C-1042", owner="C-1042") == ALLOW\nassert evaluate(actor="C-1042", owner="C-1089") == DENY`,
        whyItMatters:
            'Security fixes without automated regression tests tend to regress in the next release.',
    },
];
