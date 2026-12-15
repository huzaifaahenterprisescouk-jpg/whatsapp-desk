# Happy WAN (action and non-dialogue)

Automatic hybrid routing uses H3 for static dialogue and Alibaba Happy WAN for other footage in `gen:shots`, `gen:clips` and `gen:video`, explicitly requesting **720p** even though Fal's API defaults to 1080p. Select `model: happy-wan` on a shot/clip, `video: { model: "happy-wan" }` in a scene, or `VIDEO_MODEL=happy-wan`. H3 and Seedance remain available through `model: h3` and `model: seedance`.

Selection precedence: item, scene, environment, automatic hybrid routing ([rules](hybrid-video.md)). Resolution follows the same precedence (`resolution`, `video.resolution`, `VIDEO_RES`, 720p). Valid tiers are 480p, 720p and 1080p. The final shot edit is still delivered at 1080p through local scaling.

The [image API](https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=alibaba/happy-wan/image-to-video) maps `image` to `start_image_url`, and `end_image` to `end_image_url`. Duration is rounded up to whole seconds, with a two-second minimum and a 45-second maximum; exact shot frame counts are preserved by local trimming. Prompts support up to 25,000 characters. No seed, draft, prompt-expansion or H3 target-audio field is supported.

```yaml
- name: breeze
  image: rooftop
  frames: 72
  prompt: A gentle breeze moves her hair in the painted rooftop setting.
  camera: slow dolly-in
  # end_image: rooftop_end
```

The [reference API](https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=alibaba/happy-wan/reference-to-video) is selected by `mode: reference`, an `audio:` track, or reference arrays. Use `reference_image_urls` (up to 50), `reference_video_urls` (up to 10), and `reference_audio_urls` (up to 10); `image_urls`, `video_urls`, and `audio_urls` are aliases. Without an explicit image list, the shot's keyframe becomes Image 1. Refer to media as `Image 1`, `Video 1`, `Audio 1` in the prompt. The generated mouth track is appended to audio references, with a timing instruction.

Reference audio must be wav/mp3, each 2–45 seconds and at most 15 MB, totaling at most 45 seconds. Reference videos must each be 2–45 seconds, 24–60 fps, at most 100 MB, totaling at most 45 seconds; input video duration is also billed. The caller must ensure these media constraints.

Reference mode cannot pin an end frame. Combining `end_image` with audio/reference media fails before submission. Reference audio guides the performance; it does not guarantee exact lip-sync. The final edit continues to use the existing clean soundtrack. `generate_audio` controls the API's output `audio` flag (default false, true when a mouth track is supplied). Aspect ratios: adaptive (API default), 21:9, 16:9, 4:3, 1:1, 3:4, 9:16.

Cached paid takes remain reusable. Changing the provider does not regenerate them automatically; use `ONLY=<shot> FORCE=1` when deliberately replacing a take. Existing explicit H3 settings such as 768P or SEED need an explicit H3 selection or adjustment for Happy WAN.

Live evaluation on 2026-12-14: a 720p image-to-video request returned 1284×716 at 24 fps. Native tier dimensions can round slightly; single-video review allows eight pixels of rounding.
