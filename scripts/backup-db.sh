#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-./backups}"
DB_NAME="${DB_NAME:-ujianbersama}"
DB_ROOT_PASSWORD="${DB_ROOT_PASSWORD:-root_secret_ganti}"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/backup_${DB_NAME}_${TIMESTAMP}.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "Membuat backup database ${DB_NAME} ke ${OUT_FILE}..."
docker compose exec -T db mariadb-dump -u root -p"${DB_ROOT_PASSWORD}" "${DB_NAME}" | gzip > "${OUT_FILE}"
echo "Backup selesai: ${OUT_FILE}"