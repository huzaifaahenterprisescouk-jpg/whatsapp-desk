# Render cleanup

Keep the completed render and the inputs needed to rebuild its intermediate
stages. Determine the completed render from each project's configuration rather
than its filename or modification time.

## Identify the final render

For the 11 working scenes inspected on 2026-11-09, the pipeline was:

```text
source takes + soundtrack
  -> 04_plate.mp4       silent assembled picture
  -> final.mp4          assembled picture with soundtrack
  -> final_overlay.mp4  titles, subtitles, and graphics
  -> final_sfx.mp4      sound effects added
  -> final_vfx.mp4      finishing effects; source audio copied
```

The retained finished file is **`final_vfx.mp4`** in these scenes. Confirm this by
reading `prompts/<run>-sfx/sfx.yml` and `prompts/<run>-vfx/cues.yml`: their `source`
and `out` fields establish the order. The implementation is in
`lib/pipeline/steps/shots.rb`, `lib/pipeline/steps/overlay.rb`, `lib/media/sfx.rb`,
and `lib/media/vfx.rb` in each working project.

Other projects can use a different order or output name. For example, `vfx:bake`
can finish the picture inside `final_overlay.mp4` before the sound-effects pass.
Follow the actual configuration and export destination for that project.

## What to remove and retain

| Category | Cleanup rule |
| --- | --- |
| Earlier assembled renders | Remove `04_plate.mp4`, `final.mp4`, `final_overlay.mp4`, and `final_sfx.mp4` after confirming the completed VFX render and retained reconstruction inputs. |
| Overlay frames and previews | Remove locally rendered frame sequences when the sketch, timing data, source footage, and any sprite sources remain. |
| Sprite frames | Remove extracted cutout sequences only when their source takes, cutout parameters, and metadata remain. No sprite sequences were removed in this cleanup. |
| Review renders | Remove extracted review stills, contact images, and temporary review media; retain review reports and metadata. |
| SFX scratch audio | Remove `music.wav` and `mix.wav` under the SFX output directory when source audio/video, cue configuration, and individual sounds remain or can be rebuilt locally. |
| Dependencies and builds | Remove project-local `node_modules`, `.venv`, and `tools/vfx/.build` when installation manifests and source code remain. |
| Synthetic test output | Remove verified test-generated directories, such as `tmp/rspec-*` and the specific synthetic `output/` runs identified in the specs. Do not assume every `tmp/` or `output/` file is synthetic. |
| Rejected MP4s | Remove all `.mp4` files inside `rejected/` directories when explicitly requested. This includes rejected original takes and archived overlay renders. |
| Source assets | Retain accepted generated takes, keyframes, references, music, dialogue, and individual generated SFX. |
| Project state | Retain prompts, scripts, configuration, manifests, timing data, and audit records. |
| Deliverables | Retain the confirmed completed render and separately exported sample videos. |

Rejected original takes are not reproducible intermediates: generating again can
cost money and produce different footage. Their deletion on 2026-11-09 was
explicitly requested. Rejected images and audio were retained. Manifest history
may still reference removed rejected videos; those historical files are no longer
available for restoration or selection.

## Cleanup procedure

1. Inventory the checkout and inspect Git status, ignore rules, pipeline code,
   project configurations, and output sizes. Check that no renderer or test run
   is actively writing the directories being cleaned.
2. Identify each finished output and its dependencies. Confirm accepted shot
   files exist, the completed video contains both video and audio, and its
   duration matches the preceding versions. Record hashes of the final files.
3. Save a file-level preview before deleting anything: exact candidate paths,
   categories, sizes, allocated bytes, modification times, file types, and the
   retained-file inventory. Keep the audit outside the candidate set.
4. Use a cleanup script that defaults to preview and requires `--delete` to
   apply that saved selection. Before applying, refuse changed inventories,
   tracked files, paths outside the checkout, and symlink traversal. Delete only
   the inventoried files, not broad guessed directory globs.
5. Verify that every selected file is gone, retained sizes and modification
   times are unchanged, and retained final-video hashes still match. Account
   separately for `.DS_Store` files that Finder recreates during the cleanup.
6. Record actual results and recovery instructions. Measure allocated bytes as
   an estimate of reclaimed storage; filesystem snapshots, shared blocks, and
   metadata can make the change in available disk space differ.

For silent plates, this cleanup additionally compared the compressed video-stream
SHA-256 against `final.mp4` before removing the plate. The later cleanup also
removed `final.mp4`, so recovery now starts from the accepted source takes.

## Rebuild intermediate stages

Run these commands from the relevant project, such as `work/too-salty`, replacing
`<run>` with its scene name:

```sh
ruby mv.rb setup
RUN=<run> ruby mv.rb gen:shots
RUN=<run> ruby mv.rb anim:overlay
SFX=<run>-sfx ruby mv.rb sfx:mix
```

`gen:shots` reuses the accepted source takes and reconstructs `04_plate.mp4` and
`final.mp4`. **Do not set `FORCE=1` for this step**: that requests new takes.
`anim:overlay` uses the retained sketch and timing data to rebuild overlay frames
and `final_overlay.mp4`. `sfx:mix` uses retained sound files and cues to rebuild
scratch audio and `final_sfx.mp4`. These steps leave `final_vfx.mp4` intact.

If a scene needs sprite frames removed by an earlier cleanup, restore them before
the overlay step with `RUN=<run> RECUT=1 FORCE=1 ruby mv.rb gen:clips`. Confirm the
saved source clips exist first; `RECUT=1` selects those rather than new generations.

Rebuild Swift tools with `ruby mv.rb vfx:build`. Extract review frames from retained
videos or use the project's review/preview operations. Rerun the relevant local
specs to regenerate synthetic test artifacts. There is no need to rebuild anything
just to play the retained finished videos.

Manifests are preserved, so a stage can remain marked complete after its
intermediates are deleted. Invoke the explicit local rebuild operations above.
Rejected original takes cannot be restored by these commands.

## Completed cleanup: 2026-11-09

| Pass | Removed | Allocated space |
| --- | --- | ---: |
| Regenerable intermediates and caches | 22,091 files: silent assemblies, overlay/review frames, SFX scratch mixes, dependencies, build products, synthetic tests, and Finder metadata | 1.586 GiB |
| Earlier render variants | 33 files across 11 scenes: `final.mp4`, `final_overlay.mp4`, and `final_sfx.mp4` | 1.412 GiB |
| Rejected videos | 32 MP4s inside `rejected/` directories | 411.13 MiB |
| **Total** | **22,156 files removed** | **3.399 GiB** |

All 11 `final_vfx.mp4` files were preserved and their hashes verified during the
render-variant pass. The rejected-video pass verified 4,656 retained files and
left no rejected MP4s. Accepted source assets and sample exports remain.
Some Finder metadata regenerated automatically after deletion.

Local audit records and the scripts used for these passes are under:

```text
work/cleanup-2026-11-09/
  cleanup.py, before.json, preview.json, result.json, REPORT.txt, RESTORE.txt
  final-variants/cleanup.py, before.json, preview.json, result.json, REPORT.txt
  rejected-videos/cleanup.py, before.json, preview.json, result.json
```

These records are ignored local files, not part of a fresh checkout. They describe
the inventories at the time of each pass; do not replay an old `--delete` against
a changed workspace. Prepare and inspect a fresh preview for any future cleanup.
