# ============================================================
# Make all your GitHub repositories private
# ============================================================
# Prerequisites:
#   1. GitHub CLI installed (already done: gh v2.81.0)
#   2. Authenticated:  run  `gh auth login`  once and follow prompts
#      OR set env var: $env:GH_TOKEN = "ghp_yourPersonalAccessToken"
#         (token needs the "repo" scope)
#
# Usage:
#   PS> .\make-repos-private.ps1                # list + privatize ALL public repos
#   PS> .\make-repos-private.ps1 -DryRun        # only list, no changes
#   PS> .\make-repos-private.ps1 -Only "skin"   # only repos whose name contains "skin"
# ============================================================

param(
  [switch]$DryRun,
  [string]$Only = ""
)

# 1. Verify gh is authenticated
$status = gh auth status 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host "ERROR: gh CLI is not authenticated." -ForegroundColor Red
  Write-Host "Run:  gh auth login   (choose GitHub.com, HTTPS, browser)"  -ForegroundColor Yellow
  Write-Host "  OR:  `$env:GH_TOKEN = 'ghp_xxx';  then re-run this script" -ForegroundColor Yellow
  exit 1
}

# 2. Get current username
$me = gh api user --jq .login
Write-Host "Authenticated as: $me`n" -ForegroundColor Green

# 3. List all repos owned by the user
Write-Host "Fetching your repositories..." -ForegroundColor Cyan
$repos = gh repo list $me --limit 1000 --json name,nameWithOwner,visibility,isPrivate `
  | ConvertFrom-Json

if ($Only) {
  $repos = $repos | Where-Object { $_.name -match $Only }
}

Write-Host ("Found {0} repo(s):" -f $repos.Count) -ForegroundColor Cyan
$repos | ForEach-Object {
  $tag = if ($_.isPrivate) { "[PRIVATE]" } else { "[PUBLIC ]" }
  Write-Host "  $tag $($_.nameWithOwner)"
}
Write-Host ""

# 4. Filter to public ones only
$public = $repos | Where-Object { -not $_.isPrivate }
if ($public.Count -eq 0) {
  Write-Host "All repos are already private. Nothing to do." -ForegroundColor Green
  exit 0
}

Write-Host ("Will privatize {0} public repo(s)." -f $public.Count) -ForegroundColor Yellow
if ($DryRun) {
  Write-Host "DryRun mode: no changes made." -ForegroundColor Yellow
  exit 0
}

# 5. Privatize each
$ok = 0; $fail = 0
foreach ($r in $public) {
  Write-Host "-> $($r.nameWithOwner) ..." -NoNewline
  gh repo edit $r.nameWithOwner --visibility private --accept-visibility-change-consequences 2>&1 | Out-Null
  if ($LASTEXITCODE -eq 0) {
    Write-Host " OK" -ForegroundColor Green
    $ok++
  } else {
    Write-Host " FAIL" -ForegroundColor Red
    $fail++
  }
}

Write-Host ""
Write-Host ("Done. Success: {0}   Failed: {1}" -f $ok, $fail) -ForegroundColor Cyan
Write-Host ""
Write-Host "NOTE: If a repo was connected to Vercel/Railway/Netlify via a GitHub" -ForegroundColor Yellow
Write-Host "App integration, making it private may break auto-deploys until you" -ForegroundColor Yellow
Write-Host "re-authorize the integration to access private repos." -ForegroundColor Yellow
