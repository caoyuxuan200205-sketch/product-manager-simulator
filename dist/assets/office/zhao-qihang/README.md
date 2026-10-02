# 赵启航小人素材

- 身份：立绘 85，`portraits_16.png` 上排中间。
- 特征：米白色连帽拉链卫衣、灰色内搭、黑色侧分短发、无眼镜、深蓝长裤和灰白运动鞋。
- `atlas-v1.png`：1024 × 1536 RGBA 透明图集，24 个姿势帧，由内置 imagegen 生成并校正眼镜特征。
- `atlas.json` / `sprite-data.js`：根据最终图像 alpha 实测的裁切矩形与头部水平锚点。行距并非严格等分，使用元数据而不是直接按 256 格裁切。
- 四向走路：每向 4 帧，155 ms/帧；东南坐姿 2 帧，西北/东北各 1 帧；四向喝水各 1 帧。西北坐姿不可错误使用东北帧交替播放。
- 显示尺寸与现有玩家小人一致：站立/走路高 80 地图像素，坐姿高 66 地图像素；角色为正交轴测，材质和光照匹配办公场景。
- `preview.html`：可直接打开的动作预览，支持四向行走、坐姿、喝水和暂停，可用于验证图集与帧坐标。
- 当前交付为赵启航的角色素材包；正常游戏中的人物活动仍由现有玩家动画模块驱动，尚未替赵启航接入独立活动状态。

## 最终提示词

### 初次生成

Use case: stylized-concept.
Asset type: production game animation SPRITE ATLAS for character Zhao Qihang (赵启航), transparent background, PNG, exactly 1024x1536 pixels, exactly FOUR columns and SIX rows, 24 equal 256x256 cells. NO borders, grid lines, labels, letters, numbers, text, or watermark.
Reference image 1 (portrait collage) is an IDENTITY REFERENCE: use ONLY THE YOUNG MAN IN THE TOP MIDDLE CELL. Slim youthful Chinese male student intern, ordinary attentive face, short black side-parted hair swept to one side, prominent ears, clean-shaven, NO glasses. Off-white/ivory unzipped cotton hoodie with visible hood behind neck, heather gray crewneck t-shirt, dark straight-leg navy jeans, simple gray-white sneakers, black lanyard and small white-and-blue staff badge. Keep his recognizable face, hair, hoodie and youthful demeanor consistently across EVERY frame. No other people from that collage.
Reference image 2 is ONLY a style, scale, camera and sprite-layout reference: match the semi-realistic miniature 3D rendering, orthographic isometric angles, animation poses and four-column six-row arrangement. DO NOT copy that man's gray blazer, glasses, hairstyle or identity. Replace with Zhao Qihang's exact identity and ivory hoodie.
Render the SAME Zhao Qihang in all 24 cells, 4.5 heads tall, natural fabrics, soft hair detail, clear silhouette, subdued colors matching a realistic isometric office. No pixel art, no black outline, no toy-like bobble head. Orthographic isometric camera at 35.264-degree elevation, consistent scale, no perspective.
CRITICAL ALPHA AND CELL ALIGNMENT: genuinely transparent alpha background, no painted checkerboard or studio backdrop, no floor, no shadows. Every cell has exactly one full isolated figure. All figures fully contained in their own cells, at least 18 pixels transparent gap to all cell edges, no overlap into another cell. Walking/standing figures: top of head near y=35, shoes on baseline y=228, body centered at x=128 in EACH cell. Equal character size. Seated figures shorter only because their knees bend, not because smaller scale.
Row 1 (top): four-frame natural walk cycle, consistently facing screen DOWN-LEFT / southwest, front three-quarter view. Columns alternate: left foot forward, passing, right foot forward, passing; natural opposite arm swings, stay in place.
Row 2: same four-frame walk cycle, consistently facing screen DOWN-RIGHT / southeast, front three-quarter view.
Row 3: same four-frame walk cycle, consistently facing screen UP-LEFT / northwest, BACK three-quarter view with hood and back of head visible. All four faces point to upper LEFT, not upper right.
Row 4: same four-frame walk cycle, consistently facing screen UP-RIGHT / northeast, BACK three-quarter view, face to upper RIGHT.
Row 5: seated typing, knees bent 90 degrees, both hands forward toward an invisible keyboard. NO CHAIR, NO DESK, NO COMPUTER, no props. Cols 1 and 2 both face DOWN-RIGHT with two slightly different typing hand poses. Cols 3 and 4 BOTH face UP-LEFT with two slightly different typing hand poses, back three-quarter view. For row5 ONLY, head around y=76, hips around y=170, feet baseline y=228, same physical body scale as walking.
Row 6: standing drinking from a plain white mug held near mouth, other arm relaxed. Col1 DOWN-LEFT; col2 DOWN-RIGHT; col3 UP-LEFT; col4 UP-RIGHT. Standing head y=35 and feet y=228. Maintain safe top margin; head must never extend into row5.
Exactly 24 isolated sprites. Transparent background everywhere outside the figure.

### 定向修正

Use case: identity-preserve.
Edit reference image 1, the 24-frame ivory-hoodie character sprite atlas. Reference image 2 is the original character portrait collage: ONLY the young man in its TOP MIDDLE cell is Zhao Qihang, the target identity.
ONE TARGETED CORRECTION: the sprite atlas wrongly inherited eyeglasses from another character. REMOVE ALL EYEGLASSES from EVERY sprite, especially row1, row5 and row6. Absolutely no frames, no lenses, no temples or glasses earpieces at the ears. Zhao Qihang does NOT wear glasses. Match the youthful slim face, ordinary attentive eyes, prominent ears and side-parted black hair of the TOP MIDDLE portrait in reference image2. Do not use any other face from that collage. He is a young student intern, not the mature gray-suit player character.
Keep every other part of the atlas unchanged: exact 1024x1536 dimensions, 4 columns x 6 rows, all 24 poses and direction order, foot positions, per-frame scale, framing, ivory hoodie over gray shirt, black lanyard and white-blue badge, dark navy jeans, gray sneakers, cup props, and orthographic isometric camera.
Keep actual transparent alpha background; no opaque background, no checkerboard paint, no floor, no cast shadows. No labels, text, borders or added objects. This is a production sprite sheet.

