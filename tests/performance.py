"""Compare complete input-to-next-frame intervals in a common browser process."""
import os,statistics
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
