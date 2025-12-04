#!/bin/bash

# Configuration
BACKUP_DIR="./backups"
CONTAINER_NAME="ithub-db"
DB_USER="postgres"
DB_NAME="ithub"
DATE=$(date +%Y-%m-%d_%H-%M-%S)
FILENAME="backup_$DATE.sql"

# Create backup directory if not exists
mkdir -p $BACKUP_DIR

# Perform backup
echo "Starting backup for $DB_NAME..."
docker exec -t $CONTAINER_NAME pg_dump -U $DB_USER $DB_NAME > $BACKUP_DIR/$FILENAME

if [ $? -eq 0 ]; then
  echo "Backup successful! Saved to $BACKUP_DIR/$FILENAME"
  
  # Keep only last 7 days of backups
  find $BACKUP_DIR -name "backup_*.sql" -mtime +7 -delete
else
  echo "Backup failed!"
  exit 1
fi
