# -*- coding: utf-8 -*-
"""生成小红书首发图文：6 种实习生人格测试。v2"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = r"C:\Users\24203\Desktop\产品经理模拟器\outputs\xiaohongshu-6-interns"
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

A = r"C:\Users\24203\Desktop\产品经理模拟器\dist\assets\portraits_2.png"
B = r"C:\Users\24203\Desktop\产品经理模拟器\dist\assets\portraits.png"


def F(path, size, weight="Regular"):
    f = ImageFont.truetype(path, size)
    try:
        f.set_variation_by_name(weight)
    except Exception:
        pass
    return f


def text(d, xy, s, font, fill, spacing=0, anchor="la"):
    """支持 la / ma / ra 三种水平锚点，且带字间距。"""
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
    v = "a" if len(anchor) > 1 else "a"
    for ch, w in zip(s, widths):
        d.text((x, y), ch, font=font, fill=fill, anchor="l" + v)
        x += w + spacing


def portrait(src, box, size, square=False, top_bias=0.06):
    im = Image.open(src).convert("RGB")
    w, h = im.size
    cw, ch = w / 3, h / 2
    r, c = box
    im = im.crop((int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)))
    if square:
        ww, hh = im.size
        side = min(ww, hh)
        y0 = int((hh - side) * top_bias)
        im = im.crop(((ww - side) // 2, y0, (ww - side) // 2 + side, y0 + side))
    im = im.resize(size, Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(radius=1.2, percent=55, threshold=2))


PROTOS = [
    dict(no="01", name="包装大师", en="THE  PACKAGER",
         line="“这个项目主要是我在主导。”",
         kw="大词堆砌 · 实操偏弱 · 二次追问就露馅",
         src=A, box=(0, 1)),
    dict(no="02", name="宝藏天才", en="THE  HIDDEN  GEM",
         line="“QPS 大概三万二，P99 没超过 40 毫秒。”",
         kw="简历朴素 · 一问全是参数 · 极其稳定",
         src=A, box=(0, 0)),
    dict(no="03", name="高能卷王", en="THE  GRINDER",
         line="“没问题，通宵也能搞完。”",
         kw="执行力怪物 · 抗压低 · 易燃尽",
         src=A, box=(0, 2)),
    dict(no="04", name="大厂镀金党", en="THE  JOB  HOPPER",
         line="“我秋招那边也还在看机会，你懂的。”",
         kw="谈吐成熟 · 简历镀金 · 随时跑路",
         src=B, box=(0, 2)),
    dict(no="05", name="刺头技术狂", en="THE  PURIST",
         line="“这个需求本身就是伪需求。”",
         kw="技术反杀 · 反感伪需求 · 研发 Battle 特化",
         src=A, box=(1, 1)),
    dict(no="06", name="真诚小白", en="THE  NEWBIE",
         line="“这个我确实不会，但我想学。”",
         kw="基础一般 · 从不隐瞒 · 学得最快",
         src=A, box=(1, 2)),
]


def card(p, idx=1):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 74), p["no"], F(SANS, 26, "Medium"), ACCENT, spacing=3)
    text(d, (152, 74), "/ 06", F(SANS, 26, "Light"), FAINT, spacing=2)
    d.rectangle([W - 190, 88, W - 90, 91], fill=ACCENT)

    text(d, (90, 140), p["name"], F(SERIF, 92, "Bold"), INK, spacing=4)
    text(d, (92, 270), p["en"], F(SANS, 21, "Light"), FAINT, spacing=7)
    d.rectangle([90, 324, 190, 326], fill=INK)

    pw, ph = 534, 800
    px, py = (W - pw) // 2, 356
    img.paste(portrait(p["src"], p["box"], (pw, ph)), (px, py))

    text(d, (W // 2, 1198), p["line"], F(SERIF, 40, "Medium"), INK, anchor="ma")
    text(d, (W // 2, 1272), p["kw"], F(SANS, 23, "Light"), SUB, spacing=1, anchor="ma")

    d.rectangle([90, 1342, W - 90, 1343], fill=LINE)
    text(d, (90, 1366), "《燃烧吧！产品经理》", F(SANS, 19, "Light"), FAINT, spacing=1)
    text(d, (W - 90, 1366), "一个人做游戏 D-01", F(SANS, 19, "Light"), FAINT,
         spacing=1, anchor="ra")

    img.save(os.path.join(OUT, f"{idx:02d}-{p['name']}.png"))
    return img


def cover():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 92), "独立游戏 · 开发日志  D-01", F(SANS, 22, "Light"), FAINT, spacing=2)
    d.rectangle([90, 136, W - 90, 137], fill=LINE)

    text(d, (90, 186), "我把 6 种实习生", F(SERIF, 100, "Bold"), INK, spacing=2)
    text(d, (90, 306), "做进了游戏", F(SERIF, 100, "Bold"), INK, spacing=2)

    d.rectangle([90, 442, 232, 446], fill=ACCENT)

    text(d, (90, 476), "你是哪一种？", F(SERIF, 54, "Bold"), ACCENT, spacing=3)
    text(d, (90, 578), "面试第 2 次追问，他承认项目不是他做的。", F(SERIF, 31, "Medium"), SUB, spacing=1)

    tw = 256
    gap = 40
    x0 = (W - (tw * 3 + gap * 2)) // 2
    y0 = 660
    rowh = tw + 34 + 40
    for i, p in enumerate(PROTOS):
        r, c = divmod(i, 3)
        x = x0 + c * (tw + gap)
        y = y0 + r * rowh
        img.paste(portrait(p["src"], p["box"], (tw, tw), square=True), (x, y))
        text(d, (x + tw // 2, y + tw + 8), p["name"], F(SANS, 23, "Medium"), INK,
             spacing=1, anchor="ma")

    d.rectangle([90, 1330, W - 90, 1331], fill=LINE)
    text(d, (90, 1354), "左右滑动 →  6 张卡，对号入座", F(SANS, 22, "Light"), SUB, spacing=1)
    text(d, (W - 90, 1354), "《燃烧吧！产品经理》", F(SANS, 19, "Light"), FAINT,
         spacing=1, anchor="ra")

    img.save(os.path.join(OUT, "00-封面.png"))
    return img


def overview():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 92), "对照表", F(SANS, 22, "Light"), FAINT, spacing=3)
    d.rectangle([90, 136, W - 90, 137], fill=LINE)

    text(d, (90, 190), "6 种实习生", F(SERIF, 96, "Bold"), INK, spacing=3)
    text(d, (90, 322), "看一眼就知道你带的是谁", F(SERIF, 38, "Medium"), SUB, spacing=1)

    y = 424
    for p in PROTOS:
        img.paste(portrait(p["src"], p["box"], (116, 116), square=True), (90, y))
        text(d, (250, y + 2), p["no"], F(SANS, 18, "Medium"), ACCENT, spacing=2)
        text(d, (250, y + 30), p["name"], F(SERIF, 36, "Bold"), INK, spacing=2)
        text(d, (250, y + 86), p["kw"], F(SANS, 19, "Light"), SUB, spacing=1)
        y += 158

    d.rectangle([90, 1352, W - 90, 1353], fill=LINE)
    text(d, (90, 1376), "《燃烧吧！产品经理》 · 一个人做游戏 D-01", F(SANS, 19, "Light"),
         FAINT, spacing=1)

    img.save(os.path.join(OUT, "01-总览.png"))
    return img


cover()
overview()
for i, p in enumerate(PROTOS):
    card(p, i + 2)

print("done ->", OUT)
for f in sorted(os.listdir(OUT)):
    print(" ", f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
