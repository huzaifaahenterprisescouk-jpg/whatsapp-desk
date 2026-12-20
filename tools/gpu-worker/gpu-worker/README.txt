MY PC GRAPHICS CARD  -  powers the desk's ANIME STUDIO (and the daily Anime series clips)
===========================================================================================
The desk (on Hostinger) cannot reach your PC, so the PC calls the desk. worker.js runs on the PC, asks the desk for jobs, makes them with the
PC's graphics card and uploads the results. Nothing on your PC is opened to the internet. Free apart from electricity.

WHAT THE WORKER CAN MAKE (set up only what you want; the desk uses free fallbacks for the rest)
  pictures    character sheets, locations, keyframes   -> ComfyUI picture workflow            (fallback: free Gemini key)
  animation   every shot as a moving clip              -> ComfyUI video workflow (Wan / LTX)  (fallback: slow camera moves on the pictures)
  voices      every dialogue / narration line          -> a text-to-speech command            (fallback: subtitles only)
  music       the score                                -> a music generator command           (fallback: a simple background pad)
  finishing   titles, subtitles, sound effects, music  -> built in, only needs ffmpeg on the PC (fallback: finished on the desk server)
When the worker starts it prints "can make: ..." and the desk shows the same list.

ONE-TIME SETUP ON THE PC
1. Install Node.js 18+ (nodejs.org) and ffmpeg (ffmpeg.org; on Windows put ffmpeg.exe on the PATH).
2. Install ComfyUI (github.com/comfyanonymous/ComfyUI - the Windows portable package is easiest). Start it.
3. PICTURES: in ComfyUI download any anime/illustration checkpoint (e.g. an SDXL model) into models/checkpoints.
   Copy image-workflow.example.json to image-workflow.json and put the checkpoint's file name in worker.config.json ("checkpoint").
   (Or make your own workflow in ComfyUI, Workflow -> Export (API), and use the placeholders below.)
4. ANIMATION: ComfyUI's Templates menu has ready image-to-video workflows (Wan 2.1 / 2.2, LTX-Video). Download the models it asks for and make the
   workflow work once by hand, ending in a "Video Combine" / "Save Video" node. Menu: Workflow -> Export (API), save it as workflow.json here.
   Open it in Notepad and replace the changing values with placeholders (quotes stay for text, none for numbers):
     "{{PROMPT}}"  "{{IMAGE}}" (the LoadImage file name: the keyframe)  {{WIDTH}} {{HEIGHT}}  {{FRAMES}} (or {{SECONDS}} / {{FPS}})  {{SEED}}
   Tip: 480x832 / 832x480 is right for 8-12 GB cards. Each shot takes roughly 1-6 minutes.
5. VOICES: set "voiceCommand" to any command that speaks the text. The desk's line arrives in environment variables
     TEXT  VOICE_NAME (optional name you typed for the character)  GENDER (male/female)  TONE  LANG  SEED   -> write the audio to OUT_FILE (wav/mp3).
   Free example included: voice-example-piper.py (Piper, offline). edge-tts, Kokoro, Coqui XTTS etc. work the same way.
6. MUSIC (optional): "musicCommand" with environment PROMPT, SECONDS, SEED -> OUT_FILE (ACE-Step, MusicGen ...). Leave empty for the built-in pad.
7. Copy worker.config.example.json to worker.config.json and fill "desk" (your desk address) and "token"
   (desk: Social posting -> Anime Studio -> "Your PC graphics card" -> Create the PC token; shown once).
   Remove the lines of things you did not set up ("voiceCommand": "" is fine too).

EVERY DAY: start ComfyUI, then double-click start-worker.bat (it restarts itself). The desk shows "PC online" and what the PC can make.

NOT USING COMFYUI? Every job also works with your own scripts:
  "imageCommand"   PROMPT NEGATIVE WIDTH HEIGHT SEED REF_FILE(optional)  -> OUT_FILE (png)
  "backend":"command", "command"   PROMPT SECONDS WIDTH HEIGHT SEED IMAGE_FILE -> OUT_FILE (mp4)

WORKFLOW PLACEHOLDERS FOR PICTURES:  {{PROMPT}} {{NEGATIVE}} {{WIDTH}} {{HEIGHT}} {{SEED}} {{CHECKPOINT}} and optional {{REF1}} {{REF2}} {{REF3}}
(the character / location sheets of the shot, as ComfyUI file names - for workflows with reference-image nodes such as IP-Adapter or an edit model).
Keep a workflow free of {{REF..}} unless it has a LoadImage node for them.

HONEST NOTE: the worker and the desk were tested end-to-end with stand-in scripts (pictures, clips, voices, music, finishing). ComfyUI node names
change between versions, so the video workflow must be exported from YOUR ComfyUI; the picture example uses only core nodes.


PRODUCT MOTION-GRAPHICS VIDEOS (Social posting -> Product video)
----------------------------------------------------------------
Needs ffmpeg (already needed above) and a headless Chrome driven by Playwright. In this folder, once:
    npm install playwright
    npx playwright install chromium
Optional, for more exact beat detection:  pip install librosa   (without it a built-in beat finder is used).
Restart the worker. It then says "can make: ... motion". The desk sends the product picture, the on-screen text and your chosen music;
this PC draws every frame, cuts the shots on the beat of the music and uploads the MP4. No graphics-card model is needed for this one.


2D AND 3D ANIMATION (Anime Studio -> Animation engine)
-------------------------------------------------------
2D cutout animation: needs the same Chrome/Edge + Playwright as the product videos (nothing else). The characters are drawn from the AI's cast design
(hair, skin, outfit, eyes, accessory) and move: walk, run, wave, jump, sit, point, cheer, talking mouth, blinking, emotions, camera moves.
3D cartoon animation: install Blender (free, blender.org, version 4.2 or newer). The worker finds it by itself (or set BLENDER=C:\...\blender.exe).
It builds the place and cartoon characters in 3D and renders with the graphics card (EEVEE); if that fails it uses the processor (much slower).
The worker prints "can make: ... anim2d, anim3d" when they are ready. Both cost no AI credit; only planning the story uses the free AI allowance.


REAL ANIME ART ENGINE (one-click, free, on your own graphics card)
------------------------------------------------------------------
1. Double-click  install-anime-engine.bat  (about 25 GB: ComfyUI + Animagine XL 3.1 anime model + LTX-Video + text reader).
   It is safe to run again; downloads continue where they stopped. It fills worker.config.json for you.
2. Start the worker (start-worker.bat) - or use the desktop app, which also starts ComfyUI for you. (start-comfy.bat starts ComfyUI by hand.)
3. In Anime Studio: Settings > engine "Pictures + AI video". Every shot is drawn by the anime model, then animated.
Ready-made workflows: workflows/anime-image.json (pictures) and workflows/ltx-video.json (picture -> short clip).
If a workflow ends in "Save Image" (frames), the worker joins the frames into an MP4 itself.
Tips: a card with 8 GB video memory can do the pictures; AI video is slow on small cards - use "camera moves only" for those shots.
Characters stay similar because every shot repeats the character's look text; write it in detail (hair colour, clothes, eyes).
Characters are original - this does not copy existing anime characters.

SAME FACE, MODEL SHEETS, REVIEW (Anime Studio, "Pictures + AI video")
- Each character gets (1) one face-reference picture and (2) a model sheet (front, side, back, five expressions). The reference keeps the face the same in
  every shot through the IP-Adapter add-on (installed by install-anime-engine.bat). Without the add-on the worker still works, by text description only.
- "Lock this character" keeps that look even when you redo the sheets step.
- "Review the shots": look at every shot, tick OK on good ones, press redo on bad ones. OK shots are never redrawn by "redo all".
- Animation setting "Smart" (default): AI video only for action shots; all other shots get eased camera moves with a small hand-held drift.
