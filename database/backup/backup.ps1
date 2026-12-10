param(
  [string]$ContainerName = "library_postgres",
  [string]$DbUser = "postgres",
  [string]$DbName = "library_db",
  [string]$OutputDir = "$PSScriptRoot"
)

$ErrorActionPreference = "Stop"
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$backupFile = Join-Path $OutputDir "library_db_$timestamp.sql"

Write-Host "Backing up PostgreSQL database '$DbName' to $backupFile ..."

if (Get-Command docker -ErrorAction SilentlyContinue) {
  docker exec -t $ContainerName pg_dump -U $DbUser -d $DbName --clean --if-exists --no-owner > $backupFile
} elseif (Get-Command pg_dump -ErrorAction SilentlyContinue) {
  pg_dump -h localhost -p 5432 -U $DbUser -d $DbName --clean --if-exists --no-owner -f $backupFile
} else {
  throw "Neither docker nor pg_dump was found in PATH."
}

Write-Host "Backup completed successfully: $backupFile"
Write-Host "To restore: Get-Content '$backupFile' | docker exec -i $ContainerName psql -U $DbUser -d $DbName"
