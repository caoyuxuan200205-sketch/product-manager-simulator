# -*- coding: utf-8 -*-
"""TapTap 商店页实机截图：桌面 4 张 + 手机竖屏 1-2 张"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8766/"
OUT = "outputs/taptap-assets"
os.makedirs(OUT, exist_ok=True)

async def dump_buttons(page, tag):
    texts = await page.evaluate("""() => {
        const els = document.querySelectorAll('button, .btn, [role=button], a');
        return [...els].map(e => (e.innerText||e.textContent||'').trim()).filter(t=>t&&t.length<20).slice(0,40);
    }""")
    print(tag, "buttons:", texts)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        # 桌面
        ctx = await browser.new_context(viewport={"width":1920,"height":1080})
        page = await ctx.new_page()
        await page.goto(BASE, wait_until="domcontentloaded")
        await page.wait_for_timeout(3000)
        await page.screenshot(path=f"{OUT}/shot-01-loading.png")  # 加载页/海报

        # 等待进入标题/开始（最多 90s 加载）
        try:
            await page.wait_for_selector("#game-loading", state="detached", timeout=120000)
        except Exception as e:
            print("loading not detached:", e)
        await page.wait_for_timeout(2000)
        await page.screenshot(path=f"{OUT}/shot-02-title.png")
        await dump_buttons(page, "title")

        # 尝试开始新游戏
        for sel in ["text=开始", "text=新游戏", "text=新建生涯", "text=入职", "text=下一步", "text=确认"]:
            try:
                b = page.locator(sel).first
                if await b.is_visible():
                    await b.click(); print("clicked", sel); break
            except Exception: pass
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f"{OUT}/shot-03-setup.png")
        await dump_buttons(page, "setup")

        input_hint = sys.argv[1] if len(sys.argv)>1 else ""
        if input_hint != "auto":
            await browser.close()
            return
        await browser.close()

asyncio.run(main())
