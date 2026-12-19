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
function house(x,y,name,color,furniture,part){
 const id=sites.length
 const site={x,y,name,color,id,part}
 sites.push(site)
 for(let i=0;i<8;i++)for(let j=0;j<7;j++){
  if(j===6&&i===4)site.door=put(x+i,y+j,'door',id)
  else if(!i||!j||i===7||j===6)put(x+i,y+j,'wall',id)
 }
 site.box=put(x+2,y+2,'box',id)
 furniture.forEach(([i,j,t])=>put(x+i,y+j,t,id))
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
export const inside=(s,x,y)=>x>=s.x&&x<s.x+8&&y>=s.y&&y<s.y+7
export const fresh=()=>({x:8.5,y:12.8,opened:[false,false,false,false],found:[false,false,false,false],face:[.7,.7],step:0})
export function free(p,x,y){
 for(const a of [-.21,.21])for(const b of [-.21,.21]){
  if(x+a<.25||y+b<.25||x+a>=size-.25||y+b>=size-.25)return false
  const o=tile(x+a,y+b)
  if(o&&!(o.type==='door'&&p.opened[o.site]))return false
 }
 return true
}
export function move(p,h,v,dt,speed){
 const len=Math.hypot(h,v)
 if(!len)return false
 p.face=[h/len,v/len]
 const k=dt*speed/Math.SQRT2/Math.max(1,len)
 const x=p.x+(h+v)*k,y=p.y+(v-h)*k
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
  if(dist(s.door)<1.55)return s.door
  if(dist(s.box)<1.6&&!p.found[s.id])return s.box
 }
}
export function use(p,o){
 if(!o||o!==near(p))return false
 if(o.type==='box')p.found[o.site]=true
 else {
  if(Math.abs(o.x-p.x)<.72&&Math.abs(o.y-p.y)<.72)return false
  p.opened[o.site]=!p.opened[o.site]
 }
 return true
}
