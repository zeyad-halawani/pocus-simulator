"""Headless runner: python3 tests/run_movement_tests.py  (needs playwright + chromium)."""
import json, os, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'index.html') + '?nosplash'
TEST = open(os.path.join(ROOT, 'tests', 'movement-tests.js'), encoding='utf-8').read()
exe = os.environ.get('CHROME', '/usr/bin/google-chrome')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None)
    pg = b.new_page(viewport={'width': 1920, 'height': 1080})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.goto(URL); pg.wait_for_timeout(1500)
    pg.add_script_tag(content=TEST)
    res = pg.evaluate('POCUS_TESTS.run()')
    b.close()
ok = sum(r['pass'] for r in res)
for r in res: print(('PASS ' if r['pass'] else 'FAIL ') + r['name'] + '\n     ' + r['detail'])
print(f'\n{ok}/{len(res)} passed; console errors: {len(errs)}')
for e in errs: print('  ', e)
with open(os.path.join(ROOT, 'tests', 'last-results.json'), 'w') as f: json.dump({'results': res, 'errors': errs}, f, indent=1)
sys.exit(0 if ok == len(res) and not errs else 1)
