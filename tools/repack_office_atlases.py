"""Repack office NPC atlases into isolated, padded runtime frames.

The image generator is asked for a 4x6 grid, but some characters cross the
nominal 256x256 cell borders.  Cropping each nominal cell therefore cuts a
head/foot off one pose and can include that fragment in the neighbouring pose.

This tool treats atlas-v1.png as immutable source art, assigns opaque connected
components to their intended cells, isolates every pose with a mask, and writes
an atlas-v2.png whose 256x336 tiles have safe transparent margins.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
from pathlib import Path

import cv2
import numpy as np
from PIL import Image
from scipy import ndimage


ROOT = Path(__file__).resolve().parents[1]
OFFICE = ROOT / "dist" / "assets" / "office"
SOURCE_NAME = "atlas-v1.png"
RUNTIME_NAME = "atlas-v2.png"
SOURCE_CELL = 256
TILE_WIDTH = 256
TILE_HEIGHT = 336
TILE_PADDING = 12
ALPHA_THRESHOLD = 128
MIN_COMPONENT_AREA = 150
SOFT_EDGE_RADIUS = 2.0
FUSED_SECONDARY_FRACTION = 0.30


def _frame_map(data: dict) -> dict[tuple[int, int], dict]:
    frames = {(int(frame["row"]), int(frame["col"])): frame for frame in data["frames"]}
    expected = {(row, col) for row in range(6) for col in range(4)}
    if set(frames) != expected:
        missing = sorted(expected - set(frames))
        extra = sorted(set(frames) - expected)
        raise ValueError(f"invalid frame cells; missing={missing}, extra={extra}")
    return frames


def _component_masses(labels: np.ndarray, label: int) -> list[tuple[tuple[int, int], int]]:
    masses: list[tuple[tuple[int, int], int]] = []
    for row in range(6):
        for col in range(4):
            cell = labels[
                row * SOURCE_CELL : (row + 1) * SOURCE_CELL,
                col * SOURCE_CELL : (col + 1) * SOURCE_CELL,
            ]
            mass = int((cell == label).sum())
            if mass:
                masses.append(((row, col), mass))
    masses.sort(key=lambda item: item[1], reverse=True)
    return masses


def _distance_to_rect(
    ys: np.ndarray, xs: np.ndarray, frame: dict
) -> np.ndarray:
    x0, y0 = int(frame["sx"]), int(frame["sy"])
    x1, y1 = x0 + int(frame["sw"]) - 1, y0 + int(frame["sh"]) - 1
    dx = np.maximum(np.maximum(x0 - xs, 0), xs - x1)
    dy = np.maximum(np.maximum(y0 - ys, 0), ys - y1)
    return dx.astype(np.float64) ** 2 + dy.astype(np.float64) ** 2


def isolate_frames(rgba: np.ndarray, data: dict) -> list[np.ndarray]:
    """Return 24 source-sized boolean masks, one isolated pose per cell."""
    alpha = rgba[:, :, 3]
    hard = (alpha >= ALPHA_THRESHOLD).astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(hard, 8)
    current = _frame_map(data)
    markers = np.zeros(alpha.shape, dtype=np.uint8)

    for label in range(1, count):
        area = int(stats[label, cv2.CC_STAT_AREA])
        if area < MIN_COMPONENT_AREA:
            continue
        masses = _component_masses(labels, label)
        if not masses:
            continue
        secondary_fraction = masses[1][1] / area if len(masses) > 1 else 0.0
        component = labels == label
        if secondary_fraction < FUSED_SECONDARY_FRACTION:
            row, col = masses[0][0]
            markers[component] = row * 4 + col + 1
            continue

        # Two neighbouring poses sometimes touch through their antialiased edge.
        # Existing v1 rectangles still provide reliable interior seeds for the
        # two halves.  Assign every hard-alpha pixel to its nearest v1 rectangle.
        candidates = [cell for cell, mass in masses if mass / area >= 0.08]
        ys, xs = np.where(component)
        if (
            len(candidates) == 2
            and candidates[0][1] == candidates[1][1]
            and abs(candidates[0][0] - candidates[1][0]) == 1
        ):
            upper, lower = sorted(candidates)
            border = lower[0] * SOURCE_CELL
            search_start = max(int(ys.min()) + 1, border - 96)
            search_end = min(int(ys.max()) - 1, border + 96)
            row_counts = [
                (int((ys == y).sum()), abs(y - border), y)
                for y in range(search_start, search_end + 1)
                if int((ys == y).sum()) > 0
            ]
            if not row_counts:
                raise ValueError(f"cannot find separation seam for fused cells {candidates}")
            minimum, _, valley_start = min(row_counts)
            counts_by_row = {y: count for count, _, y in row_counts}
            valley_limit = max(minimum * 1.8, minimum + 8)
            # Use the lower edge of the narrow contact valley.  The exact
            # minimum can leave the upper pose's shoe/hair tip attached to the
            # lower pose as a floating fragment.
            valley_end = valley_start
            while counts_by_row.get(valley_start - 1, valley_limit + 1) <= valley_limit:
                valley_start -= 1
            while counts_by_row.get(valley_end + 1, valley_limit + 1) <= valley_limit:
                valley_end += 1
            # Pixels in the contact valley are the inseparable overlap/bridge.
            # Dropping this narrow strip is preferable to showing it as a
            # detached shoe below one pose or a floating hair tuft above the next.
            upper_pixels = ys < valley_start
            lower_pixels = ys > valley_end
            markers[ys[upper_pixels], xs[upper_pixels]] = upper[0] * 4 + upper[1] + 1
            markers[ys[lower_pixels], xs[lower_pixels]] = lower[0] * 4 + lower[1] + 1
            continue
        distances = np.stack([_distance_to_rect(ys, xs, current[cell]) for cell in candidates])
        winner = np.argmin(distances, axis=0)
        for index, (row, col) in enumerate(candidates):
            selected = winner == index
            markers[ys[selected], xs[selected]] = row * 4 + col + 1

    # A seam can leave a few pixels from the neighbouring pose on the wrong
    # side.  A valid character silhouette is the dominant connected component;
    # discard detached hair/shoe slivers before restoring antialiased edges.
    for index in range(1, 25):
        count, frame_labels, stats, _ = cv2.connectedComponentsWithStats(
            (markers == index).astype(np.uint8), 8
        )
        if count <= 2:
            continue
        largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        markers[(markers == index) & (frame_labels != largest)] = 0

    missing = [index for index in range(1, 25) if int((markers == index).sum()) < 500]
    if missing:
        cells = [((index - 1) // 4, (index - 1) % 4) for index in missing]
        raise ValueError(f"could not isolate all 24 poses; missing/weak cells={cells}")

    # Restore a narrow antialiased fringe around each hard-alpha silhouette.
    # Nearest-marker ownership prevents the fringe from swallowing a neighbour.
    distance, nearest = ndimage.distance_transform_edt(markers == 0, return_indices=True)
    nearest_labels = markers[tuple(nearest)]
    support = (alpha > 0) & (distance <= SOFT_EDGE_RADIUS)
    return [(support & (nearest_labels == index)) for index in range(1, 25)]


def _anchor_x(frame_rgba: np.ndarray) -> float:
    alpha = frame_rgba[:, :, 3].astype(np.float64)
    head = alpha[: min(36, alpha.shape[0]), :]
    total = float(head.sum())
    if total <= 0:
        return (frame_rgba.shape[1] - 1) / 2
    _, xx = np.indices(head.shape)
    return float((xx * head).sum() / total)


def build_runtime_atlas(source: Image.Image, data: dict) -> tuple[Image.Image, list[dict]]:
    rgba = np.asarray(source.convert("RGBA"))
    masks = isolate_frames(rgba, data)
    atlas = np.zeros((TILE_HEIGHT * 6, TILE_WIDTH * 4, 4), dtype=np.uint8)
    frames: list[dict] = []

    for index, mask in enumerate(masks):
        row, col = divmod(index, 4)
        ys, xs = np.where(mask)
        if not len(xs):
            raise ValueError(f"row {row}, col {col} has no isolated pixels")
        x0, x1 = int(xs.min()), int(xs.max())
        y0, y1 = int(ys.min()), int(ys.max())
        crop = rgba[y0 : y1 + 1, x0 : x1 + 1].copy()
        crop_mask = mask[y0 : y1 + 1, x0 : x1 + 1]
        crop[~crop_mask] = 0
        height, width = crop.shape[:2]
        if width + TILE_PADDING * 2 > TILE_WIDTH or height + TILE_PADDING * 2 > TILE_HEIGHT:
            raise ValueError(
                f"row {row}, col {col} crop {width}x{height} exceeds "
                f"{TILE_WIDTH}x{TILE_HEIGHT} safe tile"
            )

        # Keep feet/shadows on a shared baseline and center the isolated sprite.
        paste_x = col * TILE_WIDTH + (TILE_WIDTH - width) // 2
        paste_y = row * TILE_HEIGHT + TILE_HEIGHT - TILE_PADDING - height
        atlas[paste_y : paste_y + height, paste_x : paste_x + width] = crop
        frames.append(
            {
                "row": row,
                "col": col,
                "sx": paste_x,
                "sy": paste_y,
                "sw": width,
                "sh": height,
                "anchorX": round(_anchor_x(crop), 2),
                "height": 66 if row == 4 else 80,
            }
        )

    return Image.fromarray(atlas, "RGBA"), frames


def _global_name(sprite_path: Path) -> str:
    text = sprite_path.read_text(encoding="utf-8")
    match = re.match(r"\s*window\.([A-Za-z0-9_]+)\s*=", text)
    if not match:
        raise ValueError(f"cannot find sprite global in {sprite_path}")
    return match.group(1)


def _atomic_text(path: Path, text: str) -> None:
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(text, encoding="utf-8")
    temporary.replace(path)


def repack_folder(folder: Path) -> dict:
    source_path = folder / SOURCE_NAME
    json_path = folder / "atlas.json"
    sprite_path = folder / "sprite-data.js"
    if not (source_path.exists() and json_path.exists() and sprite_path.exists()):
        raise FileNotFoundError(f"incomplete character atlas folder: {folder}")

    global_name = _global_name(sprite_path)
    if not (folder / "atlas-v1.json").exists():
        shutil.copy2(json_path, folder / "atlas-v1.json")
    if not (folder / "sprite-data-v1.js").exists():
        shutil.copy2(sprite_path, folder / "sprite-data-v1.js")
    data = json.loads((folder / "atlas-v1.json").read_text(encoding="utf-8"))

    with Image.open(source_path) as source:
        runtime, frames = build_runtime_atlas(source, data)
    data.update(
        {
            "version": 2,
            "image": RUNTIME_NAME,
            "width": TILE_WIDTH * 4,
            "height": TILE_HEIGHT * 6,
            "frames": frames,
        }
    )

    runtime_path = folder / RUNTIME_NAME
    temporary_png = folder / (RUNTIME_NAME + ".tmp")
    runtime.save(temporary_png, format="PNG", optimize=True)
    temporary_png.replace(runtime_path)
    pretty = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    compact = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    _atomic_text(json_path, pretty)
    _atomic_text(sprite_path, f"window.{global_name} = {compact};\n")

    preview_path = folder / "preview.html"
    if preview_path.exists():
        preview = preview_path.read_text(encoding="utf-8")
        preview = preview.replace('href="atlas-v1.png"', 'href="atlas-v2.png"')
        preview = preview.replace(
            "请将预览页与 atlas-v1.png 放在同一文件夹。",
            "请将预览页与 atlas-v2.png 放在同一文件夹。",
        )
        preview = preview.replace(
            "24 帧 · 1024 × 1536 · 透明 PNG。",
            "24 帧 · '+data.width+' × '+data.height+' · 透明 PNG。",
        )
        _atomic_text(preview_path, preview)

    return {
        "slug": folder.name,
        "name": data.get("name", folder.name),
        "frames": len(frames),
        "maxWidth": max(frame["sw"] for frame in frames),
        "maxHeight": max(frame["sh"] for frame in frames),
    }


def update_page_cache_versions() -> None:
    pattern = re.compile(r'(assets/office/[^"\']+/sprite-data\.js\?v=)1\.0\.0')
    for filename in ("index.html", "office-mvp.html"):
        path = ROOT / "dist" / filename
        text = path.read_text(encoding="utf-8")
        _atomic_text(path, pattern.sub(r"\g<1>2.0.0", text))


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--slug", action="append", help="repack only this character slug")
    parser.add_argument("--no-page-update", action="store_true")
    args = parser.parse_args()

    requested = set(args.slug or [])
    folders = sorted(path for path in OFFICE.iterdir() if (path / SOURCE_NAME).exists())
    if requested:
        folders = [path for path in folders if path.name in requested]
        missing = requested - {path.name for path in folders}
        if missing:
            raise FileNotFoundError(f"unknown character slugs: {sorted(missing)}")

    results = []
    for folder in folders:
        result = repack_folder(folder)
        results.append(result)
        print(
            f"repacked {result['slug']}: {result['frames']} frames, "
            f"max {result['maxWidth']}x{result['maxHeight']}"
        )
    if not args.no_page_update:
        update_page_cache_versions()
    report = {"version": 2, "atlasSize": [1024, 2016], "characters": results}
    _atomic_text(
        Path(__file__).with_name("_repack-report.json"),
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
    )
    print(f"repacked {len(results)} character atlases")


if __name__ == "__main__":
    main()
