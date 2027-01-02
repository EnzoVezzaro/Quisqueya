#!/usr/bin/env python3
"""Round-trip a native Quisqueya run cycle through the pinned Wet Pixels CLI."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/assets/generaciones.png"
UPSTREAM = "aefa0a4a445796c5b01ecf33c25757bdfcbc8b87"
CELL = (64, 52)
PIVOT = (32, 50)
HERO = 6  # Solange, src/generaciones.js.
POSES = (1, 2, 3, 4)
FPS = 12  # eraActor in src/eraArt.js.

def require(condition, message):
    if not condition:
        raise ValueError(message)


def git(checkout, *args):
    return subprocess.check_output(
        ["git", "-C", str(checkout), *args], text=True
    ).strip()


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def rect(pose):
    w, h = CELL
    return (pose * w, HERO * h, w, h)


def bounds(region):
    x, y, w, h = region
    return x, y, x + w, y + h


def make_timing():
    # Wet Pixels exports integer milliseconds. Three repeats of the four
    # native poses fit exactly in one second, keeping rounding error below
    # 0.5 ms at any boundary without drifting across subsequent loops.
    frames = []
    for i in range(FPS):
        x, y, w, h = rect(POSES[i % len(POSES)])
        duration = round((i + 1) * 1000 / FPS) - round(i * 1000 / FPS)
        frames.append({
            "filename": f"solange-run-{i:02}",
            "frame": dict(x=x, y=y, w=w, h=h),
            "rotated": False,
            "trimmed": False,
            "sourceSize": dict(w=w, h=h),
            "duration": duration,
        })
    return {"frames": frames}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--wet-pixels", type=Path, required=True,
                        help="Clean external source checkout at the pinned revision")
    parser.add_argument("--out", type=Path, required=True,
                        help="New directory outside both source checkouts")
    args = parser.parse_args()
    upstream = args.wet_pixels.resolve()
    out = args.out.resolve()
    require(git(upstream, "rev-parse", "--show-toplevel") == str(upstream),
            "Choose the Wet Pixels checkout root")
    require(git(upstream, "rev-parse", "HEAD") == UPSTREAM,
            f"Expected Wet Pixels {UPSTREAM}")
    require(not git(upstream, "status", "--porcelain", "--untracked-files=all"),
            "Wet Pixels checkout must be clean")
    require(not any(out == p or out.is_relative_to(p) for p in (ROOT, upstream)),
            "Put output outside both source checkouts")
    require(not out.exists(), "Output directory already exists; choose a fresh path")
    require((upstream / "pixel.py").is_file(), "Wet Pixels source launcher is missing")

    # This proof is intentionally tied to this authored pose bank and renderer
    # contract. Fail if a future game update changes the cadence or anchor.
    game = (ROOT / "src/eraArt.js").read_text()
    require(re.search(r"Math\.floor\(\s*t\s*\*\s*12\s*\)\s*%\s*4", game)
            and re.search(r"-32,\s*top\s*-\s*50,\s*64,\s*bottom\s*-\s*top", game),
            "Review the run cadence and foot anchor in src/eraArt.js")
    cast = (ROOT / "src/generaciones.js").read_text()
    names = re.search(r"const names\s*=\s*\[([^]]+)\]", cast)
    require(names and re.findall(r"'([^']+)'", names[1])[HERO] == "Solange",
            "Review the Solange atlas row")

    source_sha = sha256(SOURCE)
    with Image.open(SOURCE) as image:
        atlas = image.convert("RGBA")
    require(atlas.size == (512, 1248), "Unexpected source atlas shape")
    timing = make_timing()
    original = [atlas.crop(bounds(rect(p))) for p in POSES]
    for i, frame in enumerate(original):
        alpha = frame.getchannel("A")
        require(alpha.getbbox() and alpha.getbbox()[3] == PIVOT[1],
                f"Source pose {POSES[i]} no longer contacts the foot row")
        require(all(a == 0 or a == 255 for a in alpha.tobytes()),
                f"Source pose {POSES[i]} has non-binary alpha")

    out.mkdir(parents=True)

    def pixel(*argv):
        # Isolate Python's import path; the launcher selects its own pinned
        # package. Do not install a skill, Godot addon, or global dependencies.
        return subprocess.check_output(
            [sys.executable, "-I", "-B", str(upstream / "pixel.py"), *map(str, argv)],
            cwd=out, text=True
        )

    doctor = json.loads(pixel("doctor", "--json"))
    require(doctor["ok"], "Wet Pixels doctor failed")
    (out / "doctor.json").write_text(json.dumps(doctor, indent=2) + "\n")
    sidecar = out / "source-timing.json"
    sidecar.write_text(json.dumps(timing, indent=2) + "\n")
    drawing = out / "solange"
    pixel("import", SOURCE, "--timing", sidecar, "--clip", "solange-run",
          "--pivot", *PIVOT, "-o", drawing)
    pixel("proof", drawing, "--frames", 0, 1, 2, 3, "--columns", 4,
          "--scale", 3, "-o", out / "proof.png")
    sheets = out / "export"
    pixel("export", drawing, "--no-godot", "--columns", 4, "-o", sheets)
    actor = json.loads((sheets / "actor.json").read_text())
    require(actor["initial"] == "solange-run", "Wrong exported initial clip")
    clip = actor["clips"][actor["initial"]]
    require(actor["size"] == list(CELL) and clip["size"] == list(CELL),
            "Wet Pixels changed the native cell size")
    require(actor["pivot"] == list(PIVOT) and clip["pivot"] == list(PIVOT),
            "Wet Pixels moved the game's foot pivot")
    require(clip["loop"] and clip["duration_ms"] == 1000,
            "The run must loop every second")
    require(len(clip["frames"]) == FPS, "Wrong exported frame count")
    with Image.open(sheets / clip["sheets"]["paint"]) as image:
        sheet = image.convert("RGBA")
    require(sheet.size == (CELL[0] * 4, CELL[1] * 3), "Wrong exported sheet shape")
    require(set(p.name for p in sheets.iterdir()) == {"actor.json", "solange-run.png"},
            "Unexpected game-specific files in the engine-free export")

    start = 0
    frames = []
    for i, entry in enumerate(clip["frames"]):
        expected_ms = timing["frames"][i]["duration"]
        require((entry["at_ms"], entry["ms"]) == (start, expected_ms),
                f"Timing mismatch at frame {i}")
        expected_rect = (i % 4 * CELL[0], i // 4 * CELL[1], *CELL)
        require(tuple(entry["rect"]) == expected_rect, f"Wrong rectangle at frame {i}")
        frame = sheet.crop(bounds(entry["rect"]))
        expected = original[i % len(POSES)]
        require(frame.tobytes() == expected.tobytes(),
                f"RGBA mismatch in frame {i}; original atlas untouched")
        frames.append({
            "pose": POSES[i % len(POSES)],
            "at_ms": start,
            "duration_ms": expected_ms,
            "rgba_sha256": hashlib.sha256(frame.tobytes()).hexdigest(),
        })
        start += entry["ms"]

    require(sha256(SOURCE) == source_sha, "The original source atlas changed")
    require(not git(upstream, "status", "--porcelain", "--untracked-files=all"),
            "Wet Pixels checkout changed during the proof")
    receipt = {
        "upstream_commit": UPSTREAM,
        "upstream_version": doctor["wet_pixels"],
        "python": doctor["python"],
        "pillow": doctor["pillow"],
        "source": str(SOURCE.relative_to(ROOT)),
        "source_sha256": source_sha,
        "source_row": HERO,
        "source_poses": list(POSES),
        "native_fps": FPS,
        "cell": list(CELL),
        "pivot": list(PIVOT),
        "duration_ms": start,
        "frames": frames,
        "rgba_pixels_compared": FPS * CELL[0] * CELL[1],
        "rgba_mismatches": 0,
        "actor_json_sha256": sha256(sheets / "actor.json"),
        "sheet_png_sha256": sha256(sheets / clip["sheets"]["paint"]),
    }
    (out / "receipt.json").write_text(json.dumps(receipt, indent=2) + "\n")
    print(f"PASS: {FPS} frames, {receipt['rgba_pixels_compared']} RGBA pixels, 0 mismatches; "
          f"pivot {PIVOT}, {start} ms. Receipt: {out / 'receipt.json'}")


if __name__ == "__main__":
    main()
