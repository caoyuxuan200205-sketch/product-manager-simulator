"""Crop the approved transparent 4x4 icon sheets into game-ready PNG assets."""

from pathlib import Path
from PIL import Image
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "outputs" / "equipment-icon-sheets"
DEST = ROOT / "dist" / "assets" / "equipment"
SHEETS = {
    "a": [
        "E102", "E103", "E104", "E105",
        "E106", "E202", "E203", "E205",
        "E206", "E301", "E302", "E303",
        "E304", "E305", "E306", "E401",
    ],
    "b": [
        "E402", "E403", "E404", "E405",
        "E406", "I102", "I103", "I104",
        "I105", "I201", "I202", "I203",
        "I204", "I205", "I301", "I302",
    ],
    "c": [
        "I303", "I304", "I305", "I401",
        "I402", "I403", "I404", "I405",
        "M201", "M301", "M401", "M402",
        "M403", "M404", None, None,
    ],
}
SINGLES = {
    "E101": SOURCE / "E101.png",
    "E201": ROOT / "outputs" / "equipment-icon-style-samples" / "E201-recorder.png",
    "E204": ROOT / "outputs" / "equipment-icon-style-samples" / "E204-watch.png",
    "I101": ROOT / "outputs" / "equipment-icon-style-samples" / "I101-tea.png",
    "M101": ROOT / "outputs" / "equipment-icon-style-samples" / "M101-chip.png",
}


def icon(canvas: Image.Image) -> Image.Image:
    """Keep the alpha edges, trim empty margin, then center at a common scale."""
    canvas = canvas.convert("RGBA")
    pixels = np.array(canvas)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(
        (pixels[:, :, 3] > 40).astype("uint8"), connectivity=8
    )
    if count > 1:
        largest = max(stats[1:, cv2.CC_STAT_AREA])
        valid = [index for index in range(1, count)
                 if stats[index, cv2.CC_STAT_AREA] >= max(48, largest * .01)]
        mask = np.isin(labels, valid).astype("uint8")
        mask = cv2.dilate(mask, np.ones((3, 3), dtype="uint8"), iterations=2)
        pixels[:, :, 3] *= mask
        canvas = Image.fromarray(pixels, "RGBA")
    solid = canvas.getchannel("A").point(lambda alpha: 255 if alpha > 100 else 0)
    box = solid.getbbox()
    if not box:
        raise ValueError("Empty icon cell")
    left, top, right, bottom = box
    pad = 4
    canvas = canvas.crop((max(0, left - pad), max(0, top - pad),
                          min(canvas.width, right + pad),
                          min(canvas.height, bottom + pad)))
    ratio = min(216 / canvas.width, 216 / canvas.height)
    size = (max(1, round(canvas.width * ratio)), max(1, round(canvas.height * ratio)))
    canvas = canvas.resize(size, Image.Resampling.LANCZOS)
    output = Image.new("RGBA", (256, 256), (0, 0, 0, 0))
    output.alpha_composite(canvas, ((256 - size[0]) // 2, (256 - size[1]) // 2))
    return output


def main() -> None:
    DEST.mkdir(parents=True, exist_ok=True)
    written = []
    for sheet, ids in SHEETS.items():
        image = Image.open(SOURCE / f"sheet-{sheet}.png").convert("RGBA")
        for n, item_id in enumerate(ids):
            if not item_id:
                continue
            row, column = divmod(n, 4)
            inset = 18
            box = (round(column * image.width / 4) + inset,
                   round(row * image.height / 4) + inset,
                   round((column + 1) * image.width / 4) - inset,
                   round((row + 1) * image.height / 4) - inset)
            icon(image.crop(box)).save(DEST / f"{item_id}.png", optimize=True)
            written.append(item_id)
    for item_id, source in SINGLES.items():
        icon(Image.open(source)).save(DEST / f"{item_id}.png", optimize=True)
        written.append(item_id)
    if len(written) != 51 or len(set(written)) != 51:
        raise ValueError(f"Expected 51 unique icons, got {len(written)}")
    print(f"Wrote {len(written)} transparent inventory icons to {DEST}")


if __name__ == "__main__":
    main()
