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
    $params = @{ Uri=$Uri; Method=$Method; UseBasicParsing=$true; TimeoutSec=20 }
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

function Resolve-CsrfToken {
  param(
    [string]$BaseUrl,
    [Microsoft.PowerShell.Commands.WebRequestSession]$Session
  )

  $csrfResp = Invoke-ApiRequest -Method 'GET' -Uri "$BaseUrl/auth/csrf" -Session $Session
  $csrfJson = Try-Json -Text $csrfResp.Content

  if ($csrfResp.StatusCode -ne 200 -or -not $csrfJson -or -not $csrfJson.data -or [string]::IsNullOrWhiteSpace($csrfJson.data.csrfToken)) {
    return [pscustomobject]@{ Success=$false; Token=$null; Response=$csrfResp }
  }

  return [pscustomobject]@{ Success=$true; Token=[string]$csrfJson.data.csrfToken; Response=$csrfResp }
}

function Get-Label {
  param([bool]$Pass)
  if ($Pass) { return 'PASS' }
  return 'FAIL'
}

$base = 'http://localhost:38789/v1'
$rows = New-Object System.Collections.Generic.List[object]

$adminSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$writerSession = New-Object Microsoft.PowerShell.Commands.WebRequestSession

$adminCsrf = Resolve-CsrfToken -BaseUrl $base -Session $adminSession
$rows.Add([pscustomobject]@{
  Endpoint = 'GET /v1/auth/csrf (admin session)'
  StatusCode = $adminCsrf.Response.StatusCode
  Expected = '200 + csrfToken'
  Result = (Get-Label $adminCsrf.Success)
})
if (-not $adminCsrf.Success) { throw 'Cannot get CSRF token for admin session.' }

$adminLoginBody = '{"email":"admin@nhipdaptintuc.local","password":"ChangeMe123!"}'
$adminLoginHeaders = @{ 'x-csrf-token' = $adminCsrf.Token }
$adminLoginResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/auth/login" -Session $adminSession -Headers $adminLoginHeaders -Body $adminLoginBody -ContentType 'application/json'
$adminLoginJson = Try-Json -Text $adminLoginResp.Content
$adminLoginPass = ($adminLoginResp.StatusCode -in 200,201) -and ($adminLoginJson.success -eq $true)
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/auth/login (admin)'
  StatusCode = $adminLoginResp.StatusCode
  Expected = '200/201 + success=true'
  Result = (Get-Label $adminLoginPass)
})
if (-not $adminLoginPass) { throw 'Admin login failed.' }

$categoryName = "Smoke test category phase2 $(Get-Date -Format yyyyMMddHHmmss)"
$createCategoryBody = @{ name = $categoryName } | ConvertTo-Json
$createCategoryResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/cms/categories" -Session $adminSession -Headers $adminLoginHeaders -Body $createCategoryBody -ContentType 'application/json'
$createCategoryJson = Try-Json -Text $createCategoryResp.Content
$categoryId = $null
if ($createCategoryJson -and $createCategoryJson.success -eq $true -and $createCategoryJson.data -and $createCategoryJson.data.id) {
  $categoryId = [string]$createCategoryJson.data.id
}
$createCategoryPass = ($createCategoryResp.StatusCode -in 200,201) -and -not [string]::IsNullOrWhiteSpace($categoryId)
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/cms/categories (admin)'
  StatusCode = $createCategoryResp.StatusCode
  Expected = '200/201 + category id'
  Result = (Get-Label $createCategoryPass)
})
if (-not $createCategoryPass) { throw 'Category creation failed.' }

$writerCsrf = Resolve-CsrfToken -BaseUrl $base -Session $writerSession
$rows.Add([pscustomobject]@{
  Endpoint = 'GET /v1/auth/csrf (writer session)'
  StatusCode = $writerCsrf.Response.StatusCode
  Expected = '200 + csrfToken'
  Result = (Get-Label $writerCsrf.Success)
})
if (-not $writerCsrf.Success) { throw 'Cannot get CSRF token for writer session.' }

$writerLoginBody = '{"email":"writer@nhipdaptintuc.local","password":"ChangeMe123!"}'
$writerHeaders = @{ 'x-csrf-token' = $writerCsrf.Token }
$writerLoginResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/auth/login" -Session $writerSession -Headers $writerHeaders -Body $writerLoginBody -ContentType 'application/json'
$writerLoginJson = Try-Json -Text $writerLoginResp.Content
$writerLoginPass = ($writerLoginResp.StatusCode -in 200,201) -and ($writerLoginJson.success -eq $true)
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/auth/login (writer)'
  StatusCode = $writerLoginResp.StatusCode
  Expected = '200/201 + success=true'
  Result = (Get-Label $writerLoginPass)
})
if (-not $writerLoginPass) { throw 'Writer login failed.' }

$articleBodyText = ('Phase two integration smoke test for article API behavior. ' * 12).Trim()
$createArticlePayload = @{
  title = "Smoke test article phase2 $(Get-Date -Format yyyyMMddHHmmss)"
  body = $articleBodyText
  categoryIds = @([int]$categoryId)
} | ConvertTo-Json -Depth 5

$createArticleResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/cms/articles" -Session $writerSession -Headers $writerHeaders -Body $createArticlePayload -ContentType 'application/json'
$createArticleJson = Try-Json -Text $createArticleResp.Content
$articleId = $null
if ($createArticleJson -and $createArticleJson.success -eq $true -and $createArticleJson.data -and $createArticleJson.data.id) {
  $articleId = [string]$createArticleJson.data.id
}
$createArticlePass = ($createArticleResp.StatusCode -in 200,201) -and -not [string]::IsNullOrWhiteSpace($articleId)
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/cms/articles (writer)'
  StatusCode = $createArticleResp.StatusCode
  Expected = '200/201 + article id'
  Result = (Get-Label $createArticlePass)
})
if (-not $createArticlePass) { throw 'Writer article creation failed.' }

$listArticlesResp = Invoke-ApiRequest -Method 'GET' -Uri "$base/cms/articles?page=1&pageSize=20" -Session $writerSession
$listArticlesJson = Try-Json -Text $listArticlesResp.Content
$listContainsArticle = $false
if ($listArticlesJson -and $listArticlesJson.success -eq $true -and $listArticlesJson.data -and $listArticlesJson.data.items) {
  $listContainsArticle = @($listArticlesJson.data.items | Where-Object { [string]$_.id -eq $articleId }).Count -gt 0
}
$listArticlesPass = ($listArticlesResp.StatusCode -eq 200) -and $listContainsArticle
$rows.Add([pscustomobject]@{
  Endpoint = 'GET /v1/cms/articles (writer)'
  StatusCode = $listArticlesResp.StatusCode
  Expected = '200 + created article present'
  Result = (Get-Label $listArticlesPass)
})

$getArticleResp = Invoke-ApiRequest -Method 'GET' -Uri "$base/cms/articles/$articleId" -Session $writerSession
$getArticleJson = Try-Json -Text $getArticleResp.Content
$getArticlePass = ($getArticleResp.StatusCode -eq 200) -and ($getArticleJson.success -eq $true) -and ([string]$getArticleJson.data.id -eq $articleId)
$rows.Add([pscustomobject]@{
  Endpoint = 'GET /v1/cms/articles/{id} (writer)'
  StatusCode = $getArticleResp.StatusCode
  Expected = '200 + matching article id'
  Result = (Get-Label $getArticlePass)
})

$writerListUsersResp = Invoke-ApiRequest -Method 'GET' -Uri "$base/cms/users" -Session $writerSession
$writerListUsersPass = ($writerListUsersResp.StatusCode -eq 403)
$rows.Add([pscustomobject]@{
  Endpoint = 'GET /v1/cms/users (writer)'
  StatusCode = $writerListUsersResp.StatusCode
  Expected = '403'
  Result = (Get-Label $writerListUsersPass)
})

$adminListUsersResp = Invoke-ApiRequest -Method 'GET' -Uri "$base/cms/users" -Session $adminSession
$adminListUsersJson = Try-Json -Text $adminListUsersResp.Content
$adminListUsersHasWriter = $false
$writerUserId = $null
if ($adminListUsersJson -and $adminListUsersJson.success -eq $true -and $adminListUsersJson.data) {
  $writerUsers = @($adminListUsersJson.data | Where-Object { [string]$_.email -eq 'writer@nhipdaptintuc.local' })
  $adminListUsersHasWriter = $writerUsers.Count -gt 0
  if ($adminListUsersHasWriter) {
    $writerUserId = [string]$writerUsers[0].id
  }
}
$adminListUsersPass = ($adminListUsersResp.StatusCode -eq 200) -and $adminListUsersHasWriter
$rows.Add([pscustomobject]@{
  Endpoint = 'GET /v1/cms/users (admin)'
  StatusCode = $adminListUsersResp.StatusCode
  Expected = '200 + include writer account'
  Result = (Get-Label $adminListUsersPass)
})

$manageRolesPass = $false
$manageRolesResp = $null
if (-not [string]::IsNullOrWhiteSpace($writerUserId)) {
  $manageRolesPayload = @{ roleCodes = @('writer') } | ConvertTo-Json -Depth 4
  $manageRolesResp = Invoke-ApiRequest -Method 'PATCH' -Uri "$base/cms/users/$writerUserId/roles" -Session $adminSession -Headers $adminLoginHeaders -Body $manageRolesPayload -ContentType 'application/json'
  $manageRolesJson = Try-Json -Text $manageRolesResp.Content
  $manageRolesHasWriter = $false
  if ($manageRolesJson -and $manageRolesJson.success -eq $true -and $manageRolesJson.data -and $manageRolesJson.data.roleCodes) {
    $manageRolesHasWriter = @($manageRolesJson.data.roleCodes | Where-Object { [string]$_ -eq 'writer' }).Count -gt 0
  }

  $manageRolesPass = ($manageRolesResp.StatusCode -in 200,201) -and $manageRolesHasWriter
}

$rows.Add([pscustomobject]@{
  Endpoint = 'PATCH /v1/cms/users/{id}/roles (admin)'
  StatusCode = if ($manageRolesResp) { $manageRolesResp.StatusCode } else { $null }
  Expected = '200/201 + role writer persisted'
  Result = (Get-Label $manageRolesPass)
})

$submitResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/cms/articles/$articleId/submit" -Session $writerSession -Headers $writerHeaders -Body '{}' -ContentType 'application/json'
$submitJson = Try-Json -Text $submitResp.Content
$submitPass = ($submitResp.StatusCode -in 200,201) -and ($submitJson.success -eq $true) -and ([string]$submitJson.data.workflowStatus -eq 'PENDING_REVIEW')
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/cms/articles/{id}/submit (writer)'
  StatusCode = $submitResp.StatusCode
  Expected = '200 + workflow=PENDING_REVIEW'
  Result = (Get-Label $submitPass)
})

$approveResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/cms/articles/$articleId/approve" -Session $adminSession -Headers $adminLoginHeaders -Body '{}' -ContentType 'application/json'
$approveJson = Try-Json -Text $approveResp.Content
$approvePass = ($approveResp.StatusCode -in 200,201) -and ($approveJson.success -eq $true) -and ([string]$approveJson.data.workflowStatus -eq 'APPROVED')
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/cms/articles/{id}/approve (admin)'
  StatusCode = $approveResp.StatusCode
  Expected = '200 + workflow=APPROVED'
  Result = (Get-Label $approvePass)
})

$publishResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/cms/articles/$articleId/publish" -Session $adminSession -Headers $adminLoginHeaders -Body '{}' -ContentType 'application/json'
$publishJson = Try-Json -Text $publishResp.Content
$publishPass = ($publishResp.StatusCode -in 200,201) -and ($publishJson.success -eq $true) -and ([string]$publishJson.data.workflowStatus -eq 'PUBLISHED')
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/cms/articles/{id}/publish (admin)'
  StatusCode = $publishResp.StatusCode
  Expected = '200 + workflow=PUBLISHED'
  Result = (Get-Label $publishPass)
})

$writerUnpublishResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/cms/articles/$articleId/unpublish" -Session $writerSession -Headers $writerHeaders -Body '{}' -ContentType 'application/json'
$writerUnpublishPass = ($writerUnpublishResp.StatusCode -eq 403)
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/cms/articles/{id}/unpublish (writer)'
  StatusCode = $writerUnpublishResp.StatusCode
  Expected = '403'
  Result = (Get-Label $writerUnpublishPass)
})

$adminUnpublishResp = Invoke-ApiRequest -Method 'POST' -Uri "$base/cms/articles/$articleId/unpublish" -Session $adminSession -Headers $adminLoginHeaders -Body '{}' -ContentType 'application/json'
$adminUnpublishJson = Try-Json -Text $adminUnpublishResp.Content
$adminUnpublishPass = ($adminUnpublishResp.StatusCode -in 200,201) -and ($adminUnpublishJson.success -eq $true) -and ([string]$adminUnpublishJson.data.workflowStatus -eq 'APPROVED')
$rows.Add([pscustomobject]@{
  Endpoint = 'POST /v1/cms/articles/{id}/unpublish (admin)'
  StatusCode = $adminUnpublishResp.StatusCode
  Expected = '200 + workflow=APPROVED'
  Result = (Get-Label $adminUnpublishPass)
})

$writerDeleteResp = Invoke-ApiRequest -Method 'DELETE' -Uri "$base/cms/articles/$articleId" -Session $writerSession -Headers $writerHeaders
$writerDeletePass = ($writerDeleteResp.StatusCode -eq 403)
$rows.Add([pscustomobject]@{
  Endpoint = 'DELETE /v1/cms/articles/{id} (writer)'
  StatusCode = $writerDeleteResp.StatusCode
  Expected = '403'
  Result = (Get-Label $writerDeletePass)
})

$adminDeleteResp = Invoke-ApiRequest -Method 'DELETE' -Uri "$base/cms/articles/$articleId" -Session $adminSession -Headers $adminLoginHeaders
$adminDeleteJson = Try-Json -Text $adminDeleteResp.Content
$adminDeletePass = ($adminDeleteResp.StatusCode -eq 200) -and ($adminDeleteJson.success -eq $true) -and ($adminDeleteJson.data.deleted -eq $true)
$rows.Add([pscustomobject]@{
  Endpoint = 'DELETE /v1/cms/articles/{id} (admin)'
  StatusCode = $adminDeleteResp.StatusCode
  Expected = '200 + deleted=true'
  Result = (Get-Label $adminDeletePass)
})

$getDeletedResp = Invoke-ApiRequest -Method 'GET' -Uri "$base/cms/articles/$articleId" -Session $adminSession
$getDeletedPass = ($getDeletedResp.StatusCode -eq 404)
$rows.Add([pscustomobject]@{
  Endpoint = 'GET /v1/cms/articles/{id} after delete (admin)'
  StatusCode = $getDeletedResp.StatusCode
  Expected = '404'
  Result = (Get-Label $getDeletedPass)
})

$deleteCategoryResp = Invoke-ApiRequest -Method 'DELETE' -Uri "$base/cms/categories/$categoryId" -Session $adminSession -Headers $adminLoginHeaders
$deleteCategoryJson = Try-Json -Text $deleteCategoryResp.Content
$deleteCategoryPass = ($deleteCategoryResp.StatusCode -eq 200) -and ($deleteCategoryJson.success -eq $true)
$rows.Add([pscustomobject]@{
  Endpoint = 'DELETE /v1/cms/categories/{id} cleanup (admin)'
  StatusCode = $deleteCategoryResp.StatusCode
  Expected = '200 + success=true'
  Result = (Get-Label $deleteCategoryPass)
})

"===SMOKE_TEST_PHASE2_ARTICLES_REPORT==="
$rows | Select-Object Endpoint,StatusCode,Expected,Result | Format-Table -AutoSize | Out-String

if (-not $listArticlesPass) {
  "FAIL_DETAIL_LIST_RESPONSE=$($listArticlesResp.Content)"
}
if (-not $getArticlePass) {
  "FAIL_DETAIL_GET_RESPONSE=$($getArticleResp.Content)"
}
if (-not $writerListUsersPass) {
  "FAIL_DETAIL_WRITER_USERS_RESPONSE=$($writerListUsersResp.Content)"
}
if (-not $adminListUsersPass) {
  "FAIL_DETAIL_ADMIN_USERS_RESPONSE=$($adminListUsersResp.Content)"
}
if (-not $manageRolesPass -and $manageRolesResp) {
  "FAIL_DETAIL_MANAGE_ROLES_RESPONSE=$($manageRolesResp.Content)"
}
if (-not $submitPass) {
  "FAIL_DETAIL_SUBMIT_RESPONSE=$($submitResp.Content)"
}
if (-not $approvePass) {
  "FAIL_DETAIL_APPROVE_RESPONSE=$($approveResp.Content)"
}
if (-not $publishPass) {
  "FAIL_DETAIL_PUBLISH_RESPONSE=$($publishResp.Content)"
}
if (-not $writerUnpublishPass) {
  "FAIL_DETAIL_WRITER_UNPUBLISH_RESPONSE=$($writerUnpublishResp.Content)"
}
if (-not $adminUnpublishPass) {
  "FAIL_DETAIL_ADMIN_UNPUBLISH_RESPONSE=$($adminUnpublishResp.Content)"
}
if (-not $writerDeletePass) {
  "FAIL_DETAIL_WRITER_DELETE_RESPONSE=$($writerDeleteResp.Content)"
}
if (-not $adminDeletePass) {
  "FAIL_DETAIL_ADMIN_DELETE_RESPONSE=$($adminDeleteResp.Content)"
}
if (-not $getDeletedPass) {
  "FAIL_DETAIL_GET_DELETED_RESPONSE=$($getDeletedResp.Content)"
}
if (-not $deleteCategoryPass) {
  "FAIL_DETAIL_CATEGORY_CLEANUP_RESPONSE=$($deleteCategoryResp.Content)"
}
