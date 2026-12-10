"""버전 올리기: js/rules.js의 VER를 오늘 날짜 기준 다음 번호로 바꾸고,
index.html의 css/js 주소 뒤 ?v= 를 같은 값으로 맞춰 브라우저 캐시를 무효화합니다.
사용: python3 tools/bump.py
"""
import datetime, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
rules, index = root / 'js/rules.js', root / 'index.html'
src = rules.read_text(encoding='utf-8')
old = re.search(r"const VER='([^']*)'", src).group(1)
today = datetime.date.today().strftime('%Y.%m.%d')
n = int(old.split('-')[1]) + 1 if old.startswith(today + '-') else 1
ver = f'{today}-{n}'
rules.write_text(src.replace(f"const VER='{old}'", f"const VER='{ver}'"), encoding='utf-8')
html = index.read_text(encoding='utf-8')
html = re.sub(r'((?:href|src)="(?:css|js)/[^"?]+\.(?:css|js))(?:\?v=[^"]*)?"', rf'\1?v={ver}"', html)
index.write_text(html, encoding='utf-8')
print(old, '->', ver)
