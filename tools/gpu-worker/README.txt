MY PC GRAPHICS CARD  (video made on your PC, desk stays on Hostinger)
=====================================================================
How it works: the desk on Hostinger cannot reach your PC, so the PC calls the desk. worker.js runs on the PC, asks the desk for anime clip
jobs, makes each clip with the PC's graphics card and uploads the MP4. Nothing on your PC is opened to the internet. Free apart from electricity.

ONE-TIME SETUP ON THE PC
1. Install Node.js 18+ (nodejs.org).
2. Install ComfyUI (github.com/comfyanonymous/ComfyUI - the Windows portable package is easiest) and a free open video model:
   - Wan 2.1 / 2.2 image-to-video (best quality, needs ~12 GB+ VRAM; the 1.3B / GGUF versions run on 8 GB), or
   - LTX-Video (fast, runs on 8 GB).
   ComfyUI's Templates menu has ready workflows for both: pick one, download the model files it asks for.
3. In ComfyUI make the workflow work once by hand. End it with a "Video Combine" (or Save Video) node so it writes an MP4.
4. Menu: Workflow -> Export (API). Save the file as workflow.json in this folder.
5. Open workflow.json in Notepad and replace the values that change with these placeholders (keep the quotes where they are for text):
     the text prompt        -> "{{PROMPT}}"
     the first-frame image  -> "{{IMAGE}}"      (LoadImage node; leave out for text-to-video)
     width / height         -> {{WIDTH}} / {{HEIGHT}}   (numbers: write them without quotes)
     number of frames       -> {{FRAMES}}       (or seconds -> {{SECONDS}}, frame rate -> {{FPS}})
     random seed            -> {{SEED}}
   Tip: keep 480x832 for 8-12 GB cards. Real names to type are exactly: {{PROMPT}} {{IMAGE}} {{WIDTH}} {{HEIGHT}} {{FRAMES}} {{SECONDS}} {{FPS}} {{SEED}}
6. Copy worker.config.example.json to worker.config.json, fill "desk" (your Hostinger address) and "token".
   Token: in the desk open Social posting -> Anime series -> "My PC graphics card" -> Create token (shown once).
7. In the desk set Pictures = "My PC graphics card".

EVERY DAY: start ComfyUI, then double-click start-worker.bat (it restarts itself). The desk screen shows "PC online" when it is connected.
If the worker is not running at the episode time the desk does NOT post a poor episode: it waits and tries again every 30 minutes.

NOT USING COMFYUI? Set "backend": "command" and "command": "python my_video.py". The desk's job arrives in environment variables
PROMPT, SECONDS, WIDTH, HEIGHT, SEED, IMAGE_FILE (a PNG or empty) and your script must write the MP4 to OUT_FILE.

Each 4-second clip takes roughly 1-6 minutes depending on the card, so an episode of 6 scenes can take 10-40 minutes. That is normal.
