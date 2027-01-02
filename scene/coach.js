import * as T from '../public/three.js'
import {batch} from './models.js'
import {colors} from '../core/game.js'
// Ring sections define an athletic silhouette. Hips, knees and shoulders
// articulate independently. Model height including the cap is 1.86 metres.
export function coach(scene,s){
 const root=new T.Group(),body=new T.Group(),legs=[],arms=[],knees=[]
 scene.add(root);root.add(body)
 const navy=0x111c28, skin=0xad6741, lime=0xc7ff46, kit=colors[s.assets.Tracksuit]
 function joint(parent,x,y,z){
 let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
 function form(parent,color,rings){
 let positions=[],idx=[]
 rings.forEach(([y,w,d,z=0],j)=>{
 for(let i=0;i<24;i++){
 let a=i*Math.PI/12;positions.push(w*Math.cos(a),y,z+d*Math.sin(a))
 if(j){let k=(j-1)*24+i,l=(j-1)*24+(i+1)%24;idx.push(k,k+24,l,l,k+24,l+24)}
 }})
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(idx);geo.computeVertexNormals()
 let m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.86,side:T.DoubleSide}));parent.add(m);return m
 }
 function oval(g,c,x,y,z,w,h,d){
 let m=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color:c}));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
 form(body,kit,[[.85,0,0],[.865,.185,.127],[.915,.185,.126],[.94,.171,.114],[1.02,.164,.119],[1.12,.17,.109],[1.27,.208,.136],[1.39,.23,.126],[1.43,.19,.117],[1.48,.093,.092],[1.49,0,0]])
 form(body,navy,[[1.445,.12,.113],[1.539,.107,.1],[1.54,0,0]])
 form(body,lime,[[1.51,.114,.102],[1.52,.111,.102]])
 form(body,skin,[[1.5,.073,.071],[1.665,.07,.071]])
 form(body,skin,[[1.544,.03,.024,-.068],[1.56,.062,.055,-.046],[1.62,.092,.093,-.02],[1.7,.099,.106],[1.78,.08,.09],[1.805,.02,.02]])
 form(body,0x281e19,[[1.602,.057,.042,.044],[1.65,.085,.066,.037],[1.745,.108,.1,.012]])
 form(body,navy,[[1.708,.113,.119],[1.78,.117,.12],[1.83,.085,.09],[1.852,0,0]])
 oval(body,navy,0,1.716,-.119,.119,.013,.108)
 oval(body,lime,0,1.853,0,.017,.01,.017)
 oval(body,skin,0,1.64,-.123,.018,.025,.02)
 let logo=batch(body);logo.label('ACADEMIA',0,1.322,.139,.316,.061,null);logo.add(0,1.265,.139,.118,.009,.007,lime);logo.finish()
 for(let j of [-1,1]){
 oval(body,skin,j*.097,1.65,0,.019,.03,.018)
 oval(body,navy,j*.042,1.673,-.101,.012,.005,.005)
 let arm=joint(body,j*.203,1.375,0);arms.push(arm);arm.rotation.z=j*.14
 form(arm,kit,[[-.51,.046,.043,-.077],[-.389,.062,.059,-.012],[-.29,.057,.059,.022],[-.22,.068,.064,.009],[-.06,.077,.074],[.018,.064,.061],[.05,0,0]])
 form(arm,lime,[[-.48,.049,.047,-.065],[-.46,.054,.051,-.055]])
 oval(arm,skin,0,-.567,-.098,.039,.081,.042)
 oval(arm,skin,-.027*j,-.54,-.126,.017,.044,.022)
 let hip=joint(body,.094*j,.89,0);legs.push(hip)
 form(hip,navy,[[-.424,.062,.065],[-.37,.067,.069],[-.27,.084,.093],[-.11,.094,.11],[0,.097,.108],[.047,.07,.06]])
 let knee=joint(hip,0,-.394,0);knees.push(knee)
 form(knee,navy,[[-.415,.04,.043],[-.27,.051,.053,.01],[-.148,.064,.067,.02],[0,.064,.071],[.045,.05,.05]])
 form(knee,0xf3f4f6,[[-.47,.048,.088,-.043],[-.425,.061,.135,-.063],[-.405,.057,.13,-.062],[-.38,.048,.068,-.017]])
 form(knee,lime,[[-.49,.063,.13,-.061],[-.46,.063,.136,-.061]])
 }
 let shadow=new T.Mesh(new T.CircleGeometry(.405,32),new T.MeshBasicMaterial({transparent:true,opacity:.28,color:0x09111c}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.041;root.add(shadow)
 root.step=(t,v)=>{body.position.y=.029+Math.sin(2*t)*v*.026;body.rotation.x=-v*.108;body.rotation.y=.085*v*Math.cos(t)
 for(let j=0;j<2;j++){let a=t+j*Math.PI;legs[j].rotation.x=Math.sin(a)*.62*v;knees[j].rotation.x=-Math.max(0,Math.cos(a))*v*.89;arms[j].rotation.x=-Math.sin(a)*.53*v}}
 return root
}
