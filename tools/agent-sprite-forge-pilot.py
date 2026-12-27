#!/usr/bin/env python3
"""Package existing Solange art through pinned ASF v1.0.0; never generate or modify game assets."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time

from PIL import Image

PIN = "5375f7d274acc40ef20638d9bcc9777dc6eba599"


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--upstream", required=True, type=Path, help="Reviewed, existing Agent Sprite Forge checkout")
    p.add_argument("--out", required=True, type=Path, help="New scratch output directory outside the game repo")
    p.add_argument("--repo", type=Path, default=Path(__file__).resolve().parents[1])
    a = p.parse_args()
    repo, upstream, out = a.repo.resolve(), a.upstream.resolve(), a.out.resolve()
    if out.exists() or out == repo or repo in out.parents:
        raise SystemExit("Use a new output folder outside the game repository.")
    revision = subprocess.check_output(["git", "-C", str(upstream), "rev-parse", "HEAD"], text=True).strip()
    if revision != PIN:
        raise SystemExit(f"Wrong upstream commit {revision}; expected {PIN}")
    tracked = subprocess.check_output(["git", "-C", str(upstream), "status", "--porcelain", "--untracked-files=no"], text=True).strip()
    if tracked:
        raise SystemExit("Upstream tracked files have local changes; use a clean reviewed checkout.")
    sheet = repo / "public/assets/generaciones.png"
    palette = repo / "src/paleta.json"
    # Guard against atlas or animation contract changes. No historical attribution inference.
    names = (repo / "src/generaciones.js").read_text(encoding="utf-8")
    cadence = (repo / "src/eraArt.js").read_text(encoding="utf-8")
    if "'Simón','Solange','Jacinto'" not in names or "1+Math.floor(t*12)%4" not in cadence:
        raise SystemExit("Game contract changed; re-review row and animation timing.")
    img = Image.open(sheet).convert("RGBA")
    if img.size != (512, 1248):
        raise SystemExit(f"Unexpected atlas shape {img.size}")
    raw = out / "source"
    frames = raw / "frames"
    frames.mkdir(parents=True)
    shutil.copyfile(palette, raw / "paleta.json")
    allowed = {tuple(bytes.fromhex(c[1:])) for c in json.loads(palette.read_text())}
    frame_names = ["idle", "run-1", "run-2", "run-3", "run-4"]
    checks = []
    for index, name in enumerate(frame_names):
        frame = img.crop((index * 64, 6 * 52, (index + 1) * 64, 7 * 52))
        values = list(frame.get_flattened_data()) if hasattr(frame, "get_flattened_data") else frame.getdata()
        alpha = set(c[3] for c in values)
        rgb = set(c[:3] for c in values if c[3])
        bounds = frame.getchannel("A").getbbox()
        if not bounds or bounds[3] != 50 or alpha != {0, 255}:
            raise SystemExit(f"Frame {name} failed binary alpha or anchor test.")
        dest = frames / f"{name}.png"
        frame.save(dest)
        checks.append({"name": name, "bounds": list(bounds), "binary_alpha": True,
                       "unique_visible_colors": len(rgb), "off_palette_colors": len(rgb - allowed),
                       "sha256": sha(dest)})
    manifest = {"schema": "generate2dsprite.animation_clips.v2",
                "frames": [{"name": n, "file": f"frames/{n}.png"} for n in frame_names],
                "anchor_px": [32, 50], "sampling": "nearest", "pixel_art": True,
                "art_source": "existing", "placeholder": False, "body_height_px": 48,
                "palette_ref": "paleta.json",
                "clips": {"idle": {"frames": ["idle"], "ticks": [30], "loop_policy": "cycle", "role": "player"},
                          "run": {"frames": frame_names[1:], "ticks": [5] * 4, "loop_policy": "cycle", "role": "player"}},
                "states": {"idle": "idle", "moving": "run"}}
    # Idle preview hold is illustrative; run is the game's 12-frame/s cadence.
    manifest_path = raw / "clips.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n")
    command = [sys.executable, str(upstream / "skills/generate2dsprite/scripts/build_animation_clips.py"),
               "--manifest", str(manifest_path), "--output-dir", str(out / "bundle"),
               "--preview-scale", "4", "--preview-background", "checker", "--strict"]
    # No provider keys or user home supplied to the packaging process.
    env = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": str(raw), "LANG": "C.UTF-8",
           "PYTHONDONTWRITEBYTECODE": "1"}
    start = time.perf_counter()
    result = subprocess.run(command, cwd=out, env=env, text=True, capture_output=True, timeout=60)
    elapsed = time.perf_counter() - start
    if result.returncode:
        raise SystemExit(result.stderr or result.stdout)
    output = out / "bundle"
    source_hashes = sorted(c["sha256"] for c in checks)
    output_hashes = sorted(sha(i) for i in (output / "frames").glob("*.png"))
    if source_hashes != output_hashes:
        raise SystemExit("ASF did not preserve the input PNG bytes.")
    meta = json.loads((output / "animation-clips.json").read_text())
    receipt = {"source_sha256": sha(sheet), "palette_sha256": sha(palette), "upstream_commit": PIN,
               "art_source": "existing, no generation or API", "frames": checks, "copy_bytes_exact": True,
               "run_timing_ms": meta["clips"]["run"]["duration_ms"],
               "run_preview_verified": meta["clips"]["run"]["preview"]["timeline_verified"],
               "visible_rgb_alpha_exact": meta["clips"]["run"]["preview"]["alpha_and_visible_rgb_exact"],
               "packaging_elapsed_s": round(elapsed, 3),
               "output_bytes": sum(f.stat().st_size for f in output.rglob("*") if f.is_file()),
               "upstream_result": json.loads(result.stdout), "new_asset_admitted": False,
               "gameplay_validation": "not executed; candidate packaging only"}
    # Keep the receipt portable; absolute paths aren't needed to identify the result.
    receipt["upstream_result"].pop("output", None)
    receipt["upstream_result"].pop("metadata", None)
    (out / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(json.dumps(receipt, indent=2))


if __name__ == "__main__":
    main()
