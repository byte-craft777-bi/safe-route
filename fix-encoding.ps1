$ErrorActionPreference = "Stop"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$root = Get-Location
$files = Get-ChildItem (Join-Path $root "src") -Recurse -Include *.ts,*.tsx
$em = [string][char]0x2014
$en = [string][char]0x2013
$mid = [string][char]0x00B7
$arr = [string][char]0x2192
$changed = 0

foreach ($f in $files) {
  $raw = [System.IO.File]::ReadAllText($f.FullName)
  $text = $raw
  # Fix specific sequences seen on /
  $text = [regex]::Replace($text, 'signals[^\x00-\x7F]+with', "signals${em}with")
  $text = [regex]::Replace($text, 'Launch Live Map[^\x00-\x7F"]+', "Launch Live Map $arr")
  $text = [regex]::Replace($text, 'Try on Live Map[^\x00-\x7F"]+', "Try on Live Map $arr")
  $text = [regex]::Replace($text, '(Onitsha|Benin City)[^\x00-\x7F]+(Abuja|Lagos|Warri)', "`$1 $arr `$2")
  $text = [regex]::Replace($text, '0[^\x00-\x7F]+100', "0${en}100")
  $text = [regex]::Replace($text, 'types[^\x00-\x7F]+(including|sedan)', "types${em}`$1")
  # Fix remaining C2/C3/E2 mojibake runs
  $text = [regex]::Replace($text, '[\u00C2\u00C3\u00E2][\u0080-\u00FF\uFFFD]+', {
    param($m)
    if ($m.Value -match '\u00B7') { return $mid }
    if ($m.Value -match '\u2192') { return $arr }
    return $em
  })
  if ($text -ne $raw) {
    [System.IO.File]::WriteAllText($f.FullName, $text, $utf8NoBom)
    $changed++
    Write-Host "Fixed: $($f.FullName)" -ForegroundColor Green
  }
}
Write-Host "Total files updated: $changed" -ForegroundColor Cyan
& ".\node_modules\.bin\tsc.cmd" --noEmit
if ($LASTEXITCODE -ne 0) { throw "tsc failed" }
npm.cmd run build