import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
export const clamp=T.MathUtils.clamp;
export const models={};
export let renderer, backend, env;
const cache=new WeakSet();
export function retain(object){
 object.traverse(n=>{if(n.geometry)cache.add(n.geometry);if(n.material)cache.add(n.material)});
 return object;
}
export function dispose(object){
 if(!object)return;
 const done=new Set();
 function clear(x){if(!x||done.has(x)||cache.has(x))return;done.add(x);x.dispose?.();}
 object.traverse(n=>{
   if(n.isInstancedMesh)clear(n);
   clear(n.geometry);
   for(const m of [n.material].flat())if(m&&!cache.has(m)){for(const x of Object.values(m))if(x?.isTexture)clear(x);clear(m)}
 });
 object.removeFromParent();
}
function lightMap(){return new Promise(resolve=>{
 const worker=new Worker(new URL('./lighting.worker.js',import.meta.url),{type:'module'});
 worker.onerror=()=>{worker.terminate();resolve()};
 worker.onmessage=({data})=>{
   const packed=Uint16Array.from(data,v=>T.DataUtils.toHalfFloat(v));
   env=new T.DataTexture(packed,256,128,T.RGBAFormat,T.HalfFloatType);
   env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.LinearSRGBColorSpace;
   env.minFilter=env.magFilter=T.LinearFilter;env.needsUpdate=true;
   worker.terminate();resolve()
 };
})}
export async function init(canvas,graphics){
 const opts={canvas,powerPreference:'high-performance',antialias:graphics.quality>0,alpha:false};
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const resources=Promise.all([lightMap(),...['cart','badge','arch'].map(async name=>{
   const {scene}=await loader.loadAsync(new URL('../assets/'+name+'.glb',import.meta.url).href);
   models[name]=retain(scene);
 })]);
 if(graphics.renderer!=='WebGL 2'&&navigator.gpu){
   try{
    const adapter=await navigator.gpu.requestAdapter();
    if(adapter && (!adapter.info?.isFallbackAdapter || graphics.renderer==='WebGPU')){
     const {WebGPURenderer}=await import('three/webgpu');
     const gpu=new WebGPURenderer(opts);await gpu.init();
     renderer=gpu;backend=gpu.backend.isWebGPUBackend?'WebGPU':'WebGL 2';
    }
   }catch(e){console.warn('Using WebGL 2',e)}
 }
 if(!renderer){renderer=new T.WebGLRenderer(opts);backend='WebGL 2'}
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
 renderer.setClearColor(0x281630);
 await resources;
}
export function sceneFor(id,q,studio=false){
 const scene=new T.Scene(),night=[6,9,10,11].includes(id),inside=[0,1,4,6,8,11,13].includes(id);
 const sky=studio?0x6e43cd:night?0x372960:inside?0xfff3e5:0x8bd8ff;
 scene.background=new T.Color(sky);
 scene.fog=new T.Fog(sky,inside?17:34,(inside?92:175)*(q?1:.75));
 const hemi=new T.HemisphereLight(night?0xcddfff:0xfffcff,night?0x9458ad:0xffdecf,night?1.42:1.69);
 const sun=new T.DirectionalLight(night?0xebf7ff:0xffefe0,inside?1.86:2.15);
 sun.position.set(-6,10,3);
 if(env){scene.environment=env;scene.environmentIntensity=studio?.56:night?.23:.26}
 scene.add(hemi,sun);
 return scene;
}
export function texture(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
export function mesh(parent,geo,col,x=0,y=0,z=0,lit=true){
 const mat=col?.isMaterial?col:(lit?new T.MeshStandardMaterial({color:col}):new T.MeshBasicMaterial({color:col,toneMapped:false}));
 const o=new T.Mesh(geo,mat);parent.add(o);o.position.set(x,y,z);return o
}
export function box(parent,col,x,y,z,w,h,d,lit=true){return mesh(parent,new T.BoxGeometry(w,h,d),col,x,y,z,lit)}
export function ball(parent,col,x,y,z,w,h=w,d=w,lit=true){const m=mesh(parent,new T.SphereGeometry(1,12,8),col,x,y,z,lit);m.scale.set(w,h,d);return m}
export function decal(parent,map,x,y,z,w,h,flat=false){
 const m=mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}),x,y,z);
 if(flat)m.rotation.x=-Math.PI/2;
 return m;
}
export function shadow(parent,w=2,d=2.6){
 const map=texture(128,128,c=>{
   const g=c.createRadialGradient(64,64,0,64,64,64);
   for(const [s,a] of [[0,.84],[.42,.61],[.7,.21],[1,0]])g.addColorStop(s,'rgba(25,14,47,'+a+')');
   c.fillStyle=g;c.fillRect(0,0,128,128);
 });
 return decal(parent,map,0,.035,0,w,d,true)
}
export function colorStrip(tint,side){
 return texture(128,256,(g,w,h)=>{
  g.fillStyle=tint;g.fillRect(0,0,w,h);
  g.fillStyle='#fff';for(let j=0;j<2;j++){
   g.beginPath();for(const [x,y] of [[0,61],[64,7],[128,61],[128,105],[64,51],[0,105]])g.lineTo(x,y+j*128);
   g.fill();
  }
 })
}
