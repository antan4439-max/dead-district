import {weapons,weaponVector,sweepAngle,swingPhase,contactTime} from './combat.js'
import {infectedSprite} from './figures.js'
import {sites,size,objects,inside,rotate,surface} from './world.js'
import {project,order,footprint,before,coversPlayer} from './camera.js'
const canvas=document.querySelector('canvas'), main=canvas.getContext('2d')
let c=main, W,H,X,Y,seed=42,zoomed=1,scene
const sprites=new Map(), fade=[1,1,1,1]
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
const round=n=>Math.round(n*2)/2
function rect(x,y,w,h,color){
 c.fillStyle=color;c.fillRect(round(x),round(y),w,h)
}
function line(x,y,a,b,color,width=.5){
 const n=Math.ceil(Math.max(Math.abs(x-a),Math.abs(y-b))*2)||1
 for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,width,width,color)
}
function poly(color,...pts){
 c.fillStyle=color;c.beginPath()
 for(let i=0;i<pts.length;i+=2)c.lineTo(round(pts[i]),round(pts[i+1]))
 c.closePath();c.fill()
}
function block(x,y,a,b,h,top,l,r){
 const i=x+a,j=y+a/2,k=x-b,m=y+b/2,u=i-b,v=j+b/2
 poly(l,k,m-h,u,v-h,u,v,k,m)
 poly(r,i,j-h,u,v-h,u,v,i,j)
 poly(top,x,y-h,i,j-h,u,v-h,k,m-h)
}
const cube=(x,y,w,h,t,l,r)=>block(x,y-w/2,w,w,h,t,l,r)
function texture(w,h){
 const buffer=document.createElement('canvas')
 buffer.width=w*2;buffer.height=h*2
 c=buffer.getContext('2d');c.scale(2,2);c.imageSmoothingEnabled=false
 return buffer
}
const colors={paving:'#797d76',grass:'#48563d',soil:'#715e47',asphalt:'#464b4f',wood:'#83644a',concrete:'#747a77'}
// A single atlas keeps unique procedural detail without four full terrain canvases.
// Rotation only affects paving/floors and painted road stripes.
const patches=new Map(),layers=new Map(),views=new Map()
const pages=[]
function terrain(q){
 if(layers.has(q))return layers.get(q)
 const rows=[]
 for(let i=0;i<size;i++)for(let j=0;j<size;j++){
  const [x,y]=project(i+.5,j+.5,q),kind=surface(i+.5,j+.5)
  const variant=kind==='asphalt'?(i===15||j===15?q:0):kind==='grass'||kind==='soil'?0:q%2
  const key=(i*size+j)*4+variant
  if(!patches.has(key)){
   const n=patches.size
   patches.set(key,{page:n>>6,sx:(n%8)*84,sy:((n>>3)%8)*44,ready:false})
  }
  rows.push({i,j,x,y,q,kind,patch:patches.get(key)})
 }
 layers.set(q,rows)
 return rows
}
function bake({i,j,x,y,q,kind,patch}){
 if(patch.ready)return
 if(!pages[patch.page]){
  const img=texture(8*42,8*22)
  pages[patch.page]={img,ctx:c}
 }
 c=pages[patch.page].ctx
 seed=31+i*3845+j*225
 c.save();c.translate(patch.sx/2+21,patch.sy/2+11)
  poly(colors[kind],0,-10.25,20.5,0,0,10.25,-20.5,0);c.clip()
  rect(-20,-10,40,20,'rgba(9,17,22,'+rnd()*.13+')')
  for(let n=0;n<94;n++){
   const a=rnd()*40-20,b=rnd()*20-10
   rect(a,b,.5+rnd()*2,.5,rnd()<.54?'#141c233d':'#dfdbae36')
  }
  if(kind==='grass'){
   for(let n=0;n<26;n++){
    const a=rnd()*32-16,b=rnd()*16-8
    line(a,b,a+rnd()*2-1,b-rnd()*3,['#859052','#263727','#637142','#43572f'][n%4])
   }
  }else if(kind==='asphalt'){
   if(rnd()<.21)for(let k=0;k<8;k++)line(k*2-8,Math.sin(k)*2,k*2-6,Math.sin(k+1)*2,'#30353a')
   const cross=i>=14&&i<=17&&j>=14&&j<=17
   if(!cross&&(i===15&&j%2||j===15&&i%2)){
    const [a,b]=project(i+.5+(i===15?.5:0),j+.5+(j===15?.5:0),q)
    const [u,v]=project(i+.5+(i===15?.5:.37),j+.5+(j===15?.5:.37),q)
    line(2*a-u-x,2*b-v-y,u-x,v-y,'#c7af78',1.5)
   }
   if(rnd()<.26){rect(1,1,3,2,'#bebba3');rect(-3,-4,1,2,'#95805b')}
  }else if(kind!=='soil'){
   const k=q%2?-1:1
   for(let r=-10;r<11;r+=kind==='wood'?2.5:10){
    line(-20,r-10*k,20,r+10*k,'#1c282958')
    line(-20,r-10*k+.5,20,r+10*k+.5,'#dfd1a42b')
   }
   line(0,10,20*k,0,'#1b242c88')
  }
 c.restore();c=main;patch.ready=true
}
function paintFloor(a,b,q){
 const rows=terrain(q)
 // Finish all writes before sampling any page to avoid copy-on-write snapshots.
 for(const row of rows){
  if(row.patch.ready)continue
  const x=a+row.x,y=b+row.y
  if(x>=-21&&x<=W+21&&y>=-11&&y<=H+11)bake(row)
 }
 for(const row of rows){
  const x=a+row.x-21,y=b+row.y-11
  if(x>W||y>H||x< -42||y< -22)continue
  c.drawImage(pages[row.patch.page].img,row.patch.sx,row.patch.sy,84,44,x,y,42,22)
 }
}
let warmCursor=0
function warm(p,q){
 if(warmCursor>=4*size*size)return
 const until=performance.now()+1.6
 // Prioritize the neighbouring views near the current player before distant streets.
 if(warmCursor===0&&!warm.queue){
  warm.queue=[]
  for(const delta of [2,-1,1]){
   const view=(q+delta+4)%4
   const [u,v]=project(p.x,p.y,view)
   for(const row of terrain(view)){
    if(Math.abs(row.x-u)<W*.5+22&&Math.abs(row.y-v)<H*.6+12)warm.queue.push(row)
   }
  }
 }
 while(warm.queue?.length){
  bake(warm.queue.pop())
  if(performance.now()>until)return
 }
 do{
  const cursor=warmCursor++,view=Math.floor(cursor/(size*size))
  bake(terrain(view)[cursor%(size*size)])
 }while(warmCursor<4*size*size&&performance.now()<until)
}
function foliage(x,y,shrub){
 if(!shrub){
  for(let i=0;i<6;i++)line(x-3+i,y,x-2+i*.75,y-49,['#463127','#806043','#64452e','#49382d','#332c25','#272320'][i],1.2)
  for(let i=-1;i<2;i+=2)line(x,y-17,x+i*11,y-34,'#47342a',1.6)
 }
 const r=shrub?.61:1
 for(let i=0;i<12;i++){
  const a=x+Math.sin(i*4)*11*r,b=y-(shrub?5:34)-i*(shrub?.7:2.7)
  for(let j=0;j<125;j++){
   const u=rnd()*22-11,v=rnd()*18-9
   if(u*u+v*v>96)continue
   const shade=Math.min(6,Math.floor((9-v)/5+rnd()*2+i/7))
   rect(a+u*r,b+v*r,1.5+rnd()*2,1.5,['#172b25','#23372b','#304735','#425936','#576b3e','#70804b','#92944e'][shade])
  }
 }
}
function wall(o,x,y,p,q){
 const s=sites[o.site], along=(o.w>o.d)!==!!(q%2)
 const k=along?1:-1,door=o.type==='door'
 c.save();c.translate(x,y);c.scale(k,1)
 if(door&&p.opened[o.site]){
  block(-10,-5,2,3,35,'#b09876','#715642','#493e30')
  block(10,5,2,3,35,'#b09876','#715642','#493e30')
  block(-10,-37,22,3,3,'#c2af8e','#736659','#554936')

  c.restore();return
 }
 block(-10,-6,20,3.2,36,'#c3b796','#695949','#60594d')
 c.transform(1,.5,0,1,-11,-4)
 rect(0,-36,20,36,along?'#756d60':'#988a72')
 rect(0,-35,20,3,'#302d2655');rect(0,-4,20,4,'#4e4b43')
 for(let j=0;j<9;j++){
  rect(0,-j*4,20,.5,'#191d2138')
  rect(j%2?4:14,-j*4-4,.5,4,'#171c241f')
 }
 for(let i=0;i<48;i++)rect(20*rnd(),-34*rnd(),.5+rnd()*2,.5,rnd()<.5?'#ede7c328':'#1c241d33')
 if(door||o.type==='window'){
  rect(1,-31,18,door?31:21,'#342f28')
  rect(2,-30,16,door?30:19,door?s.color:'#c2b18e')
  rect(3,-29,14,door?11:16,'#19282e')
  poly('#526669',3,-29,15,-29,3,-20);poly('#384c52',17,-26,17,-19,8,-19)
  rect(3,-24,14,.8,'#827c64');rect(9,-29,1,door?11:16,'#92866e')
  if(door){
   rect(4,-16,12,13,'#231d233f');rect(5,-15,10,11,s.color)
   rect(14,-15,1,4,'#332c29');rect(13,-14,3,1,'#e1bd78')
  }else{
   rect(0,-12,20,2,'#d4c197')
   line(11,-22,14,-19,'#9baca4');line(14,-19,13,-15,'#96a799')
  }
 }
 c.restore()
}
function sedan(x,y,q,paint){
 c.save();c.translate(x,y)
 if(q%2)c.scale(-1,1)
 const front=q<2

 const body=paint?'#8f5040':'#526e72',edge=paint?'#c47a56':'#859b98'
 poly('#111a2099',-33,-4,-12,-15,33,6,12,17)
 // Axles share a single sprite anchored at the centre of both parking cells.
 poly('#25272a',-29,-14,-8,-24,29,-5,29,6,11,15,-29,-5)
 poly(body,-29,-16,-11,-25,29,-5,11,4,11,13,-29,-7)
 poly(edge,-29,-16,-11,-25,29,-5,11,4)
 poly('#2a3942',-23,-14,-16,-20,1,-11,6,-1)
 poly('#29404a',-16,-20,1,-11,18,-19,1,-27)
 poly(edge,-16,-21,0,-29,16,-21,0,-13)
 poly('#57717b',0,-13,16,-21,23,-10,6,-1)
 poly('#354952',1,-12,16,-19,20,-11,6,-4)
 line(-22,-14,5,0,'#cfbe9d',1);line(-9,-17,-10,-8,body,1.5)
 line(5,0,22,-9,body,1)
 for(const a of [-20,3]){
  const b=a*.5+7
  for(const [r,col] of [[5,'#151c21'],[3.6,'#303336'],[2.5,'#85857a'],[1,'#404345']]){
   for(let i=-r;i<=r;i+=.5){const w=Math.sqrt(r*r-i*i)*.79;rect(a-w,b+i,w*2,.75,col)}
  }
 }
 c.transform(1,.5,0,1,-29,-16)
 for(const a of [6,18,31])rect(a,1,.5,8,'#30292c')
 for(const a of [9,20])rect(a,2,3,.8,'#ded1ae')
 rect(13,9,13,1,'#201e2199');rect(32,-2,4,2,'#252629')
 for(let i=0;i<20;i++)rect(rnd()*38,rnd()*7,1,.5,'#633c3199')
 c.restore()
 c.save();c.translate(x,y);if(q%2)c.scale(-1,1)
 c.transform(1,-.5,0,1,11,4)
 rect(0,0,18,9,'#433936');rect(0,0,18,1,edge)
 rect(1,2,4,2,front?'#f3d9a1':'#ad3827');rect(13,2,4,2,front?'#bdaa82':'#c84632')
 for(let j=0;j<3;j++)rect(6,2+j*1.3,6,.6,'#1c2528')
 rect(-1,7,20,2,'#777870');rect(6,6,6,2,'#c2b99b');c.restore()
}
function prop(o,x,y,p,q){
 seed=Math.floor(o.x*411+o.y*93)
 if(o.side)return wall(o,x,y,p,q)
 const [u,v]=project(16.45,16.15,q)
 poly('#0f171c66',x-14,y,x,y-7,x+14+u,y+v,x+u,y+7+v)
 switch(o.type){
 case 'tree':case 'bush':return foliage(x,y,o.type==='bush')
 case 'lamp':{
  cube(x,y,5,6,'#626458','#353c3a','#222d32');rect(x-1,y-50,3,47,'#293338')
  rect(x-1,y-49,.5,43,'#927f62')
  line(x,y-48,x+u*1.6,y-51+v*1.6,'#444a46',1.8)
  const a=x+u*1.6,b=y-51+v*1.6
  rect(a-4,b-1,8,2,'#262d30');rect(a-3,b+1,6,1.5,'#ffdd9e')
  glow(a,b+2,21,'#ffbf604d');break
 }
 case 'car':return sedan(x,y,q,Math.floor(o.y)%2)
 case 'stairs':
  for(let n=0;n<7;n++){
   const [a,b]=project(16,16+(n-3)*.125,q)
   block(x+a-8,y+b-4,q%2?2.5:16,q%2?16:2.5,o.to>o.z?n*2+1:1,o.to>o.z?'#ac9473':['#ae9574','#948067','#7a6854','#665748','#504439','#382f29','#241f1c'][n],'#60412e','#715742')
  }
  rect(x-5,y-25,10,10,'#142326');line(x-3,y-20,x,y-(o.to>o.z?23:17),'#ffc369',1)
  line(x+3,y-20,x,y-(o.to>o.z?23:17),'#ffc369',1);break
 case 'shelf':
  cube(x,y,16,27,'#977859','#644b39','#4b392f')
  c.save();c.translate(x,y);if(q===1||q===2)c.scale(-1,1)
  if(q===0||q===3)for(let i=0;i<3;i++)for(let j=0;j<6;j++){
   rect(-15+j*2.4,-25+i*8+j*1.2,2,5,['#b7b28a','#754839','#69827c','#4f3732'][Math.floor(rnd()*4)])
   rect(-15+j*2.4,-24+i*8+j*1.2,1.5,.5,'#e1c89d')
  }
  for(let j=0;j<4;j++)line(0,-20+j*4,15,-27.5+j*4,'#291e1c88')
  c.restore();break
 case 'box':
  cube(x,y,14,11,'#aa8046','#84602d','#614525')
  for(const a of [-1,1]){
   line(x,y-5,x+a*13,y-11.5,'#4d412d',1)
   rect(x+10*a,y-9.5,1.5,10,'#403d33')
  }
  rect(x-2,y-7,4,4,'#312920');rect(x-1,y-6,2,1,'#eab967');break
 case 'bed':
  cube(x,y,19,8,'#9b9686','#736650','#584e40');cube(x,y-8,17,2,'#5e7d79','#425b57','#324e50')
  if(o.y<10){const [a,b]=project(16,15.77,q);cube(x+a,y+b-10,8,3,'#c7c2ae','#a29682','#958975')}
  break
 case 'tyre':cube(x,y,13,8,'#414544','#22292a','#182126');cube(x,y-8,6,1,'#161b1f','#222','#333');break
 default:
  for(const i of [-1,1])rect(x+i*14,y-10,2,11,'#3a302a')
  cube(x,y-9,18,3,'#90684c','#573d2c','#44312a')
  poly('#d6c6a4',x-9,y-12,x-2,y-16,x+4,y-13,x-3,y-9)
  rect(x+6,y-18,3,5,'#898879');rect(x+6,y-18,3,1,'#25272a')
 }
}
function glow(x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#efaa5100');rect(x-r,y-r,2*r,2*r,g)
}
function marker(x,y,t){
 y+=round(2*Math.sin(t*3))
 glow(x,y,16,'#ffb13c88');poly('#ffd578',x-4,y,x,y-5,x+4,y,x,y+5);rect(x-1,y-2,2,4,'#5d411e')
}
const outfit={jacket:'#b5552d',hair:'#483127',pack:'#606748'}
function hero(p,moving,quiet,t,q,settings){
 const [fx,fy]=rotate(...p.face,q),back=fx+fy<-.25
 c.save();c.translate(X,Y)
 if(p.hp===0)c.rotate(Math.min(1,p.dying/.5)*1.48)
 if(p.flash>0)c.translate(Math.sin(t*90)*1.2,0)
 if(fx-fy< -1e-8)c.scale(-1,1)
 const swing=moving?Math.sin(p.step):0
 poly('#0c161da8',-9,0,0,-4,10,0,0,4)
 for(const i of [-1,1]){
  const u=i*(2.5+swing*2.5),lift=Math.max(0,i*swing)*2
  poly('#18252c',i*2-2.5,-14,i*2+2.5,-14,u+2,-1-lift,u-2,-1-lift)
  line(i*2,-11,u,-4-lift,'#445056',2)
  rect(u-1,-6-lift,3,1,'#313e42')
  rect(u-2,-3-lift,5,3,'#231e1c');rect(u-2,-1-lift,6,1.5,'#0e171c')
  rect(u+.5,-2-lift,3,.8,'#746354')
 }
 c.translate(quiet?1:0,quiet?3:moving?Math.abs(swing):Math.sin(t*2)*.5)
 poly('#1a2226',-6,-23,0,-26,6,-23,5,-11,-5,-11)
 rect(-4,-23,9,11,outfit.jacket);rect(-4,-14,9,2,'#7e3828')
 rect(2,-23,1,10,'#eb9054');rect(-3,-13,7,.5,'#f49b5c')
 rect(-4,-24,8,2,'#623c30')
 rect(3,-21,2.5,8,'#7f402c')
 if(back||Math.abs(fx-fy)>.6){
  const u=back?-4:-7
  rect(u,-23,8,12,'#202822');rect(u+.5,-22,6.5,9,outfit.pack)
  rect(u+1,-18,5,4,'#424d36');rect(u+1,-19,5,1,'#91906a')
  for(let i=1;i<7;i+=4)rect(u+i,-21,1,4,'#302e24')
 }else rect(-3,-22,1.5,8,'#393931')
 const arm=-4-swing*3
 if(p.swing?.id!==4){
 line(-4,-22,arm,-16,'#7f3928',3);line(-4,-22,arm,-17,'#d26734',2)
 rect(arm,-15,3,2,'#432b21');rect(arm+.5,-13,2.5,2.5,'#c08661')
 }
 c.translate(quiet?1:0,0)
 rect(-3,-32,8,8,'#2b211d')
 if(!back){
  const shift=Math.abs(fx-fy)>.6?1:0
  rect(-2+shift,-30,6.5,6,'#c38b65');rect(1+shift,-29,3.5,4,'#e1ab79')
  rect(3+shift,-28,1,1,'#27242a');if(!shift)rect(-1,-28,1,1,'#242229')
  rect(1+shift,-25,3,1,'#804e39');rect(-2,-24.5,5,1,'#7a4d39')
 }
 rect(-3.5,-32,8,3,outfit.hair);rect(-2.5,-33,6,2,'#614331')
 rect(-3.5,-30,2,4,'#30241e')
 for(let i=0;i<5;i++)rect(-2+i,-32+(i%2)*.5,.5,1.5,'#936949')
 rect(-2,-27,1.5,2,'#ae7953')
 if(p.weapon!==undefined)wield(p,q,fx-fy< -1e-8?-1:1,settings)
 c.restore()
}
export function cursorDelta(x,y){
 // Convert CSS pixels to the same logical coordinates used for the torso.
 return [x*W/innerWidth-X,y*H/innerHeight-Y+16]
}
function wield(p,q,mirror,settings){
 const s=p.swing,id=s?.id??p.weapon,dir=s?.dir??p.face
 const [span,weight,shade]=trailStyle[id]
 const phase=s?swingPhase(s):0
 const ease=n=>n*n*(3-2*n)
 const drawBack=s?ease(Math.min(1,s.age/s.wind)):0
 const rest=s?ease(Math.max(0,(s.age-s.wind-contactTime)/(s.end-s.wind-contactTime))):0
 const idle=p.aiming?0:.78*mirror
 const angle=s?sweepAngle(s,phase)*drawBack*(1-rest)+idle*(1-drawBack+rest):idle
 const length=s?s.reach:weapons[id][2]
 const thrust=id===4||id===0
 const amount=thrust?.68+.32*Math.sin(phase*Math.PI):1
 const extend=(.77+.23*drawBack*(1-rest))*amount
 // World arc shared with the collision test, then projected into the mirrored body frame.
 function tip(at,scale){
  const [dx,dy]=weaponVector(dir,q,at)
  const k=length*scale*.51
  return [dx*mirror*k,dy*k]
 }
 const [tx,ty]=tip(angle,extend)
 c.save();c.translate(0,-19)
 if(settings.trails&&s&&s.age>=s.wind&&s.age<s.wind+contactTime+.09){
  const decay=1-Math.max(0,s.age-s.wind-contactTime)/.09
  const head=phase+Math.max(0,s.age-s.wind-contactTime)/contactTime
  for(let i=0;i<24;i++){
   const k=head-span*i/24
   if(k<0||k>1)continue
   const [u,v]=tip(sweepAngle(s,k),thrust?.68+.32*Math.sin(k*Math.PI):1)
   c.globalAlpha=shade*decay*(1-i/24)
   rect(u,v,weight,weight,'#f1eee0')
   if(id===4)rect(u-5,v+1,weight,weight,'#f1eee0')
   else if(!thrust)rect(u*.88,v*.88,.8,.8,'#e1e7e4')
  }
  c.globalAlpha=1
 }
 const dist=Math.hypot(tx,ty)||1,grip=thrust?Math.max(0,dist-2):Math.min(8,dist*.4)
 const x=tx*grip/dist,y=ty*grip/dist
 if(id===4){
  line(-4,0,x-5,y+1,'#b55a35',2.8)
  rect(x-5,y+1,2.5,2.5,'#dc9f6b')
 }
 line(2,0,x,y,'#683523',3);line(2,0,x,y,'#c76a3d',2)
 if(!thrust){
  const col=['','#bb8654','#9dadae','#a27854'][id]
  line(x,y,tx,ty,'#262424',2)
  line(x,y,tx,ty,col,1.3)
  if(id===1)line((tx+x)/2,(ty+y)/2,tx,ty,col,2.5)
  if(id===2)line(x,y,tx,ty,'#c3d0d0',.6)
  if(id===3)line(tx+ty*3/dist,ty-tx*3/dist,tx-ty*3/dist,ty+tx*3/dist,'#9b9e99',2.5)
 }
 rect(x-.5,y-.5,3,3,'#c38b65')
 c.restore()
 if(p.aiming||s){
  const [u,v]=weaponVector(dir,q)
  rect(mirror*u*length-1,v*length-1,2,2,'#ffcb78')
 }
}
const trailStyle=[[.32,.9,.28],[.86,1.4,.51],[.72,1.9,.65],[.54,1.3,.52],[.38,1.1,.37]]
function roof(s,q){
 const w=q%2?140:160,d=q%2?160:140
 const x=(d-w)/2,y=-(w+d)/4-36
 block(x,y,w,d,5,'#485050','#302f2a','#242c30')
 for(let i=0;i<w;i+=10){
  block(x+i,y-5+i/2,10,d,1,i%20?'#535858':'#595e5b','#443e38','#373f42')
  line(x+i,y-6+i/2,x+i-d,y-6+i/2+d/2,'#868980')
 }
 seed=s.id+44
 for(let i=0;i<180;i++){
  const a=rnd()*w,b=rnd()*d
  rect(x+a-b,y-6+(a+b)/2,1+rnd()*3,.5,'#282d304c')
 }
 const [a,b]=project(15,14,q)
 cube(a,b-42,24,7,'#8e928a','#5f645f','#41474a')
 for(let i=0;i<6;i++)line(a-16+i*3,b-50+i*1.5,a-6+i*3,b-55+i*1.5,'#343f43',1.5)
}
// The leaf is visual only. The opening and jambs own physical collisions.
const swings=new Float32Array(sites.length)
function leaf(o,x,y,q,amount){
 const [a,b]=project(16.45,16,q)
 const [u,v]=project(16.45-.9*Math.cos(amount*Math.PI/2),16+.9*Math.sin(amount*Math.PI/2),q)
 const l=x+a,r=x+u,base=y+b,end=y+v
 poly(sites[o.site].color,l,base,l,base-31,r,end-31,r,end)
 line(l,base-31,r,end-31,'#af987b',1)
 line(r,end-31,r,end,'#392c25',1)
 line(l,base-16,r,end-16,'#54342daa',1)
 rect(r-1,end-14,2,2,'#daa557')
}
function sprite(o,x,y,p,q){
 const roofed=o.type==='roof'
 const plant=o.type==='tree'||o.type==='bush'
 const id=roofed?'roof'+o.site:o.type==='door'?'door'+o.site+(swings[o.site]>.001):o.side?o.side+o.type+o.site:[o.type,o.x,o.y,o.z,o.to].join('/')
 const key=(plant?'plant':q)+':'+id
 const w=roofed?316:o.side?56:80,h=roofed?184:plant?98:80,top=roofed?130:plant?80:60
 if(!sprites.has(key)){
  const img=texture(w,h)
  c.translate(w/2,top)
  if(roofed)roof(sites[o.site],q)
  else if(plant)foliage(0,0,o.type==='bush')
  else if(o.type==='door')wall(o,0,0,{opened:swings},q)
  else prop(o,0,0,p,q)
  c=main;sprites.set(key,img)
 }
 if(plant){
  const [u,v]=project(16.45,16.15,q)
  poly('#0f171c66',x-14,y,x,y-7,x+14+u,y+v,x+u,y+7+v)
 }
 c.drawImage(sprites.get(key),round(x-w/2),round(y-top),w,h)
}
function prepare(q,z){
 const key=q+4*z
 if(views.has(key)){scene=views.get(key);return}
 const cached=items=>order(items,q).map(o=>{
  const [u,v]=project(o.x,o.y,q)
  return {...o,u,v,bounds:footprint(o,q)}
 })
 const exterior=z?[]:objects.filter(o=>o.site===undefined&&o.type!=='hood').map(o=>o.type==='car'?{...o,x:o.x+.5,w:2,d:1}:o)
 for(const s of sites){
  const l=s.levels.get(z)
  if(!l)continue
  const items=cached([...l.props,...l.edges])
  exterior.push({type:'house',x:s.x+4,y:s.y+3.5,w:8,d:7,site:s.id,items})
 }
 scene={q,z,items:cached(exterior)};views.set(key,scene)
}
export function resize(zoom=1){
 zoomed=zoom
 const scale=Math.max(1.35,Math.min(innerHeight/220,innerWidth/425))*zoom
 W=Math.round(innerWidth/scale);H=Math.round(innerHeight/scale)
 canvas.width=W*2;canvas.height=H*2
 c.scale(2,2);X=round(W/2);Y=round(H*.56);c.imageSmoothingEnabled=false
}
export function draw(p,t,moving,quiet,settings,dt){
 const q=settings.angle
 for(let i=0;i<swings.length;i++)swings[i]=Math.max(0,Math.min(1,swings[i]+(p.opened[i]?1:-1)*dt*7))
 if(!scene||scene.q!==q||scene.z!==p.z)prepare(q,p.z)
 if(Math.abs(settings.zoom-zoomed)>.012)resize(settings.zoom)
 const [px,py]=project(p.x,p.y,q),a=round(X-px),b=round(Y-py)
 rect(0,0,W,H,'#19252a')
 warm(p,q)
 if(!p.z)paintFloor(a,b,q)
 else{
  const [u,v]=project(8,8.5,q)
  const x=a+u,y=b+v
  for(let i=4;i<12;i++)for(let j=5;j<12;j++){
   const [f,g]=project(i+.5,j+.5,q)
   cube(a+f,b+g,20,.5,p.z<0?'#545958':'#836953','#343535','#343535')
  }
  glow(x,y,96,p.z<0?'#ecd48833':'#f0c69922')
 }
 const current=sites.find(s=>inside(s,p.x,p.y))
 const player=footprint({...p,w:.4,d:.4},q)
 const actors=new Map()
 for(const a0 of p.foes||[]){
  if(a0.z!==p.z)continue
  const [u,v]=project(a0.x,a0.y,q),x=a+u,y=b+v
  if(x< -40||x>W+40||y< -40||y>H+60)continue
  const room=sites.find(s=>inside(s,a0.x,a0.y))||null
  if(!actors.has(room))actors.set(room,[])
  const f=footprint({x:a0.x,y:a0.y,w:.4,d:.4},q)
  actors.get(room).push({a0,x,y,f,depth:f.a+f.b})
 }
 function paint(rows,withHero,s=null){
  const crowd=actors.get(s)||[]
  if(withHero&&crowd.length)crowd.push({f:player,depth:player.a+player.b})
  const buckets=new Map()
  for(const item of crowd.sort((l,r)=>l.depth-r.depth)){
   let slot=0
   for(let i=0;i<rows.length;i++)if(before(rows[i].bounds,item.f))slot=i+1
   while(slot<rows.length){
    const f=rows[slot].bounds
    if(before(item.f,f)||item.depth<f.a+f.b)break
    slot++
   }
   if(!buckets.has(slot))buckets.set(slot,[])
   buckets.get(slot).push(item)
  }
  function show(i){
   if(buckets.has(i))for(const item of buckets.get(i)){
    if(item.a0)infectedSprite(c,item.a0,item.x,item.y,q,t,p,settings)
    else hero(p,moving,quiet,t,q,settings)
   }
  }
  if(crowd.length)withHero=false
  // Place the actor after all overlapping predecessors, including wide roofs.
  let pending=withHero,lastBehind=-1
  if(withHero)for(let i=0;i<rows.length;i++){
   const row=rows[i],bounds=row.bounds
   if(before(bounds,player))lastBehind=i
  }
  let index=-1
  for(const o of rows){
   index++;show(index)
   const x=a+o.u,y=b+o.v
   const house=o.type==='house',extent=house?165:48
   const inView=house&&inside(sites[o.site],p.x,p.y)
   const f=o.bounds
   if(pending&&index>lastBehind&&!inView&&(before(player,f)||(!before(f,player)&&player.a+player.b<f.a+f.b))){
    hero(p,moving,quiet,t,q,settings);pending=false
   }
   if(x< -extent||x>W+extent||y< -extent||y>H+extent+88)continue
   if(house){
    const site=sites[o.site],hidden=inView||Math.abs(x-X)/158+Math.abs(y-41-Y+15)/85<1.1
    fade[o.site]+=((hidden?0:1)-fade[o.site])*Math.min(1,dt*17)
    paint(o.items,inView,site)
    if(inView)pending=false
    if(fade[o.site]>.015&&!p.z){
     c.globalAlpha=fade[o.site];sprite({type:'roof',site:o.site},x,y,p,q)
     const [du,dv]=project(site.door.x,site.door.y,q)
     const tx=a+du,ty=b+dv-41
     c.font='bold 9px monospace';c.textAlign='center'
     const width=Math.ceil(c.measureText(site.name).width)+10
     rect(tx-width/2,ty-10,width,14,'#121d21');rect(tx-width/2,ty-10,3,14,site.color)
     c.fillStyle='#eee4c6';c.fillText(site.name,tx,ty)
     if(!p.found[o.site])marker(tx,ty-20,t)
     c.globalAlpha=1
    }
    continue
   }
   if(o.side&&s===current&&s){
    const [sx,sy]=rotate(s.x+4,s.y+3.5,q)
    {
     const isFront=(q%2?o.d:o.w)<1?f.a>sx:f.b>sy
     if(isFront)c.globalAlpha=.12+.7*fade[o.site]
    }
   }
   if(coversPlayer(o.type,x-X,y-Y))c.globalAlpha=Math.min(.25,c.globalAlpha)
   sprite(o,x,y,p,q)
   if(o.type==='door'){
    const hp=p.doors?.[o.site]
    if(hp===0){
     for(let j=0;j<7;j++)rect(x-9+j*3,y-2+j%3,4,1.5,j%2?'#966449':'#45392b')
    }else if(swings[o.site]>.001)leaf(o,x,y,q,swings[o.site])
    else if(hp<p.cfg?.door){
     const n=Math.ceil((1-hp/p.cfg.door)*6)
     for(let j=0;j<n;j++)line(x-4+j%3,y-23+j*3,x+3,y-19+j*3,'#2b1d1b',1.5)
    }
   }
   c.globalAlpha=1
   if(o.type==='box'&&!p.found[o.site])marker(x,y-22,t)
  }
  show(rows.length)
  if(pending)hero(p,moving,quiet,t,q,settings)
 }
 paint(scene.items,!current)
 rect(0,0,W,H,p.z<0?'#08152e50':'#09253b24')
 if(settings.fx>0){
  const shade=c.createRadialGradient(X,Y,H*.22,X,Y,W*.6)
  shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#07101bd9');rect(0,0,W,H,shade)
 }
 if(p.flash>0)rect(0,0,W,H,'#dc35233c')
 if(settings.rain&&!p.z)for(let i=0;i<[25,65,112][settings.fx];i++){
  const y=(i*67+t*150)%H,x=((i*113-y*.3)%W+W)%W
  if(current){
   const wx=(x-a)/40+(y-b)/20,wy=(y-b)/20-(x-a)/40
   const [rx,ry]=rotate(wx,wy,-q)
   if(inside(current,rx+16,ry+16))continue
  }
  rect(x,y,.5,3,'#cce2f433')
 }
}
export function cacheStats(){
 let bytes=pages.reduce((total,page)=>total+page.img.width*page.img.height*4,0)
 for(const img of sprites.values())bytes+=img.width*img.height*4
 return {bytes,warm:warmCursor>=4*size*size,sprites:sprites.size,views:views.size,tiles:patches.size}
}
