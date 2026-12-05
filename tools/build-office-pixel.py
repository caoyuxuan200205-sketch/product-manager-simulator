"""Pack the three illustrated pixel floors and their optional decoration palettes."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ART = Path(__file__).resolve().parents[1] / "dist/assets/office/pixel"


def soft_palette(rgb):
    """Keep the pixel clusters, with quieter chroma and a cool gray shadow floor."""
    rgb = np.asarray(rgb, dtype=np.float32)
    light = (rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32))[..., None]
    color = light + 0.60 * (rgb - light)
    # A little blue in yellow-green foliage brings the brightest leaves toward sage.
    foliage = np.clip((rgb[..., 1] - rgb[..., 0]) / 42, 0, 1)
    foliage *= np.clip((rgb[..., 1] - rgb[..., 2]) / 65, 0, 1)
    color[..., 2] += 14 * foliage
    return np.clip(np.rint(color * 0.88 + [24, 28, 28]), 0, 255).astype(np.uint8)


def build_decor():
    rgb = np.asarray(Image.open(ART / "office-floor-v6-passage-clean.png").convert("RGB"), dtype=np.int16)
    r, g, b = rgb.transpose(2, 0, 1)
    y, x = np.indices(r.shape)
    # Only connected carpet receives a new dye. Gray computers and chair parts
    # elsewhere on the image can have exactly the same palette as the floor.
    neutral = (abs(r - b) < 14) & (abs(r - g) < 15) & (r > 94) & (r < 174)
    carpet = Image.fromarray(neutral.astype(np.uint8)).copy()
    ImageDraw.floodfill(carpet, (630, 538), 2)
    carpet = np.asarray(carpet) == 2
    stone = (x > 570) & (x < 980) & (y > 150) & (y < 250) & (r > g + 9) & (g > b + 6) & (r > 150)
    # Actual pod outlines and the lobby boundary are applied by OfficeDecor's SVG clips.
    desks = (x > 350) & (x < 1215) & (y > 340) & (y < 770) & (r > g + 6) & (g > b + 7)
    levels = (rgb @ [0.299, 0.587, 0.114])[..., None]
    iso_u, iso_v = (x + 2*y) // 2, (2*y - x) // 2
    planks = ((iso_u % 14 < 2) | ((iso_v + (iso_u // 14 % 2) * 32) % 64 < 2)) * -19
    chevrons = ((iso_u + abs(iso_v % 28 - 14)) % 13 < 2) * -9
    modules = ((iso_u // 35 + iso_v // 35) % 2) * 6
    flecks = ((iso_u * 31 + iso_v * 17) % 83 < 3) * 18

    def layer(name, mask, tint, grain=0):
        if not mask.any():
            raise ValueError(f"{name} has no visible pixels")
        color = np.clip(levels * np.array(tint) + np.asarray(grain)[..., None], 0, 255)
        result = Image.fromarray(np.where(mask[..., None], soft_palette(color), 0))
        result.putalpha(Image.fromarray(mask.astype(np.uint8) * 255))
        result.save(ART / (name + ".webp"), lossless=True, method=5)

    layer("lobby-oak-v1", stone, (1.05, 0.78, 0.48), planks)
    layer("lobby-terrazzo-v1", stone, (0.49, 0.52, 0.57), flecks)
    layer("workspace-carpet-warm-greige-v1", carpet, (1.18, 1.06, 0.91))
    layer("workspace-carpet-charcoal-module-v1", carpet, (0.62, 0.64, 0.69), modules)
    layer("workspace-carpet-bluegray-herringbone-v1", carpet, (0.70, 0.87, 1.02), chevrons)
    for name, tint in [("walnut", (0.71, 0.47, 0.35)), ("nordic-cream", (1.13, 1.06, 0.91)),
                       ("obsidian-tech", (0.43, 0.48, 0.55)), ("warm-taupe", (0.89, 0.76, 0.65))]:
        layer("desks-" + name + "-transparent-v2", desks, tint)


if __name__ == "__main__":
    for source in sorted(ART.glob("office-floor*.png")):
        with Image.open(source) as image:
            Image.fromarray(soft_palette(image.convert("RGB"))).save(source.with_suffix(".webp"), quality=95, method=6)
    build_decor()
