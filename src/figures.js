import {clearPath} from './navigation.js'
import {rotate} from './world.js'
const frames=new Map()
const coats=[['#6d5144','#987459'],['#374a56','#596771'],['#638582','#a1b7a5'],['#80563f','#bf8754'],['#56533b','#827755'],['#683d43','#92575a']]
export function infectedSprite(ctx,a,x,y,q,t,p,settings){
 const [fx,fy]=rotate(...a.face,q)
 const id=a.id%12,back=fx+fy<-.25,side=Math.abs(fx-fy)>.6
 const phase=a.moving?Math.round(Math.sin(a.step)*3):0
 const pose=a.state==='wind'?1:a.state==='bite'?2:a.state==='alert'?3:a.state==='stun'?4:a.state==='chase'?5:0
 const key=[id,back,side,phase,pose,a.type].join(',')
 if(!frames.has(key)){
  if(frames.size>=512)frames.delete(frames.keys().next().value)
  const sheet=document.createElement('canvas');sheet.width=72;sheet.height=80
  const g=sheet.getContext('2d')
  g.translate(36,74)
  const r=(x,y,w,h,col)=>{g.fillStyle=col;g.fillRect(Math.round(x*2),Math.round(y*2),w*2,h*2)}
  function bone(x,y,X,Y,w,col){
   const n=Math.max(Math.abs(x-X),Math.abs(y-Y))*2||1
   for(let j=0;j<=n;j++)r(x+(X-x)*j/n-w/2,y+(Y-y)*j/n,w,w,col)
  }
  const [dark,cloth]=coats[id%6],skin=['#97947a','#847868','#b1ab8b','#7b8072'][id%4]
  const hair=['#352e29','#746754','#45352a','#292d2a','#928679'][id%5]
  const blood='#572e28',edge='#202529',female=id%2,w=female?4:id%4?5:6
  const lean=pose===4?-3:pose===1?-1:pose===2?5:pose===3?0:side?3:1
  const top=(pose===3?-25:-22)+Math.abs(phase)*.34
  r(-9,-1,18,2,'#121b1c66')
  for(const k of [-1,1]){
   const toe=k*(2+phase),lift=Math.max(0,k*phase)*.7
   bone(k*2,-13,toe,-3-lift,4,edge)
   bone(k*2,-12,toe,-4-lift,2.7,id%3?'#464d4b':'#514c42')
   r(toe-1,-8-lift,2,1,k>0?skin:'#333734')
   r(toe-2,-3-lift,5,3,id%3===2?'#837d68':'#302a25');r(toe-2,-1-lift,6,1,edge)
  }
  for(let i=0;i<13;i++){
   const u=lean*(1-i/13),width=w-(i>5&&i<10?1:0)
   r(u-width,top+i,width*2,1,edge);r(u-width+1,top+i,width*2-2,1,dark)
   r(u,top+i,width-1,1,cloth)
  }
  r(-w+1,-12,2,3,dark);r(0,-12,1,2,cloth)
  if(id%6===3)r(-3,top+6,8,1,'#d7b87d')
  if(id%6===2){r(lean-2,top+2,3,3,'#d6ceae');r(lean-1,top+2,1,3,blood);r(lean-2,top+3,3,1,blood)}
  for(let j=0;j<4+id;j++)r((j*5+id)%7-3,top+(j*7)%12,1,j%3+.5,j%2?blood:'#382d29')
  for(const k of [-1,1]){
   const u=lean+k*(w-1),reach=pose===1?6:pose===2?10:pose===5?5:2+k*phase*.6
   const hand=side?u+reach:u+k*1.5,h=top+(pose===1?0:pose===2?3:pose===5?5:10)+(back?-2:1)
   bone(u,top+2,hand,h,3,edge);bone(u,top+2,(u+hand)/2,(top+2+h)/2,2.5,k===1?cloth:dark)
   bone((u+hand)/2,(top+2+h)/2,hand,h,1.8,skin);r(hand-1,h,2,2,blood);r(hand,h+1,1,2,skin)
  }
  const u=lean+(side?1:0)
  r(u-4,top-8,8,8,edge);r(u-3,top-7,6,7,skin)
  r(u-3,top-8,6,2,hair);r(u-4,top-6,1.5,female?9:4,hair)
  if(female)r(u-5,top-6,2,6,hair)
  if(id%3===1)r(u,top-8,3,2,skin)
  if(back)r(u-3,top-6,6,5,hair)
  else{
   r(u-2,top-5,6,2,'#514c40');r(u+2,top-4,1,1,'#d2c8a9')
   if(!side)r(u-2,top-4,1,1,'#c2b89e')
   r(u+1,top-2,3,2,blood);r(u+2,top,1,3,blood);r(u-2,top-3,1,1,'#686959')
  }
  if(a.type==='fast')r(u-4,top-7,8,1.5,'#974535')
  frames.set(key,sheet)
 }
 const hit=a.impact&&healthState(a,p.stats.time)
 const visible=hit&&clearPath(p,p,a)
 ctx.save();ctx.translate(x,y)
 if(visible&&settings.impacts&&hit.elapsed<.23){
  const [dx,dy]=rotate(a.impact.dx,a.impact.dy,q)
  const recoil=Math.sin(Math.PI*hit.elapsed/.23)*(.07+.14*a.impact.kick)
  ctx.rotate((dx-dy)*recoil)
  ctx.translate(0,(dx+dy)*recoil*9)
 }
 if(fx-fy<0)ctx.scale(-1,1)
 const rest=a.state==='sleep'?1:a.state==='dead'?1-a.timer/.46:a.state==='down'?Math.min(1,(1.8-a.timer)*3):a.state==='rise'?Math.min(1,a.timer/.76):0
 ctx.translate(-12*rest,-Math.sin(t*2+id)*.55*(1-rest))
 ctx.rotate(rest*1.5+(a.state==='idle'?Math.sin(t*1.6+id)*.07:0))

 ctx.drawImage(frames.get(key),-18,-37,36,40)
 if(visible&&settings.impacts&&hit.elapsed<.09){
  ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.83*(1-hit.elapsed/.09)
  ctx.drawImage(frames.get(key),-18,-37,36,40)
 }
 ctx.restore()
 if(visible)feedback(ctx,a,x,y,q,rest,settings,p.stats.time,hit)
}

// No timers or per-frame particle objects. One reusable hit record per actor.
export function healthState(a,now){
 const hit=a.impact
 if(!hit)return
 const elapsed=now-hit.at,duration=a.hp?4:.48
 if(elapsed<0||elapsed>=duration)return
 const fill=(a.hp+(hit.before-a.hp)*Math.max(0,1-elapsed/.18)**2)/a.maxHp
 return {elapsed,fill,alpha:Math.min(1,(duration-elapsed)/(a.hp?.6:.24))}
}
const flecks=[[1,.6],[.6,-1],[-.4,.8],[.8,-.4],[-.7,-.6],[.2,1.2],[1.2,-.8],[-1,.1],[.5,.4]]
function feedback(ctx,a,x,y,q,rest,settings,now,hit){
 const {elapsed,fill,alpha}=hit
 const h=a.impact
 ctx.save()
 if(settings.impacts&&elapsed<.3){
  const v=elapsed/.3
  const [u,w]=rotate(h.x-a.x,h.y-a.y,q)
  const [dx,dy]=rotate(h.dx,h.dy,q)
  ctx.globalAlpha=1-v
  for(let i=0;i<3+settings.particles*3;i++){
   const [along,across]=flecks[i]
   const px=x+(u-w)*20+v*((dx-dy)*6+along*9)
   const py=y+(u+w)*10-19+rest*15+v*((dx+dy)*3+across*9-9)+14*v*v
   ctx.fillStyle=i%3?'#8a382f':'#e0bc8d';ctx.fillRect(Math.round(px),Math.round(py),1.5,1.5)
  }
 }
 const top=Math.round(y-40+rest*27)
 if(settings.bars){
  ctx.globalAlpha=alpha
  ctx.fillStyle='#bca48a';ctx.fillRect(x-11,top,22,4)
  ctx.fillStyle='#231d1c';ctx.fillRect(x-10.5,top+.5,21,3)
  ctx.fillStyle='#c4483c';ctx.fillRect(x-10,top+1,20*fill,2)
 }
 if(settings.numbers&&elapsed<.7){
  ctx.globalAlpha=1-elapsed/.7
  ctx.textAlign='center';ctx.font='bold 8px monospace'
  const ty=top-3-elapsed*13
  ctx.fillStyle='#1b1414';ctx.fillText(h.damage,x+.5,ty+1)
  ctx.fillStyle='#ffe2bd';ctx.fillText(h.damage,x,ty)
 }
 ctx.restore()
}
