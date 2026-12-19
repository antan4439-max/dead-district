import test from 'node:test'
import assert from 'node:assert/strict'
import {session,simulate,sees,hear,presets} from '../src/infected.js'
import {route,clearPath,distance} from '../src/navigation.js'
import {attack,exert,aimVector,strike} from '../src/combat.js'
import {free,use,near,finishClose,sites} from '../src/world.js'
import {rebind,standard} from '../src/actions.js'

function encounter(n=1){
 const p=session({count:n})
 Object.assign(p,{x:15.5,y:16.5,face:[0,-1]})
 const a=p.foes[0]
 Object.assign(a,{x:15.5,y:15.5,face:[0,1]})
 return [p,a]
}
function tick(p,sec){
 for(let i=0;i<Math.round(sec*50);i++)simulate(p,.02)
}
test('Field of view, stealth, occluders, doors and floors',()=>{
 const [p,a]=encounter()
 a.y=10.5;assert.ok(sees(p,a));p.quiet=true;assert.ok(!sees(p,a))
 p.quiet=false;a.face=[0,-1];assert.ok(!sees(p,a))
 a.face=[0,1];a.x=p.x=8.5;a.y=11;p.y=13
 assert.ok(!sees(p,a));p.opened[0]=true;assert.ok(sees(p,a))
 p.x=a.x=7.5;assert.ok(!sees(p,a))
 a.z=1;assert.ok(!sees(p,a))
 a.z=0;a.x=p.x=11.5;a.y=13;p.y=16;assert.ok(!sees(p,a))
})
test('Noise behind, investigation, fixed source, lost target, search expires',()=>{
 const [p,a]=encounter()
 a.face=[0,-1];p.y=21
 hear(p,{...p,type:'step',intensity:1,duration:.15,radius:8})
 p.x=29;tick(p,.7);assert.equal(a.goal.x,15.5);assert.ok(a.y>15.5)
 tick(p,15);assert.ok(a.memory<=0)
 const [q,b]=encounter();b.y-=3;tick(q,.02);assert.equal(b.state,'alert')
 tick(q,.8);assert.equal(b.state,'chase')
 q.x=29;tick(q,.35);assert.equal(b.state,'last');assert.equal(b.goal.x,15.5)
})
test('Sleeping, floors and sound insulation',()=>{
 const [p,a]=encounter();a.state='sleep';p.quiet=true
 tick(p,.4);assert.equal(a.state,'sleep')
 hear(p,{...p,z:1,intensity:1,radius:8,duration:.3})
 tick(p,.4);assert.equal(a.state,'sleep')
 hear(p,{...p,intensity:1,radius:8,duration:.3})
 tick(p,.4);assert.equal(a.state,'rise')
 const prev=a.y;p.z=1;tick(p,2);assert.equal(a.z,0);assert.equal(a.y,prev)
})
test('Pursuit through doorway, safe close, repeated blows, breach',()=>{
 const [p,a]=encounter()
 p.x=a.x=8.5;p.y=11.4;a.y=13.2;a.face=[0,-1];p.opened[0]=true
 tick(p,.1);assert.equal(a.state,'alert')
 a.y=12.1;assert.equal(use(p,near(p)),'pending')
 a.y=12.7;assert.ok(finishClose(p));p.revision++
 assert.ok(!free(p,8.5,12))
 tick(p,4);assert.ok(p.doors[0]<9&&p.doors[0]>0);assert.ok(a.y>=12.29)
 p.y=10;tick(p,18);assert.equal(p.doors[0],0);assert.ok(free(p,8.5,12));assert.ok(a.y<12.29)
 assert.equal(near(p),undefined)
})
test('Obstacle detours and reachable objectives through door links',()=>{
 const [p,a]=encounter()
 for(const s of sites){
  const path=route(p,{...s.box,z:0})
  assert.ok(path.some(v=>v.door===s.door))
  p.opened[s.id]=true
  for(let i=1;i<path.length;i++)assert.ok(clearPath(p,path[i-1],path[i]))
  const end=path.at(-1);p.x=end.x;p.y=end.y
  assert.ok(use(p,near(p)))
 }
 assert.ok(p.found.every(Boolean))
 Object.assign(a,{x:11.5,y:13.5})
 const end={x:11.5,y:16.5,z:0}
 assert.ok(route(a,end).length>4)
 hear(p,{...end,radius:9,duration:.4,intensity:1});tick(p,6)
 assert.ok(a.y>15)
})
test('Attack arcs, once per swing, damage, death and no hits across barriers',()=>{
 const [p,a]=encounter();assert.ok(attack(p));assert.ok(!attack(p))
 tick(p,.2);assert.equal(a.hp,70);tick(p,.2);assert.equal(a.hp,35)
 tick(p,.6);assert.ok(attack(p));tick(p,.4);assert.equal(a.state,'dead');assert.equal(p.stats.kills,1)
 for(const [x,y,z] of [[15.5,17,0],[15.5,13,0],[15.5,15,1],[8.5,11.4,0],[7.5,11.4,0]]){
  const [q,b]=encounter();Object.assign(b,{x,y,z});if(x<10){q.x=x;q.y=12.5}
  attack(q);strike(q,.28,()=>{});assert.equal(b.hp,70)
 }
})
test('Push, fall, recovery, limited energy and collision-safe impulse',()=>{
 const [p,a]=encounter()
 attack(p,true);tick(p,.4);assert.equal(a.state,'down');assert.ok(a.y<15)
 tick(p,2.4);assert.notEqual(a.state,'down')
 a.x=p.x=8.5;p.y=13.5;a.y=12.6
 attack(p,true);tick(p,.5);assert.ok(a.y>=12.29)
 exert(p,.1,10,true);const e=p.energy;exert(p,1,0,false);assert.ok(p.energy>e)
 p.swing=null;p.energy=1;assert.ok(!attack(p))
})
test('Group pursuit, damage on impact only, death freezes clock',()=>{
 const [p,a]=encounter(3);Object.assign(p.foes[1],{x:16,y:15})
 tick(p,.3);assert.equal(p.hp,100)
 tick(p,2);assert.ok(p.hp>0&&p.hp<100);assert.ok(distance(a,p.foes[1])>.1)
 tick(p,20);assert.equal(p.hp,0);const time=p.stats.time;tick(p,1);assert.equal(time,p.stats.time)
})
test('Aim follows view and new commands rebind',()=>{
 for(let q=0;q<4;q++)assert.ok(Math.abs(aimVector(1,0,q)[0])>.7)
 const b=standard()
 for(const [k,v] of [['attack','KeyI'],['push','KeyO'],['stance','KeyL']])assert.equal(rebind(b,k,v),'')
})
test('Reproducible safe spawns and 120 seconds on 50-agent map',()=>{
 assert.equal(session(presets['Без угроз']).foes.length,0)
 const p=session({count:50,fast:false,sleep:false})
 assert.equal(p.foes.length,50)
 assert.ok(p.foes.every(a=>a.type==='walker'&&(a.z||distance(p,a)>=6)))
 for(let i=0;i<3600;i++){
  p.hp=100;simulate(p,1/30)
  if(i%30===0)for(const a of p.foes)assert.ok(free({...p,z:a.z},a.x,a.y))
 }
})
