"""AI와 한 경기를 끝까지 자동으로 진행해 오류가 없는지 확인하는 스모크 테스트.
화면은 캔버스 하나(WebGL)라서, 누를 자리는 ui.center('자리 이름')으로 찾아 실제로 클릭합니다.
사용: python3 tools/smoke.py [가로] [세로]   (playwright + chromium 필요)
"""
import functools, http.server, pathlib, random, sys, threading
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (390, 844)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
threading.Thread(target=srv.serve_forever, daemon=True).start()

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=.4)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://127.0.0.1:{srv.server_port}/index.html')
    pg.wait_for_function("!document.getElementById('boot')", timeout=20000)
    pg.evaluate('APP.maxDt=.4;0')  # 그래픽 장치가 없는 곳에서는 프레임이 느리므로 연출을 크게 건너뛰며 진행

    def tap(name):
        c = pg.evaluate('n=>ui.center(n)', name)
        if c: pg.mouse.click(c[0], c[1])
        return bool(c)

    tap('play'); pg.wait_for_function('!!G', timeout=8000)
    pitches = 0
    for _ in range(3000):
        pg.wait_for_timeout(50)
        ids = pg.evaluate('ui.ids()')
        if 'new' in ids: break
        cards = [i for i in ids if i.startswith('hc')]
        mis = [i for i in ids if i.startswith('mis:')]
        if mis: tap(random.choice(mis))
        elif 'next' in ids: tap('next')
        elif 'skip' in ids: tap('skip')
        elif 'fire' in ids:
            if tap('fire') and pg.evaluate("G&&G.phase==='pitch'"): pitches += 1
        elif cards: tap(random.choice(cards))
    over = pg.evaluate('!!(G&&G.over)')
    print(f'경기 종료: {over} · 내가 던진 공 {pitches}개 · 오류 {len(errs)}개')
    for e in errs: print('  ', e)
    b.close()
    raise SystemExit(0 if over and not errs else 1)
