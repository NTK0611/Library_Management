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
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = "docker"
  $psi.Arguments = "exec $ContainerName pg_dump -U $DbUser -d $DbName --clean --if-exists --no-owner"
  $psi.UseShellExecute = $false
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true

  $proc = [System.Diagnostics.Process]::Start($psi)
  $fileStream = [System.IO.File]::Create($backupFile)
  try {
    $proc.StandardOutput.BaseStream.CopyTo($fileStream)
  } finally {
    $fileStream.Dispose()
  }
  $stderr = $proc.StandardError.ReadToEnd()
  $proc.WaitForExit()
  if ($proc.ExitCode -ne 0) {
    Remove-Item -Path $backupFile -Force -ErrorAction SilentlyContinue
    throw "docker exec pg_dump failed (exit $($proc.ExitCode)): $stderr"
  }
} elseif (Get-Command pg_dump -ErrorAction SilentlyContinue) {
  pg_dump -h localhost -p 5432 -U $DbUser -d $DbName --clean --if-exists --no-owner -f $backupFile
  if ($LASTEXITCODE -ne 0) {
    Remove-Item -Path $backupFile -Force -ErrorAction SilentlyContinue
    throw "pg_dump failed with exit code $LASTEXITCODE"
  }
} else {
  throw "Neither docker nor pg_dump was found in PATH."
}

Write-Host "Backup completed successfully: $backupFile"
Write-Host "To restore: Get-Content -Raw -Encoding UTF8 '$backupFile' | docker exec -i $ContainerName psql -U $DbUser -d $DbName"
