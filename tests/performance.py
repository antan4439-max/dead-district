"""Compare complete input-to-next-frame intervals in a common browser process."""
import os,statistics
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(channel=os.getenv('TEST_CHANNEL') or None)
 for directory in ['upgrade','dead-district']:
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
