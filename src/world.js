export const city = [
 ['Парк','Северный','Больничный','Архив','Депо'],
 ['Сосны','Центр','Рынок','Заводы','Гарнизон']
]
export const size=32, cells=new Map(), sites=[], objects=[]
export const tile=(x,y)=>cells.get(Math.floor(x)+size*Math.floor(y))
function put(x,y,type,site){
 const o={x:x+.5,y:y+.5,type,site}
 cells.set(x+y*size,o)
 objects.push(o)
 return o
}
export const thickness=.16
function level(site,z,floor){
 const data={z,floor,edges:[],props:[],actions:[],light:z<0?.48:1,links:[]}
 site.levels.set(z,data)
 for(const side of ['N','S','E','W']){
  const along=side==='N'||side==='S'
  for(let i=0;i<(along?8:7);i++){
   const door=side==='S'&&i===4&&!z
   const o={x:site.x+(along?i+.5:side==='W'?0:8),y:site.y+(!along?i+.5:side==='N'?0:7),
    w:along?1:thickness,d:along?thickness:1,side,z,site:site.id,type:door?'door':(i===2||i===5)&&z>=0?'window':'wall'}
   data.edges.push(o)
   if(door){
    o.reach=1.55;o.jamb=.05;o.locked=false
    data.door=o;data.actions.push(o)}
  }
 }
 return data
}
function house(x,y,name,color,furniture,part){
 const id=sites.length
 const site={x,y,name,color,id,part}
 sites.push(site)
 site.levels=new Map()
 const groundLevel=level(site,0,'concrete')
 if(!id)groundLevel.floor='wood'
 site.door=groundLevel.door
 site.box=put(x+2,y+2,'box',id)
 groundLevel.actions.push(site.box)
 furniture.forEach(([i,j,t])=>put(x+i,y+j,t,id))
 groundLevel.props=objects.filter(o=>o.site===id)
}
house(4,5,'Дом № 8','#9b644e',[[1,4,'bed'],[1,5,'bed'],[5,3,'desk'],[6,3,'desk'],[5,1,'shelf']],'Батарея')
house(19,5,'Аптека','#477f70',[[1,1,'shelf'],[4,1,'shelf'],[5,1,'shelf'],[2,4,'desk'],[3,4,'desk'],[6,2,'shelf']],'Кабель')
house(4,20,'Мастерская','#996d38',[[1,1,'tyre'],[1,4,'tyre'],[5,2,'desk'],[6,2,'desk'],[6,4,'shelf']],'Антенна')
house(19,20,'Радиоузел','#526d83',[[1,1,'shelf'],[4,1,'shelf'],[6,1,'shelf'],[5,4,'desk']],'Передатчик')
for(const [x,y] of [[2,4],[2,9],[3,12],[12,7],[12,2],[6,2],[18,3],[28,6],[29,11],[30,12],[26,2],[2,19],[2,25],[8,29],[12,23],[21,29],[28,25],[29,26],[28,19],[11,30],[2,30],[30,2]])put(x,y,'tree')
for(const [x,y] of [[11,14],[17,9],[25,17],[14,24],[4,17]]){
 put(x,y,'car')
 put(x+1,y,'hood')
}
for(const [x,y] of [[6,13],[20,13],[13,19],[27,18],[9,28],[18,28]])put(x,y,'lamp')
for(const [x,y] of [[4,3],[3,4],[12,8],[12,9],[26,3],[27,6],[1,19],[3,25],[28,24],[29,24],[10,29],[17,28]])put(x,y,'bush')
const home=sites[0]
for(const z of [-1,1]){
 const lv=level(home,z,z<0?'concrete':'wood')
 lv.props.push(...[[2,2,'shelf'],[2,4,z>0?'bed':'tyre'],[4,3,'desk'],[6,1,'shelf']].map(([x,y,type])=>({x:x+4.5,y:y+5.5,type,z,site:0})))
 const link={x:z<0?5.5:10.5,y:6.5,type:'stairs',site:0}
 for(const from of [0,z]){
  const l=home.levels.get(from),stair={...link,z:from,to:from?0:z}
  l.links.push(stair);l.actions.push(stair);l.props.push(stair)
 }
 lv.props=lv.props.filter(o=>o.type==='stairs'||o.x!==link.x||o.y!==link.y)
}
export function rotate(x,y,q){
 return [[x,y],[-y,x],[-x,-y],[y,-x]][(q+4)%4]
}
export function surface(x,y,z=0){
 const s=sites.find(b=>inside(b,x,y))
 if(s)return s.levels.get(z)?.floor||'concrete'
 const a=[Math.floor(x),Math.floor(y)]
 if(a.some(n=>n>=14&&n<=17))return 'asphalt'
 if(a.some(n=>n===13||n===18))return 'paving'
 if(sites.some(b=>Math.floor(x)===b.x+4&&y>=b.y+7&&y<b.y+10))return 'soil'
 return 'grass'
}
export const inside=(s,x,y)=>x>=s.x&&x<s.x+8&&y>=s.y&&y<s.y+7
export const fresh=()=>({x:8.5,y:12.8,z:0,closing:null,opened:[false,false,false,false],found:[false,false,false,false],face:[1,0],step:0})
function overlap(o,x,y){
 return Math.abs(x-o.x)<o.w/2+.21&&Math.abs(y-o.y)<o.d/2+.21
}
function occupied(p,o){return !p.z&&overlap(o,p.x,p.y)||p.foes?.some(a=>a.hp&&!a.z&&overlap(o,a.x,a.y))}
export function finishClose(p){
 if(p.closing==null)return
 const o=sites[p.closing].door
 if(occupied(p,o))return
 p.opened[o.site]=false;p.closing=null
 return o
}
export function free(p,x,y){
 const z=p.z||0
 if(x<.46||y<.46||x>=size-.46||y>=size-.46||z&&!inside(home,x,y))return false
 for(const s of sites){
  if(x<s.x-1||x>s.x+9||y<s.y-1||y>s.y+8)continue
  const l=s.levels.get(z)
  if(!l)continue
  for(const o of l.edges){
   if(o.type==='door'&&p.opened[s.id]){
    if(Math.abs(x-o.x)>o.w/2-o.jamb-.21&&overlap(o,x,y))return false
    continue
   }
   if(overlap(o,x,y))return false
  }
  if(z)return !l.props.some(o=>o.type!=='stairs'&&Math.abs(x-o.x)<.71&&Math.abs(y-o.y)<.71)
 }
 for(const a of [-.21,.21])for(const b of [-.21,.21])if(tile(x+a,y+b))return false
 return true
}
export function move(p,h,v,dt,speed,q=0){
 const len=Math.hypot(h,v)
 if(!len){p.moveDirection=null;return false}
 const [dx,dy]=rotate(h+v,v-h,-q)
 p.moveDirection=[dx/len/Math.SQRT2,dy/len/Math.SQRT2]
 if(!p.swing&&!p.aiming)p.face=p.moveDirection
 const k=dt*speed/Math.SQRT2/Math.max(1,len)
 const x=p.x+dx*k,y=p.y+dy*k
 const before=[p.x,p.y]
 if(free(p,x,p.y))p.x=x
 if(free(p,p.x,y))p.y=y
 const d=Math.hypot(p.x-before[0],p.y-before[1])
 p.step+=d*5
 return d>0
}
export function near(p){
 for(const s of sites){
  const dist=o=>Math.hypot(o.x-p.x,o.y-p.y)
  const lv=s.levels.get(p.z||0)
  if(!lv)continue
  if(p.doors?.[s.id]!==0&&lv.door&&dist(s.door)<s.door.reach)return s.door
  if(!inside(s,p.x,p.y))continue
  const stair=lv.links.find(o=>dist(o)<.94)
  if(stair)return stair
  if(!p.z&&dist(s.box)<1.6&&!p.found[s.id])return s.box
 }
}
export function use(p,o){
 if(!o||o!==near(p))return false
 if(o.type==='stairs'){p.z=o.to;p.x=o.x;p.y=o.y;return true}
 if(o.type==='box')p.found[o.site]=true
 else {
  if(o.locked)return false
  if(p.closing===o.site){p.closing=null;return 'cancel'}
  if(p.opened[o.site]&&occupied(p,o)){p.closing=o.site;return 'pending'}
  p.opened[o.site]=!p.opened[o.site]
 }
 return true
}
