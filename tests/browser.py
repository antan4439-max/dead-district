from playwright.sync_api import sync_playwright
from pathlib import Path
with sync_playwright() as pw:
 b=pw.chromium.launch()
 context=b.new_context(viewport={'width':932,'height':430},has_touch=True,is_mobile=True)
 t=context.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(3500)
 t.goto('http://127.0.0.1:8800/dead-district/')
 t.wait_for_timeout(350)
 t.screenshot(path='/tmp/start.png')
 t.locator('.primary').tap()
 t.screenshot(path='/tmp/level.png')
 t.locator('#act').tap()
 t.keyboard.down('w');t.keyboard.down('d')
 t.wait_for_timeout(900)
 t.keyboard.up('w');t.keyboard.up('d')
 t.screenshot(path='/tmp/inside.png')
 t.locator('#map').tap(); t.screenshot(path='/tmp/map.png');t.locator('.primary').tap()
 session=context.new_cdp_session(t)
 points=[dict(x=117,y=350,id=1),dict(x=876,y=375,id=2)]
 for i in [1,2]:session.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=points[:i]))
 t.wait_for_timeout(200)
 assert t.locator('#run').get_attribute('class')=='on' and 'translate' in t.locator('i').get_attribute('style')
 session.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
 t.wait_for_timeout(150)
 assert t.locator('#run').get_attribute('class')==''
 t.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 context.set_offline(True)
 t.reload();t.locator('.primary').tap()
 assert t.locator('#act').is_visible()
 context.set_offline(False)
 t.goto((Path.cwd().parent/'Dead-District-0.1.0.html').as_uri())
 t.locator('.primary').tap()
 assert not errors,errors
 print('Touch, offline reload, portable file OK')
