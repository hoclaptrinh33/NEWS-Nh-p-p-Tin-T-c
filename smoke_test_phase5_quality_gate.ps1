param(
    [switch]$SkipSecurity,
    [switch]$SkipE2E,
    [switch]$FailFast,
    [string]$ReportPath = 'phase5_quality_report.json'
)

$ErrorActionPreference = 'Stop'

function Invoke-Step {
    param(
        [Parameter(Mandatory = $true)][string]$Name,
        [Parameter(Mandatory = $true)][string[]]$Arguments,
        [Parameter(Mandatory = $true)][string]$LogFilePath
    )

    $startedAt = Get-Date
    $exitCode = 0
    $previousErrorActionPreference = $ErrorActionPreference

    try {
        $ErrorActionPreference = 'Continue'
        & npm.cmd @Arguments 2>&1 | Tee-Object -FilePath $LogFilePath | Out-Host
        $exitCode = $LASTEXITCODE
    }
    catch {
        if ($LASTEXITCODE -ne $null -and $LASTEXITCODE -ne 0) {
            $exitCode = $LASTEXITCODE
        }
        else {
            $exitCode = 1
            "Unexpected error: $($_.Exception.Message)" | Out-File -FilePath $LogFilePath -Append
        }
    }
    finally {
        $ErrorActionPreference = $previousErrorActionPreference
    }

    $endedAt = Get-Date
    $durationSeconds = [Math]::Round(($endedAt - $startedAt).TotalSeconds, 2)

    return [pscustomobject]@{
        name            = $Name
        command         = "npm $($Arguments -join ' ')"
        startedAt       = $startedAt.ToString('o')
        endedAt         = $endedAt.ToString('o')
        durationSeconds = $durationSeconds
        exitCode        = $exitCode
        result          = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
        logFile         = $LogFilePath
    }
}

$rootPath = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
Set-Location $rootPath

$timestamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$logDir = Join-Path $rootPath 'phase5_logs'
if (-not (Test-Path $logDir)) {
    New-Item -Path $logDir -ItemType Directory | Out-Null
}

$plannedSteps = @(
    [pscustomobject]@{ name = 'quality:phase5'; args = @('run', 'quality:phase5'); skip = $false },
    [pscustomobject]@{ name = 'test:unit'; args = @('run', 'test:unit'); skip = $false },
    [pscustomobject]@{ name = 'test:integration'; args = @('run', 'test:integration'); skip = $false },
    [pscustomobject]@{ name = 'test:coverage:critical'; args = @('run', 'test:coverage:critical'); skip = $false },
    [pscustomobject]@{ name = 'security:audit'; args = @('run', 'security:audit'); skip = [bool]$SkipSecurity },
    [pscustomobject]@{ name = 'test:e2e:web'; args = @('run', 'test:e2e:web'); skip = [bool]$SkipE2E }
)

$results = New-Object System.Collections.Generic.List[object]

foreach ($step in $plannedSteps) {
    if ($step.skip) {
        $results.Add([pscustomobject]@{
                name            = $step.name
                command         = "npm $($step.args -join ' ')"
                startedAt       = $null
                endedAt         = $null
                durationSeconds = 0
                exitCode        = 0
                result          = 'SKIPPED'
                logFile         = $null
            })
        continue
    }

    $logFile = Join-Path $logDir ("{0}_{1}.log" -f $timestamp, ($step.name -replace ':', '_'))
    $stepResult = Invoke-Step -Name $step.name -Arguments $step.args -LogFilePath $logFile
    $results.Add($stepResult)

    if ($FailFast -and $stepResult.exitCode -ne 0) {
        break
    }
}

$failedCount = @($results | Where-Object { $_.result -eq 'FAIL' }).Count
$skippedCount = @($results | Where-Object { $_.result -eq 'SKIPPED' }).Count
$totalDuration = [Math]::Round((@($results | Measure-Object -Property durationSeconds -Sum).Sum), 2)

$summary = [pscustomobject]@{
    generatedAt          = (Get-Date).ToString('o')
    rootPath             = $rootPath
    totalSteps           = $results.Count
    failedSteps          = $failedCount
    skippedSteps         = $skippedCount
    totalDurationSeconds = $totalDuration
    steps                = $results
}

$reportFullPath = if ([System.IO.Path]::IsPathRooted($ReportPath)) {
    $ReportPath
}
else {
    Join-Path $rootPath $ReportPath
}

$summary | ConvertTo-Json -Depth 6 | Out-File -FilePath $reportFullPath -Encoding utf8

"===PHASE5_QUALITY_GATE_REPORT==="
$results | Select-Object name, result, exitCode, durationSeconds, logFile | Format-Table -AutoSize | Out-String
"REPORT_FILE=$reportFullPath"
"TOTAL_DURATION_SECONDS=$totalDuration"
"FAILED_STEPS=$failedCount"
"SKIPPED_STEPS=$skippedCount"

if ($failedCount -gt 0) {
    exit 1
}

exit 0
