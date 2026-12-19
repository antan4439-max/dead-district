import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,sites,free,move,use,finishClose,near,size} from '../src/world.js'
test('Границы и стены',()=>{
 const p=fresh()
 assert.ok(free(p,p.x,p.y))
 for(const xy of [[0,2],[4.1,6],[6.5,7.5],[size,7],[11.5,14.5]])assert.ok(!free(p,...xy))
})
test('Каждая дверь блокирует проход и не закрывается на игроке',()=>{
 for(const s of sites){
 const p=fresh()
 p.x=s.door.x;p.y=s.door.y+1
 assert.ok(!free(p,p.x,p.y-1))
 assert.ok(use(p,near(p)))
 for(let i=0;i<20;i++)move(p,1,-1,1/60,3)
 assert.ok(Math.abs(p.y-s.door.y)<.001)
 assert.equal(use(p,near(p)),'pending');assert.ok(p.opened[s.id]);assert.ok(!finishClose(p))
 p.y-=1
 assert.equal(finishClose(p),s.door)
 assert.ok(!p.opened[s.id])
 }
})
test('Все цели достижимы от старта',()=>{
 const p=fresh(), queue=[[8,13]], visited=new Set()
 p.opened.fill(true)
 for(const [x,y] of queue){
 if(visited.has(x+','+y)||!free(p,x+.5,y+.5))continue
 visited.add(x+','+y)
 p.x=x+.5;p.y=y+.5
 if(near(p)?.type==='box')use(p,near(p))
 queue.push([x-1,y],[x+1,y],[x,y+1],[x,y-1])
 }
 assert.ok(p.found.every(Boolean))
})
