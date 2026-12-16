# Moves the OLD React/Vite project files into _old-react\ (nothing is deleted).
# Run once from this folder:  powershell -ExecutionPolicy Bypass -File .\move-old-react-files.ps1
$old = Join-Path $PSScriptRoot '_old-react'
New-Item -ItemType Directory -Force -Path $old | Out-Null
$items = 'src','index.html','vite.config.ts','tailwind.config.js','postcss.config.js','tsconfig.json','tsconfig.tsbuildinfo','package-lock.json','website','public\dr-govind-gourh.png','public\robots.txt','public\sitemap.xml'
foreach ($i in $items) {
  $p = Join-Path $PSScriptRoot $i
  if (Test-Path $p) { Move-Item -Force $p (Join-Path $old (Split-Path $i -Leaf)); Write-Host "moved $i" }
}
if (Test-Path (Join-Path $PSScriptRoot 'node_modules')) { Move-Item -Force (Join-Path $PSScriptRoot 'node_modules') (Join-Path $old 'node_modules'); Write-Host 'moved node_modules' }
Write-Host "`nDone. Now run:  npm run dev"
