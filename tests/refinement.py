"""Browser replay with observation hooks confined to Playwright's local page."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.getenv('TEST_CHANNEL') or None)
 ctx=b.new_context(viewport={'width':932,'height':430},has_touch=True,service_workers='block')
 t=ctx.new_page()
 t.set_default_timeout(6000)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 script=Path('src/game.js').read_text()+'\nwindow.readPlayer=()=>p;'
 t.route('**/src/game.js',lambda route:route.fulfill(body=script,content_type='text/javascript'))
 t.goto('http://127.0.0.1:8800/dead-district/')
 def click(name):t.get_by_text(name,exact=True).click()
 click('Настройки');click('Интерфейс')
 for key in ('bars','numbers','impacts','trails','particles'):
  t.locator('#combat-'+key).click()
 t.reload()
 click('Настройки');click('Интерфейс')
 for key in ('bars','numbers','impacts','trails'):
  assert ('вкл' in t.locator('#combat-'+key).inner_text().lower())==(key=='numbers')
 assert 'много' in t.locator('#combat-particles').inner_text().lower()
 for key in ('bars','impacts','trails'):t.locator('#combat-'+key).click()
 click('Готово');t.locator('.primary').click()
 t.mouse.move(260,207);t.mouse.down(button='right')
 t.keyboard.down('d')
 t.wait_for_function('readPlayer().face[0]<0&&readPlayer().moveDirection[0]>0')
 t.mouse.click(260,207)
 t.mouse.move(680,207)
 t.keyboard.press('r')
 t.wait_for_function('readPlayer().swing?.started')
 assert t.evaluate('readPlayer().face[0]<0&&readPlayer().face[1]>0')
 t.keyboard.up('d');t.mouse.up(button='right')
 t.wait_for_function('!readPlayer().swing')
 t.locator('#right').click()
 assert t.evaluate('!readPlayer().swing')
 t.mouse.click(680,207)
 t.wait_for_function('readPlayer().swing?.started')
 assert t.evaluate('readPlayer().face[0]<0&&readPlayer().face[1]>0')
 t.wait_for_function('!readPlayer().swing')
 t.keyboard.press('Escape');click('Настройки');click('Интерфейс');click('Телефон');click('Готово');click('Продолжить')
 cd=ctx.new_cdp_session(t)
 def point(i,selector,dx=0):
  r=t.locator(selector).bounding_box()
  return dict(id=i,x=r['x']+r['width']/2+dx,y=r['y']+r['height']/2)
 def touch(kind,pts):cd.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=pts))
 joy=point(1,'#stick',34)
 touch('Start',[joy]);touch('Start',[joy,point(2,'#attack')])
 touch('Move',[joy,point(2,'#attack',-38)]);touch('End',[])
 t.wait_for_function('readPlayer().swing?.started')
 assert t.evaluate('readPlayer().face[0]>0&&readPlayer().face[1]<0')
 assert not errors,errors
 print('Combat replay, mouse reversal, simultaneous retreat, camera, mobile drag, settings OK')
