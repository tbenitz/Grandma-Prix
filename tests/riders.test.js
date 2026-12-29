import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createRider} from '../src/riders.js';
import {drivers,scooters} from '../src/raceData.js';

const gestures=[
  {enter:1},{enter:.55},{install:.8},{speed:24,steer:-1,drift:1,boost:1},
  {speed:18,brake:1,air:.8,steer:1},{speed:6,hit:.87,react:1},
  {use:1,rear:1},{win:1}
];
function checkModel(model){
  const meshes=[];
  model.traverse(o=>{if(o.isMesh)meshes.push(o);});
  assert.ok(meshes.length);
  for(const m of meshes){
    const {attributes:a,index}=m.geometry;
    assert.ok(a.position.count>0);
    if(index)assert.ok(index.array.every(n=>n<a.position.count));
    for(const buffer of Object.values(a))assert.ok(buffer.array.every(Number.isFinite));
  }
  for(const [i,pose] of gestures.entries()){
    model.animate({time:1+i*.07,...pose});
    model.updateMatrixWorld(true);
    model.traverse(joint=>assert.ok(joint.matrixWorld.elements.every(Number.isFinite)));
    const box=new T.Box3().setFromObject(model);
    assert.ok(box.min.y>-.4&&box.max.y<2.9&&box.max.y>1.45);
    assert.ok(box.min.x>-2&&box.max.x<2);
  }
  for(const part of meshes){
    part.geometry.dispose();
    part.material.map?.dispose();
    part.material.dispose();
  }
  return meshes;
}
test('all driver and vehicle designs have valid geometry and articulation',()=>{
  for(let id=0;id<drivers.length;id++){
    const model=createRider(id,id%scooters.length,{},0);
    const parts=checkModel(model);
    assert.ok(parts.length>10); // inspectable body, head, arms, knees and axles
    assert.ok(model.mount && model.driver && model.head);
  }
});
test('AI riders keep working bones with one material draw per competitor',()=>{
  for(let id=0;id<drivers.length;id++){
    const model=createRider(id,id%scooters.length,{},2);
    const meshes=checkModel(model);
    assert.equal(meshes.length,1);
    const [m]=meshes;
    assert.ok(m.isSkinnedMesh);
    assert.ok(m.skeleton.bones.includes(model.head));
    const p=new T.Vector3();
    for(let i=0;i<m.geometry.attributes.position.count;i+=37){
      m.getVertexPosition(i,p);
      assert.ok(p.toArray().every(Number.isFinite));
    }
  }
});
test('garage paint, clothing, lighting and upgraded hardware can coexist',()=>{
  const parts={face:12,hair:5,glasses:3,hat:5,costume:7,jewelry:2,handbag:2,dance:3,
    outfit:'#719bf3',hairColor:'#ffcc44',paint:'#b6f177',shoes:'#794777',
    motor:2,battery:1,wheels:1,tires:2,suspension:2,seat:1,bars:1,panels:2,
    bumper:1,basket:1,lights:2,boost:2,flag:2,underglow:1,spoiler:2,exhaust:2};
  checkModel(createRider(15,9,parts,1));
});
