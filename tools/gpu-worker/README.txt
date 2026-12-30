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

COMMERCIALS (Social posting > Trending videos / Product video)
- Blender 3D commercial: the real product photo becomes a cut-out hero on a glossy studio floor, the camera orbits and pushes in, light and bokeh move,
  name / price / call to action fly in as 3D text. Needs Blender on this PC (free, blender.org). It runs as an "anim3d" job (anim/product_scene.py).
- "Let AI make a clean studio picture first" asks Gemini for a clean white-background picture of the same product (1 free AI picture) - it gives a better cut-out.
- Animated commercial (Trending videos): an ORIGINAL hero character sells the real product, made by Anime Studio (2D / 3D / AI pictures).
  Existing characters (Goku, Spider-Man, Pikachu ...) cannot be drawn: they belong to other people. The desk stops the request and asks for an original hero.

CINEMATIC PRODUCT FILM (Trending videos > Product video > "Blender CINEMATIC film", or the Product video tab)
An AI director (Claude/Gemini) writes a shot list; Gemini can make extra product pictures; this PC renders every shot in Blender
(orbit, push-in, pull-out, low hero angle, crane, macro) and the desk joins them with crossfades, colour grade, vignette and music.
Lengths 15-60 s. It is slow (several minutes per shot). The look is the product photo as a floating, reflective card in a 3D set -
not a true 3D model of the product.

REAL 3D MODEL OF THE PRODUCT (optional add-on, free TripoSR)
Run install-3d-model.bat once (needs Python 3.10/3.11, an NVIDIA card, and for one library the free Visual Studio Build Tools + CUDA toolkit).
After a worker restart the desk's checkbox "Build a REAL 3D model of the product from the picture" works for the Blender engines and the
Cinematic film: the model is built from the clean studio picture, then Blender turns it slowly under the lights. TripoSR guesses the back and
sides of the product from ONE picture, so complex or very shiny products can come out lumpy; if the model fails, the desk uses the picture card.
Another image-to-3D program works too: set "model3dCommand" in worker.config.json to a command that reads %IMAGE_FILE% and writes %OUT_FILE% (.glb).

3D MODEL BUILT FROM THE PICTURE BY CLAUDE/GEMINI (no extra install)
With "Build a 3D model of the product" ticked, the desk shows the product picture to Claude (or Gemini). The AI answers with the shape as plain numbers
(round profile for bottles/cans/jars/cups, or a box, plus colours, a label band and the brand word); Blender builds that model and turns it under
the lights. It is a clean stylised model of the silhouette and colours - not a scan. Clothes, bags and irregular products do not fit: for those
the optional TripoSR add-on (install-3d-model.bat) or the picture card is used.

FLUX (pictures) AND WAN 2.2 (video) - optional free upgrades
Run install-pro-models.bat (after install-anime-engine.bat). "imageEngine": "flux" in worker.config.json uses Flux schnell for pictures: much better
painted backgrounds, light and details than Animagine, but it cannot lock the same face from reference pictures (the IP-Adapter step is for Animagine only),
so keep characters simple and use the review screen. "clipEngine": "wan" uses Wan 2.2 (5B, 24 fps) for the animated shots instead of LTX-Video.
Set them back to "anime" / "ltx" any time. These two workflows were written without being able to run them: if ComfyUI reports a missing node or file name, tell me the message.

FAL-STYLE SERVER ON YOUR PC (free, optional)
"falLocalPort": 8199 in worker.config.json starts a small server that talks like fal.ai (queue submit, status, result, file upload) but draws with your own
ComfyUI engines (Animagine/Flux for pictures, LTX/Wan 2.2 for video). Any fal endpoint name is accepted: names containing "video"/"wan"/"kling"/... go to your
video model, everything else to your picture model. It does not contain fal.ai's paid models (GPT Image, MiniMax, Kling): you get YOUR models' quality.
The desk's own "Cloud engine (Fal)" setting still uses the real fal.ai with your own key (paid, off by default). To point another fal-compatible tool at your PC,
set its queue host and storage address to http://127.0.0.1:8199 (the make-an-anime plugin has these two addresses written into tools/make-an-anime/.../fal/client.rb).

LOCAL LANGUAGE MODEL (free, offline, no key, no daily limit)
Run install-local-ai.bat once: it installs Ollama and the model qwen2.5:7b ("install-local-ai.bat -Model qwen2.5:3b" for a weak PC).
After a worker restart the desk's AI jobs (story writer, planner, director, AI Producer, product 3D shape is NOT included: that needs a picture-reading cloud AI)
run on your PC. Choose it in Settings > AI assistant > "Local AI on my PC", or keep a cloud key and the local model takes over automatically when the free cloud limit is used up.
A 7B model is clearly weaker than Claude or Gemini: stories are plainer and the shot-plan JSON sometimes needs a retry. The desk keeps working when it fails.


PROMO VIDEO FROM AN HTML PAGE ("Promo studio" tab and Trending videos -> "AI promo")
Needs exactly what the product videos need: ffmpeg + Chrome/Edge + Playwright (npm install playwright-core is enough, the Chrome or Edge already on the PC is used).
The desk writes and fact-checks the script, then sends your PC one HTML page. The PC draws every frame (draft: half size 30 fps, final: full size 60 fps),
mixes the voice-over (only if a voice engine is set up above) and the music, and uploads the MP4. The worker shows "promo" in its list of things it can make.
