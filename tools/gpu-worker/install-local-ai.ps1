# Free local language model for the desk (runs on YOUR PC, works offline, no key, no daily limit): Ollama + a model.
# The desk's AI (story writer, planner, director, AI Producer) then uses it when no cloud key is set or the free cloud limit is used up.
# Models: qwen2.5:7b (default, about 4.7 GB, needs ~8 GB video memory or 16 GB RAM) | qwen2.5:3b (about 2 GB, for weak PCs) | llama3.1:8b | gemma3:4b
param([string]$Model = 'qwen2.5:7b')
$ErrorActionPreference = 'Continue'; $ProgressPreference = 'SilentlyContinue'
$ol = (Get-Command ollama -ErrorAction SilentlyContinue)
if (-not $ol) {
  Write-Host '[1/3] Installing Ollama (free, ollama.com)...' -ForegroundColor Cyan
  $exe = Join-Path $env:TEMP 'OllamaSetup.exe'; & curl.exe -L --fail --retry 3 -o $exe 'https://ollama.com/download/OllamaSetup.exe'
  if ($LASTEXITCODE -ne 0) { Write-Host 'Could not download Ollama. Install it by hand from https://ollama.com/download and run this again.' -ForegroundColor Yellow; exit 1 }
  Start-Process $exe -ArgumentList '/SILENT' -Wait; $env:Path += ";$env:LOCALAPPDATA\Programs\Ollama"; $ol = (Get-Command ollama -ErrorAction SilentlyContinue)
  if (-not $ol) { Write-Host 'Ollama is installed but not found yet: close this window, open it again and run the installer once more.' -ForegroundColor Yellow; exit 1 }
} else { Write-Host '[1/3] Ollama already installed' }
Write-Host "[2/3] Downloading the model $Model (a few GB, once)..." -ForegroundColor Cyan
& ollama pull $Model
if ($LASTEXITCODE -ne 0) { Write-Host "The model download failed. Check the name ($Model) at ollama.com/library and run again." -ForegroundColor Yellow; exit 1 }
Write-Host '[3/3] Telling the PC worker...' -ForegroundColor Cyan
$wc = Join-Path $PSScriptRoot 'worker.config.json'; $o = @{}
if (Test-Path $wc) { try { (Get-Content $wc -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $o[$_.Name] = $_.Value } } catch {} }
$o['llmModel'] = $Model; $o | ConvertTo-Json | Set-Content -Encoding UTF8 $wc
Write-Host 'DONE. Restart the PC worker. In the desk: Settings > AI assistant > Provider > "Local AI on my PC" (or leave your cloud key: the local model then takes over by itself when the free cloud limit is used up).' -ForegroundColor Green
