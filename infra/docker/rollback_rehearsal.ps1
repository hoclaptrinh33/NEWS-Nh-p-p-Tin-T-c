param(
    [string]$ServiceName = 'postgres',
    [string]$BackupDirectory = 'backups/postgres',
    [string]$RehearsalDatabase = 'news_restore_rehearsal',
    [switch]$ExecuteRestore,
    [string]$ReportPath = 'phase5_rollback_rehearsal_report.json'
)

$ErrorActionPreference = 'Stop'

function Add-StepResult {
    param(
        [System.Collections.Generic.List[object]]$List,
        [string]$Name,
        [string]$Status,
        [string]$Details
    )

    $List.Add([pscustomobject]@{
        name = $Name
        status = $Status
        details = $Details
    }) | Out-Null
}

$rootPath = if ($PSScriptRoot) {
    Resolve-Path (Join-Path $PSScriptRoot '..\..')
} else {
    Resolve-Path '.'
}

Set-Location $rootPath

$dbUserFromEnv = [Environment]::GetEnvironmentVariable('POSTGRES_USER')
$dbUser = if ($dbUserFromEnv) { $dbUserFromEnv } else { 'news_user' }

$backupRoot = if ([System.IO.Path]::IsPathRooted($BackupDirectory)) {
    $BackupDirectory
} else {
    Join-Path $rootPath $BackupDirectory
}

$steps = New-Object System.Collections.Generic.List[object]
$failed = $false

if (-not (Test-Path $backupRoot)) {
    Add-StepResult -List $steps -Name 'backup_directory' -Status 'FAIL' -Details "Backup directory not found: $backupRoot"
    $failed = $true
} else {
    Add-StepResult -List $steps -Name 'backup_directory' -Status 'PASS' -Details "Backup directory found: $backupRoot"
}

$latestBackup = $null
if (-not $failed) {
    $latestBackup = Get-ChildItem -Path $backupRoot -Filter '*.dump' -File |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1

    if (-not $latestBackup) {
        Add-StepResult -List $steps -Name 'latest_backup' -Status 'FAIL' -Details 'No .dump backup file found.'
        $failed = $true
    } else {
        Add-StepResult -List $steps -Name 'latest_backup' -Status 'PASS' -Details "Using backup file: $($latestBackup.FullName)"
    }
}

if (-not $failed) {
    & docker compose ps $ServiceName | Out-Host
    if ($LASTEXITCODE -ne 0) {
        Add-StepResult -List $steps -Name 'service_status' -Status 'FAIL' -Details "Service '$ServiceName' is not available in docker compose."
        $failed = $true
    } else {
        Add-StepResult -List $steps -Name 'service_status' -Status 'PASS' -Details "Service '$ServiceName' is available."
    }
}

if (-not $failed -and $ExecuteRestore) {
    $containerBackupPath = "/tmp/$($latestBackup.Name)"
    $containerTargetPath = $ServiceName + ':' + $containerBackupPath

    & docker compose cp $latestBackup.FullName $containerTargetPath | Out-Host
    if ($LASTEXITCODE -ne 0) {
        Add-StepResult -List $steps -Name 'copy_backup_to_container' -Status 'FAIL' -Details 'Failed to copy backup file into postgres container.'
        $failed = $true
    } else {
        Add-StepResult -List $steps -Name 'copy_backup_to_container' -Status 'PASS' -Details 'Backup file copied into postgres container.'
    }

    if (-not $failed) {
        $dropCommand = "DROP DATABASE IF EXISTS $RehearsalDatabase;"
        & docker compose exec -T $ServiceName psql -U $dbUser -d postgres -c $dropCommand | Out-Host

        $createCommand = "CREATE DATABASE $RehearsalDatabase;"
        & docker compose exec -T $ServiceName psql -U $dbUser -d postgres -c $createCommand | Out-Host
        if ($LASTEXITCODE -ne 0) {
            Add-StepResult -List $steps -Name 'create_rehearsal_database' -Status 'FAIL' -Details "Could not create rehearsal database '$RehearsalDatabase'."
            $failed = $true
        } else {
            Add-StepResult -List $steps -Name 'create_rehearsal_database' -Status 'PASS' -Details "Created rehearsal database '$RehearsalDatabase'."
        }
    }

    if (-not $failed) {
        & docker compose exec -T $ServiceName pg_restore -U $dbUser -d $RehearsalDatabase $containerBackupPath | Out-Host
        if ($LASTEXITCODE -ne 0) {
            Add-StepResult -List $steps -Name 'restore_backup' -Status 'FAIL' -Details 'pg_restore failed.'
            $failed = $true
        } else {
            Add-StepResult -List $steps -Name 'restore_backup' -Status 'PASS' -Details 'Backup restored to rehearsal database.'
        }
    }

    if (-not $failed) {
        $tableCount = & docker compose exec -T $ServiceName psql -U $dbUser -d $RehearsalDatabase -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public';"
        Add-StepResult -List $steps -Name 'verify_restore' -Status 'PASS' -Details "Restored public tables: $($tableCount.Trim())"
    }

    & docker compose exec -T $ServiceName psql -U $dbUser -d postgres -c "DROP DATABASE IF EXISTS $RehearsalDatabase;" | Out-Host
    & docker compose exec -T $ServiceName rm -f $containerBackupPath | Out-Host
    Add-StepResult -List $steps -Name 'cleanup' -Status 'PASS' -Details "Dropped rehearsal database '$RehearsalDatabase' and removed temp dump."
}

if (-not $ExecuteRestore) {
    Add-StepResult -List $steps -Name 'dry_run_mode' -Status 'PASS' -Details 'Rollback rehearsal executed in dry-run mode. Use -ExecuteRestore to perform restore drill.'
}

$report = [pscustomobject]@{
    generatedAt = (Get-Date).ToString('o')
    executeRestore = [bool]$ExecuteRestore
    backupDirectory = $backupRoot
    rehearsalDatabase = $RehearsalDatabase
    success = -not $failed
    steps = $steps
}

$reportFullPath = if ([System.IO.Path]::IsPathRooted($ReportPath)) {
    $ReportPath
} else {
    Join-Path $rootPath $ReportPath
}

$report | ConvertTo-Json -Depth 6 | Out-File -FilePath $reportFullPath -Encoding utf8

"===ROLLBACK_REHEARSAL_RESULT==="
$report | ConvertTo-Json -Depth 6 | Out-Host
"REPORT_FILE=$reportFullPath"

if ($failed) {
    exit 1
}

exit 0
