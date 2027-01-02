import * as T from '../public/three.js'
import {turn,slope,wings} from '../core/venue.js'
import {batch,tree} from './models.js'
import {colors} from '../core/game.js'
const ink=0x101d28,metal=0x33424e,white=0xf8f9f4,brass=0xca9046,oak=0xa95728,lime=0xc0fa39,glass=0x244759
const texture=(name)=>{
 let t=new T.TextureLoader().load(new URL('../public/'+name,import.meta.url).href)
 t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function panel(parent,x,y,z,w,h,text,bg='#091621',fg='#edffef',angle=0,scale=.75){
 const c=document.createElement('canvas');c.width=1536;c.height=Math.min(1024,Math.round(c.width*h/w))
 let ctx=c.getContext('2d')
 if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)}
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+Math.floor(c.height*scale)+'px sans-serif';ctx.fillStyle=fg;ctx.fillText(text,c.width/2,c.height*.54,c.width*.92)
 let map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 let plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:!bg}))
 plane.position.set(x,y,z);plane.rotation.y=angle;parent.add(plane)
}
function ground(scene,y,w,h,map,color=white){
 let o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,color}))
 o.position.y=y;o.rotation.x=-Math.PI/2;o.receiveShadow=true;scene.add(o)
}
export function daylight(scene){
 let map=texture('day.jpg');map.mapping=T.EquirectangularReflectionMapping
 scene.background=map;scene.backgroundRotation.y=.65
 return map
}
function grass(){
 let c=document.createElement('canvas');c.width=c.height=512;let ctx=c.getContext('2d'),im=ctx.createImageData(512,512)
 let r=821
 for(let i=0;i<im.data.length;i+=4){r=r*16807%2147483647;let n=r%100;im.data.set([32+n*.62,101+n*.93,27+n*.61,255],i)}
 ctx.putImageData(im,0,0)
 let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(13,18);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
function pitch(scene){
 const {add,finish}=batch(scene)
 let turf=grass()
 ground(scene,.011,94,119,turf,0xd4f5d8)
 for(let j=-7;j<=7;j+=2){
 let m=new T.Mesh(new T.PlaneGeometry(68,7),new T.MeshBasicMaterial({color:0xbcff99,opacity:.125,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
 m.position.set(0,.017,j*7);m.rotation.x=-Math.PI/2;scene.add(m)}
 let line=(x,z,w,d)=>add(x,.036,z,w,.017,d,white)
 line(0,0,68,.12)
 add(0,.035,0,18.3,18.3,.4,white,'ring',0,Math.PI/2)
 add(0,.035,0,.27,.016,.27,white,'tube')
 for(let j of [-1,1]){
 line(0,52.5*j,68,.12);line(34*j,0,.12,105)
 for(let [w,d] of [[40.32,16.5],[18.32,5.5]]){
 line(0,j*(52.5-d),w,.12)
 for(let side of [-1,1])line(side*w/2,j*(52.5-d/2),.12,d)}
 add(0,.036,j*41.5,.25,.018,.25,white,'tube')
 for(let k=-22;k<=22;k++){
 let a=k*.042;add(Math.sin(a)*9.15,.035,j*(41.5-Math.cos(a)*9.15),.41,.014,.12,white,'box',0,0)
 }
 for(let i of [-1,1]){
 add(i*34,.86,j*52.5,.043,1.7,.043,white,'tube')
 add(i*34+.27,1.51,j*52.5,.55,.37,.035,lime)
 add(i*3.72,1.22,j*52.5,.12,2.44,.12,white,'tube')
 for(let k=0;k<11;k++)add(i*3.72,1.22,j*(52.5+.18*k),.019,2.44,.019,white)
 }
 add(0,2.5,52.5*j,7.56,.12,.12,white)
 for(let k=-20;k<=20;k++){add(.185*k,1.22,54.3*j,.014,2.44,.014,white);add(.185*k,2.44,j*53.4,.014,.014,1.8,white)}
 for(let k=1;k<14;k++)add(0,k*.18,j*54.3,7.44,.016,.016,white)
 }
 for(let i=-4;i<=4;i++){add(i*3,.12,17,.29,.24,.29,0xff591c,'pine');add(i*3,.026,17,.34,.03,.34,0xff591c)}
 finish()
}
function interior(group,add,i,s){
 // Walk straight down the middle, or turn into either half of the room.
 add(0,6.25,81,28,.5,18,ink)
 for(let k=-6;k<=6;k++)add(k*2,5.94,81,.075,.12,18,k%2?white:brass)
 add(0,-.002,81,28,.02,18,0x83919c)
 add(0,.002,68.2,7.4,.025,9,0x192a38)
 for(let k=-7;k<=7;k++)add(k*2,.009,81,.024,.01,18,metal)
 for(let k=-4;k<=4;k++)add(0,.013,81+k*2,28,.01,.025,metal)
 for(let j of [-1,1]){
 add(j*14,3,81,.3,6,18,metal)
 for(let k=0;k<34;k++)add(j*13.7,3,73+k*.5,.45,6,.26,oak)
 add(j*8.9,3,73,10.2,6,.32,ink)
 add(j*8.9,3,89.6,10.2,6,.34,glass)
 add(j*3.75,2.75,68.7,.18,5.5,9.4,ink)
 add(j*3.4,.055,76,.075,.03,25,lime)
 for(let z=64;z<=73;z+=1.5){add(j*3.61,2.65,z,.11,5.3,.13,white)}
 for(let k=0;k<4;k++){
 let z=75.8+3.45*k
 add(j*11.3,1.05,z,1.25,2.1,2.9,ink)
 add(j*11.3,2.14,z,1.34,.12,3,brass)
 add(j*11.3,2.95,z,.92,1.8,2.8,0x466270)
 }
 if(i===0){
 add(j*7,.6,80,4,1.2,1.65,oak)
 add(j*7,1.2,80,4.2,.13,1.77,ink)
 add(j*7,1.56,79.9,1.18,.66,.1,metal)
 add(j*7,.35,80.85,4,.04,.03,lime)
 for(let z of [75,86]){add(j*10,.56,z,.9,1.1,.9,white,'tube');for(let l=-2;l<=2;l++)add(j*10+.13*l,1.6,z,.43,1.6,.58,0x418c50,'rock',-l*.31)}
 panel(group,j*8.9,3.47,73.18,9,1.4,j<0?'R E C E P T I O N':'A C A D E M I A',null)
 }else{
 for(let k=0;k<5;k++){
 let z=77+k*2
 if(i===1){
 add(j*8.7,1.27,z,.5,2.55,1.9,oak);add(j*8.35,1.64,z,.23,1.1,.76,colors[s.assets.Kit])
 add(j*8.35,1.94,z,.27,.37,1.22,colors[s.assets.Kit])
 add(j*7,.42,z,1,.17,1.94,brass);add(j*7,.21,z,.19,.42,1.6,ink)
 }else if(i===2){
 add(j*7,.45,z,2.4,.32,1.15,ink);add(j*8,1.12,z,.12,1.6,1.25,metal)
 add(j*7.8,1.88,z,.2,.75,1.2,glass)
 }else if(i===3){
 add(j*7,.84,z,3,.18,1.24,oak);add(j*7,.44,z,2,.8,.28,metal)
 add(j*7,1.27,z,1.15,.7,.12,ink);add(j*7,.45,z+.7,.74,.89,.57,glass)
 }else{
 add(j*7,.75,z,1.5,1.5,1.5,ink)
 add(j*7,1.67,z,.56,.38,.56,white,'tube');add(j*7,2,z,.24,.6,.24,brass,'tube')
 add(j*7,2.4,z,.89,.94,.89,k%2?brass:0xe6b430,'ball')
 }}
 }
 }
 add(0,5.4,68.6,7.6,.22,9.4,ink)
 for(let z=64;z<74;z+=1.5)add(0,5.25,z,7.2,.07,.14,white)
 panel(group,0,4.72,73.2,7.55,.87,'↑    FIRST TEAM PITCH','#152723','#dcff64')
 panel(group,0,4.66,63.87,7.6,.94,wings[i][0].toUpperCase(),'#13242c','#deff64',Math.PI)
}
function wing(scene,i,s,environment){
 const group=new T.Group();group.rotation.y=i*turn;scene.add(group)
 const {add,finish}=batch(group),accent=[lime,0x41baff,0xff9657,0xa693fa,0xffda6d][i]
 const split=(z,y,height,depth,c,gap=3.8)=>{
 let width=z*slope
 for(let j of [-1,1])add(j*(width+gap)/2,y,z,width-gap+.16,height,depth,c)}
 split(89.7,3,6,.46,glass,14);split(64,2.68,5.36,.44,ink)
 for(let n=0;n<=20;n++)add(0,-.009,90+n*2,22,.01,.025,0x75818b)
 for(let j of [-1,1]){
 for(let n=0;n<6;n++){
 add(j*(4.3+1.68*n),3,89.8,.12,5.9,.12,0xa4b6c2)
 add(j*(4.3+1.68*n),3.84,89.85,1.69,.075,.06,0xa4b6c2)}
 add(j*3.98,3,90,.42,6,.5,white);add(j*4.27,3,90.28,.11,6,.12,accent)
 add(j*2,.014,105,.08,.018,30,metal)
 }
 // Terraces follow the taper of the pentagon.
 for(let k=0;k<21;k++){
 let z=64.5+k*.94,y=1.21+k*.55,gap=k<9?4:0
 split(z,y,.64,1.02,k%6===0?white:ink,gap)
 for(let side of [-1,1]){
 let width=z*slope
 for(let j=gap+.4;j<width-.24;j+=.86){
 let aisle=j%13<1.15
 add(j*side,y+.45,z,.75,.53,.4,aisle?white:((k+j|0)%16===0?0x8caabc:(k%11===0?accent:colors[s.assets.Seats])))
 }
 }}
 for(let z=69;z<=91;z+=2)add(0,16.75+(z-69)*.083,z,z*slope*2+1,.54,2.32,white)
 add(0,16.37,68,100,.77,.55,ink)
 add(0,16.63,67.7,100,.26,.07,white)
 for(let j=-12;j<=12;j++){
 let x=j*4
 add(x,15.68,68,.18,1.76,.25,metal)
 add(x,15.4,68.1,3.8,.45,.5,white)
 }
 // Fan promenade, perimeter drive and roof glazing.
 for(let j of [-1,1]){
  for(let z=98;z<=134;z+=4){
   let w=(z-2)*slope-8
   add(j*(w/2+8),-.007,z,w,.012,4.04,0x688d45)
  }
  for(let k=0;k<7;k++){
   add(j*(15+k*6.8),19.02,85,5.7,.1,7.45,0x244860,'box',0,-.09)
   for(let u=-2;u<=2;u++)add(j*(15+k*6.8)+u,19.08,85,.032,.06,7.45,white,'box',0,-.09)
  }
  for(let k=0;k<6;k++){
   add(j*(11+k*9.2),.04,114,1.8,.07,10,0x9fa7af)
   add(j*(11+k*9.2),3.6,110,.15,7.2,.15,metal,'tube')
   add(j*(11+k*9.2),7.27,110,1.55,.18,.45,ink)
   add(j*(11+k*9.2),7.14,110,1.5,.09,.37,white)
  }
 }
 add(0,.012,132,191,.04,10,0x344550)
 for(let k=-17;k<=17;k++)add(k*5.5,.041,132,2.4,.01,.16,white)
 for(let j of [-1,1]){
  add(j*31,.023,121,47,.065,3,0x91a1a8)
  for(let q=0;q<9;q++){
   let x=j*(10+q*5.3)
   add(x,.27,121,3.3,.44,1.7,white);add(x,.5,121,3.3,.09,1.68,oak)
   tree(add,x,124.3,4.75)
  }
 }
 // Reflective curtain wall and continuous illuminated ribbons.
 let m=new T.Mesh(new T.BoxGeometry(130,11.9,.6),new T.MeshPhongMaterial({color:0x263c4b,envMap:environment,reflectivity:.42,combine:T.MixOperation}))
 m.position.set(0,12,89.25);group.add(m)
 for(let j of [-1,1]){
 const glazing=new T.Mesh(new T.BoxGeometry(9.4,5.5,.06),m.material)
 glazing.position.set(j*9.1,2.8,89.8);group.add(glazing)
 }
 for(let h of [5.9,10.1,14.1,18.35]){
 add(0,h,90,132,.42,2.2,white);add(0,h-.28,91,132,.14,.17,h===5.9?accent:ink)
 }
 for(let k=-32;k<=32;k++){
 let x=k*2
 add(x,12,89.67,.115,12,.22,ink)
 if(Math.abs(x)>14)add(x,3,89.99,.12,6,.09,metal)
 if(k%3===0&&Math.abs(k)>9){
 add(x,9.26,91.3,.51,19.38,.65,white,'box',k%2?.31:-.31)
 add(x+.32,9.26,91.6,.085,19.38,.12,accent,'box',k%2?.31:-.31)
 }}
 add(0,8.03,92,31,4.38,.7,ink)
 panel(group,0,8.09,92.38,30,3.9,i===0?'A C A D E M I A':wings[i][0].toUpperCase(),null)
 add(0,5.77,92.2,31,.42,5.6,metal);add(0,5.64,95,31,.12,.16,accent)
 for(let k of [-1,1]){
 for(let j=0;j<7;j++)add(k*9,5.46,90.8+j*.63,11,.05,.048,white)
 panel(group,k*18,7.95,91.5,4,3.8,'0'+(i+1),'#18262c','#ffffff')
 for(let j=0;j<5;j++){let z=96+j*6
 add(k*8,.39,z,.12,.78,.12,metal,'tube');add(k*8,.8,z,.14,.16,.14,white,'tube')
 }
 for(let n=0;n<4;n++){
 let x=k*(14+n*10)
 add(x,.39,101,8,.72,4,0x707c83)
 add(x,.82,101,7.8,.18,3.8,0x577930)
 add(x,3.2,101,.31,5,.31,0x58412f,'tube')
 for(let f=0;f<21;f++){let a=f*2.4,r=2*(f%5)/5;add(x+r*Math.sin(a),5.3+Math.sin(f*3)*1.24,101+r*Math.cos(a),2.5,2.5,2.8,[0x1d4a30,0x3a6735,0x668744,0x406431][f%4],'rock')}
 }}
 interior(group,add,i,s);finish()
}
export function arena(scene,s){
 const sky=daylight(scene)
 let map=texture('paving.jpg');map.repeat.set(120,120)
 let tiles=new T.MeshLambertMaterial({map,color:0xc3cbd0})
 tiles.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb *= .68 + .28*texture2D(map,vMapUv).rrr;')}
 const concrete=new T.Mesh(new T.PlaneGeometry(1250,1250),tiles);concrete.rotation.x=-Math.PI/2;concrete.position.y=-.018;concrete.receiveShadow=true;scene.add(concrete)
 const {add,finish}=batch(scene)
 for(let i=0;i<5;i++)wing(scene,i,s,sky)
 // Field-side dugouts and technical areas
 for(let j of [-1,1]){
 add(39,1.3,15*j,.15,2.6,14,ink)
 add(38,2.59,15*j,2.4,.17,14.2,metal)
 for(let i=-6;i<=6;i++){
 add(38,.62,15*j+i,.93,.25,.7,0x15519c);add(38.32,1.1,15*j+i,.22,.97,.7,0x175a9d)
 }
 for(let k=0;k<6;k++)add(-43,.7,j*(3+k*8),.19,1.36,7.98,k%2?0x104aa2:ink)
 }
 for(let i=0;i<104;i++){
 let a=i*.59,x=Math.sin(a),z=Math.cos(a),h=10+(i*29%47)
 add(x*211,h/2,z*211,14,h,17,[0x8b9da8,0x506276,0x425164][i%3])
 for(let k=3;k<h;k+=3)add(x*211,k,z*211,14.27,.26,17.27,0xa6b2b3)
 for(let k=-6;k<=6;k+=2)add(x*211+k,h/2,z*211,.18,h,17.3,0x2e4157)
 add(x*211,h+.9,z*211,7,1.8,9,0x374757)
 tree(add,x*142,z*142,6+i%6)
 }
 for(let j of [-1,1]){
 for(let i=-6;i<=6;i++){
 add(j*47,.56,i*8,.24,1.1,7.75,ink)
 add(j*47,1.1,i*8,.29,.13,7.8,lime)}
 }
 finish();pitch(scene)
}
export function suite(scene,s){
 const {add,finish}=batch(scene),h=23
 add(0,20.2,80,35,5,18,ink)
 add(0,22.7,77,36,.38,26,white)
 add(0,22.94,77,35.9,.115,25.9,0xab7448)
 for(let x=-17.8;x<18;x+=.25)add(x,23,77,.009,.01,26,0x3c291c)
 add(0,28,84,36,.36,12,ink)
 add(0,27.72,84,36,.11,12,brass)
 add(0,25.5,89.65,36,5,.34,ink)
 panel(scene,0,25.4,89.45,10,1.4,'S K Y   R E S I D E N C E',null,'#efca86',Math.PI)
 for(let j of [-1,1]){
 add(j*17.74,25.5,84,.32,5,12,ink)
 for(let z=78;z<90;z+=.4)add(j*17.52,25.5,z,.22,5,.15,oak)
 for(let x of [4,9,14,17])add(j*x,25.5,78,.15,5,.25,metal)
 add(j*8,23.03,81.8,9,.05,6.8,0xcebea6)
 for(let k=-2;k<=2;k++){
 add(j*8+k*.96,23.36,84,.95,.67,1.44,0xf2ecde)
 add(j*8+k*.96,23.7,84.55,.95,1.27,.35,white)
 add(j*8+k*.96,23.34,79.6,.95,.66,1.31,white)
 }
 add(j*8,23.54,82,3.2,.13,1.13,0x27252a);add(j*8,23.28,82,2.46,.51,.9,brass)
 add(j*8,23.75,82,.58,.33,.58,white,'tube')
 add(j*8,24.01,82,.65,.46,.65,0x749340,'rock')
 for(let k=0;k<4;k++){
 add(j*(5+k*2),27.1,81,.04,1.3,.04,brass)
 add(j*(5+k*2),26.53,81,.43,.51,.43,0xffdd96,'ball')
 }
 for(let z=65;z<78;z+=2)add(j*17.86,23.58,z,.07,1.16,.07,metal)
 add(j*17.87,24.16,71,.09,.1,14,brass)
 for(let z of [67,76]){
 add(j*15.5,23.6,z,1.66,1.21,1.66,white,'tube')
 for(let k=-2;k<=2;k++)add(j*15.5+k*.24,25,z,.67,2.3,.78,0x496833,'rock',-.35*k)}
 }
 // Office facing the pitch, and shaded loungers
 add(-9,23.83,86.78,6,.14,1.52,ink)
 for(let x of [-11,-7])add(x,23.36,86.78,.12,.82,1.39,brass)
 add(-9,24.37,86.78,1.41,.84,.095,metal)
 add(-9,24.04,87.57,1.18,1.65,.43,ink)
 for(let x of [7,12]){add(x,24.55,74,.08,3.1,.08,brass,'tube');add(x,26,74,4.9,.74,4.9,white,'pine')}
 add(0,24.13,64.2,36,.08,.09,metal)
 const rail=new T.Mesh(new T.BoxGeometry(36,1.1,.06),new T.MeshStandardMaterial({color:0x79dadd,transparent:true,opacity:.21}))
 rail.position.set(0,23.58,64.2);scene.add(rail)
 for(let i=-18;i<=18;i+=2)add(i,23.56,64.2,.052,1.12,.067,metal)
 add(-9.1,23.05,71,11,.1,6.9,white);add(-9.1,23.12,71,10.6,.075,6.5,0x27bdd4)
 for(let i=0;i<4;i++){add(6+i*2.4,23.35,72,1.5,.35,3.8,white);add(6+i*2.4,23.78,73.4,1.5,.3,1.46,0xe9e2d5,'box',0,-.53)}
 for(let i=0;i<Math.min(s.trophies,8);i++){add(-14+i*4,23.8,88,.98,1.6,.98,ink);add(-14+i*4,25,88,.75,.9,.75,brass,'ball')}
 finish()
}
