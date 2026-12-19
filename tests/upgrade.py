"""Run against the 0.1.0 files served in a disposable subdirectory."""
from pathlib import Path
import os,shutil
from playwright.sync_api import sync_playwright
root=Path(os.environ['RUNNER_TEMP'])/'www'/'upgrade'
url='http://127.0.0.1:8800/upgrade/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.getenv('TEST_CHANNEL') or None)
 ctx=b.new_context(viewport={'width':932,'height':430},has_touch=True,is_mobile=True)
 t=ctx.new_page()
 t.set_default_timeout(12000)
 t.goto(url)
 t.locator('footer').filter(has_text='0.1.0').wait_for()
 t.wait_for_function('!!navigator.serviceWorker.controller')
 t.evaluate("localStorage.setItem('dead-district.preferences',JSON.stringify({master:.35}))")
 for item in ['src','index.html','sw.js','style.css','manifest.webmanifest']:
  if Path(item).is_dir():shutil.copytree(item,root/item,dirs_exist_ok=True)
  else:shutil.copy(item,root/item)
 t.evaluate('navigator.serviceWorker.ready.then(r=>r.update()).then(()=>true)')
 t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.waiting)')
 t.close()
 t=ctx.new_page()
 t.goto(url)
 t.wait_for_function("caches.keys().then(keys=>keys.some(k=>k.endsWith('0.1.1'))&&!keys.some(k=>k.endsWith('0.1.0')))")
 ctx.set_offline(True)
 t.reload()
 t.locator('footer').filter(has_text='0.1.1').wait_for()
 t.get_by_text('Настройки',exact=True).tap()
 assert t.locator('input').first.input_value()=='0.35'
 print('0.1.0 -> 0.1.1 upgrade, cache cleanup and offline settings OK')
