# Cloud playtest · 2 January 2027

Baseline: `0ddc48644ece6855c579d1d4494a4c1e4c493b82` (main). Actual Chromium Canvas captures accompany the private review, not this public change. The boat run used the exact runtime before the final compact HUD and water batching; the ridge browser run used both final runtime fixes but stopped at area 16 of 30 when the Cloud session was interrupted. The final deterministic headless campaign completed both routes (30 of 30 areas each).

## Reproduced and repaired

| Fault | Reproduction | Repair |
|---|---|---|
| Movement stopped on releasing one of two keys for the same action | Hold Right + D, release Right, continue holding D | Independent input ownership for keyboard, touch and controller; clearing focus clears all owners/edges |
| Ctrl+D moved the player | Press Ctrl+D during gameplay | Modifier shortcuts belong to the browser; modal keys cannot leak into gameplay |
| Jump partly outside the display | 320 × 568 and 390 × 844 touch viewports | Two rows of action buttons in portrait, 44 px directional targets; all hitboxes stay in the viewport |
| Enemy jump pose changed with render frequency | Render the same dog or thief twice | Record rising/falling in the simulation, not inside the renderer |
| Elite projectile froze when its target left the firing zone or the source was stunned | Retreat outside 280 px after emission | Independently advance and expire existing projectiles |
| Loot toast covered the bonus label | Collect amber on a delivery/escort route | Compact toast ends at y=91, above bonus at y=94 |
| Flat or floating shadows and disconnected light | Walk/jump by a ledge, fire, cave or surveillance light | Pixel contact bands clipped against actual supporting tiles; sprite-only tint follows physical weather/light and cover |

Wet Pixels is pinned and tested as an optional offline art workflow, not as a new engine. See [the integration](../../WET-PIXELS.md) and [the receipt](../../wet-pixels-receipt.json). The native 64 × 52 Solange run finished with 39,936 matching RGBA pixels, exact foot pivots and a one-second animation cycle.

## Visual checks

Actual game captures were reviewed in the cave, surveillance encounter and mobile layout. The images were delivered privately; they are not part of this public repository change.

## Campaign proof

The final release check passed 312 tests. [Boat](campaign-final-boat-headless.json) and [ridge](campaign-final-ridge-headless.json) each complete 30 areas and all 180 objectives in deterministic headless runs. The [final ridge browser receipt](campaign-final-ridge-browser-partial.json) records 16 areas with no reported script errors before the session ended; it is not a completed browser run. The [earlier boat browser receipt](campaign-boat-before-hud-water.json) completes all 30 areas before the final HUD and water batching changes.

## Performance

The water crest is rendered with two opaque path fills, rather than two fills per 4 px column. Reflections remain in their original order. At 640 px width: 400 → 82 draw fills (4.88× fewer fills, not 4.88× faster gameplay). A Chromium RGBA comparison of 40 daylight/storm/clipped scenarios compared 9,830,400 pixels with zero differences. The separate 24-round software-raster benchmark measured median 242.45 → 167.60 ms for 180 crest renders plus readback (~1.45× scoped speedup). Other concurrent Cloud work added noise. Those measurements describe this operation, not whole-game FPS.

The [earlier A/B receipt](renderer-before-water-batch.json) records real `requestAnimationFrame` intervals and Canvas counts in five matched scenes before batching. The shared Cloud has no physical GPU; whole-frame results varied, including regressions. The [final moving-render receipt](renderer-final.json) contains 12 measured runs. No 60 FPS or general FPS improvement is asserted.

## Reproduce

```sh
npm ci
npm run release:check
node tools/campaign-run.mjs --json
node tools/campaign-run.mjs --ridge --json
# In one shell:
npm run dev
# In another shell (Python Playwright and Chromium installed):
python3 tools/cloud-playtest.py --out /tmp/quisqueya-boat --route boat
python3 tools/cloud-playtest.py --out /tmp/quisqueya-ridge --route ridge
python3 tools/bench-water.py /tmp/quisqueya-water.json
```

`cloud-playtest.py` exercises menus, actual keyboard events, a saved game, and then the real Canvas campaign using development-only fixed-step playback. It keeps all carried state between chapters. The accelerated 60 Hz game clock is not a human playthrough or a frame-rate benchmark. CI runs the same release and browser checks on pull requests without deploying the game.
