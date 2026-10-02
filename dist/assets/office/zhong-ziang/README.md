# 钟子昂小人素材

- 身份：立绘 119，`portraits_21.png` 下排右侧。人物映射已经按正式 PORTRAIT_SHEETS 核实。
- 特征：黑色无袖圆领上衣、浓眉、蓬松侧分黑发、无眼镜、黑色工牌绳、深灰长裤和黑色运动鞋。
- `atlas-v1.png`：内置 imagegen 生成的 1024 × 1536 RGBA 透明图集，共 24 帧；保留原始生成图片。
- `atlas.json` / `sprite-data.js`：最终图集 alpha 实测裁切区域、水平锚点和动作索引。行距未严格等分，应使用帧坐标读取。
- 四向走路：每向 4 帧，155 ms/帧；东南坐姿 2 帧，西北/东北坐姿各 1 帧；四向喝水各 1 帧。
- 与现有小人相同的地图显示尺寸：站立/走路高 80 像素，坐姿高 66 像素。保持正交轴测视角。
- `preview.html` 可直接打开，含原立绘对照、方向切换、坐姿切换、暂停和素材下载。
- 按用户要求，本次仅交付素材与独立预览，未修改游戏人物行为、工位安排或存档。

## 最终生成提示词

Use case: stylized-concept.
Asset: production transparent PNG sprite atlas for Zhong Ziang (钟子昂), exactly 1024x1536, FOUR columns x SIX rows, 24 full-body sprites, no labels, borders, text, watermark or extra objects.
Reference image1 is the IDENTITY reference: use ONLY the young man in the BOTTOM RIGHT cell of this six-person portrait collage. He is Zhong Ziang, a youthful Chinese man, clean-shaven, thick straight dark eyebrows, well-defined youthful face, short voluminous black hair swept upward and sideways with a side part, NO eyeglasses. Slim athletic build, moderately broad shoulders. His essential costume is a plain BLACK SLEEVELESS CREWNECK SHIRT, bare arms, black staff lanyard with a small pale blue-white ID card on chest. Add simple dark charcoal straight trousers and understated black sneakers with light gray soles. Preserve THIS person's recognizable youthful face and hair across all frames. No glasses, no beard, no blazer, no hoodie, NO sleeves. Do not use the other five people.
Reference image2 is ONLY an ART STYLE, CAMERA and POSE LAYOUT reference. Match its semi-realistic miniature 3D character rendering, 4.5-heads-tall proportions, orthographic isometric camera at 35.264 degrees, restrained natural lighting, softness, and exact four-column six-row action layout. Do NOT copy that reference man's face, ivory hoodie, haircut, physique or identity.
True alpha transparency everywhere outside the characters. NO opaque background, no painted checkerboard, no floor, no drop shadows (added by engine later). Soft diffuse neutral office-compatible light. Crisp natural cloth/hair detail, not pixel art, no outlines, not giant-head chibi, not superhero body.
GRID: each sprite fully inside its own 256x256 cell with at least 18 pixels empty transparent margin to ALL edges, no overlap. Consistent physical body scale and camera everywhere. Standing/walking head near y=34 and shoe baseline y=228 within each cell, torso centered at x=128. All poses in place. Walking rows must alternate leg strides and opposite arm swings.
Row1 four walk-cycle frames consistently facing screen DOWN-LEFT / southwest, front three-quarter view. Columns: left-foot contact, passing, right-foot contact, passing.
Row2 same four-step walk cycle consistently facing DOWN-RIGHT / southeast, front three-quarter.
Row3 same four-step walk cycle consistently facing UP-LEFT / northwest, BACK three-quarter, back of head and black shirt visible.
Row4 same four-step walk cycle consistently facing UP-RIGHT / northeast, BACK three-quarter.
Row5 seated typing with knees bent and hands forward toward invisible keyboard, NO CHAIR, NO DESK, NO COMPUTER. Col1 and col2 face DOWN-RIGHT, two slightly different typing hand poses. Col3 face UP-LEFT, back three-quarter. Col4 face UP-RIGHT, back three-quarter. Seated head near y=75 and feet near y=228, shorter only because seated, same body scale.
Row6 standing drinking from plain white mug held near mouth, other arm relaxed. Col1 DOWN-LEFT, col2 DOWN-RIGHT, col3 UP-LEFT, col4 UP-RIGHT. Same standing scale as walk cycle. Keep all heads within row6 with generous empty top margin, never bleed into row5.
Exactly 24 isolated figures of the SAME BLACK SLEEVELESS SHIRT CHARACTER from bottom right of reference1. Transparent PNG, no background.

