# -*- coding: utf-8 -*-
"""小红书第 4 篇：开发日志（一个人 + AI 做了个游戏）"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = r"C:\Users\24203\Desktop\产品经理模拟器\outputs\xiaohongshu-deblog"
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


def head(d, no, tag, title_lines, size=76):
    text(d, (90, 92), no, F(SANS, 26, "Bold"), ACCENT, spacing=4)
    text(d, (154, 96), "/ 05", F(SANS, 24, "Light"), FAINT, spacing=2)
    text(d, (W - 90, 96), tag, F(SANS, 22, "Light"), FAINT, spacing=5, anchor="ra")
    d.rectangle([90, 146, W - 90, 147], fill=LINE)
    f = F(SERIF, size, "Bold")
    y = 220
    for ln in title_lines:
        d.text((90, y), ln, font=f, fill=INK)
        y += int(size * 1.42)
    d.rectangle([90, y + 20, 212, y + 24], fill=ACCENT)
    return y + 84


def foot(d, no):
    d.rectangle([90, 1348, W - 90, 1349], fill=LINE)
    text(d, (90, 1372), "《燃烧吧！产品经理》 · 一个人做的游戏", F(SANS, 19, "Light"), FAINT, spacing=1)
    text(d, (W - 90, 1372), no + " / 05", F(SANS, 19, "Light"), FAINT, spacing=2, anchor="ra")


# ---------- 01 数字墙 ----------
def numbers():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    y0 = head(d, "01", "规模", ["这个游戏有多大"], 84)

    items = [
        ("2.8 万", "行代码", "JS 20661 + CSS 7396"),
        ("187", "个测试脚本", "规则单测 + 浏览器回归"),
        ("181", "个角色", "全部有立绘和动作帧"),
        ("88", "个技能", "全部是职场梗"),
        ("764", "张 AI 图", "无一外包"),
        ("52", "份策划案", "先写清楚再写代码"),
        ("240", "场比赛", "16 队双循环"),
        ("1", "个人", "策划 / 代码 / 美术 / 测试"),
    ]
    cw, ch = 440, 168
    for i, (num, unit, note) in enumerate(items):
        col, row = i % 2, i // 2
        x = 90 + col * (cw + 20)
        y = y0 + row * (ch + 26)
        d.text((x, y), num, font=F(SERIF, 62, "Bold"), fill=ACCENT if i == 7 else INK)
        w = d.textlength(num, font=F(SERIF, 62, "Bold"))
        d.text((x + w + 14, y + 24), unit, font=F(SANS, 24, "Medium"), fill=SUB)
        d.text((x, y + 88), note, font=F(SANS, 20, "Light"), fill=FAINT)

    foot(d, "01")
    img.save(os.path.join(OUT, "01-规模.png"))


# ---------- 02 图片生产 ----------
def images_():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    y = head(d, "02", "AIGC", ["764 张图", "是怎么画出来的"], 82)

    steps = [
        ("01", "写 5 批标准化人物提示词", "不是每次现编，而是先固定一套「身份参考图 + 画风参考图」分离控制的模板。"),
        ("02", "约束到具体参数", "图集尺寸、4×6 动作帧排列、头身比、正交等距镜头、光照方向，全部写进提示词。"),
        ("03", "生成、筛选、返工", "764 张是留下来的数量。废掉的没有计数。"),
        ("04", "工具链自动落盘", "Python 转 WebP、导入图集、切帧、进资源清单，不手工拖文件。"),
    ]
    yy = y
    for no, title, body in steps:
        d.text((90, yy), no, font=F(SANS, 22, "Bold"), fill=ACCENT, spacing=2)
        d.text((150, yy - 4), title, font=F(SERIF, 36, "Bold"), fill=INK)
        yy += 54
        for ln in wrap(d, body, F(SANS, 25, "Light"), 800):
            d.text((150, yy), ln, font=F(SANS, 25, "Light"), fill=SUB)
            yy += 40
        yy += 34

    d.rounded_rectangle([90, 1216, W - 90, 1300], radius=12, fill=PANEL)
    text(d, (130, 1250), "关键是「可复现」：同一套提示词，换名字就能出下一个角色。",
         F(SERIF, 27, "Medium"), INK)

    foot(d, "02")
    img.save(os.path.join(OUT, "02-AIGC.png"))


# ---------- 03 测试 ----------
def tests():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    y = head(d, "03", "工程", ["187 个测试", "是为了不把自己搞死"], 82)

    body = "个人项目最容易崩的地方，不是没人写测试，而是改一处、崩三处，然后你不敢再动代码。"
    yy = y
    for ln in wrap(d, body, F(SANS, 31, "Light"), 890):
        d.text((90, yy), ln, font=F(SANS, 31, "Light"), fill=SUB)
        yy += 54

    yy += 64
    rows = [
        ("奖励幂等", "领过的奖刷新、读档都不会再发一次"),
        ("资金守恒", "暂停不推进，倍速不增额，不补发历史"),
        ("旧存档兼容", "加了新系统，老存档不能读崩"),
        ("确定性随机", "同一种子必须出同样的结果"),
    ]
    for i, (k, v) in enumerate(rows):
        d.rectangle([90, yy + i * 144, 94, yy + i * 144 + 96], fill=ACCENT)
        d.text((130, yy + i * 144), k, font=F(SERIF, 38, "Bold"), fill=INK)
        d.text((130, yy + i * 144 + 54), v, font=F(SANS, 23, "Light"), fill=FAINT)

    foot(d, "03")
    img.save(os.path.join(OUT, "03-测试.png"))


# ---------- 04 不用大模型 ----------
def no_llm():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    y = head(d, "04", "取舍", ["这个游戏", "没有调用大模型"], 84)

    yy = y
    for ln in wrap(d, "这是刻意的选择，不是没想过。", F(SANS, 31, "Light"), 890):
        d.text((90, yy), ln, font=F(SANS, 31, "Light"), fill=SUB)
        yy += 54

    yy += 46
    rows = [
        ("战斗 AI", "多因子效用评分 + 单层前瞻。枚举全部技能×目标组合，在克隆状态上预演再打分。"),
        ("面试对话", "关键词意图 + 性格原型分支 + 追问计数。同一句话，不同原型回答不同。"),
        ("共同点", "零成本、可离线、决策可解释、结果可回归——出了问题能定位到哪一行动手。"),
    ]
    for k, v in rows:
        d.text((90, yy), k, font=F(SERIF, 34, "Bold"), fill=ACCENT)
        yy += 52
        for ln in wrap(d, v, F(SANS, 26, "Light"), 880):
            d.text((90, yy), ln, font=F(SANS, 26, "Light"), fill=SUB)
            yy += 42
        yy += 36

    d.rounded_rectangle([90, 1128, W - 90, 1310], radius=12, fill=(241, 237, 232))
    d.rectangle([90, 1128, 94, 1310], fill=ACCENT)
    text(d, (130, 1162), "但我不觉得这是先进，只是权衡。", F(SERIF, 34, "Bold"), INK)
    yy2 = 1220
    for ln in wrap(d, "开放闲聊、动态剧情这些地方，规则一定会很快撑不住，那时候就该换大模型。", F(SANS, 24, "Light"), 780):
        text(d, (130, yy2), ln, F(SANS, 24, "Light"), SUB)
        yy2 += 38

    foot(d, "04")
    img.save(os.path.join(OUT, "04-取舍.png"))


# ---------- 05 最难的部分 ----------
def hardest():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    y = head(d, "05", "观点", ["最难的不是代码", "是让人不像木偶"], 80)

    yy = y
    paras = [
        "代码有 bug 会报错。人有 bug，会笑着说「好的收到」。",
        "所以我给每个实习生写了隐藏的稳定性、诚实度、野心和抗压——他们的回答由这些数值决定，不由我说了算。",
        "同一句「这个项目主要是我做的」，包装大师说出来是话术，宝藏天才说出来是谦虚。你要靠追问，才能分出区别。",
    ]
    for p in paras:
        for ln in wrap(d, p, F(SANS, 30, "Light"), 890):
            d.text((90, yy), ln, font=F(SANS, 30, "Light"), fill=SUB)
            yy += 58
        yy += 38

    d.rectangle([90, 1044, 212, 1048], fill=ACCENT)
    text(d, (90, 1092), "181 个角色，", F(SERIF, 46, "Bold"), INK)
    text(d, (90, 1162), "不是 181 张脸。", F(SERIF, 46, "Bold"), ACCENT)

    foot(d, "05")
    img.save(os.path.join(OUT, "05-最难的部分.png"))


# ---------- 封面 ----------
def cover():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    text(d, (90, 92), "开发日志 · D-04", F(SANS, 22, "Light"), FAINT, spacing=3)
    d.rectangle([90, 136, W - 90, 137], fill=LINE)

    text(d, (90, 200), "一个人", F(SERIF, 104, "Bold"), INK, spacing=2)
    text(d, (90, 322), "用 AI 画了 764 张图", F(SERIF, 74, "Bold"), INK, spacing=2)
    text(d, (90, 420), "做了个游戏", F(SERIF, 104, "Bold"), ACCENT, spacing=2)

    d.rectangle([90, 580, 232, 584], fill=ACCENT)

    fs = F(SERIF, 36, "Medium")
    y = 636
    for ln in wrap(d, "2.8 万行代码，187 个测试，181 个角色，52 份策划案。策划、代码、美术、测试，都是一个人。", fs, 880):
        d.text((90, y), ln, font=fs, fill=SUB)
        y += 56

    # 数字条
    stats = [("2.8 万", "行代码"), ("187", "个测试"), ("181", "个角色"), ("764", "张 AI 图")]
    for i, (num, unit) in enumerate(stats):
        col, row = i % 2, i // 2
        x = 90 + col * 460
        y = 872 + row * 150
        d.text((x, y), num, font=F(SERIF, 62, "Bold"), fill=INK)
        w = d.textlength(num, font=F(SERIF, 62, "Bold"))
        d.text((x + w + 14, y + 26), unit, font=F(SANS, 24, "Medium"), fill=FAINT)
        d.rectangle([x, y + 116, x + 400, y + 117], fill=LINE)

    d.rectangle([90, 1268, W - 90, 1269], fill=LINE)
    text(d, (90, 1302), "左右滑动 →", F(SERIF, 46, "Bold"), ACCENT, spacing=2)
    text(d, (90, 1376), "5 张卡：规模 / AIGC / 测试 / 取舍 / 观点", F(SANS, 21, "Light"), SUB, spacing=1)

    img.save(os.path.join(OUT, "00-封面.png"))


cover()
numbers()
images_()
tests()
no_llm()
hardest()

print("done ->", OUT)
for f in sorted(os.listdir(OUT)):
    print(" ", f, os.path.getsize(os.path.join(OUT, f)) // 1024, "KB")
