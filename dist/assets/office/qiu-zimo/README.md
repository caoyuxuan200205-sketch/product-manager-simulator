# 邱子默小人素材

- 原立绘：portraitId 161，portraits_28.png，位置 100% 100%。
- 特征：黑色圆领短袖 · 黑框圆眼镜 · 黑色短发，保持原立绘人物身份与标志性外观。
- atlas-v1.png：用户生成，1024 × 1536 RGBA，24 帧，保留原始透明图片。
- atlas.json / sprite-data.js：按 alpha 实测帧边界，以头部中心作水平锚点。
- 动作：四向行走各 4 帧；右前坐姿 2 帧、左后/右后坐姿各 1 帧；四向喝水各 1 帧。
- 站立显示高 80 像素，坐姿高 66 像素，正交轴测视角。
- preview.html：独立动作预览，含方向切换、坐姿切换、暂停和下载。

## 后半部分提示词

Keep the same character identity, face, hairstyle, outfit, color palette and lanyard in every cell. Orthographic isometric camera, semi-realistic miniature 3D office-game character, soft studio lighting, clean silhouette and consistent body proportions. Output one 1024x1536 transparent RGBA PNG arranged as an exact 4-column × 6-row sprite atlas with 24 isolated full-body sprites. Rows 1-4: four walking directions (down-left, down-right, up-left/back, up-right/back), four genuine alternating gait frames per direction: wide stride, narrow passing pose, opposite wide stride, opposite narrow passing pose; arms swing opposite the legs. Row 5: seated working poses without desk or chair, two down-right typing frames, one up-left and one up-right pose. Row 6: standing and drinking from a plain white mug in four matching directions. Keep every sprite fully inside its cell with generous transparent margins. No text, labels, guides, grid, background, floor, furniture, cast shadow, glow, duplicated body parts or cropped limbs.
