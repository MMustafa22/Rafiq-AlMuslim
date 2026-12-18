param(
  [string]$Root = (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)),
  [switch]$SkipChrome
)
# Full release gate before publishing:
#   1) preflight.mjs      (version + SW lists + certificate + zipalign + RELEASE.json)
#   2) verify-bundles.ps1 (4 archives vs APK web content)
#   3) Chrome tests       (auto npm install when needed)
$ErrorActionPreference = 'Continue'
$app = Join-Path $Root 'app'
$fail = 0

Write-Host "`n########## 1) Preflight ##########"
Push-Location $app
node tools/preflight.mjs
if ($LASTEXITCODE -ne 0) { $fail++ }
Pop-Location

Write-Host "`n########## 2) Archives vs APK ##########"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $app 'tools/verify-bundles.ps1') -Root $Root
if ($LASTEXITCODE -ne 0) { $fail++ }

if (-not $SkipChrome) {
  Write-Host "`n########## 3) Chrome tests ##########"
  $tests = Join-Path $app 'tests'
  Push-Location $tests
  if (-not (Test-Path (Join-Path $tests 'node_modules/puppeteer-core'))) {
    Write-Host 'Installing puppeteer-core...'
    npm install --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { Write-Host 'FAIL - npm install' -ForegroundColor Red; $fail++ }
  }
  if (Test-Path (Join-Path $tests 'node_modules/puppeteer-core')) {
    node test-longpause-shared.mjs; if ($LASTEXITCODE -ne 0) { $fail++ }
    node test-update-keeps-downloads.mjs; if ($LASTEXITCODE -ne 0) { $fail++ }
  }
  Pop-Location
}

if ($fail -eq 0) { Write-Host "`n=== ALL RELEASE CHECKS PASSED ===" -ForegroundColor Green; exit 0 }
Write-Host "`n=== $fail CHECK(S) FAILED - DO NOT PUBLISH ===" -ForegroundColor Red
exit 1
