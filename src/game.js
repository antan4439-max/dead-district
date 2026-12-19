import {fresh,sites,move,near,use,size,rotate,inside} from './world.js'
import {resize,draw} from './art.js'
import {controls} from './input.js'
import {audio,preferences,save,defaults} from './audio.js'
const $=id=>document.getElementById(id)
const hud=$('hud'),panel=$('panel'),stick=$('stick'),act=$('act')
let p=fresh(),state='menu',timeout,storageOK=true
const settings=preferences(),sound=audio(settings)
const input=controls($,settings,interact,setZoom),keys=input.keys
const release=()=>input.reset()
function persist(){storageOK=save(settings)}
function setZoom(value){
 settings.zoom=Math.round(Math.max(.75,Math.min(1.55,value))*100)/100
 persist()
}
function turn(delta){
 settings.angle=(settings.angle+delta+4)%4
 persist();message(settings.angle*90+'°',750)
}
function options(back){
 const rows=[
 ['master','Общий звук'],['music','Музыка'],['ambient','Окружение'],['effects','Эффекты'],['ui','Интерфейс'],
 ['sensitivity','Джойстик',.5,2],['zoom','Масштаб',.75,1.55],['angle','Ракурс',0,3,1],['fx','Графика',0,2,1],['rain','Дождь',0,1,1]
 ]
 screen('options','<small>Сосны / Настройки</small><div class="options"></div>',[['Готово',back],['Сбросить',()=>{Object.assign(settings,defaults);sound.volumes();persist();options(back)}]])
 const wrap=panel.querySelector('.options')
 for(const [key,title,lo=0,hi=1,step=.05] of rows){
  const label=document.createElement('label'),bar=document.createElement('input'),out=document.createElement('output')
  label.textContent=title
  Object.assign(bar,{type:'range',min:lo,max:hi,step,value:Number(settings[key])})
  function refresh(){
   const value=settings[key]
   out.textContent=key==='fx'?['Мин','Сред','Макс'][value]:key==='angle'?90*value+'°':key==='rain'?value?'Вкл':'Выкл':Math.round(value*100)+'%'
  }
  bar.oninput=()=>{settings[key]=key==='rain'?!!Number(bar.value):Number(bar.value);refresh();sound.volumes();persist()}
  bar.onchange=()=>sound.click()
  refresh();label.append(out,bar);wrap.append(label)
 }
 if(!storageOK)wrap.append('Сохранение недоступно')
}
function screen(name,html='',buttons=[]){
 release();state=name;hud.hidden=name!=='play';panel.hidden=!hud.hidden
 panel.innerHTML=html
 const row=document.createElement('div')
 buttons.forEach(([label,action],i)=>{
 const btn=document.createElement('button')
 btn.textContent=label;btn.className=i?'':'primary'
 btn.onclick=()=>{sound.click();action()}
 row.append(btn)
 })
 panel.append(row)
}
const play=()=>screen('play')
function start(){
 screen('menu','<small>Сосны &nbsp; / &nbsp; День 14</small><h1>DEAD<br><b>DISTRICT</b></h1><p>Город мёртв. Но ты ещё нет.</p><footer>ALPHA &nbsp; 0.1.1</footer>',[
 ['Начать поиск →',()=>{play();message('Ищи жёлтые метки в зданиях. Карта — M',4200)}],
 ['Управление',help],['Настройки',()=>options(start)]])
}
function help(){
 const back=state==='menu'?start:pause
 screen('help','<small>Полевой справочник</small><h2>Первый сигнал</h2><p>Найди четыре детали. Входы находятся со стороны ' + ['↙','↖','↗','↘'][settings.angle]+'. Подойди к двери или отмеченному ящику и нажми кнопку действия.<br><br>Джойстик или WASD / стрелки — движение.<br>Удерживай «Бег» или Shift. Удерживай C для тихого шага.<br>Q / R — поворот, + / − — масштаб, 0 — сброс.<br>E — действие, M — карта, Esc — пауза.</p>',[['Назад',back]])
}
function pause(){
 screen('pause','<small>Сосны / 0.1.1</small><h2>Пауза</h2><p>Прогресс действует до закрытия страницы.</p>',[
 ['Продолжить',play],['Управление',help],['Настройки',()=>options(pause)],
 ['Заново',()=>screen('reset','<h2>Начать сначала?</h2><p>Найденные детали будут потеряны.</p>',[['Отмена',pause],['Начать заново',()=>{p=fresh();message('');start()}]])]])
}
function mapView(){
 const pos=o=>{const [x,y]=rotate(o.x-16,o.y-16,settings.angle);return 'left:'+(50+100*x/size)+'%;top:'+(50+100*y/size)+'%'}
 screen('map','<div class="row"><div class="grid">'+sites.map(s=>'<span style="'+pos({x:s.x+4,y:s.y+3})+'">'+(p.found[s.id]?'✓ ':'')+s.name+'</span>').join('')+'<em style="'+pos(p)+'"></em></div><div><small>Карта / Сосны</small><h2>Первый сигнал</h2><p>Белая точка — ты.<br>Верх карты на экране — ↗.<br>Вход в каждое здание со стороны ' + ['↙','↖','↗','↘'][settings.angle]+'.</p>'+sites.map(s=>(p.found[s.id]?'✓ ':'· ')+s.part).join('<br>')+'</div></div>',[['Закрыть',play]])
}
function message(text,ms=2000){
 clearTimeout(timeout);$('msg').textContent=text
 timeout=setTimeout(()=>$('msg').textContent='',ms)
}
function interact(){
 const o=near(p)
 if(!o)return
 if(!use(p,o))return message('Отойди от порога')
 sound.action(o,p)
 if(o.type==='stairs')message(['Подвал','Первый этаж','Второй этаж'][p.z+1])
 if(o.type==='box'){
 if(p.found.every(Boolean))screen('win','<small>Сигнал принят / 4 из 4</small><h2>«Сосны, мы вас слышим»</h2><p>Среди помех раздаётся голос диспетчера. В городе есть другие выжившие. Поиск завершён.</p>',[['Исследовать дальше',play]])
 else message('Найдено · '+sites[o.site].part)
 }
}
$('map').onclick=mapView;$('pause').onclick=pause
$('left').onclick=()=>turn(-1);$('right').onclick=()=>turn(1)
$('minus').onclick=()=>setZoom(settings.zoom-.1);$('plus').onclick=()=>setZoom(settings.zoom+.1)
$('reset').onclick=()=>setZoom(1)
act.onclick=e=>{if(e.detail===0)interact()}
window.addEventListener('pointerdown',sound.unlock,true)
window.addEventListener('keydown',sound.unlock,true)
window.onkeydown=e=>{
 if(e.repeat)return
 if(e.code==='Escape')return state==='play'?pause():['pause','map'].includes(state)?play():undefined
 if(e.code==='KeyM')return state==='play'?mapView():state==='map'?play():undefined
 if(state!=='play')return
 keys.add(e.code)
 if(e.code==='KeyE')interact()
 if(e.code==='KeyQ'||e.code==='KeyR')turn(e.code==='KeyQ'?-1:1)
 if(e.code==='Equal'||e.code==='Minus')setZoom(settings.zoom+(e.code==='Minus'?-.1:.1))
 if(e.code==='Digit0')setZoom(1)
}
window.onkeyup=e=>keys.delete(e.code)
window.onblur=()=>{release();if(state==='play')pause();sound.sleep()}
document.onvisibilitychange=()=>{if(document.hidden)window.onblur()}
window.addEventListener('pagehide',window.onblur)
window.onresize=()=>{resize(settings.zoom);if(innerHeight>innerWidth)window.onblur()}
let last=0,lastAudio=0
function frame(ms){
 const dt=Math.min(.05,(ms-last)/1000);last=ms
 let moving=false,quiet=false
 if(state==='play'){
  const motion=input.sample()
  quiet=motion.quiet
  const phase=Math.floor(p.step/Math.PI)
  moving=move(p,motion.h,motion.v,dt,motion.run?5.3:quiet?1.4:3,settings.angle)
  if(moving&&Math.floor(p.step/Math.PI)!==phase)sound.step(p,quiet?0:motion.run?2:1)
  const o=near(p);act.hidden=!o
  if(o)act.textContent=o.type==='stairs'?o.to>p.z?'Вверх':'Вниз':o.type==='box'?'Взять':p.opened[o.site]?'Закрыть':'Открыть'
  $('goal').textContent=(p.z?p.z<0?'Подвал':'Этаж 2':'Сигнал')+'  '+p.found.filter(Boolean).length+' / 4'
 }
 if(ms-lastAudio>100){
  sound.update(sites.some(s=>inside(s,p.x,p.y)),state==='menu'||state==='options')
  lastAudio=ms
 }
 draw(p,ms/1000,moving,quiet,settings,dt)
 requestAnimationFrame(frame)
}
resize(settings.zoom);start();requestAnimationFrame(frame)
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  function notify(){
   if(!reg.waiting||!navigator.serviceWorker.controller)return
   const update=$('update')
   update.hidden=false
   update.onclick=()=>{
    if(!window.confirm('Перезапустить игру? Текущий поиск начнётся заново.'))return
    navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true})
    reg.waiting?.postMessage('activate')
   }
  }
  notify()
  reg.onupdatefound=()=>{const worker=reg.installing;worker.onstatechange=()=>{if(worker.state==='installed')setTimeout(notify,100)}}
  window.addEventListener('pageshow',()=>reg.update().catch(()=>{}))
 }).catch(console.warn)
}
