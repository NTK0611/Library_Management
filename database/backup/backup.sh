#!/usr/bin/env bash
set -euo pipefail

CONTAINER_NAME="${CONTAINER_NAME:-library_postgres}"
DB_USER="${DB_USER:-postgres}"
DB_NAME="${DB_NAME:-library_db}"
OUTPUT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
BACKUP_FILE="${OUTPUT_DIR}/library_db_${TIMESTAMP}.sql"

echo "Backing up PostgreSQL database '${DB_NAME}' to ${BACKUP_FILE}..."

if command -v docker >/dev/null 2>&1; then
  docker exec -t "${CONTAINER_NAME}" pg_dump -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists --no-owner > "${BACKUP_FILE}"
elif command -v pg_dump >/dev/null 2>&1; then
  pg_dump -h localhost -p 5432 -U "${DB_USER}" -d "${DB_NAME}" --clean --if-exists --no-owner -f "${BACKUP_FILE}"
else
  echo "Error: Neither docker nor pg_dump is available." >&2
  exit 1
fi

echo "Backup completed: ${BACKUP_FILE}"
echo "Restore command: docker exec -i ${CONTAINER_NAME} psql -U ${DB_USER} -d ${DB_NAME} < ${BACKUP_FILE}"
