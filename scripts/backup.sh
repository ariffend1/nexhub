#!/bin/bash
# Backup Script for Linux/Mac/WSL
# Usage: ./scripts/backup.sh

set -e

# 1. Load Environment Variables from .env
if [ -f .env ]; then
    export $(grep -v '^#' .env | xargs)
else
    echo "Error: .env file not found!"
    exit 1
fi

# 2. Parse Database URL
if [ -z "$DATABASE_URL" ]; then
    echo "Error: DATABASE_URL not found in .env"
    exit 1
fi

# Extract credentials (basic parsing)
# Assumes format: postgres://user:password@host:port/dbname
proto="$(echo $DATABASE_URL | grep :// | sed -e's,^\(.*://\).*,\1,g')"
url="$(echo ${DATABASE_URL/$proto/})"
userpass="$(echo $url | grep @ | cut -d@ -f1)"
pass="$(echo $userpass | grep : | cut -d: -f2)"
user="$(echo $userpass | grep : | cut -d: -f1)"
hostport="$(echo $url | sed -e s,$userpass@,,g | cut -d/ -f1)"
host="$(echo $hostport | cut -d: -f1)"
port="$(echo $hostport | grep : | cut -d: -f2)"
dbname="$(echo $url | grep / | cut -d/ -f2)"

export PGUSER=$user
export PGPASSWORD=$pass
export PGHOST=$host
export PGPORT=$port
export PGDATABASE=$dbname

# 3. Create Backup Directory
BACKUP_DIR="backups"
mkdir -p $BACKUP_DIR

# 4. Generate Filename
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
FILENAME="$BACKUP_DIR/backup_$TIMESTAMP.sql"

# 5. Run pg_dump
echo "Starting backup for database '$PGDATABASE'..."

if command -v pg_dump &> /dev/null; then
    pg_dump --clean --if-exists --no-owner --no-privileges --file="$FILENAME"
    echo "✅ Backup successful: $FILENAME"
else
    echo "❌ Error: pg_dump is not installed. Please install postgresql-client."
    exit 1
fi
