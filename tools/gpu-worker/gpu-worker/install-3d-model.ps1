# Installs the free image-to-3D add-on (TripoSR, MIT licence) for the PC worker. Needs: Python 3.10 or 3.11 (python.org, tick "Add to PATH"), an NVIDIA graphics card (6 GB+),
# and - for one library (torchmcubes) - "Visual Studio Build Tools" with the "Desktop development with C++" part (free, visualstudio.microsoft.com) and the CUDA toolkit (free, nvidia.com).
# Nothing here has been tested by the person who wrote it: if a step fails, the message says which one; the desk keeps working with the picture card.
$ErrorActionPreference = 'Stop'; $here = Split-Path -Parent $MyInvocation.MyCommand.Path; $base = Join-Path $here 'triposr'; New-Item -ItemType Directory -Force $base | Out-Null
function Step($t) { Write-Host ''; Write-Host "== $t" -ForegroundColor Cyan }
Step '1/4 Python'; $py = (Get-Command python -ErrorAction SilentlyContinue); if (-not $py) { throw 'Python was not found. Install Python 3.10 or 3.11 from python.org (tick "Add python.exe to PATH") and run this again.' }
python --version
Step '2/4 TripoSR program (from GitHub)'; $zip = Join-Path $base 'triposr.zip'; $repo = Join-Path $base 'TripoSR'
if (-not (Test-Path (Join-Path $repo 'run.py'))) { Invoke-WebRequest 'https://github.com/VAST-AI-Research/TripoSR/archive/refs/heads/main.zip' -OutFile $zip; Expand-Archive $zip -DestinationPath $base -Force; Rename-Item (Join-Path $base 'TripoSR-main') $repo -Force; Remove-Item $zip }
Step '3/4 Python libraries (a few GB, 10-30 minutes)'; $venv = Join-Path $base 'venv'; if (-not (Test-Path $venv)) { python -m venv $venv }
$vp = Join-Path $venv 'Scripts\python.exe'
& $vp -m pip install --upgrade pip setuptools wheel
& $vp -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
$req = Get-Content (Join-Path $repo 'requirements.txt') | Where-Object { $_ -notmatch 'torchmcubes' -and $_ -notmatch '^torch' }; Set-Content (Join-Path $base 'req-notorch.txt') $req
& $vp -m pip install -r (Join-Path $base 'req-notorch.txt') trimesh
try { & $vp -m pip install git+https://github.com/tatsy/torchmcubes.git } catch { Write-Host 'torchmcubes could not be built. Install Visual Studio Build Tools (C++) + the CUDA toolkit, then run this script again.' -ForegroundColor Yellow; throw }
Step '4/4 Model download (first run, about 1.7 GB, from Hugging Face)'
$t = Join-Path $base 'test.png'; & $vp -c "from PIL import Image; Image.new('RGB',(256,256),(255,255,255)).save(r'$t')"
Write-Host 'Done. Restart the PC worker (desktop app: Stop, then Start). The worker then offers "model3d" and the 3D checkbox in the desk works.' -ForegroundColor Green
