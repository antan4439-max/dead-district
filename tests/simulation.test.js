import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import vm from 'node:vm'
test('Кеш содержит все ресурсы и пути относительны',()=>{
 const js=readFileSync('sw.js','utf8')
 const assets=JSON.parse(js.match(/assets=(\[.*\])/)[1].replaceAll("'",'"'))
 for(const url of assets)assert.ok(url.startsWith('./')&&existsSync(url))
 for(const url of ['index.html','src/game.js','src/art.js','src/world.js','style.css'])assert.ok(assets.includes('./'+url))
})
test('Сборка HTML, ввод, отрисовка и поиск с имитацией DOM и Canvas',()=>{
 const html=readFileSync('../Dead-District-0.1.0.html','utf8')
 const js=html.split('<script type="module">')[1].split('</script>')[0]
 let frames=0
 const noop=()=>{}
 const ctx=new Proxy({measureText:()=>({width:30}),createRadialGradient:()=>({addColorStop:noop}),drawImage:()=>frames++},{get:(obj,key)=>obj[key]??noop})
 const el=()=>({style:{},firstChild:{style:{}},getContext:()=>ctx,append:noop,setPointerCapture:noop,getBoundingClientRect:()=>({left:0,top:0,width:124,height:124})})
 const ui={},events={}
 const env={document:{querySelector:el,getElementById:id=>ui[id]??=el(),createElement:el},window:{addEventListener:(k,f)=>events[k]=f},navigator:{},innerWidth:932,innerHeight:430,requestAnimationFrame:noop,clearTimeout:noop,setTimeout:noop}
 const run=code=>vm.runInContext(code,env)
 vm.createContext(env)
 run(js)
 run('play();frame(16)')
 assert.equal(ui.act.textContent,'Открыть')
 ui.act.onclick()
 ui.stick.onpointerdown({pointerId:1,clientX:92,clientY:32})
 ui.run.onpointerdown({pointerId:2})
 run('for(let i=2;i<34;i++)frame(16*i)')
 assert.equal(ui.run.className,'on')
 assert.ok(run('p.y<11 && p.x===8.5'))
 events.pointerup({pointerId:2});events.pointercancel({pointerId:1})
 run('frame(550);mapView();play();pause();play()')
 assert.equal(run('h===0&&v===0&&run===null'),true)
 for(let i=0;i<4;i++)run('p.x=sites['+i+'].box.x+1;p.y=sites['+i+'].box.y;frame(600);interact()')
 assert.equal(run('state'),'win')
 assert.ok(frames>30)
})
