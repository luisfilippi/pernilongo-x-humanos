"""Abre assar.html num navegador sem janela e grava ../luz.json. Rode sempre que mudar o mapa (mundo.js ou dados.js).
Precisa de playwright e de um servidor na pasta de cima: python3 -m http.server 8124"""
import asyncio, time, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); p = await b.new_page(); p.set_default_timeout(900000); p.on('pageerror', lambda e: print('ERRO', e)); p.on('console', lambda m: print(m.text[:600]) if m.type == 'error' else None)
        await p.goto('http://localhost:8124/jogo/ferramentas/assar.html'); await p.wait_for_function('window.pronto', timeout=60000); print('vértices', await p.evaluate('NV'), 'malhas', await p.evaluate('MALHAS.length')); t = time.time(); s = await p.evaluate('assar()'); open(__file__.replace('ferramentas/assar.py', 'luz.json'), 'w').write(s); print(len(s)//1024, 'KB em', round(time.time()-t), 's'); await b.close()
asyncio.run(main())
