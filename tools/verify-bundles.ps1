param(
  [string]$Root = (Split-Path -Parent (Split-Path -Parent $PSScriptRoot))
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

function Get-Sha256([System.IO.Stream]$stream) {
  $sha = [System.Security.Cryptography.SHA256]::Create()
  try { return ([BitConverter]::ToString($sha.ComputeHash($stream))).Replace('-', '').ToLower() } finally { $sha.Dispose() }
}
function Get-ZipHashes([string]$zipPath, [string]$filter = '', [string]$strip = '') {
  $map = @{}
  $zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
  try {
    foreach ($e in $zip.Entries) {
      if ($e.FullName.EndsWith('/')) { continue }
      if ($filter -and $e.FullName -notmatch $filter) { continue }
      $name = $e.FullName
      if ($strip -and $name.StartsWith($strip)) { $name = $name.Substring($strip.Length) }
      $s = $e.Open()
      try { $map[$name] = Get-Sha256 $s } finally { $s.Dispose() }
    }
  } finally { $zip.Dispose() }
  return $map
}
function Compare-Maps($label, $a, $b) {
  $keys = @($a.Keys + $b.Keys | Sort-Object -Unique)
  $diff = @()
  foreach ($k in $keys) {
    if (-not $a.ContainsKey($k)) { $diff += "missing in A: $k" }
    elseif (-not $b.ContainsKey($k)) { $diff += "missing in B: $k" }
    elseif ($a[$k] -ne $b[$k]) { $diff += "hash differs: $k" }
  }
  if ($diff.Count -eq 0) { Write-Host "PASS - $label ($($a.Count) files)" -ForegroundColor Green; return $true }
  Write-Host "FAIL - $label ($($diff.Count) diffs)" -ForegroundColor Red
  $diff | Select-Object -First 15 | ForEach-Object { Write-Host "    $_" -ForegroundColor Red }
  return $false
}

$files = Join-Path $Root 'files'
$ver = (Get-Content (Join-Path $files 'VERSION') -Raw).Trim()
$ok = $true
Write-Host "=== Web content comparison: archives vs APK - version $ver ==="

$cfZip = Join-Path $files "Rafiq-$ver-cloudflare.zip"
$fullZip = Join-Path $files "Rafiq-$ver-full-source.zip"
$ghZip = Join-Path $files "Rafiq-Al-Muslim-$ver-github-source.zip"
$apkZip = Join-Path $files "Rafiq-AlMuslim-$ver-apk.zip"
$apkFile = Join-Path $files "Rafiq-AlMuslim-$ver.apk"
foreach ($p in @($cfZip, $fullZip, $ghZip, $apkZip, $apkFile)) {
  if (-not (Test-Path $p)) { Write-Host "FAIL - missing: $(Split-Path $p -Leaf)" -ForegroundColor Red; $ok = $false }
}
if (-not $ok) { exit 1 }

$apkZipEntries = Get-ZipHashes $apkZip
$apkHash = (Get-FileHash $apkFile -Algorithm SHA256).Hash.ToLower()
$entryName = 'Rafiq-AlMuslim.apk'
if ($apkZipEntries.ContainsKey($entryName) -and $apkZipEntries[$entryName] -eq $apkHash) { Write-Host "PASS - APK inside apk.zip matches official APK hash" -ForegroundColor Green }
else { Write-Host "FAIL - APK inside apk.zip differs" -ForegroundColor Red; $ok = $false }

$ghEntries = Get-ZipHashes $ghZip
$ghApkEntries = @($ghEntries.Keys | Where-Object { $_ -match '\.apk$' })
if ($ghApkEntries.Count -eq 0) { Write-Host "PASS - github zip contains no APK (official APK lives on GitHub Releases only)" -ForegroundColor Green }
else { Write-Host "FAIL - github zip must not contain an APK: $($ghApkEntries -join ', ')" -ForegroundColor Red; $ok = $false }
$cfEntries = Get-ZipHashes $cfZip
$extraCf = @($cfEntries.Keys | Where-Object { $_ -match '\.md$|^RELEASE\.json$|^tests/|^tools/|^RELEASE-NOTES-KHAWATIR\.txt$' })
if ($extraCf.Count -eq 0) { Write-Host "PASS - cloudflare zip has no internal docs/tests/tools" -ForegroundColor Green }
else { Write-Host "FAIL - cloudflare zip has internal files: $($extraCf -join ', ')" -ForegroundColor Red; $ok = $false }
$ghWeb = @{}; foreach ($k in $ghEntries.Keys) { if ($k -notmatch '\.apk$') { $ghWeb[$k] = $ghEntries[$k] } }
# dev/doc files are intentionally excluded from the cloudflare archive
$devExclude = '^(tests/|tools/|\.github/|\.wrangler/)|\.md$|^RELEASE-NOTES-KHAWATIR\.txt$|^RELEASE\.json$|^_headers$|^_redirects$|^\.nojekyll$|^\.gitignore$|^package(-lock)?\.json$|\.apk$|(^|/)\.'
# cloudflare omits tests/, tools/, docs (*.md) and RELEASE.json; github keeps docs
$ghWebFiltered = @{}
foreach ($k in $ghWeb.Keys) { if ($k -notmatch '^(tests/|tools/)|\.md$|^RELEASE\.json$|^RELEASE-NOTES-KHAWATIR\.txt$') { $ghWebFiltered[$k] = $ghWeb[$k] } }

$cf = Get-ZipHashes $cfZip
$full = Get-ZipHashes $fullZip ("^_stage-$([regex]::Escape($ver))/web-app/") "_stage-$ver/web-app/"
$apk = Get-ZipHashes $apkFile '^assets/www/' 'assets/www/'

# Dev/doc files that build.sh removes from the APK on purpose
$devExclude = '^(tests/|tools/|\.github/|\.wrangler/)|\.md$|^RELEASE-NOTES-KHAWATIR\.txt$|^RELEASE\.json$|^_headers$|^_redirects$|^\.nojekyll$|^\.gitignore$|^package(-lock)?\.json$|\.apk$|(^|/)\.'
# apk-info.json is never embedded in the APK: it carries the APK's own SHA-256, so an embedded copy is always stale
# (a file cannot contain its own final hash). The app reads apk-info.json from the server only (remoteJson in rafiq-extras.js),
# so it is excluded from the APK comparison. The APK is checked separately to be sure the file is really absent.
$apkExpected = @{}
foreach ($k in $cf.Keys) { if ($k -notmatch $devExclude -and $k -ne 'apk-info.json') { $apkExpected[$k] = $cf[$k] } }
if ($apk.ContainsKey('apk-info.json')) { Write-Host "FAIL - APK must not embed apk-info.json (stale self-hash)" -ForegroundColor Red; $ok = $false }
else { Write-Host "PASS - APK does not embed apk-info.json" -ForegroundColor Green }
$noAdhan = @()
foreach ($pair in @(@('cloudflare', $cf), @('full-source', $full), @('github', $ghEntries))) {
  foreach ($k in $pair[1].Keys) { if ($k -match '(^|/)\.adhan-url\.txt$') { $noAdhan += "$($pair[0]): $k" } }
}
if ($noAdhan.Count -eq 0) { Write-Host "PASS - no .adhan-url.txt in any archive" -ForegroundColor Green }
else { Write-Host "FAIL - .adhan-url.txt found: $($noAdhan -join ', ')" -ForegroundColor Red; $ok = $false }
$fullTests = @($full.Keys | Where-Object { $_ -like 'tests/*' }).Count
$fullTools = @($full.Keys | Where-Object { $_ -like 'tools/*' }).Count
if ($fullTests -gt 0 -and $fullTools -gt 0) { Write-Host "PASS - full-source archive includes tests/ ($fullTests) and tools/ ($fullTools)" -ForegroundColor Green }
else { Write-Host "FAIL - full-source archive is missing tests/ or tools/ (tests=$fullTests tools=$fullTools)" -ForegroundColor Red; $ok = $false }

$fullFiltered = @{}
foreach ($k in $full.Keys) { if ($k -notmatch '^(tests/|tools/)|\.md$|^RELEASE\.json$|^RELEASE-NOTES-KHAWATIR\.txt$') { $fullFiltered[$k] = $full[$k] } }
if (-not (Compare-Maps 'cloudflare = full-source/web-app (without tests/tools/docs)' $cf $fullFiltered)) { $ok = $false }
$cfNoApk = @{}
foreach ($k in $cf.Keys) { if ($k -notmatch '\.apk$') { $cfNoApk[$k] = $cf[$k] } }
if (-not (Compare-Maps 'cloudflare = github (without APK/dev files)' $cfNoApk $ghWebFiltered)) { $ok = $false }
$apkFiltered = @{}
foreach ($k in $apk.Keys) { if ($k -notmatch $devExclude) { $apkFiltered[$k] = $apk[$k] } }
if (-not (Compare-Maps 'cloudflare = APK assets/www (without dev files)' $apkExpected $apkFiltered)) { $ok = $false }

function Get-ZipText([string]$zipPath, [string]$entryName) {
  $zip = [System.IO.Compression.ZipFile]::OpenRead($zipPath)
  try {
    $e = $zip.GetEntry($entryName)
    if (-not $e) { return $null }
    $r = New-Object System.IO.StreamReader($e.Open())
    try { return $r.ReadToEnd() } finally { $r.Dispose() }
  } finally { $zip.Dispose() }
}
$vj = Get-Content (Join-Path $Root 'app/version.json') -Raw | ConvertFrom-Json
foreach ($pair in @(@($cfZip, 'version.json', 'cloudflare'), @($fullZip, "_stage-$ver/web-app/version.json", 'full-source'), @($ghZip, 'version.json', 'github'), @($apkFile, 'assets/www/version.json', 'APK'))) {
  $t = Get-ZipText $pair[0] $pair[1]
  if ($t) {
    $o = $t | ConvertFrom-Json
    if ($o.versionCode -eq $vj.versionCode -and $o.versionName -eq $vj.versionName) { Write-Host "PASS - version.json in $($pair[2]) = $($o.versionCode)/$($o.versionName)" -ForegroundColor Green }
    else { Write-Host "FAIL - version.json in $($pair[2]) = $($o.versionCode)/$($o.versionName)" -ForegroundColor Red; $ok = $false }
  } else { Write-Host "FAIL - version.json missing in $($pair[2])" -ForegroundColor Red; $ok = $false }
}
$man = Get-ZipText $fullZip "_stage-$ver/android-source/AndroidManifest.xml"
if ($man -match "android:versionCode=`"$($vj.versionCode)`"" -and $man -match "android:versionName=`"$([regex]::Escape($vj.versionName))`"") { Write-Host "PASS - AndroidManifest in full-source matches version" -ForegroundColor Green }
else { Write-Host "FAIL - AndroidManifest in full-source differs" -ForegroundColor Red; $ok = $false }

if ($ok) { Write-Host "=== RESULT: all archives match the APK ===" -ForegroundColor Green; exit 0 }
else { Write-Host "=== RESULT: mismatch found ===" -ForegroundColor Red; exit 1 }
