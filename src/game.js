import {fresh,sites,move,near,use,finishClose,size,rotate,inside} from './world.js'
import {resize,draw} from './art.js'
import {commands,keyName,rebind,mode,resolve,standard,caption} from './actions.js'
import {controls} from './input.js'
import {audio,preferences,save,defaults} from './audio.js'
const $=id=>document.getElementById(id)
const hud=$('hud'),panel=$('panel'),stick=$('stick'),act=$('act')
let p=fresh(),state='menu',timeout,storageOK=true
const settings=preferences(),sound=audio(settings)
const input=controls($,settings,command,setZoom),keys=input.keys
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
let lastDevice='',mobile=false,capture=null
const bindings=settings.bindings
const keyText=id=>keyName(bindings[id])
const media=query=>window.matchMedia?.(query)?.matches
function adapt(device=''){
 if(device)lastDevice=device
 const selected=mode(settings.interface,lastDevice,navigator.maxTouchPoints>0,media('(pointer:fine)'),media('(pointer:coarse)'))
 mobile=selected==='mobile'
 hud.dataset.mode=selected
 hud.style.setProperty('--stick',settings.stickSize)
 hud.style.setProperty('--buttons',settings.buttonSize)
 hud.style.setProperty('--alpha',settings.opacity)
}
adapt()
function deviceChange(next){
 if(next===lastDevice)return
 if(next==='desktop'&&input.busy())return
 if(settings.interface==='auto'&&state==='play'&&mobile!==(next==='mobile'))message('')
 adapt(next)
}
window.addEventListener('pointerdown',e=>deviceChange(e.pointerType==='touch'||e.pointerType==='pen'?'mobile':'desktop'),true)
function mobileGuide(){
 return 'Джойстик — ходьба. '+(settings.runToggle?'Нажми':'Удерживай')+' «Бег». '+(settings.quietToggle?'Нажми':'Удерживай')+' «Тише». Для действия нажми кнопку рядом с объектом. Поворот — ↶ и ↷. Масштаб — два пальца или − / 1× / +. Карта и пауза — вверху.'
}
const categories=['Звук','Графика','Камера','Управление','Интерфейс']
function options(back,tab='Звук',page='ПК'){
 const rows={
  'Звук':[['master','Общий звук'],['music','Музыка'],['ambient','Окружение'],['effects','Эффекты'],['ui','Интерфейс']],
  'Графика':[['fx','Эффекты',0,2,1],['rain','Дождь',0,1,1]],
  'Камера':[['zoom','Масштаб',.75,1.55],['angle','Ракурс',0,3,1]],
  'Управление':page==='ПК'?[]:[['sensitivity','Чувствительность',.5,2],['stickSize','Джойстик',.75,1.3],['buttonSize','Кнопки',.8,1.25],['opacity','Видимость',.35,1]],
  'Интерфейс':[]
 }
 screen('options','<div class="settings"><div id="tabs"></div><div id="prefs"></div></div>',[['Готово',back],['Сбросить всё',()=>{
  if(!window.confirm('Восстановить все стандартные настройки?'))return
  Object.assign(settings,defaults);Object.assign(bindings,standard());adapt();sound.volumes();persist();options(back,tab,page)
 }]])
 const wrap=$('prefs')
 function button(root,title,fn,selected=false){
  const btn=document.createElement('button')
  btn.textContent=title;btn.onclick=()=>{sound.click();fn()}
  if(selected)btn.className='on'
  root.append(btn);return btn
 }
 function note(content){
  const line=document.createElement('p');line.textContent=content;wrap.append(line);return line
 }
 const refresh=()=>options(back,tab,page)
 for(const name of categories)button($('tabs'),name,()=>options(back,name,mobile?'Телефон':'ПК'),name===tab)
 if(tab==='Интерфейс'){
  note('Режим интерфейса')
  for(const [id,title] of [['auto','Авто'],['desktop','Компьютер'],['mobile','Телефон']]){
   button(wrap,title,()=>{settings.interface=id;adapt();persist();refresh()},settings.interface===id)
  }
  note('В автоматическом режиме касание включает джойстик, мышь и клавиатура включают интерфейс ПК. Клавиши доступны в обоих режимах.')
 }
 if(tab==='Камера')note('Поворот — '+keyText('ccw')+' / '+keyText('cw')+'. Масштаб — колесо мыши или жест двумя пальцами. Сброс — '+keyText('reset')+'.')
 if(tab==='Управление'){
  for(const name of ['ПК','Телефон'])button(wrap,name,()=>options(back,tab,name),page===name)
  button(wrap,'Сбросить управление',()=>{
   Object.assign(bindings,standard())
   for(const key of ['sensitivity','stickSize','buttonSize','opacity','quietToggle','runToggle'])settings[key]=defaults[key]
   adapt();persist();refresh()
  })
  if(page==='ПК'){
   const noteEl=note('Нажми клавишу в таблице для замены. Esc — отмена. Альтернативы фиксированы. Масштаб также меняется колесом.')
   noteEl.id='feedback'
   const table=document.createElement('div');table.className='binds';wrap.append(table)
   for(const [id,[title,,...extras]] of Object.entries(commands)){
    const row=document.createElement('div')
    row.textContent=title
    const btn=button(row,keyText(id),()=>{
     if(capture?.id===id){refresh();return}
     if(capture)capture.btn.textContent=keyText(capture.id)
     btn.textContent='…';noteEl.textContent='Нажми новую клавишу · Esc или повторный щелчок для отмены'
     capture={id,btn,noteEl,refresh}
    })
    btn.dataset.bind=id
    if(extras.length)row.append(' / '+extras.map(keyName).join(' / '))
    table.append(row)
   }
  }else{
   note(mobileGuide())
   for(const [key,title] of [['runToggle','Бег'],['quietToggle','Тише']]){
    button(wrap,title+' · '+(settings[key]?'переключение':'удержание'),()=>{settings[key]=!settings[key];persist();refresh()})
   }
  }
 }
 const sliders=document.createElement('div');sliders.className='options';wrap.append(sliders)
 for(const [key,title,lo=0,hi=1,step=.05] of rows[tab]){
  const label=document.createElement('label'),bar=document.createElement('input'),out=document.createElement('output')
  label.textContent=title
  Object.assign(bar,{type:'range',min:lo,max:hi,step,value:Number(settings[key]),id:'pref-'+key})
  function updateLabel(){
   const value=settings[key]
   out.textContent=key==='fx'?['Мин','Сред','Макс'][value]:key==='angle'?90*value+'°':key==='rain'?value?'Вкл':'Выкл':Math.round(value*100)+'%'
  }
  bar.oninput=()=>{settings[key]=key==='rain'?!!Number(bar.value):Number(bar.value);updateLabel();adapt();sound.volumes();persist()}
  bar.onchange=()=>sound.click()
  updateLabel();label.append(out,bar);sliders.append(label)
 }
 if(!storageOK)note('Сохранение недоступно')
}
function screen(name,html='',buttons=[]){
 capture=null;release();state=name;panel.className=name;hud.hidden=name!=='play';panel.hidden=!hud.hidden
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
 screen('menu','<small>Сосны &nbsp; / &nbsp; День 14</small><h1>DEAD<br><b>DISTRICT</b></h1><p>Город мёртв. Но ты ещё нет.</p><footer>ALPHA &nbsp; 0.1.2</footer>',[
 ['Начать поиск →',()=>{play();message(mobile?'Ищи жёлтые метки. Нажми «Открыть».':'Ищи жёлтые метки. Карта — ['+keyText('map')+']',3200)}],
 ['Управление',help],['Настройки',()=>options(start)]])
}
function help(){
 const back=state==='menu'?start:pause
 const guide=mobile?mobileGuide():Object.entries(commands).map(([id,[label]])=>label+' — '+keyText(id)).join(' · ')+' · Стрелки — движение, C — тихий шаг, колесо — масштаб.'
 screen('help','<small>Полевой справочник</small><h2>Первый сигнал</h2><p>Найди четыре детали. Входы со стороны '+['↙','↖','↗','↘'][settings.angle]+'.<br><br>'+guide+'</p>',[['Назад',back],['Управление',()=>options(back,'Управление',mobile?'Телефон':'ПК')]])
}
function pause(){
 screen('pause','<small>Сосны / 0.1.2</small><h2>Пауза</h2><p>Прогресс действует до закрытия страницы.</p>',[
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
 const result=use(p,o)
 if(!result)return
 if(result==='pending')return message('Дверь закроется после прохода',1400)
 if(result==='cancel')return message('Закрытие отменено',900)
 sound.action(o,p)
 if(o.type==='stairs')message(['Подвал','Первый этаж','Второй этаж'][p.z+1])
 if(o.type==='box'){
 if(p.found.every(Boolean))screen('win','<small>Сигнал принят / 4 из 4</small><h2>«Сосны, мы вас слышим»</h2><p>Среди помех раздаётся голос диспетчера. В городе есть другие выжившие. Поиск завершён.</p>',[['Исследовать дальше',play]])
 else message('Найдено · '+sites[o.site].part)
 }
}
function command(id){
 if(id==='pause')return state==='play'?pause():['pause','map'].includes(state)?play():undefined
 if(id==='map')return state==='play'?mapView():state==='map'?play():undefined
 if(state!=='play')return
 if(id==='act')interact()
 if(id==='ccw'||id==='cw')turn(id==='ccw'?-1:1)
 if(id==='plus'||id==='minus')setZoom(settings.zoom+(id==='plus'?.1:-.1))
 if(id==='reset')setZoom(1)
}
for(const [button,id] of Object.entries({map:'map',pause:'pause',left:'ccw',right:'cw',minus:'minus',plus:'plus',reset:'reset'})){
 $(button).onclick=()=>command(id)
}
act.onclick=e=>{if(e.detail===0)command('act')}
window.addEventListener('pointerdown',sound.unlock,true)
window.addEventListener('keydown',sound.unlock,true)
window.addEventListener('wheel',e=>{
 if(state!=='play'||e.ctrlKey||!e.deltaY)return
 e.preventDefault();deviceChange('desktop')
 command(e.deltaY<0?'plus':'minus')
},{passive:false})
window.onkeydown=e=>{
 if(e.metaKey||e.altKey||e.isComposing)return
 if(capture){
  e.preventDefault()
  if(e.repeat)return
  if(e.code==='Escape')return capture.refresh()
  const conflict=rebind(bindings,capture.id,e.code)
  if(conflict){capture.noteEl.textContent=conflict+' · Esc — отмена';return}
  persist();capture.refresh();return
 }
 const id=e.code==='Escape'?'pause':resolve(bindings,e.code)
 if(!id)return
 if(state!=='play'&&!(id==='pause'&&['pause','map'].includes(state))&&!(id==='map'&&state==='map'))return
 e.preventDefault()
 if(e.repeat)return
 deviceChange('desktop')
 if(state==='play')keys.add(e.code)
 command(id)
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
  const closed=finishClose(p)
  if(closed){sound.action(closed,p);message('')}
  const o=near(p);act.hidden=!o
  if(o){
   const text=caption(o,p,mobile,bindings)
   if(act.textContent!==text)act.textContent=text
  }
  const task=(p.z?p.z<0?'Подвал':'Этаж 2':'Сигнал')+'  '+p.found.filter(Boolean).length+' / 4'
  if($('goal').textContent!==task)$('goal').textContent=task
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
  function watch(){
   const worker=reg.installing
   worker?.addEventListener('statechange',()=>{if(worker.state==='installed')setTimeout(notify,50)})
  }
  reg.onupdatefound=watch;watch()
  const check=()=>{
   notify()
   if(!document.hidden&&navigator.onLine&&!reg.installing&&!reg.waiting)reg.update().catch(()=>{})
  }
  document.addEventListener('visibilitychange',check)
  window.addEventListener('online',check)
  window.addEventListener('pageshow',check)
  check()

 }).catch(console.warn)
}
