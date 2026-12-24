import {test} from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import {MeshoptSimplifier} from "three/addons/libs/meshopt_simplifier.module.js";
import {distanceDetail} from "../src/engine/distanceDetail.js";

test("Lite distance detail preserves the near mesh, avoids thrashing and restores interactions",async()=>{
  await MeshoptSimplifier.ready;
  const g=new T.SphereGeometry(1,48,32), original=g.index.array.slice();
  const root=new T.SkinnedMesh(g);
  const update=distanceDetail(root,MeshoptSimplifier);
  const buffer=g.index;
  assert.deepEqual(g.drawRange,{start:0,count:original.length});
  update(17,true);
  assert.equal(g.drawRange.start,original.length);
  assert.ok(g.drawRange.count>0 && g.drawRange.count<original.length/2);
  update(12,true);
  assert.equal(g.drawRange.start,original.length);
  update(8,true);
  assert.equal(g.drawRange.start,0);
  update(25,true);
  update(25,false);
  assert.equal(g.index,buffer);
  assert.deepEqual(g.drawRange,{start:0,count:original.length});
  assert.deepEqual(g.index.array.slice(0,original.length),original);
});
