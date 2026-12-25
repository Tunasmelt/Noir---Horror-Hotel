import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { nearFirst,skipUnlit } from "../src/engine/renderWork.js";
import { screenHotel } from "../src/engine/occlusion.js";

test("opaque depth ordering respects explicit group and render order",()=>{
  const obj=(id,z,renderOrder=0,groupOrder=0)=>({id,z,renderOrder,groupOrder,material:{id}});
  const objects=[obj(1,.9),obj(2,.2),obj(3,.1,1),obj(4,.01,-1,1)];
  assert.deepEqual(objects.sort(nearFirst).map(o=>o.id),[2,1,3,4]);
});

test("camera wall screening keeps the same caster in an off-camera light",()=>{
  const wall=[[0,0,4,.3]];
  const mesh=new T.Mesh(new T.BoxGeometry());
  mesh.castShadow=true;
  mesh.position.set(0,1,-4);
  mesh.updateMatrixWorld();
  const camera={intersectsObject:()=>true,intersectsBox:()=>true};
  const lamp={...camera};
  screenHotel([mesh],new T.Vector3(0,1,3),wall,new WeakSet([lamp]));
  assert.equal(mesh.intersectsFrustum(camera),false);
  assert.equal(mesh.intersectsFrustum(lamp),true);
  mesh.position.z=1;
  mesh.updateMatrixWorld();
  assert.equal(mesh.intersectsFrustum(camera),true);
});

test("light guards wrap only point and spot lighting and preserve custom shader hooks",()=>{
  const root=new T.Group(), mat=new T.MeshPhongMaterial();
  let calls=0;
  mat.onBeforeCompile=shader=>{calls++;shader.fragmentShader+="\n// finish";};
  mat.customProgramCacheKey=()=>"wood";
  root.add(new T.Mesh(new T.BoxGeometry(),mat));
  skipUnlit(root);skipUnlit(root);
  const shader={fragmentShader:"#include <lights_fragment_begin>"};
  mat.onBeforeCompile(shader);
  assert.equal(calls,1);
  assert.equal(mat.customProgramCacheKey(),"wood-lit-only");
  assert.equal(shader.fragmentShader.match(/if \( directLight.visible \) RE_Direct/g)?.length,2);
  assert.match(shader.fragmentShader,/getShadow\(/);
  assert.match(shader.fragmentShader,/\/\/ finish/);
});
