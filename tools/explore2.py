# -*- coding: utf-8 -*-
"""流程探索 2：创建角色 -> 跳过引导 -> 办公室"""
import asyncio
from playwright.async_api import async_playwright

BASE = "http://127.0.0.1:8766/"
OUT = "outputs/taptap-assets"

async def dump(page, tag):
    texts = await page.evaluate("""() => {
        const els = document.querySelectorAll('button, .btn, [role=button], input, a, label, h1, h2, .title');
        const out = [];
        for (const e of els) {
            const t = (e.innerText||e.textContent||e.value||e.placeholder||'').trim();
            if (t && t.length<30 && e.offsetParent) out.push(e.tagName+':'+t);
        }
        return out.slice(0,60);
    }""")
    print(tag, texts)

async def try_click(page, *texts):
    for t in texts:
        try:
            loc = page.get_by_text(t, exact=False).first
            if await loc.is_visible():
                await loc.click(); print("clicked:", t); return True
        except Exception: pass
    return False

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
        await page.wait_for_timeout(2000)
        await try_click(page, "下一步 · 创建角色")
        await page.wait_for_timeout(2000)
        await page.screenshot(path=f"{OUT}/explore-role.png")
        await dump(page, "role")
        await browser.close()

asyncio.run(main())
