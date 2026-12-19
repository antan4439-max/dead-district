// A control owns each pointer from press to release, even outside its bounds.
export function controls(el,settings,action,zoom){
 const ids=new Map(), fingers=new Map(),keys=new Set()
 let h=0,v=0,span=0
 const stick=el('stick')
 function drag(e){
  if(ids.get(e.pointerId)!=='stick')return
  const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
  const n=Math.max(Math.hypot(x,y),r.width*.31/settings.sensitivity)
  h=x/n;v=y/n
  stick.firstChild.style.transform='translate('+h*34+'px,'+v*34+'px)'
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
   if(name==='act')action()
  }
 }
 stick.onpointermove=drag
 function end(e){
  if(ids.get(e.pointerId)==='stick'){h=v=0;stick.firstChild.style.transform=''}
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
 const key=(a,b)=>Number(keys.has(a)||keys.has(b))
 return {keys,reset(){
  ids.clear();fingers.clear();span=h=v=0;keys.clear()
  stick.firstChild.style.transform=''
  el('quiet').className=el('run').className=''
 },sample(){
  const quiet=held('quiet')||keys.has('KeyC')
  const run=!quiet&&(held('run')||!!key('ShiftLeft','ShiftRight'))
  el('quiet').className=quiet?'on':''
  el('run').className=run?'on':''
  return {quiet,run,h:h+key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),v:v+key('KeyS','ArrowDown')-key('KeyW','ArrowUp')}
 }}
}
