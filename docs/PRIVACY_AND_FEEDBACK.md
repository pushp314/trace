# TRACE — Privacy, Telemetry & Beta Feedback Architecture

TRACE `v1.0.0-beta.1` enforces strict minimization for guest gameplay, optional accounts, feedback collection, and maintainer triage.

## 1. Local & Cloud Data Boundaries

- **Guest Play (No Registration Required)**: Saves reside locally in `localStorage` (`trace_save_v6`).
- **Optional OAuth Accounts**: GitHub and Google OAuth store only account identity, email, `PlayerPreferences`, up to 3 `Character` profiles, and character `GameSave` JSONB snapshots.
- **Browser-Isolated Code Execution**: All player Python code runs inside the user's browser Pyodide sandbox and is never sent to or executed on the server.

## 2. Minimal Gameplay Funnel Telemetry

The `/api/metrics` endpoint accepts strictly whitelisted event names (`ALLOWED_MVP_METRIC_EVENTS` in `src/server/services/metricsService.ts`):

- `game_started`
- `career_selected`
- `intro_completed`
- `first_mission_started`
- `first_mission_completed`
- `campaign_completed`
- `feedback_submitted`
- `recoverable_error`

**Never Collected**: Player source code, free-text AI citizen dialogue transcripts, passwords, real financial data, or cross-site tracking cookies. Players can opt out anytime via **Settings → Privacy & Beta Telemetry** (`metricsEnabled: false`).

## 3. Player Feedback & Maintainer Triage (`/api/feedback`, `/api/admin/feedback`, `/admin/feedback`)

- **Public Submission (`POST /api/feedback`)**:
  - Works for both guest and authenticated players.
  - Rate-limited per client IP and guarded by a hidden honeypot field (`website`).
  - Optional diagnostic metadata (`viewport`, `currentMap`, `aiMode`, `appVersion`) is recorded only when `consentDiagnostics` is explicitly checked.
- **Maintainer Access (`GET / PATCH /api/admin/feedback`, `/admin/feedback`)**:
  - **Fail-Closed Authorization**: Enforced via `requireAdminUser()` against the `TRACE_ADMIN_EMAILS` server environment allowlist. If `TRACE_ADMIN_EMAILS` is empty or the user's email is not listed, server routes return `401`/`403` and `/admin/feedback` denies access.
  - Supports category/status/text search filtering, severity & triage status updates (`new`, `under_review`, `planned`, `fixed`, `closed`), maintainer notes, funnel metrics summaries, and CSV export (`?format=csv`) with spreadsheet formula-injection neutralization (`escapeCsvCell`).

## 4. Data Deletion

- **Guest Saves**: Clear site storage / localStorage in browser settings or start a New Game.
- **Cloud Characters & Preferences**: Delete individual characters from the **My Profile** modal or `/account`.
- **Feedback Contact Deletion**: Email-linked beta reports can be purged by the maintainer via PostgreSQL `FeedbackSubmission` ID deletion upon request.
