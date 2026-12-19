from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.getenv('TEST_CHANNEL') or None)
 context=b.new_context(viewport={'width':932,'height':430},has_touch=True,is_mobile=True)
 t=context.new_page()
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.set_default_timeout(10000)
 t.add_init_script("""{
  const Original=window.AudioContext
  window.AudioContext=class extends Original{
   constructor(){super(); window.soundTest=this; window.gains=[]; window.filters=[];window.shots=0}
   createGain(){const g=super.createGain();gains.push(g);return g}
   createBiquadFilter(){const f=super.createBiquadFilter();filters.push(f);return f}
   createOscillator(){window.shots++;return super.createOscillator()}
  }
 }""")
 t.goto('http://127.0.0.1:8800/dead-district/')
 t.locator('footer').filter(has_text='0.2.0').wait_for()
 t.get_by_text('Настройки',exact=True).tap()
 t.locator('input').first.fill('0.45')
 t.get_by_text('Камера',exact=True).tap();t.locator('#pref-zoom').fill('1.15')
 t.locator('.primary').tap()
 t.locator('.primary').tap()
 t.wait_for_function("soundTest.state==='running' && filters[0].frequency.value>5000 && Math.abs(gains[0].gain.value-.45)<.01")
 t.locator('#act').tap()
 t.wait_for_function("document.querySelector('#act').textContent==='Закрыть'")
 baseline=t.evaluate('shots')
 t.keyboard.down('w');t.keyboard.down('d')
 t.wait_for_timeout(900)
 t.keyboard.up('w');t.keyboard.up('d')
 t.wait_for_function("filters[0].frequency.value<1500")
 assert t.evaluate('shots')>baseline
 t.evaluate("window.dispatchEvent(new Event('blur'))")
 t.wait_for_function("soundTest.state==='suspended'")
 t.locator('.primary').tap()
 t.wait_for_function("soundTest.state==='running'")
 print('Audio unlock, master, indoor rain filter, movement, pause and recovery OK')
 for n in range(4):
  t.locator('#right').tap()
  t.wait_for_timeout(160)
  assert t.locator('canvas').evaluate('(c)=>c.width>600 && c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data[3]===255')
 t.locator('#map').tap(); t.locator('.primary').tap()
 session=context.new_cdp_session(t)
 def point(id,selector,dx=0):
  r=t.locator(selector).bounding_box()
  return dict(x=r['x']+r['width']/2+dx,y=r['y']+r['height']/2,id=id)
 def touch(kind,points):
  session.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=points))
  t.wait_for_timeout(120)
 joy=point(1,'#stick',37)
 touch('Start',[joy]);touch('Start',[joy,point(7,'#attack')]);touch('Move',[joy,point(7,'#attack',-35)]);touch('End',[])
 t.wait_for_function("document.querySelector('#energy').value<100")

 for i,control in enumerate(['#run','#quiet'],2):
  touch('Start',[joy])
  touch('Start',[joy,point(i,control)])
  assert t.locator(control).get_attribute('class')=='on'
  assert 'translate' in t.locator('i').get_attribute('style')
  touch('End',[])
  assert t.locator(control).get_attribute('class')==''
 print('FPS in headless browser',t.evaluate("""async()=>{let start=performance.now();for(let i=0;i<90;i++)await new Promise(requestAnimationFrame);return 90000/(performance.now()-start)}"""))
 t.evaluate('navigator.serviceWorker.ready.then(()=>true)')
 t.wait_for_function('!!navigator.serviceWorker.controller')
 assert t.evaluate("caches.keys().then(keys=>keys.some(k=>k.endsWith('0.2.0')))")
 context.set_offline(True)
 t.reload();t.get_by_text('Настройки',exact=True).tap()
 assert t.locator('input').first.input_value()=='0.45'
 t.locator('.primary').tap();t.locator('.primary').tap()
 t.locator('#act').wait_for()
 context.set_offline(False)
 t.goto((Path.cwd().parent/'Dead-District-0.2.0.html').as_uri())
 t.locator('.primary').tap()
 assert not errors,errors
 print('Touch, four views, prefs, offline reload, portable file OK')
