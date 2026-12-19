import {free,size,sites} from './world.js'
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
export const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return [x/d,y/d]}
export const toward=(a,b)=>unit(b.x-a.x,b.y-a.y)
export const facing=(a,b)=>a.face[0]*(b.x-a.x)+a.face[1]*(b.y-a.y)
export function clearPath(p,a,b){
 if(a.z!==b.z)return false
 const steps=Math.ceil(distance(a,b)*7)
 for(let i=1;i<=steps;i++)if(!free(p,a.x+(b.x-a.x)*i/steps,a.y+(b.y-a.y)*i/steps))return false
 return true
}
// Static cardinal graph. Closed leaves remain breachable links, never walkable.
const graphs=new Map()
function graph(z){
 if(graphs.has(z))return graphs.get(z)
 const pass={z,opened:sites.map(()=>true)},nodes=new Map()
 for(let id=0;id<size*size;id++){
  const x=id%size+.5,y=Math.floor(id/size)+.5
  if(free(pass,x,y))nodes.set(id,{x,y,z,id,links:[]})
 }
 for(const a of nodes.values())for(const delta of [1,-1,size,-size]){
  const b=nodes.get(a.id+delta)
  if(!b||distance(a,b)>1||!clearPath(pass,a,b))continue
  const door=!z&&sites.find(s=>s.door.x===a.x&&s.door.y===(a.y+b.y)/2)?.door
  a.links.push({node:b,door})
 }
 graphs.set(z,nodes)
 return nodes
}
export function route(a,b){
 if(a.z!==b.z)return []
 const nodes=graph(a.z)
 function nearest(o){
  let n=nodes.get(Math.floor(o.x)+size*Math.floor(o.y))
  if(n)return n
  for(const v of nodes.values())if(!n||distance(v,o)<distance(n,o))n=v
  return n
 }
 const start=nearest(a),goal=nearest(b),queue=[start],via=new Map([[start,null]])
 for(let i=0;i<queue.length;i++){
  const n=queue[i]
  if(n===goal)break
  for(const {node,door} of n.links)if(!via.has(node)){
   via.set(node,{from:n,door});queue.push(node)
  }
 }
 if(!via.has(goal))return []
 const path=[]
 for(let n=goal;n;n=via.get(n)?.from)path.unshift({x:n.x,y:n.y,z:n.z,door:via.get(n)?.door})
 return path
}
