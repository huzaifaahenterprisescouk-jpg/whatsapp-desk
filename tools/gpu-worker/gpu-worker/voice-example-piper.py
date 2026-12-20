# Example voice command for the Anime Studio worker: free offline speech with Piper (pip install piper-tts, download a voice .onnx from
# github.com/rhasspy/piper). The worker sets TEXT, VOICE_NAME, GENDER, TONE, LANG and OUT_FILE. Use:  "voiceCommand": "python voice-example-piper.py"
import os, subprocess, sys
male, female = os.environ.get("PIPER_MALE", "en_US-ryan-high.onnx"), os.environ.get("PIPER_FEMALE", "en_US-amy-medium.onnx")
voice = os.environ.get("VOICE_NAME") or (female if os.environ.get("GENDER") == "female" else male)
p = subprocess.run([sys.executable, "-m", "piper", "-m", voice, "-f", os.environ["OUT_FILE"]], input=os.environ["TEXT"].encode("utf-8"))
sys.exit(p.returncode)
