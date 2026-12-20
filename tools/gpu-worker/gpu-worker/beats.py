# Used automatically by the product-video maker when librosa is installed (pip install librosa). Prints {"bpm":..,"beats":[..]} for an audio file.
import sys, json
import librosa
y, sr = librosa.load(sys.argv[1], sr=22050, mono=True, duration=150)
tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
tempo = float(tempo if not hasattr(tempo, "__len__") else tempo[0])
print(json.dumps({"bpm": round(tempo), "beats": [round(float(b), 3) for b in beats]}))
