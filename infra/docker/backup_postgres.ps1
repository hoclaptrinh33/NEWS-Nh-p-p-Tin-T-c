param(
    [string]$ServiceName = 'postgres',
    [string]$BackupDirectory = 'backups/postgres',
    [int]$RetentionDays = 14
)

$ErrorActionPreference = 'Stop'

$rootPath = if ($PSScriptRoot) {
    Resolve-Path (Join-Path $PSScriptRoot '..\..')
} else {
    Resolve-Path '.'
}

Set-Location $rootPath

$dbUserFromEnv = [Environment]::GetEnvironmentVariable('POSTGRES_USER')
$dbNameFromEnv = [Environment]::GetEnvironmentVariable('POSTGRES_DB')
$dbUser = if ($dbUserFromEnv) { $dbUserFromEnv } else { 'news_user' }
$dbName = if ($dbNameFromEnv) { $dbNameFromEnv } else { 'news_dev' }

$backupRoot = if ([System.IO.Path]::IsPathRooted($BackupDirectory)) {
    $BackupDirectory
} else {
    Join-Path $rootPath $BackupDirectory
}

if (-not (Test-Path $backupRoot)) {
    New-Item -Path $backupRoot -ItemType Directory | Out-Null
}

$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$backupFileName = "news_${dbName}_${timestamp}.dump"
$containerTmpPath = "/tmp/$backupFileName"
$containerSourcePath = $ServiceName + ':' + $containerTmpPath
$localBackupPath = Join-Path $backupRoot $backupFileName

Write-Host "[backup] Checking $ServiceName container..."
& docker compose ps $ServiceName | Out-Host
if ($LASTEXITCODE -ne 0) {
    throw "docker compose service '$ServiceName' is not available."
}

Write-Host "[backup] Creating dump in container..."
& docker compose exec -T $ServiceName pg_dump -U $dbUser -d $dbName -F c -f $containerTmpPath | Out-Host
if ($LASTEXITCODE -ne 0) {
    throw 'pg_dump failed.'
}

Write-Host "[backup] Copying dump to host..."
& docker compose cp $containerSourcePath $localBackupPath | Out-Host
if ($LASTEXITCODE -ne 0) {
    throw 'docker compose cp failed.'
}

Write-Host "[backup] Cleaning temporary dump in container..."
& docker compose exec -T $ServiceName rm -f $containerTmpPath | Out-Host

if ($RetentionDays -gt 0) {
    Write-Host "[backup] Applying retention policy: $RetentionDays days"
    Get-ChildItem -Path $backupRoot -Filter '*.dump' -File |
        Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$RetentionDays) } |
        ForEach-Object {
            Remove-Item $_.FullName -Force
            Write-Host "[backup] Removed old backup: $($_.Name)"
        }
}

$result = [pscustomobject]@{
    generatedAt = (Get-Date).ToString('o')
    service = $ServiceName
    database = $dbName
    backupFile = $localBackupPath
    retentionDays = $RetentionDays
}

"===BACKUP_POSTGRES_RESULT==="
$result | ConvertTo-Json -Depth 4 | Out-Host
