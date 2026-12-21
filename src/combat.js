import {free,rotate} from './world.js'
import {distance,unit,clearPath,facing,toward} from './navigation.js'
import {emitNoise} from './audio.js'
export const weapons=[
 // name, power, reach, wind-up, recovery, stamina, impulse
 ['Кулаки',13,1.03,.13,.32,6,.16],['Бита',35,1.78,.26,.51,14,.48],
 ['Труба',45,1.62,.32,.6,19,.38],['Молоток',39,1.24,.19,.42,12,.23],
 ['Толчок',2,1.25,.1,.42,16,1.24]
]
export function aimVector(x,y,q){return unit(...rotate(x+2*y,2*y-x,-q))}
export const contactTime=.12,halfArc=Math.acos(.48)
export function swingPhase(s){
 return Math.max(0,Math.min(1,(s.age-s.wind)/contactTime))
}
// Angles are in world space. Project only after rotating around the actor.
export function sweepAngle(s,phase){
 return (2*phase-1)*halfArc*([.22,1,1,.59,.12][s.id])
}
export function weaponVector(dir,q,offset=0){
 const [x,y]=rotate(...dir,q),u=x*Math.cos(offset)-y*Math.sin(offset),v=x*Math.sin(offset)+y*Math.cos(offset)
 return [(u-v)*20,(u+v)*10]
}
export function attack(p,push=false,direction=p.face){
 if(p.hp<=0||p.swing)return false
 const id=push?4:p.weapon
 const [,power,reach,wind,recover,cost,kick]=weapons[id]
 if(p.energy<cost)return false
 const force=.55+.45*p.energy/100
 const dir=unit(...direction)
 p.face=dir
 p.swing={dir,started:false,id,power,reach,wind,kick:kick*force,age:0,end:wind+contactTime+recover/force,hit:new Set()}
 p.energy-=cost;p.rest=.6;p.stats.attacks++
 return true
}
export function exert(p,dt,d,running){
 p.stats.distance+=d
 if(d&&running){p.energy=Math.max(0,p.energy-d*2.9);p.rest=.55}
 else if((p.rest-=dt)<=0)p.energy=Math.min(100,p.energy+dt*(d?7:16))
 if(p.energy<1)p.tired=true
 if(p.energy>=24)p.tired=false
}
export function strike(p,dt,fx){
 const s=p.swing
 p.flash=Math.max(0,p.flash-dt)
 if(!s)return
 const prev=s.age
 s.age+=dt
 if(s.age>=s.end){p.swing=null;return}
 p.face=s.dir
 if(s.age<s.wind||prev>=s.wind+contactTime)return
 if(!s.started){
  s.started=true;emitNoise(p,'fight',1,5.5,.4);fx(p,'swing')
 }
 const from=sweepAngle(s,Math.max(0,(prev-s.wind)/contactTime)),to=sweepAngle(s,swingPhase(s))
 // The hands cover a wider angular interval than a bat tip.
 const margin=halfArc-sweepAngle(s,1)+.14
 for(const a of p.foes){
  const d=distance(p,a)
  if(!a.hp||s.hit.has(a)||d>s.reach||facing(p,a)<d*.48||!clearPath(p,p,a))continue
  const [dx,dy]=toward(p,a)
  const angle=Math.atan2(s.dir[0]*dy-s.dir[1]*dx,s.dir[0]*dx+s.dir[1]*dy)
  if(angle<from-margin||angle>to+margin)continue
  s.hit.add(a)
  const damage=Math.min(a.hp,s.power)
  const hit=a.impact??={}
  Object.assign(hit,{at:p.stats.time,damage,before:a.hp,x:a.x,y:a.y,dx,dy,kick:s.kick})
  a.hp-=damage;a.flash=.09
  a.impulse=[dx*s.kick,dy*s.kick]
  if(!a.hp){a.state='dead';a.timer=.46;p.stats.kills++;fx(a,'hit');fx(a,'fall');continue}
  fx(a,'hit')
  if(a.poise<=0&&!['down','rise'].includes(a.state)){
   const knock=s.id===4&&s.kick>.93
   a.state=knock?'down':'stun';a.timer=knock?1.8:.33;a.poise=knock?4:1.55
   if(knock)fx(a,'fall')
  }
 }
}
export function displace(p,a,dt){
 if(!a.impulse)return
 const [x,y]=a.impulse,f=Math.min(1,dt*15)
 const n=Math.ceil(Math.hypot(x,y)*f/.09)||1
 for(let i=0;i<n;i++){
  const u=a.x+x*f/n,v=a.y+y*f/n
  if(!free(p,u,v))break
  a.x=u;a.y=v
 }
 a.impulse=Math.hypot(x,y)*(1-f)>.01?[x*(1-f),y*(1-f)]:null
}
