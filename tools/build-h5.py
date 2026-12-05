"""构建《燃烧吧！产品经理》H5 静态产物。

产物仅包含「资源清单 + 启动壳」，不包含 3D 模块与未引用的开发/测试页。
资源清单 game-assets.json 由 build-game-assets.py 生成，是游戏实际加载内容的唯一权威来源。

用法：
    python tools/build-h5.py

输出：
    h5/     可直接静态托管的站点（入口 index.html）
    h5.zip  上传平台的压缩包
"""
import hashlib
import json
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = ROOT / 'h5'
ZIP = ROOT / 'h5.zip'

# 启动壳文件：入口页 + 加载器 + Service Worker + 音频 + 运行时守卫。
BOOTSTRAP = [
    'index.html',
    'game-loader.js',
    'game-loader.css',
    'game-sw.js',
    'audio.js',
    'h5-runtime.js',
    'game-assets.json',
]


def main():
    # 1. 先重建资源清单与带版本号的入口页。
    subprocess.run([sys.executable, str(ROOT / 'tools' / 'build-game-assets.py')], check=True)
    manifest = json.loads((DIST / 'game-assets.json').read_text(encoding='utf-8'))
    resources = manifest['resources']

    # 2. 重建输出目录。
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)

    missing = []

    # 3. 复制启动壳。
    for name in BOOTSTRAP:
        src = DIST / name
        if not src.is_file():
            missing.append(name)
            continue
        shutil.copy2(src, OUT / name)

    # 4. 复制资源清单（URL 中可能带 ?v= 查询串，复制时剥离）。
    for resource in resources:
        rel = urlsplit(resource['url']).path
        src = DIST / rel
        if not src.is_file():
            missing.append(rel)
            continue
        dst = OUT / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)

    if missing:
        print('MISSING FILES:', json.dumps(missing, ensure_ascii=False))
        sys.exit(1)

    # 5. 打包 zip：根目录只保留一个顶层文件夹，打开即可见 index.html（TapTap 包体要求）。
    top = 'game'
    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        for file in sorted(OUT.rglob('*')):
            if file.is_file():
                archive.write(file, (Path(top) / file.relative_to(OUT)).as_posix())

    file_count = len(resources) + len(BOOTSTRAP)
    dir_size = sum(f.stat().st_size for f in OUT.rglob('*') if f.is_file())
    print(json.dumps({
        'files': file_count,
        'dirMB': round(dir_size / 1048576, 2),
        'zipMB': round(ZIP.stat().st_size / 1048576, 2),
    }, ensure_ascii=False))


if __name__ == '__main__':
    main()
