import test from 'node:test'
import assert from 'node:assert/strict'
import {attack,aimVector,strike,weapons,weaponVector,sweepAngle,contactTime} from '../src/combat.js'
import {session} from '../src/infected.js'
import {directedInput} from '../src/input.js'
import {healthState} from '../src/figures.js'
import {project} from '../src/camera.js'
import {move} from '../src/world.js'
function duel(count=1){
 const p=session({count});p.x=p.y=16
 return p
}
function place(a,p,dir,d){
 a.x=p.x+dir[0]*d;a.y=p.y+dir[1]*d
}
const noop=()=>{}
for(let id=0;id<5;id++)test(weapons[id][0]+' · 8 directions × 4 views, opposite input during wind-up',()=>{
 for(let q=0;q<4;q++)for(let i=0;i<8;i++){
  const p=duel(2),[a,b]=p.foes
  p.weapon=id===4?1:id
  const x=Math.cos(i*Math.PI/4),y=Math.sin(i*Math.PI/4)
  const dir=aimVector(x,y,q)
  place(a,p,dir,.8);place(b,p,dir,-.8)
  const [u,v]=project(a.x,a.y,q)
  assert.ok(Math.abs(u*y-v*x)<1e-10&&u*x+v*y>0)
  assert.ok(attack(p,id===4,dir))
  assert.ok(!attack(p,false,aimVector(-x,-y,q)))
  const s=p.swing
  move(p,-x,-y,.015,3,q)
  assert.deepEqual(p.face,s.dir)
  p.aimDirection=aimVector(-x,-y,q)
  for(let camera=0;camera<4;camera++){
   const [sx,sy]=weaponVector(s.dir,camera,sweepAngle(s,.5))
   const [ax,ay]=project(p.x+dir[0],p.y+dir[1],camera),[px,py]=project(p.x,p.y,camera)
   assert.ok(Math.abs(sx*(ay-py)-sy*(ax-px))<1e-9)
   assert.ok(sx*(ax-px)+sy*(ay-py)>0)
  }
  for(let step=0;step<24;step++){
   p.face=p.aimDirection
   strike(p,(s.wind+contactTime)/24,noop)
   assert.deepEqual(p.face,s.dir)
  }
  assert.equal(a.hp,a.maxHp-s.power)
  assert.equal(b.hp,b.maxHp)
  assert.ok(!b.impact)
 }
})
test('Motion after confirmation, multi-hit, real damage, refresh, lethal hit and expiry',()=>{
 const p=duel(3),[a,b,c]=p.foes
 for(const z of p.foes)place(z,p,[1,0],.9)
 assert.equal(healthState(a,0),undefined)
 a.hp=a.maxHp=100
 b.hp=11
 attack(p,false,[1,0])
 strike(p,.1,noop);place(c,p,[-1,0],.7)
 for(let i=0;i<10;i++)strike(p,.032,noop)
 assert.equal(healthState(a,.2).fill,.65)
 assert.equal(healthState(a,4),undefined)
 assert.equal(b.impact.damage,11)
 assert.equal(healthState(b,.2).fill,0)
 assert.equal(healthState(b,.49),undefined)
 assert.equal(c.impact,undefined)
 strike(p,.6,noop);p.stats.time=3
 assert.ok(attack(p,false,[1,0]))
 strike(p,.34,noop)
 assert.equal(healthState(a,4).fill,.3)
 assert.ok(healthState(a,6.8).alpha<1)
})
test('Touch jitter, committed drag and joystick reversal',()=>{
 const p=duel(),old=p.face
 assert.equal(directedInput([-7,3],0,old),old)
 const dir=directedInput([-35,0],0,old)
 assert.equal(directedInput([2,1],0,dir),dir)
 attack(p,false,dir)
 for(let i=0;i<20;i++){
  move(p,1,i%2,.016,3,0);strike(p,.016,noop)
  assert.ok(p.face[0]<0&&p.face[1]>0)
 }
})
test('Closed door and wall block the entire active sweep, miss emits swing only',()=>{
 for(const x of [7.5,8.5]){
  const p=duel(),a=p.foes[0],events=[]
  p.x=x;p.y=12.5;place(a,p,[0,-1],1)
  attack(p,false,[0,-1])
  for(let i=0;i<20;i++)strike(p,.025,(_,ev)=>events.push(ev))
  assert.deepEqual(events,['swing']);assert.ok(!a.impact)
 }
})
test('Canvas feedback is tied to confirmed damage, fades, respects walls, levels and switches',async()=>{
 const {infectedSprite}=await import('../src/figures.js')
 const p=duel(),a=p.foes[0]
 const paint=[],labels=[]
 const ctx=new Proxy({fillRect(...args){paint.push(args)},fillText(value){labels.push(value)}},{get:(o,k)=>o[k]??noop})
 globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>noop})})}
 const render=(q,opts={bars:true,impacts:true,particles:1,numbers:true})=>{
  paint.length=labels.length=0
  infectedSprite(ctx,a,0,0,q,1,p,opts)
 }
 try{
  place(a,p,[1,0],1)
  render(0);assert.equal(paint.length,0)
  attack(p,false,[1,0]);strike(p,.34,noop)
  for(let q=0;q<4;q++){
   render(q);assert.deepEqual(labels,[35,35]);assert.equal(paint.length,9)
   render(q,{bars:false,numbers:false,impacts:false});assert.equal(paint.length,0);assert.equal(labels.length,0)
  }
  p.stats.time=.3;render(0);assert.equal(paint.at(-1)[2],10)
  p.stats.time=4.2;render(0);assert.equal(paint.length,0)
  p.stats.time=.1;a.z=1;render(0);assert.equal(paint.length,0)
  a.z=0;a.x=p.x=8.5;a.y=11.5;p.y=12.5;render(0);assert.equal(paint.length,0);assert.equal(labels.length,0)
  p.opened[0]=true;render(0);assert.equal(paint.length,9)
 }finally{delete globalThis.document}
})
