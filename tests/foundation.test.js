import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,sites,free,move,near,use,surface} from '../src/world.js'
import {order,project} from '../src/camera.js'
import {audio,noise,defaults,preferences,save} from '../src/audio.js'
import {controls} from '../src/input.js'
test('Four views retain physical coordinates and screen-relative movement',()=>{
 for(let q=0;q<4;q++)for(const [x,y] of [[15,15],[8.5,9.5]]){
  const p={...fresh(),x,y},[u,v]=project(x,y,q)
  assert.equal(p.x,x);assert.equal(p.y,y)
  move(p,1,0,.03,3,q)
  const [a,b]=project(p.x,p.y,q)
  assert.ok(a>u&&Math.abs(b-v)<1e-8)
  const building={x:8,y:8.5,w:8,d:7},car={x:12,y:14.5,w:2,d:1}
  assert.equal(order([car,building],q)[0],q===0||q===3?building:car)
 }
})
test('Thin walls allow close approach, stairs preserve occupied levels',()=>{
 const p=fresh()
 assert.ok(free(p,4.31,8)&&free(p,3.69,8))
 assert.ok(!free(p,4.28,8)&&!free(p,3.73,8))
 for(const stair of sites[0].levels.get(0).links){
  p.x=stair.x;p.y=stair.y
  assert.ok(use(p,near(p)));assert.equal(p.z,stair.to)
  assert.ok(free(p,p.x,p.y));assert.ok(!free(p,8.5,12.5))
  assert.ok(use(p,near(p)));assert.equal(p.z,0)
 }
})
test('Independent holds, cancellation, priority, pinch and focus reset',()=>{
 const events={},ui={}
 globalThis.window={addEventListener:(name,fn)=>events[name]=fn}
 const el=id=>ui[id]??={firstChild:{style:{}},getBoundingClientRect:()=>({left:0,top:0,width:120,height:120}),setPointerCapture(){}}
 let count=0,z=1
 const input=controls(el,defaults,()=>count++,n=>z=n)
 const down=(name,pointerId,clientX=105)=>ui[name].onpointerdown({target:ui[name],pointerType:'touch',pointerId,clientX,clientY:60,preventDefault(){}})
 down('stick',1);down('run',2);down('act',3);down('quiet',4)
 assert.equal(count,1)
 assert.deepEqual(input.sample(),{h:1,v:0,quiet:true,run:false})
 events.pointerup({pointerId:4});assert.ok(input.sample().run)
 events.pointercancel({pointerId:2});assert.equal(input.sample().h,1);assert.ok(!input.sample().run)
 down('hud',5,200);down('hud',6,300);ui.hud.onpointermove({pointerId:6,clientX:320,clientY:60})
 assert.equal(z,1.2);assert.equal(input.sample().h,1)
 events.lostpointercapture({pointerId:1});assert.equal(input.sample().h,0)
 down('stick',7);input.reset();assert.equal(input.sample().h,0)
})
test('Six materials, independent AI radii, cadence and preferences',()=>{
 const p=fresh(),settings={...defaults,master:0},s=audio(settings),events=[]
 noise.addEventListener('noise',e=>events.push(e.detail))
 for(const m of [0,1,2])s.step(p,m)
 assert.deepEqual(events.map(o=>o.radius),[1.2,4,8])
 const kinds=[[15,15],[13,13],[1,1],[8,12],[8,8],[21,8]].map(([x,y])=>surface(x,y))
 assert.equal(new Set(kinds).size,6)
 const steps=[1.4,3,5.3].map(speed=>{const state={...fresh(),x:14,y:14};for(let i=0;i<60;i++)move(state,1,0,1/60,speed);return Math.floor(state.step/Math.PI)})
 assert.ok(steps[0]<steps[1]&&steps[1]<steps[2])
 const map=new Map()
 globalThis.localStorage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
 save({...settings,angle:3});assert.equal(preferences().angle,3)
})
import {coversPlayer} from '../src/camera.js'
test('A parked car below the player stays opaque where only tall scenery can overlap',()=>{
 assert.equal(coversPlayer('car',0,64),false)
 assert.equal(coversPlayer('tree',0,64),true)
 assert.equal(coversPlayer('car',0,19),true)
 assert.equal(coversPlayer('car',0,-2),false)
})
