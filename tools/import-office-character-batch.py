"""Import the September office-character batch from staged 4x6 PNG atlases."""

from __future__ import annotations

import json
import hashlib
import re
import shutil
from pathlib import Path

import numpy as np
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
OFFICE = DIST / "assets" / "office"
ALPHA_THRESHOLD = 128
PORTRAIT_SHEETS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31]

CHARACTERS = (
    (0, "林子涵", "lin-zihan", "LinZihanSprite"),
    (1, "张予墨", "zhang-yumo", "ZhangYumoSprite"),
    (2, "李明轩", "li-mingxuan", "LiMingxuanSprite"),
    (3, "陈雨晴", "chen-yuqing", "ChenYuqingSprite"),
    (4, "王浩然", "wang-haoran", "WangHaoranSprite"),
    (5, "周子墨", "zhou-zimo", "ZhouZimoSprite"),
    (6, "郭一凡", "guo-yifan", "GuoYifanSprite"),
    (7, "沈曼宁", "shen-manning", "ShenManningSprite"),
    (8, "赵一鸣", "zhao-yiming", "ZhaoYimingSprite"),
    (9, "许青青", "xu-qingqing", "XuQingqingSprite"),
    (10, "徐云峰", "xu-yunfeng", "XuYunfengSprite"),
    (11, "陆家骏", "lu-jiajun", "LuJiajunSprite"),
    (12, "何宇轩", "he-yuxuan", "HeYuxuanSprite"),
    (13, "吴启铭", "wu-qiming", "WuQimingSprite"),
    (14, "方锐", "fang-rui", "FangRuiSprite"),
    (15, "廖逸凡", "liao-yifan", "LiaoYifanSprite"),
    (16, "蒋明浩", "jiang-minghao", "JiangMinghaoSprite"),
    (17, "秦子睿", "qin-zirui", "QinZiruiSprite"),
    (18, "宋婉清", "song-wanqing", "SongWanqingSprite"),
    (19, "钱思语", "qian-siyu", "QianSiyuSprite"),
    (28, "董泽坤", "dong-zekun", "DongZekunSprite"),
    (31, "肖子默", "xiao-zimo", "XiaoZimoSprite"),
    (32, "方皓天", "fang-haotian", "FangHaotianSprite"),
    (35, "温少白", "wen-shaobai", "WenShaobaiSprite"),
    (36, "崔宇鹏", "cui-yupeng", "CuiYupengSprite"),
    (37, "林逸凡", "lin-yifan", "LinYifanSprite"),
    (39, "苏承佑", "su-chengyou", "SuChengyouSprite"),
    (40, "何景行", "he-jingxing", "HeJingxingSprite"),
    (41, "沈景年", "shen-jingnian", "ShenJingnianSprite"),
    (54, "谭文博", "tan-wenbo", "TanWenboSprite"),
    (55, "彭俊希", "peng-junxi", "PengJunxiSprite"),
    (95, "马书航", "ma-shuhang", "MaShuhangSprite"),
    (96, "陆明哲", "lu-mingzhe", "LuMingzheSprite"),
    (98, "顾子辰", "gu-zichen", "GuZichenSprite"),
    (107, "齐景深", "qi-jingshen", "QiJingshenSprite"),
    (170, "贾思源", "jia-siyuan", "JiaSiyuanSprite"),
    (171, "柴修远", "chai-xiuyuan", "ChaiXiuyuanSprite"),
    (172, "曹向晨", "cao-xiangchen", "CaoXiangchenSprite"),
    (173, "朱明达", "zhu-mingda", "ZhuMingdaSprite"),
    (174, "胡子衿", "hu-zijin", "HuZijinSprite"),
    (175, "陶逸飞", "tao-yifei", "TaoYifeiSprite"),
    (176, "樊星河", "fan-xinghe", "FanXingheSprite"),
    (149, "金承安", "jin-chengan", "JinChenganSprite"),
    (156, "卢怀瑾", "lu-huaijin", "LuHuaijinSprite"),
    (157, "戴若尘", "dai-ruochen", "DaiRuochenSprite"),
    (158, "石浩然", "shi-haoran", "ShiHaoranSprite"),
    (159, "雷震南", "lei-zhennan", "LeiZhennanSprite"),
    (160, "康景行", "kang-jingxing", "KangJingxingSprite"),
    (162, "常思成", "chang-sicheng", "ChangSichengSprite"),
    (163, "尹恒之", "yin-hengzhi", "YinHengzhiSprite"),
    (164, "方敬尧", "fang-jingyao", "FangJingyaoSprite"),
    (165, "温子恒", "wen-ziheng", "WenZihengSprite"),
    (166, "邵宇辰", "shao-yuchen", "ShaoYuchenSprite"),
    (167, "宋知秋", "song-zhiqiu", "SongZhiqiuSprite"),
    (168, "白沐川", "bai-muchuan", "BaiMuchuanSprite"),
    (169, "任少峰", "ren-shaofeng", "RenShaofengSprite"),
    (53, "任天衡", "ren-tianheng", "RenTianhengSprite"),
    (56, "丁思远", "ding-siyuan", "DingSiyuanSprite"),
    (57, "邵靖川", "shao-jingchuan", "ShaoJingchuanSprite"),
    (58, "贺星野", "he-xingye", "HeXingyeSprite"),
    (59, "邹明哲", "zou-mingzhe", "ZouMingzheSprite"),
    (89, "许致远", "xu-zhiyuan", "XuZhiyuanSprite"),
    (93, "徐一诺", "xu-yinuo", "XuYinuoSprite"),
    (97, "沈思齐", "shen-siqi", "ShenSiqiSprite"),
    (99, "楚天阔", "chu-tiankuo", "ChuTiankuoSprite"),
    (100, "萧逸程", "xiao-yicheng", "XiaoYichengSprite"),
    (101, "林向阳", "lin-xiangyang", "LinXiangyangSprite"),
    (102, "何沐阳", "he-muyang", "HeMuyangSprite"),
    (103, "周沐恩", "zhou-muen", "ZhouMuenSprite"),
    (104, "韩子墨", "han-zimo", "HanZimoSprite"),
    (105, "苏清和", "su-qinghe", "SuQingheSprite"),
    (108, "莫少白", "mo-shaobai", "MoShaobaiSprite"),
    (114, "江楚凡", "jiang-chufan", "JiangChufanSprite"),
    (115, "盛以恒", "sheng-yiheng", "ShengYihengSprite"),
    (117, "梁博远", "liang-boyuan", "LiangBoyuanSprite"),
    (118, "段云川", "duan-yunchuan", "DuanYunchuanSprite"),
    (138, "谭思远", "tan-siyuan", "TanSiyuanSprite"),
    (139, "薛明扬", "xue-mingyang", "XueMingyangSprite"),
    (140, "严知许", "yan-zhixu", "YanZhixuSprite"),
    (141, "袁少华", "yuan-shaohua", "YuanShaohuaSprite"),
    (142, "汪清平", "wang-qingping", "WangQingpingSprite"),
    (143, "罗景天", "luo-jingtian", "LuoJingtianSprite"),
    (144, "高子涵", "gao-zihan", "GaoZihanSprite"),
    (145, "潘逸辰", "pan-yichen", "PanYichenSprite"),
    (146, "蔡明轩", "cai-mingxuan", "CaiMingxuanSprite"),
    (147, "彭博文", "peng-bowen", "PengBowenSprite"),
    (50, "白承安", "bai-chengan", "BaiChenganSprite"),
    (30, "白念安", "bai-nianan", "BaiNiananSprite"),
    (77, "陈嘉树", "chen-jiashu", "ChenJiashuSprite"),
    (68, "程晚舟", "cheng-wanzhou", "ChengWanzhouSprite"),
    (44, "程远航", "cheng-yuanhang", "ChengYuanhangSprite"),
    (62, "楚清漪", "chu-qingyi", "ChuQingyiSprite"),
    (23, "邓星然", "deng-xingran", "DengXingranSprite"),
    (42, "杜亦辰", "du-yichen", "DuYichenSprite"),
    (71, "方予微", "fang-yuwei", "FangYuweiSprite"),
    (74, "傅廷琛", "fu-tingchen", "FuTingchenSprite"),
    (22, "顾晚宁", "gu-wanning", "GuWanningSprite"),
    (21, "韩书瑶", "han-shuyao", "HanShuyaoSprite"),
    (64, "何沐晴", "he-muqing", "HeMuqingSprite"),
    (49, "纪寒声", "ji-hansheng", "JiHanshengSprite"),
    (73, "江映舟", "jiang-yingzhou", "JiangYingzhouSprite"),
    (24, "姜雪迎", "jiang-xueying", "JiangXueyingSprite"),
    (75, "柯振羽", "ke-zhenyu", "KeZhenyuSprite"),
    (72, "黎若谷", "li-ruogu", "LiRuoguSprite"),
    (52, "陆思齐", "lu-siqi", "LuSiqiSprite"),
    (63, "陆知微", "lu-zhiwei", "LuZhiweiSprite"),
    (61, "孟瑶", "meng-yao", "MengYaoSprite"),
    (67, "裴念慈", "pei-nianci", "PeiNianciSprite"),
    (45, "裴知言", "pei-zhiyan", "PeiZhiyanSprite"),
    (34, "任欣然", "ren-xinran", "RenXinranSprite"),
    (27, "苏慕橙", "su-mucheng", "SuMuchengSprite"),
    (43, "唐以恒", "tang-yiheng", "TangYihengSprite"),
    (33, "唐芷若", "tang-zhiruo", "TangZhiruoSprite"),
    (65, "温寻夏", "wen-xunxia", "WenXunxiaSprite"),
    (66, "夏芷晴", "xia-zhiqing", "XiaZhiqingSprite"),
    (70, "萧宛如", "xiao-wanru", "XiaoWanruSprite"),
    (76, "杨景澄", "yang-jingcheng", "YangJingchengSprite"),
    (48, "叶凌舟", "ye-lingzhou", "YeLingzhouSprite"),
    (29, "叶清欢", "ye-qinghuan", "YeQinghuanSprite"),
    (47, "钟离澈", "zhong-liche", "ZhongLicheSprite"),
    (69, "钟灵儿", "zhong-linger", "ZhongLingerSprite"),
    (60, "周语蝶", "zhou-yudie", "ZhouYudieSprite"),
    (20, "唐诗韵", "tang-shiyun", "TangShiyunSprite"),
    (78, "邵安安", "shao-anan", "ShaoAnanSprite"),
    (79, "秦以歌", "qin-yige", "QinYigeSprite"),
    (80, "梁秋月", "liang-qiuyue", "LiangQiuyueSprite"),
    (81, "杜清芷", "du-qingzhi", "DuQingzhiSprite"),
    (82, "黎初雪", "li-chuxue", "LiChuxueSprite"),
    (83, "阮静柔", "ruan-jingrou", "RuanJingrouSprite"),
    (84, "刘瑞泽", "liu-ruize", "LiuRuizeSprite"),
    (86, "孙博文", "sun-bowen", "SunBowenSprite"),
    (87, "吴思成", "wu-sicheng", "WuSichengSprite"),
    (88, "郑宇宁", "zheng-yuning", "ZhengYuningSprite"),
    (150, "俞思涵", "yu-sihan", "YuSihanSprite"),
    (151, "蒋依宁", "jiang-yining", "JiangYiningSprite"),
    (152, "范语桐", "fan-yutong", "FanYutongSprite"),
    (153, "崔若汐", "cui-ruoxi", "CuiRuoxiSprite"),
    (154, "乔晚晴", "qiao-wanqing", "QiaoWanqingSprite"),
    (155, "尹若岚", "yin-ruolan", "YinRuolanSprite"),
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


def source_path(name: str) -> Path:
    corrected = OFFICE / f"{name}-v2.png"
    return corrected if corrected.exists() else OFFICE / f"{name}.png"


def same_file(first: Path, second: Path) -> bool:
    if first.stat().st_size != second.stat().st_size:
        return False
    return hashlib.sha256(first.read_bytes()).digest() == hashlib.sha256(second.read_bytes()).digest()


def find_frames(image: Image.Image) -> list[dict[str, int | float]]:
    alpha = np.asarray(image.getchannel("A"))
    frames = []
    for row in range(6):
        for col in range(4):
            cell_x, cell_y = col * 256, row * 256
            cell = alpha[cell_y : cell_y + 256, cell_x : cell_x + 256]
            ys, xs = np.where(cell >= ALPHA_THRESHOLD)
            if len(xs) < 1_000:
                raise ValueError(f"row {row}, col {col} has too little visible content")
            x0, x1 = int(xs.min()), int(xs.max())
            y0, y1 = int(ys.min()), int(ys.max())
            sx, sy = cell_x + x0, cell_y + y0
            width, height = x1 - x0 + 1, y1 - y0 + 1
            head = alpha[sy : min(sy + 36, sy + height), sx : sx + width].astype(np.float64)
            yy, xx = np.indices(head.shape)
            anchor_x = float((xx * head).sum() / head.sum())
            frames.append(
                {
                    "row": row,
                    "col": col,
                    "sx": sx,
                    "sy": sy,
                    "sw": width,
                    "sh": height,
                    "anchorX": round(anchor_x, 2),
                    "height": 66 if row == 4 else 80,
                }
            )
    return frames


def portrait_info(portrait_id: int) -> tuple[int, str]:
    sheet = PORTRAIT_SHEETS[portrait_id // 6]
    position = portrait_id % 6
    row, col = divmod(position, 3)
    x = ("0%", "50%", "100%")[col]
    y = ("0%", "100%")[row]
    return sheet, f"{x} {y}"


def readme(name: str, portrait_id: int, source: Path) -> str:
    sheet, position = portrait_info(portrait_id)
    sheet_file = "portraits.png" if sheet == 1 else f"portraits_{sheet}.png"
    return f"""# {name}小人素材

- 原立绘：portraitId {portrait_id}，{sheet_file}，位置 {position}。
- atlas-v1.png：来自暂存文件 `{source.name}`，1024 × 1536 RGBA，24 帧。
- atlas-v2.png：运行时隔离图集，1024 × 2016 RGBA，每帧拥有独立透明安全区。
- atlas.json / sprite-data.js：指向 v2 图集，严格按行优先排列，以头部中心作水平锚点。
- 动作：四向行走各 4 帧；右前坐姿 2 帧、左后/右后坐姿各 1 帧；四向喝水各 1 帧。
- 站立显示高 80 像素，坐姿高 66 像素，正交轴测视角。
- preview.html：独立动作预览。
"""


def preview(name: str, portrait_id: int, global_name: str) -> str:
    sheet, position = portrait_info(portrait_id)
    sheet_file = "portraits.png" if sheet == 1 else f"portraits_{sheet}.png"
    template = (OFFICE / "qiu-hanzhang" / "preview.html").read_text(encoding="utf-8")
    text = template.replace("邱含章", name)
    text = text.replace("QiuHanzhangSprite", global_name)
    text = text.replace("../../portraits_24.png", f"../../{sheet_file}")
    text = text.replace("100% 100%/300% 200%", f"{position}/300% 200%")
    text = text.replace("深炭灰针织开衫 · 浅蓝衬衫 · 灰黑短发眼镜", "保持原立绘的脸型、发型、服装与工牌")
    text = text.replace(f"当前为素材预览，{name}的办公室活动尚未接入游戏。", f"{name}已接入办公室人物系统。")
    return text


def import_character(portrait_id: int, name: str, slug: str, global_name: str) -> None:
    target = OFFICE / slug
    source = source_path(name)
    if target.exists() and not source.exists():
        print(f"skipped existing {name} -> {target.relative_to(ROOT)}")
        return
    if not source.exists():
        raise FileNotFoundError(source)
    if target.exists() and same_file(source, target / "atlas-v1.png"):
        print(f"skipped unchanged {name} -> {target.relative_to(ROOT)}")
        return
    with Image.open(source) as image:
        if image.size != (1024, 1536) or image.mode != "RGBA":
            raise ValueError(f"{source.name}: expected 1024x1536 RGBA, got {image.size} {image.mode}")
        frames = find_frames(image)
        if target.exists():
            from repack_office_atlases import build_runtime_atlas

            build_runtime_atlas(image, {"frames": frames})

    if target.exists():
        for filename in ("atlas-v1.png", "atlas-v1.json", "sprite-data-v1.js", "atlas-v2.png"):
            previous = target / filename
            if previous.exists():
                backup = target / filename.replace(".", "-previous.", 1)
                if not backup.exists():
                    shutil.copy2(previous, backup)
    else:
        target.mkdir(exist_ok=False)
    shutil.copy2(source, target / "atlas-v1.png")
    data = {
        "name": name,
        "portraitId": portrait_id,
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
    (target / "sprite-data.js").write_text(f"window.{global_name} = {compact};\n", encoding="utf-8")
    (target / "atlas-v1.json").write_text(pretty, encoding="utf-8")
    (target / "sprite-data-v1.js").write_text(f"window.{global_name} = {compact};\n", encoding="utf-8")
    (target / "README.md").write_text(readme(name, portrait_id, source), encoding="utf-8")
    (target / "preview.html").write_text(preview(name, portrait_id, global_name), encoding="utf-8")
    from repack_office_atlases import repack_folder

    repack_folder(target)
    print(f"imported {name} from {source.name} -> {target.relative_to(ROOT)}")


def register_runtime() -> None:
    catalog_path = DIST / "office-characters.js"
    catalog = catalog_path.read_text(encoding="utf-8")
    marker = "[106,'ye-huaian',root.YeHuaianSprite]"
    if marker not in catalog:
        raise ValueError("office character catalog insertion marker missing")
    for pid, _, slug, global_name in CHARACTERS:
        if f"'{slug}'" not in catalog:
            entry = f",[{pid},'{slug}',root.{global_name}]"
            catalog = catalog.replace(marker, marker + entry, 1)
    if catalog != catalog_path.read_text(encoding="utf-8"):
        catalog_path.write_text(catalog, encoding="utf-8")
    registered_slugs = re.findall(r"\[\d+,'([^']+)',root\.[A-Za-z0-9_]+\]", catalog)

    entry_path = DIST / "game-entry.json"
    entry = json.loads(entry_path.read_text(encoding="utf-8"))
    entry["scripts"] = [
        "office-characters.js?v=1.18.0" if script.startswith("office-characters.js?") else script
        for script in entry["scripts"]
    ]
    catalog_index = next(
        (index for index, script in enumerate(entry["scripts"]) if script.startswith("office-characters.js?")),
        None,
    )
    if catalog_index is None:
        raise ValueError("office character catalog missing from game-entry.json")
    sprite_scripts = [f"assets/office/{slug}/sprite-data.js?v=2.1.0" for slug in registered_slugs]
    existing_scripts = set(entry["scripts"])
    missing_scripts = [script for script in sprite_scripts if script not in existing_scripts]
    entry["scripts"][catalog_index:catalog_index] = missing_scripts
    entry_path.write_text(json.dumps(entry, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("registered scripts in dist/game-entry.json")

    page_marker_old = '<script src="assets/office/ye-huaian/sprite-data.js?v=2.0.0"></script>'
    page_marker_new = '<script src="assets/office/ye-huaian/sprite-data.js?v=2.1.0"></script>'
    path = DIST / "office-mvp.html"
    html = path.read_text(encoding="utf-8")
    page_marker = page_marker_new if page_marker_new in html else page_marker_old
    if page_marker not in html:
        raise ValueError("script insertion marker missing from office-mvp.html")
    for slug in registered_slugs:
        script = f'<script src="assets/office/{slug}/sprite-data.js?v=2.1.0"></script>'
        if f'assets/office/{slug}/sprite-data.js?' not in html:
            html = html.replace(page_marker, page_marker + script, 1)
    html = html.replace("sprite-data.js?v=2.0.0", "sprite-data.js?v=2.1.0")
    html = html.replace("office-characters.js?v=1.14.0", "office-characters.js?v=1.16.0")
    html = html.replace("office-characters.js?v=1.15.0", "office-characters.js?v=1.16.0")
    html = html.replace("office-characters.js?v=1.16.0", "office-characters.js?v=1.17.0")
    html = html.replace("office-characters.js?v=1.17.0", "office-characters.js?v=1.18.0")
    path.write_text(html, encoding="utf-8")
    print("registered scripts in dist/office-mvp.html")

    test_page = DIST / "office-character-test.html"
    test_html = test_page.read_text(encoding="utf-8")
    test_html = test_html.replace("office-characters.js?v=1.15.0", "office-characters.js?v=1.17.0")
    test_html = test_html.replace("office-characters.js?v=1.16.0", "office-characters.js?v=1.17.0")
    test_html = test_html.replace("office-characters.js?v=1.17.0", "office-characters.js?v=1.18.0")
    test_page.write_text(test_html, encoding="utf-8")


if __name__ == "__main__":
    for character in CHARACTERS:
        import_character(*character)
    register_runtime()
