# One-click installer for the REAL anime-picture engine (free, runs on your own graphics card).
# Installs ComfyUI (portable, NVIDIA) + an anime picture model (Animagine XL 3.1) + a free image-to-video model (LTX-Video),
# then points the PC worker at them. Needs about 25 GB free disk and a NVIDIA card with 8 GB+ video memory (12 GB+ is better).
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'
$root = Join-Path $env:USERPROFILE 'AnimeEngine'
$comfy = Join-Path $root 'ComfyUI_windows_portable'
$ck = Join-Path $comfy 'ComfyUI\models\checkpoints'
$te = Join-Path $comfy 'ComfyUI\models\text_encoders'
New-Item -ItemType Directory -Force -Path $root | Out-Null
$failed = @()

function Get-File($url, $dest) {
  if ((Test-Path $dest) -and ((Get-Item $dest).Length -gt 50MB)) { Write-Host "  already there: $dest"; return $true }
  New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
  Write-Host "  downloading $url"
  & curl.exe -L --fail --retry 5 --retry-delay 3 -C - -o $dest $url
  return ($LASTEXITCODE -eq 0 -and (Test-Path $dest) -and ((Get-Item $dest).Length -gt 50MB))
}

Write-Host "`n[1/5] ComfyUI (the program that draws the pictures)" -ForegroundColor Cyan
if (-not (Test-Path (Join-Path $comfy 'ComfyUI\main.py'))) {
  $arc = Join-Path $root 'ComfyUI_windows_portable_nvidia.7z'
  if (-not (Get-File 'https://github.com/comfyanonymous/ComfyUI/releases/latest/download/ComfyUI_windows_portable_nvidia.7z' $arc)) { $failed += 'ComfyUI download' }
  else {
    Write-Host "  unpacking (a few minutes)..."
    # Windows' own tar cannot read this archive type (LZMA), so use 7-Zip; if it is not installed, fetch the tiny stand-alone 7zr.exe (600 KB, from 7-Zip's official GitHub)
    $z = @("$env:ProgramFiles\7-Zip\7z.exe", "${env:ProgramFiles(x86)}\7-Zip\7z.exe", (Join-Path $root '7zr.exe')) | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $z) {
      $z = Join-Path $root '7zr.exe'
      & curl.exe -L --fail --retry 3 -o $z 'https://github.com/ip7z/7zip/releases/download/24.09/7zr.exe'
      if ($LASTEXITCODE -ne 0) { & curl.exe -L --fail --retry 3 -o $z 'https://www.7-zip.org/a/7zr.exe' }
      if (-not (Test-Path $z) -or (Get-Item $z).Length -lt 100KB) { $z = $null }
    }
    if ($z) { & $z x $arc "-o$root" -y } else { $failed += 'ComfyUI unpack: could not get 7-Zip' }
    if (-not (Test-Path (Join-Path $comfy 'ComfyUI\main.py'))) { $failed += 'ComfyUI unpack (install 7-Zip from 7-zip.org and run this again)' }
  }
} else { Write-Host "  already installed" }

Write-Host "`n[2/5] Anime picture model (Animagine XL 3.1, about 7 GB)" -ForegroundColor Cyan
if (-not (Get-File 'https://huggingface.co/cagliostrolab/animagine-xl-3.1/resolve/main/animagine-xl-3.1.safetensors' (Join-Path $ck 'animagine-xl-3.1.safetensors'))) { $failed += 'Animagine XL 3.1' }

Write-Host "`n[3/5] Free video model (LTX-Video, about 6 GB + 5 GB text reader)" -ForegroundColor Cyan
if (-not (Get-File 'https://huggingface.co/Lightricks/LTX-Video/resolve/main/ltx-video-2b-v0.9.5.safetensors' (Join-Path $ck 'ltx-video-2b-v0.9.5.safetensors'))) { $failed += 'LTX-Video model' }
if (-not (Get-File 'https://huggingface.co/comfyanonymous/flux_text_encoders/resolve/main/t5xxl_fp8_e4m3fn.safetensors' (Join-Path $te 't5xxl_fp8_e4m3fn.safetensors'))) { $failed += 'T5 text reader' }

Write-Host "`n[4/5] Same-face add-on (IP-Adapter: keeps each character's face the same in every shot, about 2.5 GB)" -ForegroundColor Cyan
$cn = Join-Path $comfy 'ComfyUI\custom_nodes'
if (-not (Test-Path (Join-Path $cn 'ComfyUI_IPAdapter_plus'))) {
  $zip = Join-Path $root 'ipadapter_plus.zip'
  & curl.exe -L --fail --retry 5 -o $zip 'https://github.com/cubiq/ComfyUI_IPAdapter_plus/archive/refs/heads/main.zip'
  if ($LASTEXITCODE -eq 0) { New-Item -ItemType Directory -Force -Path $cn | Out-Null; Expand-Archive -Force $zip $cn; if (Test-Path (Join-Path $cn 'ComfyUI_IPAdapter_plus-main')) { Rename-Item (Join-Path $cn 'ComfyUI_IPAdapter_plus-main') 'ComfyUI_IPAdapter_plus' } } else { $failed += 'IP-Adapter add-on' }
} else { Write-Host "  already installed" }
if (-not (Get-File 'https://huggingface.co/h94/IP-Adapter/resolve/main/sdxl_models/ip-adapter-plus_sdxl_vit-h.safetensors' (Join-Path $comfy 'ComfyUI\models\ipadapter\ip-adapter-plus_sdxl_vit-h.safetensors'))) { $failed += 'IP-Adapter model' }
if (-not (Get-File 'https://huggingface.co/h94/IP-Adapter/resolve/main/models/image_encoder/model.safetensors' (Join-Path $comfy 'ComfyUI\models\clip_vision\CLIP-ViT-H-14-laion2B-s32B-b79K.safetensors'))) { $failed += 'IP-Adapter image reader' }

Write-Host "`n[5/5] Telling the PC worker about it" -ForegroundColor Cyan
$wc = Join-Path $PSScriptRoot 'worker.config.json'
$o = @{}
if (Test-Path $wc) { try { (Get-Content $wc -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $o[$_.Name] = $_.Value } } catch {} }
$o['comfy'] = 'http://127.0.0.1:8188'; $o['checkpoint'] = 'animagine-xl-3.1.safetensors'
$o['imageWorkflow'] = 'workflows/anime-image.json'; $o['workflow'] = 'workflows/ltx-video.json'
$o | ConvertTo-Json | Set-Content -Encoding UTF8 $wc
Set-Content -Encoding UTF8 (Join-Path $root 'comfy-path.txt') $comfy
Write-Host "  saved $wc"

Write-Host ""
if ($failed.Count) {
  Write-Host "SOME STEPS FAILED:" -ForegroundColor Yellow
  $failed | ForEach-Object { Write-Host "  - $_" -ForegroundColor Yellow }
  Write-Host "Run this installer again (downloads continue where they stopped). If a model keeps failing, download it by hand in your browser and put it in:"
  Write-Host "  $ck   (Animagine XL 3.1 and LTX-Video .safetensors)"
  Write-Host "  $te   (t5xxl_fp8_e4m3fn.safetensors)"
} else {
  Write-Host "DONE. Open the desktop app (it starts ComfyUI for you) or run start-worker.bat. Then in Anime Studio choose the engine 'Pictures + AI video'." -ForegroundColor Green
}
Write-Host "`nLicences: Animagine XL 3.1 = Fair AI Public License 1.0-SD; LTX-Video = its own open licence. Check them before selling videos commercially."
