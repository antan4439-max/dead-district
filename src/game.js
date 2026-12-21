import {session,simulate,hear,presets} from './infected.js'
import {weapons,attack,exert} from './combat.js'
import {clearPath,distance} from './navigation.js'
import {noise} from './audio.js'
import {fresh,sites,move,near,use,finishClose,size,rotate,inside} from './world.js'
import {resize,draw,cursorDelta} from './art.js'
import {commands,keyName,rebind,mode,resolve,standard,caption} from './actions.js'
import {controls,directedInput} from './input.js'
import {audio,preferences,save,defaults} from './audio.js'
const $=id=>document.getElementById(id)
const hud=$('hud'),panel=$('panel'),stick=$('stick'),act=$('act')
let p=session(),state='menu',timeout,storageOK=true
const settings=preferences(),sound=audio(settings)
const input=controls($,settings,command,setZoom),keys=input.keys
let mouse=null,touchAim=null,stance=false,debug=false,frameRate=60
const release=()=>{input.reset();$('attack').className='';mouse=touchAim=null;stance=false;p.aiming=false;p.aimDirection=null}
noise.addEventListener('noise',e=>{if(state==='play')hear(p,e.detail)})
function effect(a,type){
 sound.effect(a,p,type,a!==p&&!clearPath(p,a,p))
 if(type==='hurt')message(p.hp<30?'Критическое состояние':'Получен удар',750)
 if(type==='break')message('Дверь выбита',1200)
}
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
 return 'Джойстик — ходьба. '+(settings.runToggle?'Нажми':'Удерживай')+' «Бег». '+(settings.quietToggle?'Нажми':'Удерживай')+' «Тише». Для действия нажми кнопку рядом с объектом. Поворот — ↶ и ↷. Масштаб — два пальца или − / 1× / +. Коснись «Атака» или потяни её в сторону цели и отпусти. «Толчок» освобождает путь. Карта и пауза — вверху.'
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
  note('Боевой интерфейс')
  for(const [key,title] of [['bars','Здоровье заражённых'],['numbers','Числа урона'],['trails','След оружия'],['impacts','Эффекты попадания']]){
   const btn=button(wrap,title+(settings[key]?' · вкл':' · выкл'),()=>{
    settings[key]=!settings[key];persist();refresh()
   },settings[key])
   btn.id='combat-'+key
  }
  button(wrap,'Частицы · '+['мало','средне','много'][settings.particles],()=>{
   settings.particles=(settings.particles+1)%3;persist();refresh()
  }).id='combat-particles'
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
   const noteEl=note('Нажми клавишу в таблице для замены. Esc — отмена. Альтернативы фиксированы. ЛКМ — удар, удерживай ПКМ для прицеливания. Колесо — масштаб.')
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
let difficulty={...presets['Стандарт']},preset='Стандарт',weapon=1
function setup(){
 screen('setup','<div id="prefs"><small>Сосны / Условия игры</small><p id="levels"></p><div id="balance" class="options"></div><p id="kinds"></p><small>Стартовое оружие</small><p id="gear"></p></div>',[['Готово',start]])
 function choice(root,label,on,fn){
  const btn=document.createElement('button');btn.textContent=label;btn.className=on?'on':''
  btn.onclick=()=>{sound.click();fn();setup()};$(root).append(btn);return btn
 }
 const levels={}
 for(const title of [...Object.keys(presets),'Свои'])levels[title]=choice('levels',title,preset===title,()=>{
  preset=title;if(presets[title])difficulty={...presets[title]}
 })
 for(const [key,name,min,max,step] of [['count','Количество',0,50,1],['speed','Скорость',.5,1.5,.05],['sight','Зрение',.5,1.5,.05],['hearing','Слух',.5,1.5,.05],['damage','Урон',5,30,1],['door','Прочность двери',4,24,1]]){
  const label=document.createElement('label'),bar=document.createElement('input'),out=document.createElement('output')
  label.textContent=name;out.textContent=difficulty[key]
  Object.assign(bar,{type:'range',min,max,step,value:difficulty[key],id:'cfg-'+key})
  bar.oninput=()=>{levels[preset].className='';preset='Свои';levels[preset].className='on';difficulty[key]=Number(bar.value);out.textContent=bar.value}
  label.append(out,bar);$('balance').append(label)
 }
 for(const [key,title] of [['fast','Быстрые'],['sleep','Спящие']])choice('kinds',title+(difficulty[key]?' · да':' · нет'),difficulty[key],()=>{difficulty[key]=!difficulty[key];preset='Свои'})
 weapons.slice(0,4).forEach(([name],i)=>choice('gear',name,weapon===i,()=>weapon=i))
}
function death(){
 const s=p.stats
 screen('death','<small>Сосны / Конец связи</small><h2>Ты не пережил эту ночь</h2><p>Время · '+Math.floor(s.time/60)+' мин '+Math.floor(s.time%60)+' с<br>Уничтожено · '+s.kills+' &nbsp; Ударов · '+s.attacks+'<br>Пройдено · '+Math.floor(s.distance)+' клеток<br>Детали · '+p.found.filter(Boolean).length+' / 4</p>',[['Новая игра',()=>{p=session(difficulty,weapon);message('');play()}],['Главное меню',()=>{p=session(difficulty,weapon);start()}]])
}
function start(){
 screen('menu','<small>Сосны &nbsp; / &nbsp; День 14</small><h1>DEAD<br><b>DISTRICT</b></h1><p>THE INFECTED &nbsp; / &nbsp; Ты больше не один.</p><footer>ALPHA &nbsp; 0.2.1</footer>',[
 ['Начать поиск →',()=>{p=session(difficulty,weapon);play();message(mobile?'Ищи жёлтые метки. Нажми «Открыть».':'Ищи жёлтые метки. Карта — ['+keyText('map')+']',3200)}],
 ['Условия игры',setup],['Управление',help],['Настройки',()=>options(start)]])
}
function help(){
 const back=state==='menu'?start:pause
 const guide=mobile?mobileGuide():Object.entries(commands).map(([id,[label]])=>label+' — '+keyText(id)).join(' · ')+' · ЛКМ — удар, ПКМ — прицеливание · Стрелки — движение, C — тихий шаг, колесо — масштаб.'
 screen('help','<small>Полевой справочник</small><h2>Первый сигнал</h2><p>Найди четыре детали. Входы со стороны '+['↙','↖','↗','↘'][settings.angle]+'.<br><br>'+guide+'</p>',[['Назад',back],['Управление',()=>options(back,'Управление',mobile?'Телефон':'ПК')]])
}
function pause(){
 screen('pause','<small>Сосны / 0.2.1</small><h2>Пауза</h2><p>Прогресс действует до закрытия страницы.</p>',[
 ['Продолжить',play],['Управление',help],['Настройки',()=>options(pause)],
 ['Заново',()=>screen('reset','<h2>Начать сначала?</h2><p>Найденные детали будут потеряны.</p>',[['Отмена',pause],['Начать заново',()=>{p=session();message('');start()}]])]])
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
 if(o.type==='door')p.revision++
 sound.action(o,p)
 if(o.type==='stairs')message(['Подвал','Первый этаж','Второй этаж'][p.z+1])
 if(o.type==='box'){
 if(p.found.every(Boolean))screen('win','<small>Сигнал принят / 4 из 4</small><h2>«Сосны, мы вас слышим»</h2><p>Среди помех раздаётся голос диспетчера. В городе есть другие выжившие. Поиск завершён.</p>',[['Исследовать дальше',play]])
 else message('Найдено · '+sites[o.site].part)
 }
}
function command(id,direction=null){
 if(id==='pause')return state==='play'?pause():['pause','map'].includes(state)?play():undefined
 if(id==='map')return state==='play'?mapView():state==='map'?play():undefined
 if(state!=='play')return
 if(!p.hp)return
 if(id==='attack'||id==='push'){
  const dir=direction??touchAim?.dir??(!mobile&&mouse?cursorAim():p.face)
  if(!attack(p,id==='push',dir)&&!p.swing)message('Переведи дух',700)
 }
 if(id==='act')interact()
 if(id==='ccw'||id==='cw')turn(id==='ccw'?-1:1)
 if(id==='plus'||id==='minus')setZoom(settings.zoom+(id==='plus'?.1:-.1))
 if(id==='reset')setZoom(1)
}
for(const [button,id] of Object.entries({map:'map',pause:'pause',left:'ccw',right:'cw',minus:'minus',plus:'plus',reset:'reset'})){
 $(button).onclick=()=>command(id)
}
function cursorAim(){
 const [x,y]=cursorDelta(...mouse)
 const lastAim=p.aimDirection||p.face
 // Ignore the torso and feet. Snap the narrow vertical seam to avoid mirror jitter.
 if(Math.abs(x)<4.5&&y>=-7&&y<=17)return lastAim
 return directedInput([Math.abs(x)<1.5?0:x,y],settings.angle,lastAim,5)
}
hud.oncontextmenu=e=>{if(e.target===hud)e.preventDefault()}
hud.addEventListener?.('pointermove',e=>{
 if(e.target===hud&&e.pointerType==='mouse')mouse=[e.clientX,e.clientY]
})
hud.addEventListener?.('mousedown',e=>{
 if(e.target!==hud||e.sourceCapabilities?.firesTouchEvents||!p.hp||touchAim)return
 mouse=[e.clientX,e.clientY]
 if(e.button===2)stance=resolve(bindings,'Mouse2')==='stance'
 if(e.button===0)command(resolve(bindings,'Mouse0'),cursorAim())
})
window.addEventListener('mouseup',e=>{if(e.button===2)stance=false})
$('push').onpointerdown=e=>{e.preventDefault();command('push',touchAim?.dir||p.face)}
const hit=$('attack')
hit.onpointerdown=e=>{
 if(touchAim)return
 e.preventDefault();hit.setPointerCapture(e.pointerId)
 mouse=null
 touchAim={id:e.pointerId,x:e.clientX,y:e.clientY,dir:p.face}
 hit.className='on'
}
hit.onpointermove=e=>{
 if(e.pointerId!==touchAim?.id)return
 const delta=[e.clientX-touchAim.x,e.clientY-touchAim.y]
 touchAim.dir=directedInput(delta,settings.angle,touchAim.dir)
}
hit.onpointerup=e=>{
 if(e.pointerId!==touchAim?.id)return
 hit.onpointermove(e)
 const dir=touchAim.dir
 touchAim=null;hit.className='';command('attack',dir)
}
hit.onpointercancel=hit.onlostpointercapture=e=>{
 if(e.pointerId===touchAim?.id){touchAim=null;hit.className=''}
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
 if(e.code==='F3'&&state==='play'){e.preventDefault();debug=!debug;return}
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
 if(state==='dying'){
  p.dying+=dt
  if(p.dying>.92)death()
 }
 if(state==='play'){
  const motion=input.sample()
  quiet=motion.quiet
  const phase=Math.floor(p.step/Math.PI)
  const x=p.x,y=p.y
  p.running=motion.run&&!p.tired&&p.energy>0;p.quiet=quiet;p.rain=settings.rain
  p.aiming=!!touchAim||!!(mouse&&!mobile&&(stance||keys.has(bindings.stance)))
  p.aimDirection=touchAim?.dir??(p.aiming?cursorAim():null)
  if(!p.swing&&p.aimDirection)p.face=p.aimDirection
  moving=move(p,motion.h,motion.v,dt,(p.running?4.5+.008*p.energy:quiet?1.4:3)*(p.hp<30?.88:1),settings.angle)
  exert(p,dt,Math.hypot(x-p.x,y-p.y),p.running)
  if(moving&&Math.floor(p.step/Math.PI)!==phase)sound.step(p,quiet?0:p.running?2:1)
  const closed=finishClose(p)
  if(closed){p.revision++;sound.action(closed,p);message('')}
  simulate(p,dt,effect)
  if(!p.hp){state='dying';p.dying=0;release();hud.hidden=true}
  $('health').value=p.hp;$('energy').value=p.energy
  const label=weapons[p.weapon][0]+' · '+p.hp+' HP'+(p.tired?' · Отдых':'')
  if($('weapon').textContent!==label)$('weapon').textContent=label
  $('debug').hidden=!debug
  frameRate+=.08*(1/Math.max(.005,dt)-frameRate)
  if(debug)$('debug').textContent=Math.round(frameRate)+' FPS · '+p.x.toFixed(1)+' / '+p.y.toFixed(1)+' / '+p.z+' · '+p.foes.length+'\n'+Object.entries(p.foes.reduce((r,a)=>{r[a.state]=(r[a.state]||0)+1;return r},{})).map(([k,v])=>k+' '+v).join(' · ')
  const o=near(p);act.hidden=!o
  if(o){
   const text=caption(o,p,mobile,bindings)+(o.type==='door'&&p.doors[o.site]<p.cfg.door?' · '+p.doors[o.site]+'/'+p.cfg.door:'')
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
