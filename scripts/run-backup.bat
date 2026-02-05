@echo off
REM NexHub Database Backup - Run at 9 PM daily
REM This batch file is scheduled by Windows Task Scheduler

cd /d "C:\Users\it\Project-AgenCoding\nexhub"
node scripts\backup-database.js

REM Log completion
echo Backup completed at %date% %time% >> backups\backup.log
