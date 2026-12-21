"""Compare complete input-to-next-frame intervals in a common browser process."""
import os,statistics
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.getenv('TEST_CHANNEL') or None)
 for directory in ['baseline','dead-district']:
  ctx=b.new_context(viewport={'width':932,'height':430},service_workers='block')
  t=ctx.new_page()
  t.goto('http://127.0.0.1:8800/'+directory+'/')
  t.locator('.primary').click()
  result=t.evaluate("""async()=>{
    const art=await import('./src/art.js')
    const wait=()=>new Promise(requestAnimationFrame)
    const turns=[],memory=[]
    for(let i=0;i<20;i++){
     await wait()
     const start=performance.now()
     document.getElementById('right').click()
     await wait()
     const cpu=performance.now()-start
     await wait()
     turns.push([cpu,performance.now()-start])
     if(i%4===3)memory.push([performance.memory?.usedJSHeapSize,art.cacheStats?.()])
    }
    return {turns,memory}
  }""")
  times=[round(x[1],1) for x in result['turns']]
  print('BENCH',directory,'turns ms',times,'first',times[0],'repeat median',statistics.median(times[4:]),'repeat max',max(times[4:]),flush=True)
  print('MEMORY',directory,result['memory'],flush=True)
  ctx.close()
 # Exercise the actual renderer on every level, including moving turns.
 ctx=b.new_context(viewport={'width':932,'height':430},service_workers='block')
 t=ctx.new_page()
 t.goto('http://127.0.0.1:8800/dead-district/')
 t.locator('.primary').wait_for()
 levels=t.evaluate("""async()=>{
  const {draw,cacheStats}=await import('./src/art.js')
  const {fresh,move,free}=await import('./src/world.js')
  const {defaults}=await import('./src/audio.js')
  const p={...fresh(),x:7.5,y:9.5}
  while(!cacheStats().warm)await new Promise(requestAnimationFrame)
  const sizes=[]
  for(let pass=0;pass<3;pass++){
   for(const z of [-1,0,1])for(let q=0;q<4;q++){
    p.z=z
    move(p,1,0,.016,3,q)
    if(!free(p,p.x,p.y))throw Error('invalid collision after turn')
    draw(p,1,true,false,{...defaults,angle:q},.016)
   }
   sizes.push(cacheStats())
  }
  return sizes
 }""")
 assert levels[-1]==levels[-2] and levels[-1]['views']==12
 print('MEMORY 3 passes through all floors',levels)
 ctx.close()
 print('BENCH Chrome',b.version)
 for count in (10,25,50):
  ctx=b.new_context(viewport={'width':932,'height':430},service_workers='block')
  t=ctx.new_page()
  # Test-only bridge. The published application exposes no simulation handles.
  js=Path('src/game.js').read_text()+'\nwindow.actor=()=>p;settings.numbers=true;settings.particles=2'
  t.route('**/src/game.js',lambda route:route.fulfill(body=js,content_type='text/javascript'))
  t.goto('http://127.0.0.1:8800/dead-district/')
  t.get_by_text('Условия игры',exact=True).click()
  t.locator('#cfg-count').fill(str(count))
  t.get_by_text('Готово',exact=True).click()
  t.locator('.primary').click()
  t.keyboard.press('F3')
  t.locator('#debug').wait_for()
  assert '· '+str(count) in t.locator('#debug').inner_text()
  stats=t.evaluate("""async()=>{
    const wait=()=>new Promise(requestAnimationFrame)
    const {emitNoise}=await import('./src/audio.js')
    const {attack}=await import('./src/combat.js')
    const p=actor()
    p.x=p.y=16
    for(let i=0;i<3;i++)Object.assign(p.foes[i],{x:17,y:15.4+i*.6,state:'idle',timer:1})
    emitNoise({x:15.5,y:16.5,z:0},'fight',1,80,1)
    for(let i=0;i<30;i++)await wait()
    let last=performance.now(),start=last,frames=[]
    for(let i=0;i<240;i++){
     if(i%60===0){
      document.querySelector('#right').click()
      attack(p,false,[1,0])
     }
     p.hp=100
     await wait()
     const now=performance.now()
     frames.push(now-last);last=now
    }
    frames.sort((a,b)=>a-b)
    return [240000/(last-start),frames[227],frames.at(-1),p.foes.filter(a=>a.impact).length,document.querySelector('#debug').innerText]
  }""")
  print('STRESS FPS p95 max hits',count,stats,flush=True)
  assert stats[3]>0
  ctx.close()
