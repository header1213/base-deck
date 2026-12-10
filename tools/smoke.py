"""AI와 한 경기를 끝까지 자동으로 진행해 오류가 없는지 확인하는 스모크 테스트.
사용: python3 tools/smoke.py   (playwright + chromium 필요)
"""
import pathlib, random
from playwright.sync_api import sync_playwright

URL = (pathlib.Path(__file__).resolve().parent.parent / 'index.html').as_uri()

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(300); pg.click('[data-act=playball]')
    stage = lambda: pg.query_selector('#stage').bounding_box()
    def tap():
        s = stage(); pg.mouse.click(s['x'] + s['width'] / 2, s['y'] + s['height'] * .55)
    pitches = 0
    for _ in range(1500):
        pg.wait_for_timeout(60)
        try:
            if pg.query_selector('[data-act=new]'): break
            if pg.query_selector('[data-act=mis]'): pg.query_selector('[data-act=mis]').click(); continue
            if pg.query_selector('[data-act=pk]'):
                random.choice(pg.query_selector_all('[data-act=pk]')).click(); tap(); pitches += 1; continue
            if pg.query_selector('[data-act=card]'):
                random.choice(pg.query_selector_all('[data-act=card]')).click(); tap(); continue
            n = pg.query_selector('[data-act=next]')
            if n: n.click()
        except Exception:
            pass
    over = bool(pg.query_selector('[data-act=new]'))
    print(f'경기 종료: {over} · 내가 던진 공 {pitches}개 · 오류 {len(errs)}개')
    for e in errs: print('  ', e)
    b.close()
    raise SystemExit(0 if over and not errs else 1)
