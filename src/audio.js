import {standard} from './actions.js'
import {rotate,surface} from './world.js'
export const defaults={bars:true,numbers:false,trails:true,impacts:true,particles:1,master:.75,music:.38,ambient:.55,effects:.8,ui:.55,sensitivity:1,zoom:1,angle:0,fx:2,rain:true,interface:'auto',stickSize:1,buttonSize:1,opacity:1,quietToggle:false,runToggle:false}
const prefsKey='dead-district.preferences'
export function preferences(){
 const values={...defaults,bindings:standard()}
 try{
  const saved=JSON.parse(localStorage.getItem(prefsKey))
  if(saved?.bindings){
   const used=new Set(Object.values(saved.bindings))
   for(const k of Object.keys(values.bindings)){
    const code=saved.bindings[k]
    if(typeof code==='string')values.bindings[k]=code
    else if(used.has(values.bindings[k])){
     const alt=[...'GHJKLBNTUYIZXPO'].map(c=>'Key'+c).find(v=>!used.has(v)&&!Object.values(values.bindings).includes(v))
     if(alt){values.bindings[k]=alt;used.add(alt)}
    }
   }
  }
  for(const key in defaults)if(typeof saved?.[key]===typeof defaults[key])values[key]=saved[key]
 }catch{}
 return values
}
export function save(values){
 try{localStorage.setItem(prefsKey,JSON.stringify(values));return true}catch{return false}
}
const materials={
 asphalt:[1150,.85,.085],paving:[2100,.8,.075],grass:[3600,.5,.16],
 soil:[800,.72,.14],wood:[360,1,.12],concrete:[1450,1,.12]
}
export const noise=new EventTarget()
export function emitNoise(source,type,intensity,radius,duration){
 const event={x:source.x,y:source.y,z:source.z||0,type,intensity,radius,origin:source.id,time:performance.now()/1000,duration}
 noise.dispatchEvent(new CustomEvent('noise',{detail:event}))
 return event
}
export function position(source,p,q){
 const [x,y]=rotate(source.x-p.x,source.y-p.y,q)
 return {pan:Math.max(-1,Math.min(1,(x-y)/6)),gain:1/(1+.2*Math.hypot(x,y))}
}
export function audio(settings){
 let ac,buffer,rainGain,windGain,filter,next=0,note=0,hidden=false
 const buses={},voices=new Set()
 function volumes(){
  if(!ac)return
  for(const k in buses)buses[k].gain.setTargetAtTime(settings[k],ac.currentTime,.035)
 }
 function route(node,channel,gain,loc){
  const level=ac.createGain()
  level.gain.value=gain*(loc?.gain??1)
  node.connect(level)
  if(loc&&ac.createStereoPanner){
   const stereo=ac.createStereoPanner()
   stereo.pan.value=loc.pan
   level.connect(stereo);stereo.connect(buses[channel])
  }else level.connect(buses[channel])
  return level
 }
 function air(freq){
  const source=ac.createBufferSource(),eq=ac.createBiquadFilter()
  source.buffer=buffer;eq.type='lowpass';eq.frequency.value=freq
  source.connect(eq)
  return [source,eq]
 }
 function unlock(){
  if(!window.AudioContext||document.hidden)return
  if(!ac){
   ac=new AudioContext()
   for(const name of ['master','music','ambient','effects','ui']){
    const b=buses[name]=ac.createGain()
    b.connect(name==='master'?ac.destination:buses.master)
   }
   volumes()
   buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
   const samples=buffer.getChannelData(0)
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
   const [r,f]=air(7000),[w,g]=air(210)
   filter=f;rainGain=route(f,'ambient',0);windGain=route(g,'ambient',0)
   r.loop=w.loop=true;r.start();w.start(0,1)
  }
  hidden=false
  if(ac.state!=='running')ac.resume().catch(()=>{})
 }
 function sleep(){hidden=true;if(ac)ac.suspend().catch(()=>{})}
 function play(hz,end,gain,len,kind='sine',loc=null,bus='effects',delay=0){
  if(!ac||hidden||voices.size>=28)return
  const t=ac.currentTime+delay
  const [source,node]=kind==='noise'?air(hz):[ac.createOscillator(),null]
  if(!node)source.type=kind
  const param=(node||source).frequency
  param.setValueAtTime(hz,t);param.exponentialRampToValueAtTime(end,t+len)
  const env=route(node||source,bus,0,loc).gain
  env.setValueAtTime(0,t);env.linearRampToValueAtTime(gain,t+Math.min(len*.15,.18));env.exponentialRampToValueAtTime(.0001,t+len)
  voices.add(source);source.onended=()=>{voices.delete(source);source.disconnect()}
  if(node)source.start(t,Math.random()*.6)
  else source.start(t)
  source.stop(t+len+.01)
 }
 function step(p,mode){
  const [freq,g,d]=materials[surface(p.x,p.y,p.z)]
  const strength=[.25,.65,1][mode],r=.82+Math.random()*.36
  emitNoise(p,'step',strength,[1.2,4,8][mode],d)
  play(freq*r,freq*.34,.37*g*strength,d,'noise')
  play(90*r+(freq===360?95:0),46,.17*g*strength,d+.04)
  play(freq*.9,510,.13*strength,d*.63,'noise',null,'effects',.045)
 }
 function action(o,p){
  const loc=position(o,p,settings.angle)
  if(o.type==='door'){
   const open=p.opened[o.site]
   emitNoise(o,open?'open':'close',open?.65:1,open?3:4.5,.45)
   play(1600,180,.45,.12,'noise',loc)
   play(open?255:420,open?440:190,.052,.44,'triangle',loc)
   play(110,40,open?.12:.35,.22,'sine',loc,'effects',open?0:.19)
  }else{
   emitNoise(o,o.type,.5,3,.25)
   play(930,180,.45,.26,'noise',loc);play(480,760,.08,.28,'sine',loc)
  }
 }
 function update(indoor,menu){
  if(!ac||hidden||ac.state!=='running')return
  const t=ac.currentTime
  const target=(param,value)=>param.setTargetAtTime(value,t,.2)
  target(rainGain.gain,settings.rain?(indoor?.032:.098):0)
  target(filter.frequency,indoor?820:7100)
  target(windGain.gain,(indoor?.05:.18)*(.72+.26*Math.sin(t*.72)+.16*Math.sin(t*.19)))
  if(t>next){
   next=t+.55+Math.random()*1.1
   const loc={gain:indoor?.32:1,pan:Math.random()*2-1}
   if(settings.rain)play(1250+Math.random()*450,530,.038,.15,'sine',loc,'ambient')
   if(Math.random()<.23)play(100,74,.065,2.1,'triangle',loc,'ambient')
   if(Math.random()<.18)play(420,130,.22,2.25,'noise',loc,'ambient')
  }
  if(menu&&t>=note){
   note=t+2.55
   const n=[110,130.81,164.81,146.83,98,110][Math.floor(t/2.55)%6]
   play(n,n*.996,.13,4.2,'sine',null,'music');play(n*1.5,n*1.502,.058,3.8,'sine',null,'music',.28)
  }
 }
 function effect(a,p,type,blocked){
  if(a.z!==p.z||Math.hypot(a.x-p.x,a.y-p.y)>12)return
  const loc=position(a,p,settings.angle),r=.83+.34*Math.random()
  loc.gain*=blocked?.24:1
  const foot=materials[surface(a.x,a.y,a.z)]
  const [hz,len,gain,tone]=({
   foot:[foot[0],foot[2],.085,80],breath:[910,.75,.07,0],groan:[530,.92,.19,97],
   snarl:[850,.48,.26,124],alert:[1280,.68,.38,165],lunge:[1800,.28,.31,133],
   hurt:[910,.43,.45,186],fall:[470,.41,.42,74],bash:[710,.21,.56,89],
   break:[3300,.7,.74,115],swing:[2400,.18,.19,0],hit:[1480,.21,.49,96]
  })[type]
  play(hz*r,95,gain,len*r,'noise',loc)
  if(tone)play(tone*r,tone*.51,gain*.32,len*r,'triangle',loc)
  if(type==='break')play(2100,230,.38,.42,'noise',loc,'effects',.17)
 }
 return {unlock,sleep,volumes,update,step,action,effect,click:()=>play(340,205,.1,.11,'triangle',null,'ui')}
}
