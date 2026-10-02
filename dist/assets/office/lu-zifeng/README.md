# 卢子枫小人素材

- 原立绘：portraitId 51，portraits_9.png，位置 0% 100%。
- 特征：浅灰夹克 · 微卷短发 · 透明框眼镜，保留原立绘服装、脸型、发型和眼镜。
- atlas-v1.png：内置 imagegen 生成，1024 × 1536 RGBA，24 帧，保留原始透明图片。
- atlas.json / sprite-data.js：按 alpha 实测帧边界和水平锚点。不要假设每行严格等分。
- 动作：四向行走各 4 帧；右前坐姿 2 帧、左后/右后坐姿各 1 帧；四向喝水各 1 帧。
- 行走帧顺序：左脚接地迈出、右脚向前交会、右脚接地迈出、左脚向前交会；手臂与对侧腿配合摆动。
- 站立显示高 80 像素，坐姿高 66 像素，正交轴测视角。
- preview.html：独立动作预览，含立绘对照、方向切换、坐姿切换、暂停和下载。
- 本次仅交付素材与预览，尚未接入游戏。

## 最终生成提示词（内置 imagegen）

Use case: stylized-concept. Production game sprite sheet: 1024x1536 transparent RGBA PNG, 4 columns x 6 rows =24 isolated full-body sprites.
Reference1 is identity ONLY specified person below. Reference2 is STYLE/CAMERA/PROPORTIONS only, NOT gait poses: semi-realistic miniature 3D about 4.5 heads tall, orthographic isometric camera elevation35.264deg. Natural cloth/hair detail, neutral diffuse lighting. No perspective, floor, background, painted checkerboard, cast shadow, outlines, text or watermark. Actual alpha transparency.
CRITICAL USER REQUIREMENT: real ALTERNATING FOOT WALK CYCLE. Do NOT repeat the same leading foot or pose in all4columns like reference2. Anatomical LEFT and RIGHT legs MUST exchange front/back positions between columns1 and3. Arms swing opposite legs. Keep torso centered. Column1 LEFT FOOT leads far forward on ground, RIGHT foot trails behind raised heel. Column2 left leg supports weight under hips while RIGHT KNEE bends and passes forward, right foot off ground. Column3 RIGHT FOOT leads far forward on ground, LEFT foot trails behind raised heel. Column4 right leg supports weight under hips while LEFT KNEE bends and passes forward, left foot off ground. Show visibly different opposing strides in columns1 and3 and visibly different passing poses in columns2 and4. Knees and shoes must not fuse. No sliding, no four copies of one stride.
ROW1 these four gait phases facing screen DOWN-LEFT (southwest), front three-quarter.
ROW2 these four gait phases facing screen DOWN-RIGHT (southeast), front three-quarter.
ROW3 these four gait phases facing screen UP-LEFT (northwest), BACK three-quarter.
ROW4 these four gait phases facing screen UP-RIGHT (northeast), BACK three-quarter.
ROW5 seated typing, knees bent, hands forward toward invisible keyboard. NO furniture. Col1&2 face DOWN-RIGHT, two different typing hand poses. Col3 face UP-LEFT back. Col4 face UP-RIGHT back.
ROW6 standing drinking white mug near mouth: col1DOWN-LEFT,col2DOWN-RIGHT,col3UP-LEFT,col4UP-RIGHT.
Each sprite within its256x256cell, 18px transparent margin each side, no overlapping cells. Same physical body scale throughout, head standinglocaly34,feetbaseline228,centerx128. Seated heady75,feet228.24 isolated SAME PERSON figures. Consistent face, outfit and glasses in all views.
IDENTITY: Use ONLY BOTTOM LEFT man in reference1. Lu Zifeng: young Chinese man, soft slightly round clean-shaven face, warm dark brown fluffy tousled slightly curly short hair with irregular fringe, large CLEAR translucent light gray rounded-square eyeglasses (not black frames). Light cool gray open zip-front collared casual jacket over muted medium blue ribbed crewneck sweater, dark gray staff lanyard with pale blue-white badge. Slim average build. Charcoal trousers and light gray sneakers. Preserve THIS face, curly hair and clear glasses, not reference2's character.

## 行走动作修正提示词

Use case: identity-preserve. EDIT this sprite atlas to FIX its broken WALK CYCLE. Keep SAME character identity, clothes, glasses, hairstyle, rendering, orthographic isometric camera, 1024x1536 size, 4 columns 6 rows, real alpha transparency.
The first4rows currently wrongly repeat the SAME extended forward leg in every column. This is WRONG. Completely redraw legs AND arms in columns2,3,4 of first4rows, while keeping head/torso/camera direction identical in each row. Change rows1-4 ONLY. Preserve seated row5 and drinking row6 exactly.
New4frame sequence for EVERY walking row:
COL1 keep original wide stride.
COL2 FEET CLOSE TOGETHER beneath hips, planted leg almost vertical, other knee raised, lifted shoe directly next to planted calf. This narrow silhouette must be unmistakably unlike col1.
COL3 OPPOSITE wide stride: the leg that was BACK in col1 is now FORWARD, and the leg that was FORWARD in col1 is now BACK. Swing arms opposite the new legs. IMPORTANT far-side leg and near-side leg EXCHANGE front-back roles. Do not just change knee angle or move shoes a few pixels. Draw entirely opposite stride.
COL4 FEET CLOSE TOGETHER under hips, opposite knee raised from col2.
Alternating WIDE-NARROW-OPPOSITE WIDE-NARROW silhouettes. Genuine left-right step cycle, NOT four same stretched poses. No horizontal flips of whole character: same facing in each row.
row1down-left,row2down-right,row3up-left(back),row4up-right(back). Preserve each cell margins, all full bodies entirely inside respective cells. No text, no background, no shadows, no furniture. Output transparent RGBA.

