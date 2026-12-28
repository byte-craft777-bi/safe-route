$ErrorActionPreference = "Stop"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$root = Get-Location
$srcDir = Join-Path $root "src"
if (-not (Test-Path $srcDir)) { throw "Missing src directory" }

$emDash = [string][char]0x2014
$enDash = [string][char]0x2013
$bullet = [string][char]0x00B7
$arrow  = [string][char]0x2192
$apos   = [string][char]0x2019
$ldq    = [string][char]0x201C
$rdq    = [string][char]0x201D

$files = Get-ChildItem -Path $srcDir -Recurse -Include *.ts,*.tsx,*.css,*.html
$changed = 0
foreach ($f in $files) {
  $raw = [System.IO.File]::ReadAllText($f.FullName)
  $next = [regex]::Replace($raw, '[\u00C2\u00C3][\u0080-\u00BF]+', {
    param($m)
    $v = $m.Value
    if ($v -match '\u00B7') { return $bullet }
    if ($v -match '\u2014') { return $emDash }
    if ($v -match '\u2013') { return $enDash }
    if ($v -match '\u2192') { return $arrow }
    if ($v -match '\u2019') { return $apos }
    if ($v -match '\u201C') { return $ldq }
    if ($v -match '\u201D') { return $rdq }
    return ""
  })
  if ($next -ne $raw) {
    [System.IO.File]::WriteAllText($f.FullName, $next, $utf8NoBom)
    $changed++
    Write-Host "Cleaned: $($f.FullName)" -ForegroundColor Green
  }
}
Write-Host "Files cleaned: $changed" -ForegroundColor Cyan

$backupDir = Join-Path $root "_showcase_backups"
New-Item -ItemType Directory -Path $backupDir -Force | Out-Null
Get-ChildItem -Path $root -Filter "*.bak*" -Recurse | ForEach-Object {
  Move-Item -Path $_.FullName -Destination (Join-Path $backupDir $_.Name) -Force
}

& ".\node_modules\.bin\tsc.cmd" --noEmit
if ($LASTEXITCODE -ne 0) { throw "tsc failed" }
npm.cmd run build