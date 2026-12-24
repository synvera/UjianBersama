#!/usr/bin/env bash
set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Penggunaan: ./scripts/restore-db.sh <path-file-backup.sql.gz>"
  exit 1
fi

BACKUP_FILE="$1"
DB_NAME="${DB_NAME:-ujianbersama}"
DB_ROOT_PASSWORD="${DB_ROOT_PASSWORD:-root_secret_ganti}"

if [ ! -f "$BACKUP_FILE" ]; then
  echo "File backup tidak ditemukan: ${BACKUP_FILE}"
  exit 1
fi

echo "PERINGATAN: Database '${DB_NAME}' akan ditimpa dengan ${BACKUP_FILE}."
read -r -p "Lanjutkan? (ketik YA): " CONFIRM
if [ "$CONFIRM" != "YA" ]; then
  echo "Dibatalkan."
  exit 0
fi

gunzip -c "${BACKUP_FILE}" | docker compose exec -T db mariadb -u root -p"${DB_ROOT_PASSWORD}" "${DB_NAME}"
echo "Pemulihan database selesai."