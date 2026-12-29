import * as T from 'three';
import {models,mesh,ball,box,decal,texture,shadow,colorStrip,retain} from './graphics.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const cream=0xfff1d5,pink=0xff2860,gold=0xffc733,ink=0x27143d,cyan=0x44e6ed,steel=0x9dacba;
function soft(g,c,x,y,z,w,h,d,r=.08){return mesh(g,new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z)}
function ring(g,c,x,y,z,r,d=.022){return mesh(g,new T.TorusGeometry(r,d,5,24),c,x,y,z)}
function stroke(g,c,pts,r=.018){
 return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),14,r,5),c)
}
function cylinder(g,c,x,y,z,r,h){return mesh(g,new T.CylinderGeometry(r,r,h,16),c,x,y,z)}
function group(p){const o=new T.Group();p?.add(o);return o}
const dict=new Map();
function repeated(id,build){
 if(!dict.has(id)){const source=build();retain(source);dict.set(id,source)}
 return dict.get(id).clone()
}
export function hazard(kind){
 return repeated(kind,()=>{
 const g=group();
 if(kind==='cart'){g.add(models.cart.clone());g.children[0].scale.setScalar(1.32)}
 if(kind==='fruit'){
   for(let i=0;i<11;i++){
    const x=Math.sin(i*29)*.8,z=Math.cos(i*11)*.6;
    ball(g,[0xe93520,0xff9415,0x8dd325][i%3],x,.18,z,.18,.17,.18);
    ball(g,0x499913,x+.04,.355,z,.075,.024,.04).rotation.z=.52
   }
 }
 if(kind==='case'){
   soft(g,pink,0,.54,0,1.12,.85,.52,.13);soft(g,ink,0,1,0,.39,.11,.11);
   for(const x of [-.32,.32]){box(g,cream,x,.54,0,.08,.86,.54);ball(g,ink,x,.1,0,.12)}
 }
 if(kind==='box'){box(g,0xb97b3b,0,.54,0,1.15,1.08,1.1);box(g,0xf0be76,0,.54,0,.2,1.09,1.11);box(g,cream,.28,.53,.56,.26,.3,.02)}
 if(kind==='water'){ball(g,0x35c8f5,0,.045,0,1.65,.04,1.05);for(let i=0;i<6;i++)ball(g,0xb4fcff,Math.cos(i)*1.45,.045,Math.sin(i),.2,.025,.15)}
 if(kind==='ball'){
   ball(g,pink,0,.65,0,.69);
   for(let a=0;a<3;a++)ring(g,cream,0,.65,0,.635,.073).rotation.y=a*1.04
 }
 if(kind==='sofa'){
  soft(g,0x5ebc8d,0,.42,0,2.65,.54,1.22,.21);soft(g,0x278564,0,.83,-.46,2.62,1,.42,.19);
  for(const x of [-1.18,1.18])soft(g,0x278564,x,.76,0,.36,.6,1.24,.15)
 }
 if(kind==='cone'){
  soft(g,ink,0,.1,0,.88,.18,.88);
  mesh(g,new T.CylinderGeometry(.07,.38,1,16),0xff5a12,0,.64,0);
  mesh(g,new T.CylinderGeometry(.18,.24,.19,16),cream,0,.72,0)
 }
 return g})
}
function ticket(g,c=gold){
 soft(g,c,0,0,0,.94,.52,.065,.03);
 for(const x of [-.35,.35])for(let j=-2;j<=2;j++)box(g,ink,x,j*.094,.034,.026,.046,.009);
 ring(g,ink,0,0,.04,.15,.028);box(g,ink,0,0,.05,.07,.215,.01).rotation.z=-.62
}
export function gadget(i){
 return repeated(i,()=>{
 const g=group();
 switch(i){
  case 0:
   ball(g,0xe02d66,0,0,0,.4);
   for(let j=0;j<10;j++){const a=ring(g,[0xff80b3,0xbd075c][j%2],0,0,0,.39,.022);a.rotation.set(j*1.3,j*.35,j)}
   break;
  case 1:case 12:
   for(const s of [-1,1]){
     const jaw=group(g);jaw.name='jaw'+s;
     jaw.position.y=s*.15;ball(jaw,i===1?pink:0x793ed4,0,0,0,.49,.125,.34);
     for(let j=-3;j<=3;j++)soft(jaw,cream,j*.12,-s*.1,.29-j*j*.016,.124,.17,.14,.028)
   }break;
  case 2:
   for(let k=0;k<3;k++){const a=group(g);a.rotation.y=2.094*k;stroke(a,gold,[[0,.3,0],[.13,.09,0],[.38,0,0],[.61,.12,0]],.09)}ball(g,0x594222,0,.37,0,.07);break;
  case 3:case 11:case 27:
   {const c=i===3?0xe89e3b:i===11?0x9e1352:0x73e6ff;
    ball(g,c,0,.015,0,1.35,.074,1.17);
    for(let k=0;k<7;k++)ball(g,k%2?c:cream,Math.cos(k)*1.25,.035,Math.sin(k)*1.09,.18,.045,.21);
    if(i===3){mesh(g,new T.CylinderGeometry(.28,.44,.32,12),0xffd37e,0,.14,0);ball(g,0xd52a35,0,.37,0,.1)}
   }break;
  case 4:case 22:
   ball(g,i===4?pink:gold,0,0,0,.42);ball(g,cream,0,0,.31,.29,.29,.15);ring(g,ink,0,0,.46,.13,.034);break;
  case 5:
   cylinder(g,0xebac65,0,0,0,.23,1.22).rotation.z=Math.PI/2;
   cylinder(g,0xa25a39,0,0,0,.085,1.92).rotation.z=Math.PI/2;break;
  case 6:case 29:ticket(g,i===6?0xfcfae4:gold);break;
  case 7:case 9:case 21:
   ball(g,i===7?0xe2458b:i===9?cyan:0x759cfe,0,0,0,.45,.45,.19);
   for(let j=0;j<4;j++)ring(g,cream,0,0,.19-.032*j,.1+j*.085);break;
  case 8:cylinder(g,cream,0,0,0,.3,.46);cylinder(g,0x824018,0,.23,0,.26,.016);ring(g,gold,.29,0,0,.14,.04);ring(g,pink,0,-.06,0,.3,.044).rotation.x=1.57;break;
  case 10:g.add(models.cart.clone());g.children[0].position.y=-.32;break;
  case 13:case 25:
    for(let k=0;k<6;k++)ring(g,k%2?pink:cyan,0,k*.12-.3,0,i===13?.15+k*.069:.31,.044).rotation.x=Math.PI/2+.11;break;
  case 14:
   ball(g,gold,0,0,0,.36,.21,.23);ball(g,gold,.23,.22,0,.15,.33,.15);
   ball(g,gold,.21,.46,0,.21);ball(g,pink,.2,.64,0,.14,.07,.07);
   for(const s of [-1,1]){ball(g,ink,.27,.49,.18*s,.042);ball(g,0xe35424,-.43,-.15,s*.1,.17,.05,.085)}
   ball(g,0xff6c11,.41,.42,0,.13,.06,.11);break;
  case 15:
   ball(g,0xbf4b9a,0,.12,0,1.16,.16,.62);ball(g,0xf4a6cd,.42,.29,0,.69,.34,.64);
   ball(g,cream,.45,.64,0,.23);break;
  case 16:
   cylinder(g,steel,0,-.35,0,.03,.92);
   for(let j=0;j<8;j++)mesh(g,new T.SphereGeometry(1,4,7,j*Math.PI/4,Math.PI/4,0,1.5),j%2?pink:cream).scale.y=.46;break;
  case 17:
   for(const x of [-.51,.51]){
     stroke(g,steel,[[x,0,-.32],[x,.91,-.32],[x,.91,.32],[x,0,.32]],.048);
     for(const z of [-.32,.32])ball(g,ink,x,.07,z,.103)
   }box(g,steel,0,.63,-.27,1,.08,.08);break;
  case 18:ball(g,0xe64b25,0,0,0,.46,.21,.36);ball(g,cream,0,.12,0,.43,.15,.34);ball(g,ink,0,.29,0,.09);break;
  case 19:case 20:soft(g,i===20?ink:0x52e56e,0,0,0,.44,.75,.26);box(g,steel,0,.39,0,.17,.13,.13);for(let j=0;j<4;j++)box(g,j===3?pink:cream,0,-.21+j*.14,.136,.29,.076,.02);break;
  case 23:case 24:ball(g,i===23?cyan:pink,0,0,0,.36);box(g,cream,0,0,.36,.41,.09,.05);if(i===24)box(g,cream,0,0,.36,.09,.41,.05);break;
  case 26:cylinder(g,0x926329,0,-.23,0,.044,.88);for(let j=0;j<6;j++)ball(g,j%2?pink:cream,Math.sin(j)*.1,.29,Math.cos(j)*.1,.116,.31,.12);break;
  case 28:stroke(g,steel,[[0,.48,0],[0,-.22,0],[.27,-.33,0],[.35,-.07,0]],.065);ring(g,gold,0,.38,0,.124,.04);break;
 }
 return g})
}
export function parcel(){
 return repeated('parcel',()=>{
 const g=group();
 const mat=new T.MeshStandardMaterial({color:0x7828da,roughness:.24,metalness:.25,emissive:0x320186});
 soft(g,mat,0,0,0,.98,.98,.98,.12);
 soft(g,gold,0,.37,0,1.04,.1,1.04,.06);
 const map=texture(128,128,c=>{c.fillStyle='#fff9ba';c.font='bold 108px Arial';c.textAlign='center';c.fillText('?',64,105)});
 for(let i=0;i<4;i++){const face=group(g);face.rotation.y=i*Math.PI/2;decal(face,map,0,-.047,.504,.88,.88)}
 for(const x of [-.14,.14])ring(g,gold,x,.54,0,.14,.039).scale.y=.71;
 return g})
}
export function timing(scene,track,s,title='GRANDMA  GRAND  PRIX'){
 const arch=group(scene);arch.position.copy(track.at(s));arch.rotation.y=track.yaw(s);arch.add(models.arch.clone());
 const map=texture(1536,128,(c,w,h)=>{
  c.fillStyle='#261442';c.fillRect(0,0,w,h);c.fillStyle='#fff';
  for(let x=0;x<48;x++)for(let y=0;y<4;y++)if((x<8||x>=40)&&(x+y)%2)c.fillRect(x*32,y*32,32,32);
  c.textAlign='center';c.fillStyle='#ffdd41';c.font='italic 900 108px Barlow, sans-serif';c.fillText(title,w/2,103,966)
 });
 decal(arch,map,0,5.31,.557,13.49,1.06);
 decal(arch,map,0,5.31,-.557,13.49,1.06).rotation.y=Math.PI;
 const lights=Array.from({length:5},(_,i)=>ball(arch,0xfe2540,(i-2)*.86,4.47,.206,.238,.238,.075,false));
 for(let i=0;i<12;i++){
   const o=box(arch,cream,[0,-3.8,3.8][i%3],.033,3.34+3.6*Math.floor(i/3),1.84,.021,.107,false);
   for(let x of [-.89,.89])box(arch,cream,o.position.x+x,.033,o.position.z-.23,.06,.021,.44,false)
 }
 const flags=texture(512,64,c=>{c.fillStyle='#fff';c.fillRect(0,0,512,64);c.fillStyle='#21152b';for(let x=0;x<32;x++)for(let y=0;y<4;y++)if((x+y)%2)c.fillRect(x*16,y*16,16,16)});
 decal(arch,flags,0,.043,0,13,1.58,true);
 return t=>lights.forEach((l,i)=>l.material.color.set(t>=0?0x39ff80:i<Math.ceil(5+t*1.65)?0xff2244:0x531531))
}
export function markings(scene,track,ramps){
 for(const r of ramps){
  const g=group(scene);g.position.copy(track.at(r.s-r.len/2,r.x,.052));g.rotation.y=track.yaw(r.s-r.len/2);
  const m=box(g,0x38275b,0,.18,0,r.width,.31,r.len);m.rotation.x=.16;
  decal(m,colorStrip('#f33e46'),0,.161,0,r.width-.09,r.len,true);
  for(const side of [-1,1])box(m,gold,side*r.width*.5,.14,0,.1,.14,r.len)
 }
 for(const {s,len,side} of track.cuts){
  for(let j=0;j<5;j++){
   const d=s+len*(j+1)/6;
   const o=group(scene);o.position.copy(track.at(d,8.15*side,.047));o.rotation.y=track.yaw(d);
   decal(o,colorStrip('#00bcac'),0,0,0,2.05,3.1,true)
  }
 }
}
