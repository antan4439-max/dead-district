import {fresh,sites,free,inside} from './world.js'
import {distance,toward,clearPath,route,facing} from './navigation.js'
import {strike,displace} from './combat.js'
import {emitNoise} from './audio.js'
export const rules={range:8,cone:136,memory:10,hearing:1,sight:1,speed:1,damage:14,door:9,count:10,fast:true,sleep:true}
export const presets={
 'Лёгкий':{...rules,count:8,speed:.83,damage:9,door:13,fast:false,sight:.85},
 'Стандарт':rules,
 'Сложный':{...rules,count:22,speed:1.15,damage:20,door:6,hearing:1.25,sight:1.15},
 'Без угроз':{...rules,count:0,fast:false}
}
export function session(config=rules,weapon=1){
 const cfg={...rules,...config}
 const p={...fresh(),cfg,weapon,hp:100,energy:100,rest:0,flash:0,foes:[],doors:sites.map(()=>cfg.door),
  sounds:[],stats:{time:0,kills:0,distance:0,attacks:0},seed:4381,revision:0}
 const starts=[[15,14],[21,11],[24,8],[7,24],[13,21],[25,19],[15,5],[23,28],[28,14],[21,24],[7,8,-1],[9,9,1]]
 for(let i=0;p.foes.length<cfg.count&&i<3000;i++){
  const [col,row,z=0]=starts[i]||[Math.floor(random(p)*32),Math.floor(random(p)*32)]
  const x=col+.5,y=row+.5,id=p.foes.length
  if(!free({...p,z},x,y)||!z&&distance(p,{x,y})<6||p.foes.some(a=>a.z===z&&distance(a,{x,y})<1.3))continue
  const type=cfg.sleep&&id%7===2?'sleep':cfg.fast&&id%13===8?'fast':'walker'
  p.foes.push({x,y,z,id,type,maxHp:type==='fast'?60:70,hp:type==='fast'?60:70,face:[0,1],step:0,state:type==='sleep'?'sleep':'idle',
   timer:2+random(p)*5,poise:0,sense:id%6*.025,voice:2+random(p)*8,flash:0,path:[],repath:0,memory:0})
 }
 return p
}
function random(p){p.seed=(Math.imul(p.seed,1664525)+1013904223)>>>0;return p.seed/4294967296}
const point=o=>({x:o.x,y:o.y,z:o.z})
function enter(a,state,timer=0){a.state=state;a.timer=timer;a.moving=false}
export function sees(p,a){
 const d=distance(p,a)
 if(a.z!==p.z)return false
 const light=p.z<0?.55:sites.some(s=>inside(s,p.x,p.y))?.82:1
 const range=p.cfg.range*light*p.cfg.sight*(p.quiet?.62:p.running?1.12:1)
 return d<=range&&(d<(p.quiet?.72:1.18)||facing(a,p)>=d*Math.cos(p.cfg.cone*Math.PI/360))&&clearPath(p,a,p)
}
export function hear(p,event){
 for(const a of p.foes){
  if(!a.hp||event.z!==a.z||a.id===event.origin)continue
  const d=distance(a,event),r=event.radius*p.cfg.hearing*(p.rain?.9:1)
  if(d>r||d>r*(clearPath(p,a,event)?1:.48))continue
  if(a.state==='sleep'&&event.intensity<.6)continue
  if(!a.heard||event.intensity>=a.heard.intensity)a.heard={...event,until:p.stats.time+event.duration+.32}
 }
}
function target(a,o){
 if(!a.goal||distance(a.goal,o)>.8){a.path=[];a.repath=0}
 a.goal=point(o)
}
function wander(p,a,around,r){
 for(let i=0;i<6;i++){
  const pt={x:around.x+(random(p)-.5)*r,y:around.y+(random(p)-.5)*r,z:a.z}
  if(free(p,pt.x,pt.y)&&clearPath(p,a,pt)){target(a,pt);return true}
 }
 return false
}
function sense(p,a,fx){
 const heard=a.heard?.until>=p.stats.time?a.heard:null
 a.heard=null
 if(a.state==='sleep'){
  if(heard||distance(p,a)<(p.quiet?.74:1.95)&&clearPath(p,a,p)){
   target(a,heard||p);a.memory=7;enter(a,'rise',1.05);fx(a,'groan')
  }
  return
 }
 if(sees(p,a)){
  target(a,p);a.memory=p.cfg.memory
  if(a.state!=='chase'){
   a.face=toward(a,p);enter(a,'alert',.3+random(p)*.4)
   fx(a,'alert');emitNoise(a,'alert',.75,4,.35)
  }
 }else{
  if(a.state==='chase')enter(a,'last')
  if(heard&&!(a.memory>0&&['alert','bash'].includes(heard.type))){
   const slab=['close','bash'].includes(heard.type)&&sites.find(s=>s.door.x===heard.x&&s.door.y===heard.y)
   target(a,slab?{...heard,y:heard.y+(a.y<heard.y?.5:-.5)}:heard);a.memory=8
   if(!['investigate','last'].includes(a.state)){a.face=toward(a,heard);enter(a,'listen',.32)}
  }
 }
}
function resolveBlow(p,a,fx){
 const door=a.door
 if(door){
  if(!p.opened[door.site]&&distance(a,door)<1.07){
   a.memory=Math.max(4,a.memory)
   const broken=--p.doors[door.site]===0
   if(broken){p.opened[door.site]=true;p.revision++;if(p.closing===door.site)p.closing=null}
   fx(door,broken?'break':'bash');emitNoise(door,'bash',1,6,.45)
  }
 }else if(distance(a,p)<=1.12&&facing(a,p)>.24*distance(a,p)&&clearPath(p,a,p)){
  p.hp=Math.max(0,p.hp-p.cfg.damage);p.flash=.24;fx(p,'hurt')
 }
 enter(a,'bite',.15)
}
function prepareBlow(a,o,door=null){
 a.door=door;a.face=toward(a,o);enter(a,'wind',door?.57:a.type==='fast'?.33:.48)
}
function pursue(p,a,dt){
 const goal=a.goal,d=distance(a,goal)
 if(a.state==='chase'&&distance(p,a)<.94&&clearPath(p,a,p))return prepareBlow(a,p)
 if(d<.26){
  if(a.memory>0){enter(a,'search',.7+random(p));a.face=[-a.face[1],a.face[0]]}
  else enter(a,'idle',2)
  return
 }
 let next=goal
 if(a.repath<=0||a.revision!==p.revision){
  if(a.revision!==p.revision)a.blocked=true
  if(!p.budget)return
  p.budget--;a.revision=p.revision;a.repath=.42+random(p)*.18
  if(clearPath(p,a,goal))a.path=[]
  else if(!a.path.length||a.blocked)a.path=route(a,goal)
  a.blocked=false
 }
 while(a.path.length&&distance(a,a.path[0])<.1)a.path.shift()
 if(a.path.length)next=a.path[0]
 if(next.door&&!p.opened[next.door.site]&&distance(a,next.door)<1)return prepareBlow(a,next.door,next.door)
 const [x,y]=toward(a,next)
 a.face=[x,y]
 const chase=a.state==='chase',speed=p.cfg.speed*(chase?a.type==='fast'?4.15:d<3?2.45:1.77:a.memory>0?1.38:.57)
 const step=Math.min(distance(a,next),dt*speed)
 const u=a.x+x*step,v=a.y+y*step
 if(!free(p,u,v)){a.repath=0;a.blocked=true;return}
 a.x=u;a.y=v;a.moving=true;a.step+=step*5
}
function think(p,a,dt,fx){
 a.moving=false;a.timer-=dt;a.poise-=dt;a.flash-=dt;a.sense-=dt;a.repath-=dt;a.voice-=dt;a.memory-=dt
 if(a.state==='wind'){if(a.timer<=0){fx(a,'lunge');resolveBlow(p,a,fx)}return}
 if(a.state==='bite'){if(a.timer<=0)enter(a,'recover',.8);return}
 if(a.state==='down'){if(a.timer<=0)enter(a,'rise',.76);return}
 if(['recover','alert','listen','rise','stun'].includes(a.state)){
  if(a.timer>0)return
  enter(a,a.state==='alert'||a.state==='recover'&&!a.door?'chase':a.goal&&a.memory>0?'investigate':'idle',1);a.sense=0
 }
 if(a.sense<=0){
  a.sense=distance(p,a)<11?.12:.35
  sense(p,a,fx)
 }
 if(['sleep','rise','alert','listen'].includes(a.state))return
 if(a.voice<=0){fx(a,a.state==='chase'?'snarl':a.id%2?'breath':'groan');a.voice=2+random(p)*6}
 if(a.state==='search'||a.state==='idle'){
  if(a.timer>0)return
  if(wander(p,a,a,a.memory>0?5:7))enter(a,a.memory>0?'explore':'wander',5)
  else a.timer=1
 }
 if(a.state==='wander'&&a.timer<=0||a.state!=='wander'&&a.memory<=0){
  a.goal=null;a.path=[];enter(a,'idle',2+random(p)*4);return
 }
 const old=Math.floor(a.step/Math.PI)
 pursue(p,a,dt)
 if(old!==Math.floor(a.step/Math.PI)&&distance(p,a)<7)fx(a,'foot')
}
// Rebuild a small floor-local occupancy index once per simulation tick.
function separate(p,bins,a){
 const x=Math.floor(a.x),y=Math.floor(a.y)
 for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
  const group=bins.get(i+j*40)
  if(!group)continue
  for(const other of group){
   const d=distance(a,other),gap=other===p?.6:.48
   if(d>=gap)continue
   const [u,v]=d?toward(other,a):[1,0],step=Math.min(.09,gap-d)
   if(free(p,a.x+u*step,a.y+v*step)){a.x+=u*step;a.y+=v*step}
  }
 }
 const key=x+y*40
 if(!bins.has(key))bins.set(key,[])
 bins.get(key).push(a)
}
export function simulate(p,dt,fx=()=>{}){
 if(!p.hp)return
 p.stats.time+=dt;p.budget=3
 strike(p,dt,fx)
 const bins=new Map([[Math.floor(p.x)+40*Math.floor(p.y),[p]]])
 for(const a of p.foes){
  if(a.z!==p.z)continue
  displace(p,a,dt)
  if(!a.hp){a.timer=Math.max(0,a.timer-dt);a.flash=Math.max(0,a.flash-dt);continue}
  think(p,a,dt,fx)
  if(!['down','sleep'].includes(a.state))separate(p,bins,a)
  if(!p.hp)break
 }
}
