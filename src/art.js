import {sites,size,objects,inside} from './world.js'
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
let W,H,X,Y,seed=42
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
const round=Math.round
function rect(x,y,w,h,color){
 c.fillStyle=color;c.fillRect(round(x),round(y),w,h)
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
function floor(){
 const ground=document.createElement('canvas')
 ground.width=1284;ground.height=644
 const g=ground.getContext('2d')
 // Paint terrain once, with deterministic wear and markings.
 for(let i=0;i<size;i++)for(let j=0;j<size;j++){
 const x=642+(i-j)*20,y=12+(i+j)*10
 const road=n=>n>=14&&n<=17
 const asphalt=road(i)||road(j),walk=[13,18].includes(i)||[13,18].includes(j)
 const room=sites.find(s=>inside(s,i,j))
 g.save();g.translate(x,y)
 g.beginPath();g.moveTo(-20,0);g.lineTo(0,-10);g.lineTo(20,0);g.lineTo(0,10);g.closePath()
 g.fillStyle=room?['#886d54','#81918b','#686359','#616d70'][room.id]:asphalt?'#43494b':walk?'#777b72':'#48563d'
 g.fill();g.strokeStyle=room||walk?'#373e3d':'#3e493c';g.stroke()
 g.clip()
 g.fillStyle='rgba(20,28,30,'+rnd()*.15+')';g.fillRect(-20,-10,40,20)
 for(let n=0;n<45;n++){
 g.fillStyle=rnd()>.5?'#141c2333':'#dfdbae22'
 g.fillRect(rnd()*40-20,rnd()*20-10,1+~~(rnd()*4),room?1:2)
 }
 if(!room&&!asphalt&&!walk)for(let n=0;n<8;n++){
 const a=rnd()*30-15,b=rnd()*16-8
 g.fillStyle=['#7b803e','#273d2f','#626f46'][n%3]
 g.fillRect(a,b,1,4);g.fillRect(a+2,b+1,1,2)
 }
 if(asphalt&&!room){
 if(i===15&&!road(j)&&j%2||j===15&&!road(i)&&i%2){
 g.translate(i===15?10:-10,5);g.rotate(i===15?-.464:.464);g.fillStyle='#b9aa78';g.fillRect(-9,-1,18,2)
 }
 if(rnd()<.22){g.fillStyle='#c9c4a4';g.fillRect(0,0,4,3);g.fillRect(-6,3,2,2)}
 }
 g.restore()
 }
 return ground
}
const ground=floor()
function tree(x,y){
 rect(x-3,y-44,6,46,'#302c28');rect(x-3,y-39,2,40,'#705138')
 for(let i=0;i<8;i++){
 const a=x+Math.sin(i*3)*11,b=y-36-i*4
 for(let j=0;j<52;j++){
 const q=rnd()*20-10,r=rnd()*14-7
 if(q*q+r*r<105)rect(a+q-3,b+r,7,5,['#23332c','#2e4233','#425b38','#617341','#88904c'][Math.min(4,~~((7-r)/5+rnd()+i/6))])
 }
 }
}
function wall(o,x,y,p){
 const s=sites[o.site],front=o.y>s.y+6||o.x>s.x+7
 const open=o.type==='door'&&p.opened[o.site]
 if(open){cube(x,y,20,2,'#ac956e','#534732','#403a33');return}
 if(front&&inside(s,p.x,p.y)){cube(x,y,20,5,'#b3a78a','#5f5e54','#4b4c46');return}
 cube(x,y,20,36,'#a69b83','#847966','#565954')
 const left=o.y>s.y+6
 c.save();c.translate(x,y+10);c.transform(left?-1:1,-.5,0,1,0,0)
 if(o.type==='door'){
 rect(1,-34,18,34,'#272927');rect(3,-32,14,32,s.color)
 rect(5,-30,10,12,'#243036');rect(5,-30,9,2,'#91a7a5');rect(5,-15,2,2,'#ffcb71')
 }else{
 for(let i=0;i<6;i++)rect(0,-i*6-1,20,1,'#21282842')
 if(front&&Math.floor(left?o.x-s.x:o.y-s.y)%3===2){
 rect(0,-29,19,21,'#362f29');rect(1,-28,17,18,'#24333b')
 rect(2,-27,5,12,'#496064');rect(9,-28,1,19,'#94795c');rect(0,-10,20,2,'#b8ae91')
 rect(11,-24,4,5,'#161f25');rect(13,-26,3,3,'#151d22')
 }
 }
 c.restore()
}
function prop(o,x,y,p,t){
 seed=~~(o.x*411+o.y*93)
 if(o.type==='wall'||o.type==='door')return wall(o,x,y,p)
 if(o.type==='hood')return
 poly('#0f171c66',x-17,y,x,y-9,x+22,y-1,x+5,y+9)
 switch(o.type){
 case 'tree':return tree(x,y)
 case 'lamp':
 cube(x,y,5,6,'#626458','#353c3a','#222d32');rect(x-1,y-50,3,47,'#293338')
 rect(x-1,y-51,13,2,'#3b4545');rect(x+6,y-49,7,3,'#ffdd9e')
 glow(x+9,y-46,23,'#ffbf604d');break
 case 'car':
 block(x,y-10,40,21,10,'#935239','#713e30','#432f2b')
 block(x+6,y-5,20,18,10,'#392c29','#382722','#291f1d')
 block(x+5,y-14,21,17,9,'#b16f50','#30434b','#213038')
 for(const d of [0,20]){rect(x-15+d,y-4+d/2,9,10,'#171c20');rect(x-13+d,y-2+d/2,5,6,'#666058')}
 rect(x+20,y+10,5,3,'#d7c698');rect(x+32,y+4,5,3,'#bda778')
 rect(x-3,y-12,2,9,'#995b40');break
 case 'shelf':
 cube(x,y,16,27,'#977859','#644b39','#4b392f')
 for(let i=0;i<3;i++)for(let j=0;j<5;j++)rect(x-15+j*3,y-25+i*8+j*1.5,2,5,['#b7b28a','#754839','#69827c'][~~(rnd()*3)])
 break
 case 'box':
 cube(x,y,14,11,'#aa8046','#84602d','#614525')
 rect(x-2,y-7,4,4,'#312920')
 if(!p.found[o.site])marker(x,y-22,t)
 break
 case 'bed':cube(x,y,19,8,'#9b9686','#736650','#584e40');cube(x,y-8,17,2,'#5e7d79','#425b57','#324e50');break
 case 'tyre':cube(x,y,13,8,'#414544','#22292a','#182126');cube(x,y-8,6,1,'#161b1f','#222','#333');break
 default:cube(x,y,18,12,'#90684c','#573d2c','#44312a');rect(x-4,y-15,7,4,'#c8bea0')
 }
}
function glow(x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#efaa5100');rect(x-r,y-r,2*r,2*r,g)
}
function marker(x,y,t){
 y+=round(2*Math.sin(t*3))
 glow(x,y,16,'#ffb13c88');poly('#ffd578',x-4,y,x,y-5,x+4,y,x,y+5);rect(x-1,y-2,2,4,'#5d411e')
}
function hero(p,moving,quiet){
 const [dx,dy]=p.face
 c.save();c.translate(X,Y)
 if(dx<0)c.scale(-1,1)
 const leg=moving?round(Math.sin(p.step)*3):0
 poly('#101b22aa',-10,0,0,-4,10,0,0,4)
 for(const i of [-1,1]){
 const u=i*(3+leg)
 rect(u-2,-12,5,11,'#19252c');rect(u-1,-11,3,7,'#48555b');rect(u-2,-3,6,4,'#151b20')
 }
 c.translate(0,quiet?4:Math.abs(leg)>1?-1:0)
 rect(-6,-24,13,15,'#192731');rect(-5,-23,11,12,'#ac5332');rect(3,-22,2,11,'#e58546')
 rect(-7,-22,8,12,'#252c28');rect(-6,-21,6,9,'#63704c');rect(-6,-17,6,2,'#383f32')
 rect(-4-leg,-21,5,10,'#6f3829');rect(-4-leg,-21,4,7,'#cc6436');rect(-3-leg,-14,3,4,'#e5ad77')
 rect(-4,-33,11,11,'#201e20');rect(-3,-34,8,3,'#332823')
 if(dy>-.55){
 rect(dx*4-2,-29,8,6,'#dda374');rect(5,-28,1,2,'#1b2022');rect(2,-24,5,2,'#784a34')
 if(Math.abs(dx)<.5)rect(-1,-28,1,2,'#201914')
 }
 rect(-4,-32,11,3,'#524233');rect(-3,-33,6,1,'#87674a')
 c.restore()
}
export function resize(){
 const scale=Math.max(1.45,Math.min(innerHeight/220,innerWidth/425))
 canvas.width=W=round(innerWidth/scale);canvas.height=H=round(innerHeight/scale)
 X=round(W/2);Y=round(H*.56);c.imageSmoothingEnabled=false
}
export function draw(p,t,moving,quiet,rain){
 const a=round(X-20*(p.x-p.y)),b=round(Y-10*(p.x+p.y))
 rect(0,0,W,H,'#19252a')
 c.drawImage(ground,a-642,b-2)
 const list=objects.concat({...p,type:'player'}).sort((u,v)=>u.x+u.y-v.x-v.y)
 for(const o of list){
 const x=a+20*(o.x-o.y),y=b+10*(o.x+o.y)
 if(x< -50||x>W+40||y< -26||y>H+90)continue
 if(o.type==='player'){hero(p,moving,quiet);continue}
 if(Math.abs(x-X)<23&&y>Y&&y<Y+65&&['tree','wall','shelf','lamp','door'].includes(o.type))c.globalAlpha=.32
 prop(o,x,y,p,t);c.globalAlpha=1
 }
 for(const s of sites){
 if(inside(s,p.x,p.y))continue
 const x=a+(s.x-s.y)*20,y=b+(s.x+s.y)*10
 if(x<-180||x>W+180||y>H+60||y<-140)continue
 if(Math.abs(x+10-X)/150+Math.abs(y+34-(Y-15))/75<1.17)continue
 block(x,y-36,160,140,6,'#414747','#332f2b','#242c30')
 for(let i=0;i<16;i++)block(x+i*10,y-42+i*5,10,140,2,i%2?'#525b59':'#58605e','#443e38','#373f42')
 block(x+30,y-64,35,27,6,'#858878','#686961','#484b47')
 for(let i=0;i<6;i++)rect(x+21+i*4,y-60+i*2,3,3,'#363f40')
 const u=x-50,v=y+67
 c.font='bold 9px monospace';c.textAlign='center'
 const w=c.measureText(s.name).width+10
 rect(u-w/2,v-10,w,14,'#121d21');rect(u-w/2,v-10,3,14,s.color);c.fillStyle='#eee4c6';c.fillText(s.name,u,v)
 if(!p.found[s.id])marker(u,v-20,t)
 }
 rect(0,0,W,H,'#09253b30')
 const shade=c.createRadialGradient(X,Y,H*.22,X,Y,W*.6)
 shade.addColorStop(0,'#00000000');shade.addColorStop(1,'#07101bd9');rect(0,0,W,H,shade)
 if(rain)for(let i=0;i<95;i++){
 const y=(i*67+t*150)%H,x=((i*113-y*.3)%W+W)%W
 rect(x,y,1,4,'#cce2f433')
 }
}
