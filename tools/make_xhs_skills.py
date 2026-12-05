# -*- coding: utf-8 -*-
"""小红书第 2 篇：打工人技能图鉴（深色战斗风）"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = r"C:\Users\24203\Desktop\产品经理模拟器\outputs\xiaohongshu-skills"
os.makedirs(OUT, exist_ok=True)

SERIF = "C:/Windows/Fonts/NotoSerifSC-VF.ttf"
SANS = "C:/Windows/Fonts/NotoSansSC-VF.ttf"

W, H = 1080, 1440
BG = (15, 19, 24)
INK = (240, 238, 233)
DIM = (111, 122, 133)
ACC = (94, 211, 192)
ACC2 = (255, 122, 69)
LINE = (35, 43, 51)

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


SKILLS = [
    dict(no="01", name="在吗？", cost="0 蓝 · 固定携带",
         eff="对一名对手造成基础伤害。耗蓝 0，成功出招后额外回 6 蓝。",
         say="零成本，人人都得带。互联网人最害怕的两个字，也是每回合唯一确定能放的招。"),
    dict(no="02", name="已读不回", cost="18 蓝",
         eff="获得护盾，持续到吸收完毕。护盾上限随本场生命提高，最低 40、最高 80。",
         say="不说话就是最好的防御。你越催，我盾越厚。"),
    dict(no="03", name="提桶跑路", cost="20 蓝",
         eff="清除自身 1 个减益并获得护盾；不会退出战斗。",
         say="名字叫跑路，规则却写着「不会退出战斗」。这句补丁，比技能本身更狠。"),
    dict(no="04", name="宛宛类卿", cost="24 蓝",
         eff="从一名对手复制 1 项强化给目标队友；盾最多复制 15。",
         say="把对手的优点，说成是自己人的。宫里用过，会议室里也在用。"),
    dict(no="05", name="在我机器上是好的", cost="20 蓝",
         eff="清除自身 1 个减益并获得护盾。",
         say="一句话免疫所有追责。说出口的瞬间，问题就从代码转移到了环境。"),
    dict(no="06", name="画大饼", cost="18 蓝",
         eff="使一名队友下次攻击提高 30%，并获得少量护盾。",
         say="不给钱，给愿景。而且真有用——下次攻击确实变强了，只是只有一次。"),
    dict(no="07", name="996 是福报", cost="26 蓝",
         eff="连续攻击 2 次，每次 60%；吸取实际生命伤害的 25%，随后自损 8，最低留 1。",
         say="打两次，回一点血，然后自己掉 8。数值设计已经把话说尽了。"),
    dict(no="08", name="黑话轰炸", cost="26 蓝",
         eff="造成 55% 伤害，使目标下次攻击降低 20%，并中毒 3 次自身行动。每次扣最大生命 3%。",
         say="听不懂的话也是一种攻击。伤害不高，但会持续掉血。"),
]


def name_size(n):
    L = len(n)
    if L <= 4:
        return 150
    if L == 5:
        return 126
    if L == 6:
        return 108
    if L == 7:
        return 100
    if L == 8:
        return 92
    return max(72, int(680 / L))


def card(s):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 92), s["no"], F(SANS, 26, "Bold"), ACC, spacing=4)
    text(d, (154, 96), "/ 08", F(SANS, 24, "Light"), DIM, spacing=2)
    text(d, (W - 90, 96), "SKILL", F(SANS, 20, "Light"), DIM, spacing=7, anchor="ra")
    d.rectangle([90, 146, W - 90, 147], fill=LINE)

    ns = name_size(s["name"])
    text(d, (90, 190), s["name"], F(SERIF, ns, "Bold"), INK, spacing=2)
    ny = 190 + int(ns * 1.34)
    d.rectangle([90, ny + 24, 212, ny + 28], fill=ACC)

    # 技能详情面板（固定占位，内容垂直居中）
    py0, py1 = 470, 1312
    d.rounded_rectangle([90, py0, W - 90, py1], radius=14, fill=(19, 24, 30), outline=LINE, width=2)

    fe = F(SANS, 34, "Light")
    fs = F(SERIF, 44, "Medium")
    eff_lines = wrap(d, s["eff"], fe, 800)
    say_lines = wrap(d, s["say"], fs, 800)

    pad = 46
    blocks = 40 + 42 + len(eff_lines) * 60 + 64 + 1 + 46 + 32 + 24 + len(say_lines) * 74
    y = py0 + max(pad, (py1 - py0 - blocks) // 2)

    text(d, (136, y), s["cost"], F(SANS, 27, "Medium"), ACC2, spacing=2)
    y += 40 + 42
    for ln in eff_lines:
        d.text((136, y), ln, font=fe, fill=(176, 183, 190))
        y += 60
    y += 64
    d.rectangle([136, y, W - 136, y + 1], fill=LINE)
    y += 46
    text(d, (136, y), "职场翻译", F(SANS, 21, "Medium"), ACC, spacing=5)
    y += 32 + 24
    for ln in say_lines:
        d.text((136, y), ln, font=fs, fill=INK)
        y += 74

    d.rectangle([90, 1348, W - 90, 1349], fill=LINE)
    text(d, (90, 1372), "《燃烧吧！产品经理》 · 88 个职场梗技能", F(SANS, 19, "Light"), DIM, spacing=1)
    text(d, (W - 90, 1372), s["no"] + " / 08", F(SANS, 19, "Light"), DIM, spacing=2, anchor="ra")

    img.save(os.path.join(OUT, f"{int(s['no']):02d}-{s['name']}.png"))
    return img


def cover():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 92), "技能图鉴", F(SANS, 24, "Medium"), ACC, spacing=6)
    text(d, (W - 90, 96), "D-02", F(SANS, 20, "Light"), DIM, spacing=4, anchor="ra")
    d.rectangle([90, 146, W - 90, 147], fill=LINE)

    text(d, (90, 220), "我把我司", F(SERIF, 96, "Bold"), INK, spacing=2)
    text(d, (90, 336), "那些话", F(SERIF, 96, "Bold"), INK, spacing=2)
    text(d, (90, 452), "做成了 88 个技能", F(SERIF, 96, "Bold"), ACC, spacing=2)

    d.rectangle([90, 610, 232, 614], fill=ACC2)

    text(d, (90, 664), "每一个都能在会议室里真的放出来。", F(SERIF, 36, "Medium"), (176, 183, 190), spacing=1)

    # 技能名标签网格
    y = 772
    cell_w, cell_h, gapx, gapy = 436, 82, 18, 18
    for row in range(4):
        for col in range(2):
            i = row * 2 + col
            nm = SKILLS[i]["name"]
            f = F(SANS, 29, "Medium")
            x = 90 + col * (cell_w + gapx)
            yy = y + row * (cell_h + gapy)
            d.rounded_rectangle([x, yy, x + cell_w, yy + cell_h], radius=8, outline=LINE, width=2)
            d.text((x + 26, yy + 20), nm, font=f, fill=INK)

    d.rectangle([90, 1250, W - 90, 1251], fill=LINE)
    text(d, (90, 1286), "左右滑动 →", F(SERIF, 46, "Bold"), ACC, spacing=2)
    text(d, (90, 1366), "8 个技能：游戏规则 + 职场翻译", F(SANS, 22, "Light"), DIM, spacing=1)

    img.save(os.path.join(OUT, "00-封面.png"))
    return img


cover()
for s in SKILLS:
    card(s)

print("done ->", OUT)
for f in sorted(os.listdir(OUT)):
    print(" ", f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
