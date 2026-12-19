import {rotate,size} from './world.js'
export function project(x,y,q){
 const [a,b]=rotate(x-size/2,y-size/2,q)
 return [(a-b)*20,(a+b)*10]
}
export function footprint(o,q){
 const [a,b]=rotate(o.x,o.y,q)
 const w=(q%2?o.d:o.w)??1,d=(q%2?o.w:o.d)??1
 return {o,a,b,left:a-w/2,right:a+w/2,back:b-d/2,front:b+d/2}
}
// Disjoint ground footprints establish dependencies before painting tall sprites.
// Pairs separated in opposite directions have no overlapping projected base.
export function before(a,b){
 return (a.right<=b.left+.001||a.front<=b.back+.001)&&
 !(b.right<=a.left+.001||b.front<=a.back+.001)
}
export function order(items,q){
 const rows=items.map(o=>footprint(o,q)).sort((a,b)=>a.a+a.b-b.a-b.b)
 const result=[],seen=new Set()
 function visit(row){
  if(seen.has(row))return
  seen.add(row)
  for(const other of rows)if(before(other,row))visit(other)
  result.push(row.o)
 }
 rows.forEach(visit)
 return result
}
// Screen-space bounds above each ground anchor, in logical pixels.
const silhouettes={tree:[22,74],wall:[13,42],window:[13,42],door:[16,42],shelf:[16,35],lamp:[5,53],car:[30,29]}
export function coversPlayer(type,dx,dy){
 const bounds=silhouettes[type]
 return !!bounds&&dy>0&&dy<bounds[1]-1&&Math.abs(dx)<bounds[0]+5
}
