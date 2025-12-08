# Backup Script for Windows (PowerShell)
# Usage: .\scripts\backup.ps1

$ErrorActionPreference = "Stop"

# 1. Load Environment Variables from .env
if (Test-Path ".env") {
    Get-Content ".env" | ForEach-Object {
        if ($_ -match "=(.*)") {
            $key = $_.Split("=")[0]
            $value = $_.Split("=", 2)[1].Trim('"')
            [Environment]::SetEnvironmentVariable($key, $value)
        }
    }
} else {
    Write-Host "Error: .env file not found!" -ForegroundColor Red
    exit 1
}

# 2. Parse Database URL
$dbUrl = [Environment]::GetEnvironmentVariable("DATABASE_URL")
if (-not $dbUrl) {
    Write-Host "Error: DATABASE_URL not found in .env" -ForegroundColor Red
    exit 1
}

# Extract credentials from postgres://user:password@host:port/dbname
try {
    $uri = [System.Uri]$dbUrl
    $userInfo = $uri.UserInfo.Split(":")
    
    if ($userInfo.Length -lt 2) {
        throw "Invalid UserInfo format in DATABASE_URL"
    }

    $env:PGUSER = $userInfo[0]
    $env:PGPASSWORD = $userInfo[1]
    $env:PGHOST = $uri.Host
    $env:PGPORT = $uri.Port
    $env:PGDATABASE = $uri.AbsolutePath.TrimStart("/")
} catch {
    Write-Host "Error parsing DATABASE_URL: $_" -ForegroundColor Red
    Write-Host "URL was: $dbUrl" -ForegroundColor Gray
    exit 1
}

# 3. Create Backup Directory
$backupDir = "backups"
if (-not (Test-Path $backupDir)) {
    New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
}

# 4. Generate Filename
$timestamp = Get-Date -Format "yyyy-MM-dd_HH-mm-ss"
$filename = "$backupDir\backup_$timestamp.sql"

# 5. Run pg_dump
Write-Host "Starting backup for database '$($env:PGDATABASE)'..." -ForegroundColor Cyan

try {
    # Check if pg_dump is available
    if (Get-Command "pg_dump" -ErrorAction SilentlyContinue) {
        pg_dump --clean --if-exists --no-owner --no-privileges --file=$filename
        
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Backup successful: $filename" -ForegroundColor Green
        } else {
            throw "pg_dump failed with exit code $LASTEXITCODE"
        }
    } else {
        # Fallback: Try to use Docker if pg_dump is not installed locally
        Write-Host "pg_dump not found locally. Trying Docker..." -ForegroundColor Yellow
        
        # Check if container is running
        $containerName = "ithub-db"
        if (docker ps --format "{{.Names}}" | Select-String -Pattern "^$containerName$") {
            # Execute pg_dump inside the container
            # Note: We use the internal user/db since we are inside the container
            docker exec $containerName pg_dump -U $env:PGUSER $env:PGDATABASE --clean --if-exists --no-owner --no-privileges > $filename
            
            if ($LASTEXITCODE -eq 0) {
                Write-Host "✅ Backup successful (via Docker): $filename" -ForegroundColor Green
            } else {
                throw "docker exec pg_dump failed with exit code $LASTEXITCODE"
            }
        } else {
            Write-Host "⚠️  Container '$containerName' not found or not running." -ForegroundColor Red
            Write-Host "Please install PostgreSQL tools locally or ensure the database container is running." -ForegroundColor Red
            exit 1
        }
    }
} catch {
    Write-Host "❌ Backup failed: $_" -ForegroundColor Red
    exit 1
}
