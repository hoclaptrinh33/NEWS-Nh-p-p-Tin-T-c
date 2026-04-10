$ErrorActionPreference='Stop'
function Invoke-ApiRequest {
  param(
    [Parameter(Mandatory=$true)][string]$Method,
    [Parameter(Mandatory=$true)][string]$Uri,
    [Microsoft.PowerShell.Commands.WebRequestSession]$Session,
    [hashtable]$Headers,
    [object]$Body,
    [string]$ContentType
  )
  try {
    $params = @{ Uri=$Uri; Method=$Method; UseBasicParsing=$true; TimeoutSec=15 }
    if ($PSBoundParameters.ContainsKey('Session') -and $Session) { $params.WebSession = $Session }
    if ($PSBoundParameters.ContainsKey('Headers') -and $Headers) { $params.Headers = $Headers }
    if ($PSBoundParameters.ContainsKey('ContentType') -and $ContentType) { $params.ContentType = $ContentType }
    if ($PSBoundParameters.ContainsKey('Body')) { $params.Body = $Body }
    $resp = Invoke-WebRequest @params
    return [pscustomobject]@{ StatusCode=[int]$resp.StatusCode; Content=$resp.Content; Error=$null }
  } catch {
    if ($_.Exception.Response) {
      $code = [int]$_.Exception.Response.StatusCode
      $reader = New-Object IO.StreamReader($_.Exception.Response.GetResponseStream())
      $content = $reader.ReadToEnd()
      return [pscustomobject]@{ StatusCode=$code; Content=$content; Error=$null }
    }
    return [pscustomobject]@{ StatusCode=$null; Content=$null; Error=$_.Exception.Message }
  }
}
function Try-Json {
  param([string]$Text)
  if ([string]::IsNullOrWhiteSpace($Text)) { return $null }
  try { return $Text | ConvertFrom-Json } catch { return $null }
}
function Get-Label {
  param([bool]$Pass)
  if ($Pass) { return 'PASS' }
  return 'FAIL'
}
$base='http://localhost:38789/v1'
$rows = New-Object System.Collections.Generic.List[object]

$health = Invoke-ApiRequest -Method 'Get' -Uri "$base/health"
$healthPass = ($health.StatusCode -eq 200)
$rows.Add([pscustomobject]@{ Endpoint='GET /v1/health'; StatusCode=$health.StatusCode; Expected='200'; Result=(Get-Label $healthPass) })

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$csrf = Invoke-ApiRequest -Method 'Get' -Uri "$base/auth/csrf" -Session $session
$csrfJson = Try-Json -Text $csrf.Content
$csrfToken = $null
if ($csrfJson -and $csrfJson.data -and $csrfJson.data.csrfToken) { $csrfToken = [string]$csrfJson.data.csrfToken }
$csrfPass = ($csrf.StatusCode -eq 200 -and -not [string]::IsNullOrWhiteSpace($csrfToken))
$rows.Add([pscustomobject]@{ Endpoint='GET /v1/auth/csrf'; StatusCode=$csrf.StatusCode; Expected='200 + csrfToken'; Result=(Get-Label $csrfPass) })

$loginBody='{"email":"writer@nhipdaptintuc.local","password":"ChangeMe123!"}'
$loginHeaders=@{}
if ($csrfToken) { $loginHeaders['x-csrf-token']=$csrfToken }
$login = Invoke-ApiRequest -Method 'Post' -Uri "$base/auth/login" -Session $session -Headers $loginHeaders -Body $loginBody -ContentType 'application/json'
$loginJson = Try-Json -Text $login.Content
$loginSuccessFlag = $false
if ($loginJson -and $loginJson.success -eq $true) { $loginSuccessFlag = $true }
$loginPass = (($login.StatusCode -in 200,201) -and ($loginSuccessFlag -or -not $loginJson))
$rows.Add([pscustomobject]@{ Endpoint='POST /v1/auth/login'; StatusCode=$login.StatusCode; Expected='200/201 + success'; Result=(Get-Label $loginPass) })

$bodyText = ('Đây là nội dung kiểm tra smoke test phase một. ' * 8).Trim()
$articlePayload = @{ title='Bài kiểm tra smoke test phase một'; body=$bodyText; categoryIds=@(1) } | ConvertTo-Json -Depth 5

$articleA = Invoke-ApiRequest -Method 'Post' -Uri "$base/cms/articles" -Session $session -Body $articlePayload -ContentType 'application/json'
$articleAPass = ($articleA.StatusCode -eq 403)
$rows.Add([pscustomobject]@{ Endpoint='POST /v1/cms/articles (Case A: no x-csrf-token)'; StatusCode=$articleA.StatusCode; Expected='403'; Result=(Get-Label $articleAPass) })

$articleBHeaders=@{}
if ($csrfToken) { $articleBHeaders['x-csrf-token']=$csrfToken }
$articleB = Invoke-ApiRequest -Method 'Post' -Uri "$base/cms/articles" -Session $session -Headers $articleBHeaders -Body $articlePayload -ContentType 'application/json'
$articleBJson = Try-Json -Text $articleB.Content
$articleBSuccessFlag = $false
if ($articleBJson -and $articleBJson.success -eq $true) { $articleBSuccessFlag = $true }
$articleBPass = (($articleB.StatusCode -in 200,201) -or $articleBSuccessFlag)
$rows.Add([pscustomobject]@{ Endpoint='POST /v1/cms/articles (Case B: valid x-csrf-token)'; StatusCode=$articleB.StatusCode; Expected='200/201 or success=true'; Result=(Get-Label $articleBPass) })

$logoutHeaders=@{}
if ($csrfToken) { $logoutHeaders['x-csrf-token']=$csrfToken }
$logout = Invoke-ApiRequest -Method 'Post' -Uri "$base/auth/logout" -Session $session -Headers $logoutHeaders
$logoutJson = Try-Json -Text $logout.Content
$logoutSuccessFlag = $false
if ($logoutJson -and $logoutJson.success -eq $true) { $logoutSuccessFlag = $true }
$logoutPass = (($logout.StatusCode -in 200,201) -and ($logoutSuccessFlag -or -not $logoutJson))
$rows.Add([pscustomobject]@{ Endpoint='POST /v1/auth/logout'; StatusCode=$logout.StatusCode; Expected='200/201 + success'; Result=(Get-Label $logoutPass) })

$cookieUri = [Uri]'http://localhost:38789'
$cookies = $session.Cookies.GetCookies($cookieUri)
$cookieNames = @($cookies | ForEach-Object { $_.Name })
$cookieNote = if ($cookieNames.Count -gt 0 -and $loginPass -and $articleBPass) { 'Cookie session hoạt động (đăng nhập + gọi endpoint có quyền thành công).' } else { 'Cookie session có dấu hiệu không ổn định.' }

$shortToken = if ($csrfToken -and $csrfToken.Length -ge 12) { '{0}...{1}' -f $csrfToken.Substring(0,8), $csrfToken.Substring($csrfToken.Length-4,4) } elseif ($csrfToken) { $csrfToken } else { '<null>' }

'===SMOKE_TEST_REPORT==='
$rows | Select-Object Endpoint,StatusCode,Expected,Result | Format-Table -AutoSize | Out-String
"CSRF_TOKEN_SHORT=$shortToken"
"COOKIE_NAMES=$($cookieNames -join ',')"
"COOKIE_NOTE=$cookieNote"
if (-not $articleAPass) {
  "FAIL_REASON_CASE_A=Expected 403 khi thiếu x-csrf-token nhưng nhận $($articleA.StatusCode). Khả năng guard CSRF chưa áp dụng cho route này hoặc cấu hình cho phép request không có header."
  if ($articleA.Content) { "FAIL_BODY_CASE_A=$($articleA.Content)" }
}
if (-not $articleBPass) {
  "FAIL_REASON_CASE_B=Case B thất bại với status $($articleB.StatusCode)."
  if ($articleB.Content) { "FAIL_BODY_CASE_B=$($articleB.Content)" }
}
if (-not $logoutPass) {
  "FAIL_REASON_LOGOUT=Logout thất bại với status $($logout.StatusCode)."
  if ($logout.Content) { "FAIL_BODY_LOGOUT=$($logout.Content)" }
}
