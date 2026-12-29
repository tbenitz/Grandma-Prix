import {cpSync,rmSync,mkdirSync} from 'node:fs';
const out='_site/';
rmSync(out,{force:true,recursive:true});
mkdirSync(out);
function copy(path){cpSync(path,out+path,{recursive:true})}
for (const path of ['index.html','src','assets','node_modules/three/LICENSE','node_modules/three/build/three.module.min.js','node_modules/three/build/three.core.min.js','node_modules/three/build/three.webgpu.min.js'])copy(path);
for(const path of ['geometries/RoundedBoxGeometry.js','loaders/GLTFLoader.js','utils/BufferGeometryUtils.js','libs/meshopt_decoder.module.js'])copy('node_modules/three/examples/jsm/'+path);
for (const [family,styles] of [['barlow',['700-normal','900-italic']],['lilita-one',['400-normal']],['barlow-condensed',['900-italic']]]){
 const path='node_modules/@fontsource/'+family;
 copy(path+'/LICENSE');
 for(const style of styles)copy(path+'/files/'+family+'-latin-'+style+'.woff2');
}
