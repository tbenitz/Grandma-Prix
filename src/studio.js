import * as T from 'three';
import {mesh,renderer,sceneFor,shadow,ball,box,clamp,dispose,texture,decal} from './graphics.js';
import {rider,bubble} from './world.js';
import {makeTrack} from './track.js';
import {buildCourse} from './courses.js';
import {gadget,parcel,timing} from './props.js';
const tau=2*Math.PI, sin=Math.sin,cos=Math.cos;
const origin=new T.Vector3();
function backdrop(scene){
 const map=texture(1536,900,(c,w,h)=>{
   const g=c.createRadialGradient(w*.72,h*.45,36,w*.72,h*.45,w*.82);
   g.addColorStop(0,'#fff6ae');g.addColorStop(.18,'#66edea');g.addColorStop(.58,'#14aee6');g.addColorStop(1,'#3364c9');
   c.fillStyle=g;c.fillRect(0,0,w,h);
   c.save();c.translate(w*.71,h*.46);
   for(let i=0;i<31;i++){
    c.fillStyle='rgba(255,255,255,.089)';c.rotate(tau/31);c.beginPath();c.moveTo(0,0);c.lineTo(1500,0);c.lineTo(1500,132);c.fill()
   }c.restore();
   c.fillStyle='rgba(24,41,130,.17)';
   for(let x=0;x<w;x+=12)for(let y=0;y<h;y+=12){
     const r=Math.max(0,Math.min(5,Math.hypot((x/w-.71)*1.7,y/h-.38)*9-3.6));
     if(r){c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
   }
   c.save();c.translate(w*.63,h*.94);c.rotate(-.135);
   for(let j=0;j<6;j++)for(let i=-21;i<28;i++){
    c.fillStyle=(j+i)%2?'#0c65ae77':'#edffff66';c.fillRect(i*72,j*51,72,51)
   }c.restore()
 });
 scene.background=map;
}
function podium(scene,x,h,r,color,n){
 const g=new T.Group();g.position.x=x;scene.add(g);
 for(const [y,w,rad,c] of [[h-.305,.18,r*.96,0x1d2543],[h-.186,.06,r,color],[h-.11,.105,r*.99,0x181430],[h-.048,.085,r*.98,0x30416a],[h-.005,.01,r*.92,0x456087]]){
  mesh(g,new T.CylinderGeometry(rad,rad*.995,w,80),c,0,y,0)
 }
 if(n){
   mesh(g,new T.CylinderGeometry(r*.94,r*.97,1.6,58),0x1d2543,0,h-1.14,0);
   const map=texture(128,128,c=>{c.fillStyle='#ffdb42';c.font='bold italic 105px Arial';c.textAlign='center';c.fillText(n,64,110)});
   decal(g,map,0,h-.47,-r,.64,.64).rotation.y=Math.PI
 }
 return g
}
function confetti(scene,count){
 const shapes=new T.InstancedMesh(new T.BoxGeometry(.15,.075,.024),new T.MeshBasicMaterial({toneMapped:false}),count),o=new T.Object3D();
 scene.add(shapes);shapes.frustumCulled=false;
 for(let i=0;i<count;i++)shapes.setColorAt(i,new T.Color([0xff285c,0xffe13a,0xfffffe,0xff7130,0x6244da][i%5]));
 return t=>{
   for(let i=0;i<count;i++){
    o.position.set(6*sin(i*773.9)+.38*cos(i+t),4.9-((t*(.42+.44*(i%3))+37*i)%6.7),1.8+1.24*cos(i*52.1));
    o.rotation.set(t+i,i-t,t*.51+i);o.updateMatrix();shapes.setMatrixAt(i,o.matrix)
   }shapes.instanceMatrix.needsUpdate=true
 }
}
export const reel=[
 [0,0,0,'Grid introduction'],[1,1,0,'Crochet Shield'],[2,2,0,'Drift charge'],[3,3,1,'Victory wave'],
 [4,7,1,'Turbo Tea'],[5,12,1,'Bingo Blast'],[15,14,0,'Knitting Ball Launcher']
];
export class Studio{
 constructor(q){
  this.q=q;this.camera=new T.PerspectiveCamera(34,1,.04,115);this.arm={a:0,b:.2,d:4.65};this.scene=null;
 }
 clear(){if(this.scene){dispose(this.scene);this.scene.background?.dispose?.()}this.scene=null;this.key='';this.model=null}
 set(kind,id=0,machine=0,parts={},index=0,standing=null){
   const show=kind==='showcase',pod=kind==='results',key=show?'show'+reel[index][2]:pod?'podium':'pit';
   const change=this.key!==key;
   if(change){
    this.clear();this.key=key;this.scene=sceneFor(show?reel[index][2]:0,this.q,!show);
    const scene=this.scene;
    if(show){
      this.track=makeTrack(reel[index][2]);this.stage=buildCourse(this.track.id,this.track,this.q);scene.add(this.stage);
      this.lights=timing(scene,this.track,0);
    }else{
      backdrop(scene);this.fall=confetti(scene,pod?220:65);
      if(!pod)podium(scene,0,0,1.62,0xffc421);
    }
    const rim=new T.DirectionalLight(0xfff4c5,1.46);rim.position.set(2,4,3);scene.add(rim)
   }
   this.kind=kind;this.index=index;
   if(pod){
     if(index){
       const cup=new T.Group();this.scene.add(cup);cup.position.set(0,.7,-1.21);
       const gold=new T.MeshStandardMaterial({color:0xffbd17,metalness:.75,roughness:.22});
       mesh(cup,new T.CylinderGeometry(.21,.26,.113,18),0x29152c,0,.06,0);
       mesh(cup,new T.CylinderGeometry(.055,.126,.3,16),gold,0,.22,0);
       mesh(cup,new T.CylinderGeometry(.28,.087,.44,20),gold,0,.56,0);
       for(const s of [-1,1])mesh(cup,new T.TorusGeometry(.139,.032,6,24),gold,s*.219,.62,0);
     }
     this.winners=standing.slice(0,3).map((r,j)=>{
      const x=[0,2.29,-2.29][j],y=[.71,.29,.05][j];
      const p=podium(this.scene,x,y,1.29,[0xffd142,0xe7ebfc,0xf38257][j],j+1);
      const model=rider(r.driver,r.scooter,r.id===0?parts:{},1);p.add(model);model.position.y=y;model.rotation.y=x*.098;
      shadow(p).position.y=y+.018;return model
     });
     return
   }
   if(show){
     [id,machine]=reel[index];
     parts=index>3?{wheels:1,bumper:1,lights:2,boost:2,spoiler:2,exhaust:2,flag:index===5?2:0,underglow:1,panels:1}:{};
   }
   const sig=JSON.stringify([id,machine,parts,index]);
   if(this.model&&this.sig===sig)return;
   if(this.model)dispose(this.pivot);
   this.sig=sig;this.pivot=new T.Group();this.scene.add(this.pivot);
   this.model=rider(id,machine,parts);this.pivot.add(this.model);shadow(this.pivot,2,2.48);
   this.shine=bubble(this.pivot);
   this.item=gadget([8,7,19,29,8,4,0][index]);this.pivot.add(this.item);
   this.item.scale.setScalar(.69);
   this.install=change?0:1
 }
 draw(t,dt,focus=0,heroY=0){
   const {scene,camera:cam,kind,arm,pivot,index:i}=this;
   if(!scene)return;
   cam.aspect=innerWidth/innerHeight;
   cam.clearViewOffset();cam.fov=34;
   if(kind==='results'){
     this.fall(t);
     this.winners.forEach((r,j)=>r.animate({time:t,win:j?(.45+.26*sin(t*2+j)) :1}));
     const dist=cam.aspect<.8?Math.max(13,12.8/cam.aspect):Math.max(7.3,21.35/cam.aspect);
     cam.position.set(.28*sin(t),2.81,-dist);cam.lookAt(0,1.12,0);
   }else if(kind==='showcase'){
     const track=this.track,s=[8,80,192,10,103,197,328][i]+t*(i===0?0:4);
     this.stage.animate?.(t,s);this.lights(t-1);
     const a=.75*sin(t*.85)+i*.83;
     pivot.position.copy(track.at(s,0,.025));pivot.rotation.y=track.yaw(s);
     this.shine.visible=i===1;this.shine.rotation.z=t*2;
     this.item.visible=[4,5,6].includes(i);this.item.rotation.y=t*4;
     this.item.position.set(-.62,1.43+.14*sin(t*3),-.3-(i===6?(t%2)*1.6:0));
     this.model.animate({time:t+1.17,steer:i===2?.95:.2*sin(t*2),drift:i===2?1:0,speed:10,win:i===3?1:0,enter:i===0?clamp(1-t,0,1):0,boost:i===4?1:0,use:i>3?.92:0});
     const d=Math.max(4.45,4.7/cam.aspect);
     const offset=new T.Vector3(d*sin(a),1.69+.41*cos(t*.86),-d*cos(a)).applyQuaternion(pivot.quaternion);
     cam.position.copy(pivot.position).add(offset);cam.lookAt(pivot.position.x,pivot.position.y+1,pivot.position.z);
     this.stage.cull?.(cam.position)
   }else{
     const pit=kind==='garage',a=pit?arm.a:-.81+.09*sin(t*.65),b=pit?arm.b:.12+.017*cos(t*.46);
     const d=cam.aspect<.8?(pit?arm.d:4.85)*2.08:pit?arm.d:Math.max(4.66,5.68/cam.aspect);
     this.fall(t);
     this.install=Math.max(0,this.install-dt*2.15);
     this.shine.visible=false;this.item.visible=false;
     this.model.animate({time:t+1.19,speed:pit?0:8,steer:pit?0:.38*sin(t*1.13),install:this.install,win:pit?0:Math.pow(Math.max(0,sin(t*.86-2)),6)*.94});
     const y=pit?arm.target??.98:.86;
     cam.position.set(sin(a)*d*cos(b),y+sin(b)*d,-cos(a)*d*cos(b));cam.lookAt(0,y,0)
   }
   if(focus||heroY)cam.setViewOffset(innerWidth,innerHeight,-innerWidth*focus,-innerHeight*heroY,innerWidth,innerHeight);
   cam.updateProjectionMatrix();renderer.render(scene,cam)
 }
}
