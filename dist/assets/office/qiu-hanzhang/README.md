# 邱含章小人素材

- 原立绘：portraitId 137，portraits_24.png，位置 100% 100%。
- 特征：深炭灰针织开衫 · 浅蓝衬衫 · 灰黑短发眼镜，保持原立绘人物身份与标志性外观。
- atlas-v1.png：内置 imagegen 生成，1024 × 1536 RGBA，24 帧，保留原始透明图片。
- atlas.json / sprite-data.js：按 alpha 实测帧边界和水平锚点。不要假设每行严格等分。
- 动作：四向行走各 4 帧；右前坐姿 2 帧、左后/右后坐姿各 1 帧；四向喝水各 1 帧。
- 行走帧顺序：左脚接地迈出、右脚向前交会、右脚接地迈出、左脚向前交会；手臂与对侧腿配合摆动。
- 站立显示高 80 像素，坐姿高 66 像素，正交轴测视角。
- preview.html：独立动作预览，含立绘对照、方向切换、坐姿切换、暂停和下载。
- 素材生成后需在 `office-characters.js` 和页面脚本顺序中注册，才能接入游戏。

## 最终生成提示词（内置 imagegen）

Production office game sprite atlas for Qiu Hanzhang: 1024x1536 transparent RGBA PNG, 4 columns x 6 rows, 24 isolated full-body sprites. Preserve the senior male identity, mature facial texture, high hairline, short gray-black hair, black rectangular glasses, charcoal cardigan, light blue collared shirt, charcoal trousers, black office shoes, lanyard and badge. Rows 1-4 are four-direction walk cycles; row 5 is seated typing; row 6 is drinking from a white mug. Match the existing semi-realistic miniature 3D orthographic office-character style.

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

