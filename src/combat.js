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
export function attack(p,push=false){
 if(p.hp<=0||p.swing)return false
 const id=push?4:p.weapon
 const [,power,reach,wind,recover,cost,kick]=weapons[id]
 if(p.energy<cost)return false
 const force=.55+.45*p.energy/100
 p.swing={initial:p.face,id,power,reach,wind,kick:kick*force,age:0,end:wind+.12+recover/force,hit:new Set()}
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
 s.age+=dt
 if(s.age>=s.end){p.swing=null;return}
 if(s.age<s.wind||s.age>s.wind+.12)return
 if(!s.dir){
  s.dir=p.face;emitNoise(p,'fight',1,5.5,.4);fx(p,'swing')
 }
 p.face=s.dir
 for(const a of p.foes){
  const d=distance(p,a)
  if(!a.hp||s.hit.has(a)||d>s.reach||facing(p,a)<d*.48||!clearPath(p,p,a))continue
  s.hit.add(a)
  a.hp=Math.max(0,a.hp-s.power);a.flash=.16
  const [dx,dy]=toward(p,a)
  a.impulse=[dx*s.kick,dy*s.kick]
  if(!a.hp){a.state='dead';a.timer=.46;p.stats.kills++;fx(a,'fall');continue}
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
