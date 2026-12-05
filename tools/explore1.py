# -*- coding: utf-8 -*-
"""探索步骤：点开始游戏 -> 生涯设置，截图 + 列出可见按钮"""
import asyncio
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8766/"
OUT = "outputs/taptap-assets"

async def dump(page, tag):
    texts = await page.evaluate("""() => {
        const els = document.querySelectorAll('button, .btn, [role=button], select, input, a, label');
        const out = [];
        for (const e of els) {
            const t = (e.innerText||e.textContent||e.value||e.placeholder||'').trim();
            if (t && t.length<25 && e.offsetParent) out.push(e.tagName+':'+t);
        }
        return out.slice(0,60);
    }""")
    print(tag, texts)

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        ctx = await browser.new_context(viewport={"width":1920,"height":1080})
        page = await ctx.new_page()
        await page.goto(BASE, wait_until="domcontentloaded")
        try:
            await page.wait_for_selector("#game-loading", state="detached", timeout=120000)
        except Exception: pass
        await page.wait_for_timeout(1500)
        await page.get_by_text("开始游戏").first.click()
        await page.wait_for_timeout(2500)
        await page.screenshot(path=f"{OUT}/explore-setup.png")
        await dump(page, "setup")
        await browser.close()

asyncio.run(main())
