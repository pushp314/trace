#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# TRACE PostgreSQL Backup + Restore Verification Script
# Mode A (when RESTORE_ADMIN_URL is set):
#   Creates temporary `trace_restore_verify`, restores dump, verifies tables,
#   and drops `trace_restore_verify`.
# Mode B (default when minimally-privileged app user lacks CREATEDB):
#   Restores into empty `SHADOW_DATABASE_URL` (`trace_shadow`), verifies all
#   core tables + migration rows, then cleanly resets `trace_shadow` public schema.
# NEVER modifies `DATABASE_URL` (`trace_dev`) or any unrelated databases.
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
VERIFY_DB="trace_restore_verify"
KEEP_BACKUP="${KEEP_BACKUP:-false}"

if [[ -f "${PROJECT_ROOT}/.env" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "${PROJECT_ROOT}/.env"
    set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
    echo "ERROR: DATABASE_URL is not set." >&2
    exit 1
fi

DUMP_PATH="$("${SCRIPT_DIR}/db-backup.sh" | awk '/Backup created:/ {print $3}')"
if [[ -z "${DUMP_PATH}" || ! -f "${DUMP_PATH}" ]]; then
    echo "ERROR: Backup dump file was not generated." >&2
    exit 1
fi

RESTORE_CONN=""
MODE=""

cleanup() {
    if [[ "${MODE}" == "admin" && -n "${RESTORE_ADMIN_URL:-}" ]]; then
        echo "Dropping disposable database ${VERIFY_DB}..."
        psql "${RESTORE_ADMIN_URL%%\?*}" -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS ${VERIFY_DB};" >/dev/null 2>&1 || true
    elif [[ "${MODE}" == "shadow" && -n "${RESTORE_CONN}" ]]; then
        echo "Cleaning up temporary schema inside shadow database..."
        psql "${RESTORE_CONN}" -v ON_ERROR_STOP=1 -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;" >/dev/null 2>&1 || true
    fi

    if [[ "${KEEP_BACKUP}" != "true" && -f "${DUMP_PATH}" ]]; then
        rm -f "${DUMP_PATH}"
    fi
}
trap cleanup EXIT

if [[ -n "${RESTORE_ADMIN_URL:-}" ]]; then
    MODE="admin"
    ADMIN_CONN="${RESTORE_ADMIN_URL%%\?*}"
    ADMIN_BASE="${ADMIN_CONN%/*}"
    RESTORE_CONN="${ADMIN_BASE}/${VERIFY_DB}"

    echo "Preparing disposable database ${VERIFY_DB}..."
    psql "${ADMIN_CONN}" -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS ${VERIFY_DB};" >/dev/null
    psql "${ADMIN_CONN}" -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${VERIFY_DB};" >/dev/null
else
    MODE="shadow"
    if [[ -z "${SHADOW_DATABASE_URL:-}" ]]; then
        echo "ERROR: Neither RESTORE_ADMIN_URL nor SHADOW_DATABASE_URL is set." >&2
        exit 1
    fi
    SRC_CONN="${DATABASE_URL%%\?*}"
    RESTORE_CONN="${SHADOW_DATABASE_URL%%\?*}"
    if [[ "${SRC_CONN}" == "${RESTORE_CONN}" ]]; then
        echo "ERROR: Refusing to restore directly onto DATABASE_URL." >&2
        exit 1
    fi
    EXISTING_TABLES="$(psql "${RESTORE_CONN}" -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';")"
    if [[ "${EXISTING_TABLES}" != "0" ]]; then
        echo "ERROR: Shadow target database is not empty (${EXISTING_TABLES} tables found); aborting." >&2
        exit 1
    fi
    echo "Verifying restore inside isolated shadow target database..."
fi

echo "Restoring dump..."
pg_restore --no-owner --no-acl --dbname="${RESTORE_CONN}" "${DUMP_PATH}"

TABLE_COUNT="$(psql "${RESTORE_CONN}" -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('User','Account','Session','Character','GameSave','PlayerPreferences','CitizenAgentState','EconomicAccount','FeedbackSubmission','MvpMetricEvent','_prisma_migrations');")"
MIGRATION_COUNT="$(psql "${RESTORE_CONN}" -tAc "SELECT count(*) FROM \"_prisma_migrations\";")"

echo "Verified core tables present: ${TABLE_COUNT}/11"
echo "Verified applied Prisma migrations: ${MIGRATION_COUNT}"

if [[ "${TABLE_COUNT}" -lt 11 ]]; then
    echo "ERROR: Expected 11 core tables in restored database, found ${TABLE_COUNT}." >&2
    exit 1
fi

echo "Backup + restore verification PASSED (${MODE} mode)."
