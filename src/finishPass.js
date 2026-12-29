import * as T from 'three';

// One full-screen pass for single-view WebGL. Keep the instruments out of
// the render target so their labels stay sharp through a boost.
export function finishPass(renderer,quality,trails){
 if(!renderer.isWebGLRenderer||(!trails&&quality<2)||!renderer.extensions.has('EXT_color_buffer_float'))return null;
 const extent=new T.Vector2();
 const frame=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:quality>=2?2:0,depthBuffer:true});
 const lens=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const scene=new T.Scene();
 const mat=new T.ShaderMaterial({
  uniforms:{shot:{value:frame.texture},stepUV:{value:new T.Vector2()},rush:{value:0},bloom:{value:quality>=2?.12:.0}},
  depthTest:false,depthWrite:false,
  vertexShader:`
   varying vec2 vUv;
   void main(){
    vUv=uv;
    gl_Position=vec4(position.xy,0.,1.);
   }`,
  fragmentShader:`
   varying vec2 vUv;
   uniform sampler2D shot;
   uniform vec2 stepUV;
   uniform float rush, bloom;
   vec3 bright(vec2 offset){
    vec3 a=texture2D(shot,vUv+offset*stepUV).rgb;
    return min(vec3(2.),max(a-1.18,0.));
   }
   void main(){
    vec2 radial=vUv-vec2(.5,.55);
    float mask=smoothstep(.16,.65,length(radial));
    vec2 stepR=radial*mask*rush;
    vec3 c=texture2D(shot,vUv).rgb;
    if(rush>.00001){
     c=c*.4+texture2D(shot,vUv-stepR).rgb*.3
      +texture2D(shot,vUv-2.*stepR).rgb*.2
      +texture2D(shot,vUv-3.*stepR).rgb*.1;
    }
    if(bloom>.0){
     vec3 glow=bright(vec2(3.,1.))+bright(vec2(-3.,-1.))+bright(vec2(-1.,3.))+bright(vec2(1.,-3.))
        +bright(vec2(6.,-4.))+bright(vec2(-6.,4.))+bright(vec2(-4.,-6.))+bright(vec2(4.,6.));
     c+=glow*bloom*.125;
    }
    gl_FragColor=vec4(c*(1.-.135*mask),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat);quad.frustumCulled=false;scene.add(quad);
 return {
   draw(world,camera,speed,boost){
     renderer.getDrawingBufferSize(extent);
     frame.setSize(extent.x,extent.y);
     mat.uniforms.stepUV.value.set(1/extent.x,1/extent.y);
     mat.uniforms.rush.value=trails?Math.min(1,Math.max(0,(speed-11)/24))*.007+boost*.007:0;
     renderer.setRenderTarget(frame);renderer.render(world,camera);renderer.setRenderTarget(null);
     renderer.render(scene,lens)
   },
   dispose(){frame.dispose();mat.dispose();quad.geometry.dispose()}
 }
}
