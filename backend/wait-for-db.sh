#!/bin/sh
# wait-for-db.sh - wait for MySQL to be ready
set -e

DB_HOST=${DB_HOST:-db}
DB_PORT=${DB_PORT:-3306}
DB_USER=${DB_USER:-root}
DB_PASS=${DB_PASS:-}

echo "Waiting for MySQL port ${DB_HOST}:${DB_PORT} to be open..."

until nc -z ${DB_HOST} ${DB_PORT}; do
  >&2 echo "MySQL port is unavailable - sleeping"
  sleep 2
done

>&2 echo "MySQL port is open - continuing"
