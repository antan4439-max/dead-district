import test from 'node:test'
import assert from 'node:assert/strict'
import {sites,use,near,free,move} from '../src/world.js'
import {session,simulate,hear} from '../src/infected.js'
import {distance,route} from '../src/navigation.js'
import {exert} from '../src/combat.js'
import {audio,noise,defaults} from '../src/audio.js'

test('First signal on Standard, continuous movement and sound with live opponents',()=>{
 const p=session(),audioBus=audio(defaults),onNoise=e=>hear(p,e.detail)
 noise.addEventListener('noise',onNoise)
 try{
  for(const id of [0,2,3,1]){
   const site=sites[id]
   for(const node of route(p,{...site.box,z:0})){
    if(node.door&&!p.opened[node.door.site]){
     assert.ok(use(p,node.door));p.revision++;audioBus.action(node.door,p)
    }
    for(let i=0;i<100&&distance(p,node)>.065;i++){
     const x=node.x-p.x,y=node.y-p.y,d=Math.hypot(x,y),phase=Math.floor(p.step/Math.PI)
     p.running=p.energy>30
     move(p,(x-y)/d,(x+y)/d,1/60,p.running?5:3)
     exert(p,1/60,d-distance(p,node),p.running)
     if(Math.floor(p.step/Math.PI)!==phase)audioBus.step(p,p.running?2:1)
     simulate(p,1/60)
     assert.ok(free(p,p.x,p.y)&&p.hp>0)
    }
    assert.ok(distance(p,node)<.07)
   }
   assert.equal(near(p),site.box);use(p,near(p));audioBus.action(site.box,p)
  }
  assert.ok(p.found.every(Boolean))
  const t=p.stats.time
  simulate(p,.02);assert.ok(p.stats.time>t)
 }finally{noise.removeEventListener('noise',onNoise)}
})
