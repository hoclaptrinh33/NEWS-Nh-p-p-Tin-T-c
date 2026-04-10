param(
    [string]$BaseUrl = 'http://localhost:38789/v1',
    [switch]$UseRunningServices,
    [switch]$SkipInfra,
    [switch]$SkipMigrate
)

$ErrorActionPreference = 'Stop'

function Invoke-ApiRequest {
    param(
        [Parameter(Mandatory = $true)][string]$Method,
        [Parameter(Mandatory = $true)][string]$Uri,
        [Microsoft.PowerShell.Commands.WebRequestSession]$Session,
        [hashtable]$Headers,
        [object]$Body,
        [string]$ContentType
    )

    try {
        $params = @{ Uri = $Uri; Method = $Method; UseBasicParsing = $true; TimeoutSec = 20 }
        if ($PSBoundParameters.ContainsKey('Session') -and $Session) { $params.WebSession = $Session }
        if ($PSBoundParameters.ContainsKey('Headers') -and $Headers) { $params.Headers = $Headers }
        if ($PSBoundParameters.ContainsKey('ContentType') -and $ContentType) { $params.ContentType = $ContentType }
        if ($PSBoundParameters.ContainsKey('Body')) { $params.Body = $Body }

        $resp = Invoke-WebRequest @params
        return [pscustomobject]@{ StatusCode = [int]$resp.StatusCode; Content = $resp.Content; Error = $null }
    }
    catch {
        if ($_.Exception.Response) {
            $code = [int]$_.Exception.Response.StatusCode
            $reader = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
            $content = $reader.ReadToEnd()
            return [pscustomobject]@{ StatusCode = $code; Content = $content; Error = $null }
        }

        return [pscustomobject]@{ StatusCode = $null; Content = $null; Error = $_.Exception.Message }
    }
}

function Try-Json {
    param([string]$Text)

    if ([string]::IsNullOrWhiteSpace($Text)) { return $null }
    try { return $Text | ConvertFrom-Json } catch { return $null }
}

function Wait-ForApiHealth {
    param(
        [Parameter(Mandatory = $true)][string]$BaseUrl,
        [int]$TimeoutSec = 120
    )

    $deadline = (Get-Date).AddSeconds($TimeoutSec)
    while ((Get-Date) -lt $deadline) {
        $healthResp = Invoke-ApiRequest -Method 'GET' -Uri "$BaseUrl/health"
        if ($healthResp.StatusCode -eq 200) {
            return $true
        }

        Start-Sleep -Seconds 2
    }

    return $false
}

function Get-CsrfToken {
    param(
        [Parameter(Mandatory = $true)][string]$BaseUrl,
        [Parameter(Mandatory = $true)][Microsoft.PowerShell.Commands.WebRequestSession]$Session
    )

    $csrfResp = Invoke-ApiRequest -Method 'GET' -Uri "$BaseUrl/auth/csrf" -Session $Session
    $csrfJson = Try-Json -Text $csrfResp.Content

    if ($csrfResp.StatusCode -ne 200 -or -not $csrfJson -or -not $csrfJson.data -or [string]::IsNullOrWhiteSpace($csrfJson.data.csrfToken)) {
        throw 'Could not get CSRF token.'
    }

    return [string]$csrfJson.data.csrfToken
}

$rootPath = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }

$apiProcess = $null
$workerProcess = $null
$adminSession = $null
$writerSession = $null
$adminHeaders = $null
$createdCategoryId = $null
$createdArticleId = $null

$report = [ordered]@{
    apiHealthy     = $false
    workerStarted  = $false
    articleId      = $null
    publishStatus  = $null
    highlightFound = $false
    highlightKey   = $null
    highlightItem  = $null
}

try {
    Set-Location $rootPath

    if (-not $UseRunningServices) {
        if (-not $SkipInfra) {
            Write-Host '[phase4] Bring up postgres/redis/ollama containers...'
            & docker compose up -d postgres redis ollama | Out-Host
            if ($LASTEXITCODE -ne 0) {
                throw 'Could not start infrastructure containers.'
            }
        }

        if (-not $SkipMigrate) {
            Write-Host '[phase4] Apply database migrations (deploy mode)...'
            & npm --workspace @news/cms-api exec -- dotenv -e ../../.env -o -- prisma migrate deploy --schema prisma/schema.prisma | Out-Host
            if ($LASTEXITCODE -ne 0) {
                throw 'Database migration deploy failed.'
            }
        }

        $apiStdOut = Join-Path $rootPath 'phase4_api.out.log'
        $apiStdErr = Join-Path $rootPath 'phase4_api.err.log'
        $workerStdOut = Join-Path $rootPath 'phase4_worker.out.log'
        $workerStdErr = Join-Path $rootPath 'phase4_worker.err.log'

        foreach ($logFile in @($apiStdOut, $apiStdErr, $workerStdOut, $workerStdErr)) {
            if (Test-Path $logFile) {
                Remove-Item $logFile -Force
            }
        }

        Write-Host '[phase4] Start npm run dev:api...'
        $apiProcess = Start-Process -FilePath 'npm.cmd' -ArgumentList 'run', 'dev:api' -WorkingDirectory $rootPath -PassThru -RedirectStandardOutput $apiStdOut -RedirectStandardError $apiStdErr

        Write-Host '[phase4] Start npm run dev:workers...'
        $workerProcess = Start-Process -FilePath 'npm.cmd' -ArgumentList 'run', 'dev:workers' -WorkingDirectory $rootPath -PassThru -RedirectStandardOutput $workerStdOut -RedirectStandardError $workerStdErr
        $report.workerStarted = $true

        Write-Host '[phase4] Wait for API health endpoint...'
        if (-not (Wait-ForApiHealth -BaseUrl $BaseUrl -TimeoutSec 120)) {
            throw 'API did not become healthy in time.'
        }
        $report.apiHealthy = $true
    }
    else {
        Write-Host '[phase4] Use already running API and workers...'
        if (-not (Wait-ForApiHealth -BaseUrl $BaseUrl -TimeoutSec 120)) {
            throw 'Running API did not pass health check in time.'
        }
        $report.apiHealthy = $true
        $report.workerStarted = $true
    }

    $adminSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
    $writerSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession

    $adminCsrf = Get-CsrfToken -BaseUrl $BaseUrl -Session $adminSession
    $adminHeaders = @{ 'x-csrf-token' = $adminCsrf }
    $adminLoginBody = '{"email":"admin@nhipdaptintuc.local","password":"ChangeMe123!"}'
    $adminLoginResp = Invoke-ApiRequest -Method 'POST' -Uri "$BaseUrl/auth/login" -Session $adminSession -Headers $adminHeaders -Body $adminLoginBody -ContentType 'application/json'
    $adminLoginJson = Try-Json -Text $adminLoginResp.Content
    if (-not (($adminLoginResp.StatusCode -in 200, 201) -and $adminLoginJson -and $adminLoginJson.success -eq $true)) {
        throw "Admin login failed. Status: $($adminLoginResp.StatusCode)"
    }

    $categoryName = "phase4-worker-redis-$(Get-Date -Format yyyyMMddHHmmss)"
    $createCategoryBody = @{ name = $categoryName } | ConvertTo-Json
    $createCategoryResp = Invoke-ApiRequest -Method 'POST' -Uri "$BaseUrl/cms/categories" -Session $adminSession -Headers $adminHeaders -Body $createCategoryBody -ContentType 'application/json'
    $createCategoryJson = Try-Json -Text $createCategoryResp.Content
    if (-not ($createCategoryJson -and $createCategoryJson.success -eq $true -and $createCategoryJson.data -and $createCategoryJson.data.id)) {
        throw "Category create failed. Status: $($createCategoryResp.StatusCode)"
    }
    $createdCategoryId = [string]$createCategoryJson.data.id

    $writerCsrf = Get-CsrfToken -BaseUrl $BaseUrl -Session $writerSession
    $writerHeaders = @{ 'x-csrf-token' = $writerCsrf }
    $writerLoginBody = '{"email":"writer@nhipdaptintuc.local","password":"ChangeMe123!"}'
    $writerLoginResp = Invoke-ApiRequest -Method 'POST' -Uri "$BaseUrl/auth/login" -Session $writerSession -Headers $writerHeaders -Body $writerLoginBody -ContentType 'application/json'
    $writerLoginJson = Try-Json -Text $writerLoginResp.Content
    if (-not (($writerLoginResp.StatusCode -in 200, 201) -and $writerLoginJson -and $writerLoginJson.success -eq $true)) {
        throw "Writer login failed. Status: $($writerLoginResp.StatusCode)"
    }

    $bodyText = ('phase4 worker redis integration smoke body sentence. ' * 240).Trim()
    $createArticlePayload = @{
        title       = 'Phase4 worker redis integration smoke article with long title'
        body        = $bodyText
        categoryIds = @([int]$createdCategoryId)
    } | ConvertTo-Json -Depth 5

    $createArticleResp = Invoke-ApiRequest -Method 'POST' -Uri "$BaseUrl/cms/articles" -Session $writerSession -Headers $writerHeaders -Body $createArticlePayload -ContentType 'application/json'
    $createArticleJson = Try-Json -Text $createArticleResp.Content
    if (-not ($createArticleJson -and $createArticleJson.success -eq $true -and $createArticleJson.data -and $createArticleJson.data.id)) {
        throw "Article create failed. Status: $($createArticleResp.StatusCode)"
    }

    $createdArticleId = [string]$createArticleJson.data.id
    $report.articleId = $createdArticleId

    $submitResp = Invoke-ApiRequest -Method 'POST' -Uri "$BaseUrl/cms/articles/$createdArticleId/submit" -Session $writerSession -Headers $writerHeaders -Body '{}' -ContentType 'application/json'
    $submitJson = Try-Json -Text $submitResp.Content
    if (-not (($submitResp.StatusCode -in 200, 201) -and $submitJson -and $submitJson.success -eq $true -and [string]$submitJson.data.workflowStatus -eq 'PENDING_REVIEW')) {
        throw "Submit failed. Status: $($submitResp.StatusCode)"
    }

    $approveResp = Invoke-ApiRequest -Method 'POST' -Uri "$BaseUrl/cms/articles/$createdArticleId/approve" -Session $adminSession -Headers $adminHeaders -Body '{}' -ContentType 'application/json'
    $approveJson = Try-Json -Text $approveResp.Content
    if (-not (($approveResp.StatusCode -in 200, 201) -and $approveJson -and $approveJson.success -eq $true -and [string]$approveJson.data.workflowStatus -eq 'APPROVED')) {
        throw "Approve failed. Status: $($approveResp.StatusCode)"
    }

    $publishResp = Invoke-ApiRequest -Method 'POST' -Uri "$BaseUrl/cms/articles/$createdArticleId/publish" -Session $adminSession -Headers $adminHeaders -Body '{}' -ContentType 'application/json'
    $publishJson = Try-Json -Text $publishResp.Content
    if (-not (($publishResp.StatusCode -in 200, 201) -and $publishJson -and $publishJson.success -eq $true -and [string]$publishJson.data.workflowStatus -eq 'PUBLISHED')) {
        throw "Publish failed. Status: $($publishResp.StatusCode)"
    }

    $report.publishStatus = [string]$publishJson.data.workflowStatus

    Write-Host '[phase4] Wait for worker output in Redis highlights cache...'
    $deadline = (Get-Date).AddSeconds(150)

    while ((Get-Date) -lt $deadline -and -not $report.highlightFound) {
        $keysRaw = & docker compose exec -T redis redis-cli --raw KEYS "public:home:highlights:*:latest"
        $keys = @($keysRaw -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_ })

        foreach ($key in $keys) {
            $valueText = & docker compose exec -T redis redis-cli --raw GET $key
            if ([string]::IsNullOrWhiteSpace($valueText)) {
                continue
            }

            $items = Try-Json -Text $valueText
            if (-not $items) {
                continue
            }

            $matchedItems = @($items | Where-Object { [string]$_.articleId -eq $createdArticleId })
            if ($matchedItems.Count -gt 0) {
                $report.highlightFound = $true
                $report.highlightKey = $key
                $report.highlightItem = $matchedItems[0]
                break
            }
        }

        if (-not $report.highlightFound) {
            Start-Sleep -Seconds 3
        }
    }

    Write-Host '===PHASE4_WORKER_REDIS_REPORT===' -ForegroundColor Cyan
    $report | ConvertTo-Json -Depth 8 | Out-Host

    if (-not $report.highlightFound) {
        throw 'Highlight entry was not found in Redis cache within timeout.'
    }

    Write-Host '[phase4] SUCCESS: worker processed publish flow and highlights cache contains the article.' -ForegroundColor Green
}
finally {
    if ($createdArticleId -and $adminSession -and $adminHeaders) {
        try {
            Invoke-ApiRequest -Method 'DELETE' -Uri "$BaseUrl/cms/articles/$createdArticleId" -Session $adminSession -Headers $adminHeaders | Out-Null
        }
        catch {
            Write-Host "[phase4] Cleanup warning: could not delete article $createdArticleId"
        }
    }

    if ($createdCategoryId -and $adminSession -and $adminHeaders) {
        try {
            Invoke-ApiRequest -Method 'DELETE' -Uri "$BaseUrl/cms/categories/$createdCategoryId" -Session $adminSession -Headers $adminHeaders | Out-Null
        }
        catch {
            Write-Host "[phase4] Cleanup warning: could not delete category $createdCategoryId"
        }
    }

    if ($apiProcess -and -not $apiProcess.HasExited) {
        Stop-Process -Id $apiProcess.Id -Force
    }

    if ($workerProcess -and -not $workerProcess.HasExited) {
        Stop-Process -Id $workerProcess.Id -Force
    }
}
