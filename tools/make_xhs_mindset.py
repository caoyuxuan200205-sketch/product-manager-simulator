# -*- coding: utf-8 -*-
"""小红书第 3 篇：心态债（游戏里最真实的一幕）"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = r"C:\Users\24203\Desktop\产品经理模拟器\outputs\xiaohongshu-mindset"
os.makedirs(OUT, exist_ok=True)

SERIF = "C:/Windows/Fonts/NotoSerifSC-VF.ttf"
SANS = "C:/Windows/Fonts/NotoSansSC-VF.ttf"

W, H = 1080, 1440
BG = (250, 248, 245)
INK = (28, 26, 23)
SUB = (107, 101, 96)
FAINT = (170, 162, 154)
ACCENT = (191, 74, 46)
LINE = (224, 217, 209)
PANEL = (241, 237, 232)

PUNCT = "。，、；：？！）」』…％"


def F(path, size, weight="Regular"):
    f = ImageFont.truetype(path, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


def text(d, xy, s, font, fill, spacing=0, anchor="la"):
    if spacing == 0:
        d.text(xy, s, font=font, fill=fill, anchor=anchor)
        return
    widths = [d.textlength(ch, font=font) for ch in s]
    total = sum(widths) + spacing * (len(s) - 1)
    x, y = xy
    if anchor[0] == "m":
        x -= total / 2
    elif anchor[0] == "r":
        x -= total
    for ch, w in zip(s, widths):
        d.text((x, y), ch, font=font, fill=fill, anchor="la")
        x += w + spacing


def wrap(d, s, font, maxw):
    lines, cur = [], ""
    for ch in s:
        if d.textlength(cur + ch, font=font) <= maxw:
            cur += ch
        else:
            if ch in PUNCT and cur:
                lines.append(cur + ch)
                cur = ""
            else:
                lines.append(cur)
                cur = ch
    if cur:
        lines.append(cur)
    return lines


CARDS = [
    dict(no="01", tag="初始值",
         head="你压的每一个价\n都写在她的初始士气里",
         body="初始士气 = 50 +（稳定性 − 50）× 0.3 + 薪资匹配加成。\n最后那一项看的是「实际日薪 ÷ 对方期望」——压价的人，从入职第一天就带负分进场。",
         data=[("溢价挖人（≥ 1.1）", "+12"), ("正常匹配", "+5"), ("压价（< 0.98）", "−10")],
         note="策划案里我自己的注释：「从第一天埋下」"),
    dict(no="02", tag="判定",
         head="摸鱼不是态度问题\n是概率问题",
         body="士气掉到 45 以下，系统每天给这个人掷一次骰子。\n概率 =（45 − 士气）× 2%，最高 70%。士气 20 的时候，基本等于必摸。",
         data=[("触发阈值", "士气 < 45"), ("当日产出", "× 0.65"), ("交付质量", "− 8")],
         note="你没法靠「盯着他」解决，因为触发条件是数值，不是态度"),
    dict(no="03", tag="回归",
         head="打鸡血撑不住\n因为它每天往回走",
         body="每天日结，士气会朝这个人的「稳定性」靠拢约 8%。\n所以谈心只是把水位抬高一点，第二天它自己又降下去。底子差的人，迟早掉回原位。",
         data=[("每天自然回落", "约 8%"), ("谈心（1 行动力）", "士气 +8"), ("加薪", "士气 +15 / 忠诚 +8")],
         note="一次性激励买不到长期状态，这一点在数值上是真的"),
    dict(no="04", tag="结局",
         head="离职有三种\n没有一种是突然的",
         body="秋招违约、实习期到期、长期士气低迷。\n系统会给一个 2 天的挽留窗口——在真实职场里，这个窗口通常不存在。",
         data=[("离职路径", "3 条"), ("挽留窗口", "2 天"), ("触发条件", "长期士气低迷")],
         note="「突然提离职」的人，其实早在第 3 周就开始摸鱼了"),
]


def card(c):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 92), c["no"], F(SANS, 26, "Bold"), ACCENT, spacing=4)
    text(d, (154, 96), "/ 04", F(SANS, 24, "Light"), FAINT, spacing=2)
    text(d, (W - 90, 96), c["tag"], F(SANS, 22, "Light"), FAINT, spacing=5, anchor="ra")
    d.rectangle([90, 146, W - 90, 147], fill=LINE)

    # 断言
    fh = F(SERIF, 74, "Bold")
    y = 236
    for ln in c["head"].split("\n"):
        d.text((90, y), ln, font=fh, fill=INK)
        y += 106

    d.rectangle([90, y + 26, 212, y + 30], fill=ACCENT)

    # 正文
    fb = F(SANS, 31, "Light")
    y += 92
    for para in c["body"].split("\n"):
        for ln in wrap(d, para, fb, 890):
            d.text((90, y), ln, font=fb, fill=SUB)
            y += 54
        y += 18

    # 数据面板（贴底）
    py1 = 1300
    rows = len(c["data"])
    ph = 96 + rows * 74 + 40
    py0 = py1 - ph
    d.rounded_rectangle([90, py0, W - 90, py1], radius=12, fill=PANEL)
    text(d, (130, py0 + 30), "游戏内实际数值", F(SANS, 20, "Medium"), FAINT, spacing=3)
    yy = py0 + 78
    for label, val in c["data"]:
        d.text((130, yy), label, font=F(SANS, 26, "Light"), fill=SUB)
        d.text((W - 130, yy), val, font=F(SANS, 28, "Bold"), fill=INK, anchor="ra")
        yy += 74

    # 注释
    fn = F(SERIF, 27, "Medium")
    nl = wrap(d, c["note"], fn, 890)
    ny = py0 - 34 - len(nl) * 42
    for ln in nl:
        d.text((90, ny), ln, font=fn, fill=ACCENT)
        ny += 42

    d.rectangle([90, 1348, W - 90, 1349], fill=LINE)
    text(d, (90, 1372), "《燃烧吧！产品经理》 · 一个人的游戏机制笔记", F(SANS, 19, "Light"), FAINT, spacing=1)
    text(d, (W - 90, 1372), c["no"] + " / 04", F(SANS, 19, "Light"), FAINT, spacing=2, anchor="ra")

    img.save(os.path.join(OUT, f"{c['no']}-{c['tag']}.png"))
    return img


def cover():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 92), "机制笔记 · D-03", F(SANS, 22, "Light"), FAINT, spacing=3)
    d.rectangle([90, 136, W - 90, 137], fill=LINE)

    text(d, (90, 200), "压价省下的钱", F(SERIF, 100, "Bold"), INK, spacing=2)
    text(d, (90, 320), "第 3 天", F(SERIF, 100, "Bold"), ACCENT, spacing=2)
    text(d, (90, 440), "开始还回去", F(SERIF, 100, "Bold"), INK, spacing=2)

    d.rectangle([90, 600, 232, 604], fill=ACCENT)

    fs = F(SERIF, 38, "Medium")
    y = 660
    for ln in wrap(d, "我给游戏里的每个实习生写了一套会记仇的数值。", fs, 880):
        d.text((90, y), ln, font=fs, fill=SUB)
        y += 58

    # 关键数字
    facts = [("士气 −10", "压价招人的第一天"), ("产出 ×0.65", "士气低于 45 的当天"), ("2 天", "系统给的挽留窗口")]
    y = 830
    for big, small in facts:
        d.rectangle([90, y, 94, y + 104], fill=ACCENT)
        d.text((126, y - 4), big, font=F(SERIF, 50, "Bold"), fill=INK)
        d.text((126, y + 72), small, font=F(SANS, 22, "Light"), fill=FAINT)
        y += 148

    d.rectangle([90, 1250, W - 90, 1251], fill=LINE)
    text(d, (90, 1296), "左右滑动 →", F(SERIF, 46, "Bold"), ACCENT, spacing=2)
    text(d, (90, 1372), "4 张卡，讲一条因果链", F(SANS, 22, "Light"), SUB, spacing=1)

    img.save(os.path.join(OUT, "00-封面.png"))
    return img


cover()
for c in CARDS:
    card(c)

print("done ->", OUT)
for f in sorted(os.listdir(OUT)):
    print(" ", f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
