import {fresh,sites,move,near,use,size} from './world.js'
import {resize,draw} from './art.js'
const $=id=>document.getElementById(id)
const hud=$('hud'),panel=$('panel'),stick=$('stick'),act=$('act')
let p=fresh(),state='menu',rain=true,sound=true,quiet=false,joy=null,run=null,h=0,v=0,ctx,timeout
const keys=new Set()
function tone(freq,duration=.12){
 if(!sound||!window.AudioContext)return
 ctx??=new AudioContext()
 if(ctx.state==='suspended')ctx.resume()
 const osc=ctx.createOscillator(),gain=ctx.createGain()
 osc.type='triangle';osc.frequency.value=freq
 gain.gain.value=.12;gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration)
 osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration)
}
function release(){
 keys.clear();joy=run=null;h=v=0
 stick.firstChild.style.transform='';$('run').className=''
}
function screen(name,html='',buttons=[]){
 release();state=name;hud.hidden=name!=='play';panel.hidden=!hud.hidden
 panel.innerHTML=html
 const row=document.createElement('div')
 buttons.forEach(([label,action],i)=>{
 const btn=document.createElement('button')
 btn.textContent=label;btn.className=i?'':'primary'
 btn.onclick=()=>{tone(260);action()}
 row.append(btn)
 })
 panel.append(row)
}
const play=()=>screen('play')
function start(){
 screen('menu','<small>Сосны &nbsp; / &nbsp; День 14</small><h1>DEAD<br><b>DISTRICT</b></h1><p>Город мёртв. Но ты ещё нет.</p><footer>ALPHA &nbsp; 0.1.0</footer>',[
 ['Начать поиск →',()=>{play();message('Ищи жёлтые метки в зданиях. Карта — M',4200)}],
 ['Управление',help]])
}
function help(){
 const back=state==='menu'?start:pause
 screen('help','<small>Полевой справочник</small><h2>Первый сигнал</h2><p>Найди четыре детали. Входы расположены на нижней левой стороне зданий. Подойди к двери или отмеченному ящику и нажми кнопку действия.<br><br>Джойстик или WASD / стрелки — движение.<br>Удерживай «Бег» или Shift. C — тихий шаг.<br>E — действие, M — карта, Esc — пауза.</p>',[['Назад',back]])
}
function pause(){
 screen('pause','<small>Сосны / 0.1.0</small><h2>Пауза</h2><p>Прогресс действует до закрытия страницы.</p>',[
 ['Продолжить',play],['Управление',help],['Дождь '+(rain?'✓':'–'),()=>{rain=!rain;pause()}],['Звук '+(sound?'✓':'–'),()=>{sound=!sound;pause()}],
 ['Заново',()=>screen('reset','<h2>Начать сначала?</h2><p>Найденные детали будут потеряны.</p>',[['Отмена',pause],['Начать заново',()=>{p=fresh();quiet=false;message('');start()}]])]])
}
function mapView(){
 const pos=o=>'left:'+100*o.x/size+'%;top:'+100*o.y/size+'%'
 screen('map','<div class="row"><div class="grid">'+sites.map(s=>'<span style="'+pos({x:s.x+4,y:s.y+3})+'">'+(p.found[s.id]?'✓ ':'')+s.name+'</span>').join('')+'<em style="'+pos(p)+'"></em></div><div><small>Карта / Сосны</small><h2>Первый сигнал</h2><p>Белая точка — ты.<br>Верх карты на экране — ↗.<br>Вход в каждое здание со стороны ↙.</p>'+sites.map(s=>(p.found[s.id]?'✓ ':'· ')+s.part).join('<br>')+'</div></div>',[['Закрыть',play]])
}
function message(text,ms=2000){
 clearTimeout(timeout);$('msg').textContent=text
 timeout=setTimeout(()=>$('msg').textContent='',ms)
}
function interact(){
 const o=near(p)
 if(!o)return
 if(!use(p,o))return message('Отойди от порога')
 tone(o.type==='box'?680:115,.32)
 if(o.type==='box'){
 if(p.found.every(Boolean))screen('win','<small>Сигнал принят / 4 из 4</small><h2>«Сосны, мы вас слышим»</h2><p>Среди помех раздаётся голос диспетчера. В городе есть другие выжившие. Поиск завершён.</p>',[['Исследовать дальше',play]])
 else message('Найдено · '+sites[o.site].part)
 }
}
function toggle(){quiet=!quiet}
$('map').onclick=mapView;$('pause').onclick=pause;act.onclick=interact;$('quiet').onclick=toggle
function drag(e){
 if(e.pointerId!==joy)return
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 const n=Math.max(Math.hypot(x,y),r.width*.31)
 h=x/n;v=y/n
 stick.firstChild.style.transform='translate('+h*34+'px,'+v*34+'px)'
}
stick.onpointerdown=e=>{if(joy===null){joy=e.pointerId;stick.setPointerCapture(joy);drag(e)}}
stick.onpointermove=drag
$('run').onpointerdown=e=>{run=e.pointerId;$('run').setPointerCapture(run)}
function up(e){
 if(e.pointerId===joy){joy=null;h=v=0;stick.firstChild.style.transform=''}
 if(e.pointerId===run)run=null
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,up)
window.onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='Escape')return state==='play'?pause():['pause','map'].includes(state)?play():undefined
 if(e.code==='KeyM')return state==='play'?mapView():state==='map'?play():undefined
 if(state!=='play')return
 keys.add(e.code)
 if(e.code==='KeyE')interact()
 if(e.code==='KeyC')toggle()
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{if(state==='play')pause()}
document.onvisibilitychange=()=>{if(document.hidden)window.onblur()}
window.onresize=()=>{resize();if(innerHeight>innerWidth)window.onblur()}
const key=(a,b)=>Number(keys.has(a)||keys.has(b))
let last=0
function frame(ms){
 const dt=Math.min(.05,(ms-last)/1000);last=ms
 let moving=false
 if(state==='play'){
 const running=run!==null||key('ShiftLeft','ShiftRight')
 $('run').className=running?'on':'';$('quiet').className=quiet&&!running?'on':''
 moving=move(p,h+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),v+key('KeyS','ArrowDown')-key('KeyW','ArrowUp'),dt,running?5.3:quiet?1.4:3)
 const o=near(p);act.hidden=!o
 if(o)act.textContent=o.type==='box'?'Взять':p.opened[o.site]?'Закрыть':'Открыть'
 $('goal').textContent='Сигнал  '+p.found.filter(Boolean).length+' / 4'
 }
 draw(p,ms/1000,moving,quiet&&!$('run').className,rain)
 requestAnimationFrame(frame)
}
resize();start();requestAnimationFrame(frame)
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(console.warn)
