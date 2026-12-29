"""Calcula luz.json sem depender do diretório atual ou do separador de caminhos.

Instale playwright e Chromium. ASSAR_LOCAL aponta para a pasta com three.js
(r149) e bvh.js (three-mesh-bvh 0.5.23, distribuição UMD). Sem a variável,
usa a estrutura original do servidor local na porta 8124.
"""
import asyncio
import os
import time
from pathlib import Path
from urllib.parse import urlsplit
from playwright.async_api import async_playwright

RAIZ = Path(__file__).resolve().parents[1]
LOCAL = os.getenv('ASSAR_LOCAL')


async def recursos(route):
    url = urlsplit(route.request.url)
    if url.hostname != 'localhost':
        return await route.abort()
    libs = {
        '/t/node_modules/three/build/three.min.js': 'three.js',
        '/t/node_modules/three-mesh-bvh/build/index.umd.cjs': 'bvh.js'
    }
    if url.path in libs:
        return await route.fulfill(path=Path(LOCAL) / libs[url.path],
                                   content_type='application/javascript')
    arquivo = (RAIZ / url.path.removeprefix('/jogo/')).resolve()
    if RAIZ not in arquivo.parents or not arquivo.is_file():
        return await route.fulfill(status=404)
    await route.fulfill(path=arquivo)


async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(
            executable_path=os.getenv('CHROME'),
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        pagina = await browser.new_page()
        pagina.set_default_timeout(900000)
        pagina.on('pageerror', lambda e: print('ERRO', e))
        if LOCAL:
            await pagina.route('**/*', recursos)
        await pagina.goto('http://localhost:8124/jogo/ferramentas/assar.html')
        await pagina.wait_for_function('window.pronto', timeout=60000)
        print('vértices', await pagina.evaluate('NV'), 'malhas', await pagina.evaluate('MALHAS.length'))
        inicio = time.time()
        dados = await pagina.evaluate('assar()')
        (RAIZ / 'luz.json').write_text(dados, encoding='utf-8')
        print(len(dados) // 1024, 'KB em', round(time.time() - inicio), 's')
        await browser.close()


if __name__ == '__main__':
    asyncio.run(main())
