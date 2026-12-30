# Optional upgrades for the PC engine (free, open-source, run on your own NVIDIA card). Run install-anime-engine.bat first.
#   Flux schnell  (Apache licence)  - stronger pictures: painted backgrounds, lighting, glass, steam        ~17 GB  (8-12 GB video memory is enough with the fp8 file)
#   Wan 2.2 5B    (Apache licence)  - better movement for action shots than LTX-Video                       ~18 GB  (12 GB+ video memory recommended)
# Nothing here was tested by the person who wrote it (no access to these download sites): if a link has moved, the message names the file and the folder to put it in by hand.
$ErrorActionPreference = 'Continue'; $ProgressPreference = 'SilentlyContinue'
$root = Join-Path $env:USERPROFILE 'AnimeEngine'; $comfy = Join-Path $root 'ComfyUI_windows_portable'; $m = Join-Path $comfy 'ComfyUI\models'
if (-not (Test-Path (Join-Path $comfy 'ComfyUI\main.py'))) { Write-Host 'Run install-anime-engine.bat first (it installs ComfyUI).' -ForegroundColor Yellow; exit 1 }
$failed = @()
function Get-File($url, $dest) {
  if ((Test-Path $dest) -and ((Get-Item $dest).Length -gt 50MB)) { Write-Host "  already there: $dest"; return $true }
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null; Write-Host "  downloading $url"
  & curl.exe -L --fail --retry 5 --retry-delay 3 -C - -o $dest $url
  return ($LASTEXITCODE -eq 0 -and (Test-Path $dest) -and ((Get-Item $dest).Length -gt 50MB))
}
$flux = Read-Host 'Install Flux schnell for pictures? (y/n)'; $wan = Read-Host 'Install Wan 2.2 for video? (y/n)'
$wc = Join-Path $PSScriptRoot 'worker.config.json'; $o = @{}
if (Test-Path $wc) { try { (Get-Content $wc -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $o[$_.Name] = $_.Value } } catch {} }
if ($flux -match '^[yY]') {
  Write-Host "`n[Flux schnell, about 17 GB]" -ForegroundColor Cyan
  if (Get-File 'https://huggingface.co/Comfy-Org/flux1-schnell/resolve/main/flux1-schnell-fp8.safetensors' (Join-Path $m 'checkpoints\flux1-schnell-fp8.safetensors')) { $o['imageEngine'] = 'flux' } else { $failed += 'flux1-schnell-fp8.safetensors -> ComfyUI\models\checkpoints' }
}
if ($wan -match '^[yY]') {
  Write-Host "`n[Wan 2.2 5B video, about 18 GB]" -ForegroundColor Cyan; $ok = $true
  if (-not (Get-File 'https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/diffusion_models/wan2.2_ti2v_5B_fp16.safetensors' (Join-Path $m 'diffusion_models\wan2.2_ti2v_5B_fp16.safetensors'))) { $failed += 'wan2.2_ti2v_5B_fp16.safetensors -> ComfyUI\models\diffusion_models'; $ok = $false }
  if (-not (Get-File 'https://huggingface.co/Comfy-Org/Wan_2.2_ComfyUI_Repackaged/resolve/main/split_files/vae/wan2.2_vae.safetensors' (Join-Path $m 'vae\wan2.2_vae.safetensors'))) { $failed += 'wan2.2_vae.safetensors -> ComfyUI\models\vae'; $ok = $false }
  if (-not (Get-File 'https://huggingface.co/Comfy-Org/Wan_2.1_ComfyUI_repackaged/resolve/main/split_files/text_encoders/umt5_xxl_fp8_e4m3fn_scaled.safetensors' (Join-Path $m 'text_encoders\umt5_xxl_fp8_e4m3fn_scaled.safetensors'))) { $failed += 'umt5_xxl_fp8_e4m3fn_scaled.safetensors -> ComfyUI\models\text_encoders'; $ok = $false }
  if ($ok) { $o['clipEngine'] = 'wan' }
}
$o | ConvertTo-Json | Set-Content -Encoding UTF8 $wc
Write-Host ''
if ($failed.Count) { Write-Host 'SOME DOWNLOADS FAILED (run again to continue, or download by hand):' -ForegroundColor Yellow; $failed | ForEach-Object { Write-Host "  - $_" -ForegroundColor Yellow } }
else { Write-Host 'DONE. Restart the PC worker. (If ComfyUI says a node is missing, press "Update ComfyUI" in ComfyUI\update\update_comfyui.bat: Wan 2.2 needs a recent version.)' -ForegroundColor Green }
Write-Host 'To switch back: set "imageEngine": "anime" and/or "clipEngine": "ltx" in worker.config.json (or use the desktop app settings).'
