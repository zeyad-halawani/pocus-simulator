"""Headless E2E runner (desktop 1920x1080 mouse + phone 390x844 touch), offline: every non-file request is aborted.
   python3 tests/run_e2e_tests.py   (needs playwright + chromium; Pillow for the photo pixel check)"""
import json, os, sys
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = 'file://' + os.path.join(ROOT, 'index.html') + '?nosplash'
TEST = open(os.path.join(ROOT, 'tests', 'e2e-tests.js'), encoding='utf-8').read()
EDITION = os.environ.get('POCUS_EDITION') or ('full' if os.path.isdir(os.path.join(ROOT, 'tools')) else 'presentation')
exe = os.environ.get('CHROME', '/usr/bin/google-chrome')
PH = {s: Image.open(os.path.join(ROOT, 'assets', 'img', f'body_{s}.jpg')).convert('RGB') for s in ('front', 'back')}
def on_body(side, x, y):  # photo pixel is skin or drape, not the grey couch
    im = PH[side]; n = 0
    for dx in (-3, 0, 3):
        for dy in (-3, 0, 3):
            r, g, b = im.getpixel((x + dx, y + dy))
            if not (abs(r - g) < 12 and abs(g - b) < 12 and r < 120): n += 1
    return n >= 7
allres, allerr, net = [], [], []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None)
    for label, vp, touch in (('desktop 1920x1080', {'width': 1920, 'height': 1080}, False), ('phone 390x844 touch', {'width': 390, 'height': 844}, True)):
        c = b.new_context(viewport=vp, has_touch=touch, is_mobile=touch)
        c.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:')) else (net.append(r.request.url), r.abort()))
        pg = c.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(URL); pg.wait_for_timeout(1500)
        if touch:  # a real touch tap on the photo places the probe
            box = pg.locator('#body').bounding_box(); pg.touchscreen.tap(box['x'] + box['width'] * .5, box['y'] + box['height'] * .45); pg.wait_for_timeout(300)
            placed = pg.evaluate('!!APP.S.pos')
            allres.append({'name': f'[{label}] touch tap on the body places the probe', 'pass': placed, 'detail': str(pg.evaluate('APP.S.pos'))})
        pg.add_script_tag(content=TEST)
        r = pg.evaluate('POCUS_E2E.run(%s)' % json.dumps({'touch': touch, 'edition': EDITION}))
        for x in r['results']: x['name'] = f'[{label}] ' + x['name']; allres.append(x)
        off = [h['id'] for h in r['hotspots'] if not on_body(h['side'], h['px'], h['py'])]
        allres.append({'name': f'[{label}] every window hotspot lies on the patient in the photo (pixel check)', 'pass': not off, 'detail': ', '.join(off) or f"{len(r['hotspots'])} hotspots on skin/drape"})
        allres.append({'name': f'[{label}] no console errors', 'pass': not errs, 'detail': '; '.join(errs[:5]) or '0 errors'})
        allerr += errs; c.close()
    b.close()
allres.append({'name': 'offline: no network requests', 'pass': not net, 'detail': ', '.join(net[:3]) or '0 requests'})
ok = sum(1 for r in allres if r['pass'])
for r in allres: print(('PASS ' if r['pass'] else 'FAIL ') + r['name'] + '\n     ' + r['detail'])
print(f'\n[{EDITION} edition] {ok}/{len(allres)} passed')
with open(os.path.join(ROOT, 'tests', 'last-e2e-results.json'), 'w') as f: json.dump({'results': allres, 'errors': allerr}, f, indent=1)
sys.exit(0 if ok == len(allres) else 1)
