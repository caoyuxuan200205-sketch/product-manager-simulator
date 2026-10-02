"""Import staged 4x6 office character atlases into the runtime asset catalog."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import cv2
import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OFFICE = ROOT / "dist" / "assets" / "office"
ALPHA_THRESHOLD = 128

CHARACTERS = (
    {
        "name": "邱子默",
        "portrait_id": 161,
        "slug": "qiu-zimo",
        "global": "QiuZimoSprite",
        "sheet": 28,
        "position": "100% 100%",
        "features": "黑色圆领短袖 · 黑框圆眼镜 · 黑色短发",
    },
    {
        "name": "顾晨熙",
        "portrait_id": 38,
        "slug": "gu-chenxi",
        "global": "GuChenxiSprite",
        "sheet": 7,
        "position": "100% 0%",
        "features": "浅蓝衬衫 · 深灰长裤 · 黑色短发",
    },
    {
        "name": "谢承宇",
        "portrait_id": 26,
        "slug": "xie-chengyu",
        "global": "XieChengyuSprite",
        "sheet": 5,
        "position": "100% 0%",
        "features": "深色圆领上衣 · 深灰长裤 · 黑色短发",
    },
    {
        "name": "叶怀安",
        "portrait_id": 106,
        "slug": "ye-huaian",
        "global": "YeHuaianSprite",
        "sheet": 19,
        "position": "50% 100%",
        "features": "深炭灰圆领卫衣 · 深灰长裤 · 黑色短发",
    },
)


ANIMATIONS = {
    "walk": {
        "southwest": [0, 1, 2, 3],
        "southeast": [4, 5, 6, 7],
        "northwest": [8, 9, 10, 11],
        "northeast": [12, 13, 14, 15],
        "frameMs": 155,
    },
    "seated": {
        "southeast": [16, 17],
        "northwest": [18],
        "northeast": [19],
        "frameMs": 550,
    },
    "drink": {
        "southwest": [20],
        "southeast": [21],
        "northwest": [22],
        "northeast": [23],
    },
}


def find_frames(image: Image.Image) -> list[dict[str, int | float]]:
    alpha = np.asarray(image.getchannel("A"))
    mask = (alpha >= ALPHA_THRESHOLD).astype(np.uint8)
    count, labels, stats, centroids = cv2.connectedComponentsWithStats(mask, 8)
    components = []
    for label in range(1, count):
        x, y, width, height, area = map(int, stats[label])
        if area >= 1_000:
            components.append((label, x, y, width, height, centroids[label]))
    if len(components) != 24:
        raise ValueError(f"expected 24 sprite components, found {len(components)}")

    frames: list[dict[str, int | float] | None] = [None] * 24
    for label, x, y, width, height, centroid in components:
        col = min(3, max(0, int(centroid[0] // 256)))
        row = min(5, max(0, int(centroid[1] // 256)))
        index = row * 4 + col
        if frames[index] is not None:
            raise ValueError(f"multiple components mapped to row {row}, col {col}")

        # The actor is horizontally anchored to the head, not the varying stride.
        # This mirrors the established atlases and prevents lateral walk-cycle jitter.
        head_alpha = alpha[y : min(y + 36, y + height), x : x + width].astype(np.float64)
        yy, xx = np.indices(head_alpha.shape)
        anchor_x = float((xx * head_alpha).sum() / head_alpha.sum())
        frames[index] = {
            "row": row,
            "col": col,
            "sx": x,
            "sy": y,
            "sw": width,
            "sh": height,
            "anchorX": round(anchor_x, 2),
            "height": 66 if row == 4 else 80,
        }

    if any(frame is None for frame in frames):
        raise ValueError("one or more 4x6 atlas cells have no sprite")
    return frames  # type: ignore[return-value]


def readme(character: dict[str, object]) -> str:
    return f"""# {character['name']}小人素材

- 原立绘：portraitId {character['portrait_id']}，portraits_{character['sheet']}.png，位置 {character['position']}。
- 特征：{character['features']}，保持原立绘人物身份与标志性外观。
- atlas-v1.png：用户生成，1024 × 1536 RGBA，24 帧，保留原始透明图片。
- atlas-v2.png：运行时隔离图集，1024 × 2016 RGBA，每帧拥有独立透明安全区。
- atlas.json / sprite-data.js：指向 v2 图集，严格按行优先排列，以头部中心作水平锚点。
- 动作：四向行走各 4 帧；右前坐姿 2 帧、左后/右后坐姿各 1 帧；四向喝水各 1 帧。
- 站立显示高 80 像素，坐姿高 66 像素，正交轴测视角。
- preview.html：独立动作预览，含方向切换、坐姿切换、暂停和下载。

## 后半部分提示词

Keep the same character identity, face, hairstyle, outfit, color palette and lanyard in every cell. Orthographic isometric camera, semi-realistic miniature 3D office-game character, soft studio lighting, clean silhouette and consistent body proportions. Output one 1024x1536 transparent RGBA PNG arranged as an exact 4-column × 6-row sprite atlas with 24 isolated full-body sprites. Rows 1-4: four walking directions (down-left, down-right, up-left/back, up-right/back), four genuine alternating gait frames per direction: wide stride, narrow passing pose, opposite wide stride, opposite narrow passing pose; arms swing opposite the legs. Row 5: seated working poses without desk or chair, two down-right typing frames, one up-left and one up-right pose. Row 6: standing and drinking from a plain white mug in four matching directions. Keep every sprite fully inside its cell with generous transparent margins. No text, labels, guides, grid, background, floor, furniture, cast shadow, glow, duplicated body parts or cropped limbs.
"""


def preview(character: dict[str, object]) -> str:
    template = (OFFICE / "qiu-hanzhang" / "preview.html").read_text(encoding="utf-8")
    text = template.replace("邱含章", str(character["name"]))
    text = text.replace("QiuHanzhangSprite", str(character["global"]))
    text = text.replace("../../portraits_24.png", f"../../portraits_{character['sheet']}.png")
    text = text.replace("100% 100%/300% 200%", f"{character['position']}/300% 200%")
    text = text.replace(
        "深炭灰针织开衫 · 浅蓝衬衫 · 灰黑短发眼镜",
        str(character["features"]),
    )
    text = text.replace(
        f"当前为素材预览，{character['name']}的办公室活动尚未接入游戏。",
        f"{character['name']}已接入办公室人物系统。",
    )
    return text


def import_character(character: dict[str, object]) -> None:
    source = OFFICE / f"{character['name']}.png"
    if not source.exists():
        raise FileNotFoundError(source)
    with Image.open(source) as image:
        if image.size != (1024, 1536) or image.mode != "RGBA":
            raise ValueError(f"{source.name}: expected 1024x1536 RGBA, got {image.size} {image.mode}")
        frames = find_frames(image)

    target = OFFICE / str(character["slug"])
    target.mkdir(exist_ok=True)
    shutil.copy2(source, target / "atlas-v1.png")
    data = {
        "name": character["name"],
        "portraitId": character["portrait_id"],
        "version": 1,
        "image": "atlas-v1.png",
        "width": 1024,
        "height": 1536,
        "frames": frames,
        "animations": ANIMATIONS,
    }
    pretty = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    compact = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    (target / "atlas.json").write_text(pretty, encoding="utf-8")
    (target / "sprite-data.js").write_text(
        f"window.{character['global']} = {compact};\n", encoding="utf-8"
    )
    (target / "README.md").write_text(readme(character), encoding="utf-8")
    (target / "preview.html").write_text(preview(character), encoding="utf-8")
    from repack_office_atlases import repack_folder

    repack_folder(target)
    print(f"imported {character['name']} -> {target.relative_to(ROOT)}")


def register_page_scripts() -> None:
    marker = '<script src="assets/office/qiu-hanzhang/sprite-data.js?v=2.0.0"></script>'
    additions = "".join(
        f'<script src="assets/office/{item["slug"]}/sprite-data.js?v=2.0.0"></script>'
        for item in CHARACTERS
    )
    for filename in ("index.html", "office-mvp.html"):
        path = ROOT / "dist" / filename
        text = path.read_text(encoding="utf-8")
        if additions not in text:
            if marker not in text:
                raise ValueError(f"script insertion marker missing from {filename}")
            text = text.replace(marker, marker + additions, 1)
        text = text.replace("office-characters.js?v=1.10.0", "office-characters.js?v=1.11.0")
        path.write_text(text, encoding="utf-8")
        print(f"registered scripts in dist/{filename}")


if __name__ == "__main__":
    for item in CHARACTERS:
        import_character(item)
    register_page_scripts()
