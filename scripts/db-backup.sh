#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# TRACE PostgreSQL Logical Backup Script
# Usage: ./scripts/db-backup.sh [output_dir]
# Reads DATABASE_URL from environment or local .env without printing secrets.
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
BACKUP_DIR="${1:-${PROJECT_ROOT}/backups}"

if [[ -z "${DATABASE_URL:-}" && -f "${PROJECT_ROOT}/.env" ]]; then
    set -a
    # shellcheck disable=SC1091
    source "${PROJECT_ROOT}/.env"
    set +a
fi

if [[ -z "${DATABASE_URL:-}" ]]; then
    echo "ERROR: DATABASE_URL is not set." >&2
    exit 1
fi

# Strip Prisma-specific ?schema= query parameter which pg_dump rejects cleanly.
PG_CONN="${DATABASE_URL%%\?*}"

mkdir -p "${BACKUP_DIR}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/trace_backup_${TIMESTAMP}.dump"

echo "Creating PostgreSQL custom-format backup..."
pg_dump --format=custom --no-owner --no-acl --file="${OUT_FILE}" "${PG_CONN}"
chmod 600 "${OUT_FILE}"
echo "Backup created: ${OUT_FILE} ($(du -h "${OUT_FILE}" | cut -f1))"
