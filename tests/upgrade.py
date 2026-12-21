"""Run against the 0.2.0 files served in a disposable subdirectory."""
from pathlib import Path
import os,shutil
from playwright.sync_api import sync_playwright
root=Path(os.environ['RUNNER_TEMP'])/'www'/'upgrade'
url='http://127.0.0.1:8800/upgrade/'
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.getenv('TEST_CHANNEL') or None)
 ctx=b.new_context(viewport={'width':932,'height':430},has_touch=True,is_mobile=True)
 t=ctx.new_page()
 t.on('pageerror',lambda e: print('Page error',e))
 t.on('requestfailed',lambda r:print('Request failed',r.url,r.failure))
 t.set_default_timeout(12000)
 t.goto(url)
 t.locator('footer').filter(has_text='0.2.0').wait_for()
 t.wait_for_function('!!navigator.serviceWorker.controller')
 t.evaluate("localStorage.setItem('dead-district.preferences',JSON.stringify({master:.35,stickSize:1.2,bindings:{act:'KeyJ'}}))")
 for item in ['src','index.html','sw.js','style.css','manifest.webmanifest']:
  if Path(item).is_dir():shutil.copytree(item,root/item,dirs_exist_ok=True)
  else:shutil.copy(item,root/item)
 t.evaluate('navigator.serviceWorker.ready.then(r=>r.update()).then(()=>true)')
 t.wait_for_function('navigator.serviceWorker.ready.then(r=>!!r.waiting)')
 t.locator('#update').wait_for()
 assert 'Обновить игру' in t.locator('#update').text_content()
 t.on('console',lambda msg:print('CONSOLE',msg.text[:150]))
 # Exercise both choices without a native modal blocking mobile automation.
 t.evaluate("""()=>{
  window.confirm=message=>{console.log(message); window.promptSeen=message; return false}
 }""")
 t.locator('#update').tap()
 assert 'Перезапустить' in t.evaluate('window.promptSeen')
 assert t.evaluate("navigator.serviceWorker.ready.then(r=>!!r.waiting)")
 t.evaluate("window.confirm=()=>true")
 t.locator('#update').tap()
 t.locator('footer').filter(has_text='0.2.1').wait_for()
 t.close()
 t=ctx.new_page()
 t.on('pageerror',lambda e: print('Page error',e))
 t.on('requestfailed',lambda r:print('Request failed',r.url,r.failure))
 t.goto(url)
 t.wait_for_function("caches.keys().then(keys=>keys.some(k=>k.endsWith('0.2.1'))&&!keys.some(k=>k.endsWith('0.2.0')))")
 t.wait_for_function("navigator.serviceWorker.controller?.state==='activated'")
 t.locator('footer').filter(has_text='0.2.1').wait_for()
 assert t.evaluate("""async()=>{
  const keys=await caches.keys()
  const cache=await caches.open(keys.find(k=>k.endsWith('0.2.1')))
  const script=await cache.match('./src/game.js')
  return script && (await script.text()).includes('0.2.1') && (await cache.keys()).length===18
 }""")
 ctx.set_offline(True)
 t.reload()
 t.locator('footer').filter(has_text='0.2.1').wait_for()
 t.get_by_text('Настройки',exact=True).tap()
 assert t.locator('input').first.input_value()=='0.35'
 t.get_by_text('Управление',exact=True).tap();t.get_by_text('ПК',exact=True).tap()
 assert t.locator('[data-bind=act]').inner_text()=='J' and t.locator('[data-bind=attack]').inner_text()!='J'
 t.get_by_text('Телефон',exact=True).tap();assert float(t.locator('#pref-stickSize').input_value())==1.2
 print('0.2.0 -> 0.2.1 upgrade, cache cleanup and offline settings OK')
