$ErrorActionPreference = "Stop"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$navClientPath = Join-Path (Get-Location) "src\components\NavigateClient.tsx"
if (-not (Test-Path $navClientPath)) { throw "Missing NavigateClient.tsx" }
Copy-Item $navClientPath "$navClientPath.bak.street-focus" -Force
$code = Get-Content $navClientPath -Raw
$code = $code -replace 'â€”', '-'
$code = $code -replace 'ÃƒÆ’Ã¢â‚¬Å¡Ãƒâ€šÃ‚Â·', '·'
if ($code -match 'setStatusText\([^\n]*Selected:[^\n]*\);') {
  $code = $code -replace 'setStatusText\([^\n]*Selected:[^\n]*\);', 'setDestination(s.label); setStatusText(`Showing: ${s.label} - click Go to route`);'
}
[System.IO.File]::WriteAllText($navClientPath, $code, $utf8NoBom)
& ".\node_modules\.bin\tsc.cmd" --noEmit
if ($LASTEXITCODE -ne 0) { throw "TypeScript check failed." }
npm.cmd run build
