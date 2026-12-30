# Picture -> 3D model (.glb) with TripoSR (free, MIT licence). Called by the PC worker: env IMAGE_FILE (input picture) and OUT_FILE (where to write the .glb).
import os, subprocess, sys, glob, shutil, tempfile
here = os.path.dirname(os.path.abspath(__file__)); repo = os.path.join(here, 'triposr', 'TripoSR')
img, out = os.environ['IMAGE_FILE'], os.environ['OUT_FILE']; tmp = tempfile.mkdtemp(prefix='wd3m-')
def run(fmt):
    r = subprocess.run([sys.executable, 'run.py', img, '--output-dir', tmp, '--model-save-format', fmt, '--mc-resolution', '256'], cwd=repo, capture_output=True, text=True)
    sys.stdout.write((r.stdout or '')[-1500:]); sys.stderr.write((r.stderr or '')[-1500:]); return r.returncode == 0
ok = run('glb') and glob.glob(os.path.join(tmp, '**', '*.glb'), recursive=True)
if not ok: ok = run('obj') and glob.glob(os.path.join(tmp, '**', '*.obj'), recursive=True)
if not ok: sys.exit('TripoSR made no model (see the lines above)')
f = glob.glob(os.path.join(tmp, '**', '*.glb'), recursive=True) or glob.glob(os.path.join(tmp, '**', '*.obj'), recursive=True)
if f[0].endswith('.obj'):                                  # convert to glb so Blender gets the vertex colours
    import trimesh; trimesh.load(f[0], force='mesh').export(out)
else: shutil.copyfile(f[0], out)
