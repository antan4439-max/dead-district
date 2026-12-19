import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,sites,move,use,finishClose,near,free} from '../src/world.js'
import {standard,resolve,rebind,mode,caption} from '../src/actions.js'
import {controls} from '../src/input.js'
test('Open all doors at collision limit from either side or offset, including a running approach',()=>{
 for(const s of sites)for(const side of [-1,1])for(const offset of [0,.15,-.15,.85]){
  const p={...fresh(),x:s.door.x+offset,y:s.door.y+side*.291}
  assert.ok(free(p,p.x,p.y))
  move(p,side,-side,.016,5.3)
  assert.ok(Math.abs(p.y-s.door.y)>.29)
  assert.equal(near(p),s.door)
  const pos=[p.x,p.y]
  assert.equal(use(p,s.door),true);assert.deepEqual([p.x,p.y],pos)
  if(offset<.2){
   for(let i=0;i<4;i++)move(p,side,-side,.016,5.3)
   assert.ok(Math.abs(p.y-s.door.y)<.1)
   assert.equal(use(p,s.door),'pending')
   assert.equal(use(p,s.door),'cancel')
   assert.equal(finishClose(p),undefined)
   assert.equal(use(p,s.door),'pending')
   for(let i=0;i<5;i++)move(p,side,-side,.016,5.3)
   assert.equal(finishClose(p),s.door)
   assert.ok(!free(p,s.door.x,s.door.y))
  }
 }
})
test('Interface follows hardware, explicit choice and last input',()=>{
 assert.equal(mode('auto','',true,true,false),'desktop')
 assert.equal(mode('auto','',true,false,true),'mobile')
 assert.equal(mode('auto','mobile',false,true,false),'mobile')
 assert.equal(mode('desktop','mobile',true,false,true),'desktop')
 assert.equal(mode('mobile','desktop',false,true,false),'mobile')
})
test('Conflicts, fixed alternatives and adaptive captions',()=>{
 const b=standard(),p=fresh(),o=near(p)
 assert.ok(rebind(b,'act','KeyC'));assert.ok(rebind(b,'act','KeyM'))
 assert.equal(rebind(b,'act','KeyF'),'')
 assert.equal(resolve(b,'KeyF'),'act');assert.equal(resolve(b,'KeyE'),undefined)
 assert.equal(caption(o,p,false,b),'[F] Открыть дверь')
 assert.equal(caption(o,p,true,b),'Открыть')
 assert.equal(caption({...o,locked:true},p,false,b),'Дверь заперта')
})
test('Diagonal speed, independent holds, touch toggles and clearing input',()=>{
 globalThis.window={addEventListener(){}}
 const items={},el=id=>items[id]??={firstChild:{style:{}},setPointerCapture(){}}
 const input=controls(el,{bindings:standard(),runToggle:true},()=>{},()=>{})
 input.keys.add('KeyW');input.keys.add('KeyD');input.keys.add('ShiftRight')
 const p={...fresh(),x:15,y:15},m=input.sample()
 move(p,m.h,m.v,.05,5.3);assert.ok(Math.abs(Math.hypot(p.x-15,p.y-15)-.265)<1e-8)
 assert.ok(m.run);input.keys.add('ControlLeft');assert.ok(input.sample().quiet&&!input.sample().run)
 input.keys.delete('ControlLeft');input.keys.delete('ShiftRight')
 assert.equal(input.sample().v,-1)
 items.run.onpointerdown({pointerId:1,preventDefault(){}})
 assert.ok(input.sample().run)
 input.reset();assert.deepEqual(input.sample(),{h:0,v:0,run:false,quiet:false})
})
