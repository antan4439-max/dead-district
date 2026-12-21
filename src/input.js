import {aimVector} from './combat.js'
// A short tap keeps the facing at touch-down. Returning to centre preserves the last drag.
export function directedInput(delta,q,previous,threshold=12){
 return Math.hypot(...delta)<threshold?previous:aimVector(...delta,q)
}
import {standard,commands} from './actions.js'
// A control owns each pointer from press to release, even outside its bounds.
export function controls(el,settings,action,zoom){
 const ids=new Map(), fingers=new Map(),keys=new Set()
 let h=0,v=0,span=0
 const toggles=new Set()
 const bindings=settings.bindings??standard()
 const stick=el('stick')
 function drag(e){
  if(ids.get(e.pointerId)!=='stick')return
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const n=Math.max(Math.hypot(x,y),r.width*.31/settings.sensitivity)
  h=x/n;v=y/n
  stick.firstChild.style.transform='translate('+h*34*(settings.stickSize||1)+'px,'+v*34*(settings.stickSize||1)+'px)'
 }
 const held=name=>[...ids.values()].includes(name)
 for(const name of ['run','quiet','stick','act']){
  const button=el(name)
  button.onpointerdown=e=>{
   e.preventDefault()
   if(held(name))return
   ids.set(e.pointerId,name)
   button.setPointerCapture(e.pointerId)
   if(name==='stick')drag(e)
   if(settings[name+'Toggle']){
    if(toggles.has(name))toggles.delete(name)
    else toggles.add(name)
   }
   if(name==='act')action('act')
  }
 }
 stick.onpointermove=drag
 function end(e){
  if(ids.get(e.pointerId)==='stick'){h=v=0;stick.firstChild.style.transform=''}
  if(e.type==='pointercancel')toggles.delete(ids.get(e.pointerId))
  ids.delete(e.pointerId)
  if(fingers.delete(e.pointerId))span=0
 }
 const pad=el('hud')
 function pinch(e){
  if(!fingers.has(e.pointerId))return
  fingers.set(e.pointerId,[e.clientX,e.clientY])
  if(fingers.size!==2)return
  const [a,b]=fingers.values(),d=Math.hypot(a[0]-b[0],a[1]-b[1])
  if(span>25&&d>25)zoom(settings.zoom*d/span)
  span=d
 }
 pad.onpointerdown=e=>{
  if(e.target!==pad||e.pointerType!=='touch'||fingers.size>=2)return
  pad.setPointerCapture(e.pointerId)
  fingers.set(e.pointerId,[]);pinch(e)
 }
 pad.onpointermove=pinch
 for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,end,true)
 const key=name=>Number(keys.has(bindings[name])||commands[name].slice(2).some(code=>keys.has(code)))
 const active=name=>settings[name+'Toggle']?toggles.has(name):held(name)
 return {keys,busy:()=>ids.size>0||fingers.size>0,reset(){
  toggles.clear();ids.clear();fingers.clear();span=h=v=0;keys.clear()
  stick.firstChild.style.transform=''
  el('quiet').className=el('run').className=''
 },sample(){
  const quiet=active('quiet')||!!key('quiet')
  const run=!quiet&&(active('run')||!!key('run'))
  el('quiet').className=quiet?'on':''
  el('run').className=run?'on':''
  return {quiet,run,h:h+key('right')-key('left'),v:v+key('down')-key('up')}
 }}
}
