import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { cropBody, positionBody } from "../src/engine/body.js";
import { clipClothing } from "../src/engine/bodyClothing.js";

test("a crossing seam retains its partial triangles and shares the interpolated edge",()=>{
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute([0,1.2,0, 1,1.2,0, 1,1.54,0, 0,1.54,0],3));
  g.setAttribute("normal",new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));
  g.setAttribute("uv",new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  g.setAttribute("skinIndex",new T.Uint16BufferAttribute([0,0,0,0,0,0,0,0,1,0,0,0,1,0,0,0],4));
  g.setAttribute("skinWeight",new T.Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0],4));
  const morph=new T.Float32BufferAttribute([0,0,0,0,0,0,0,.02,0,0,.02,0],3);
  morph.name="Inhale"; g.morphAttributes.position=[morph]; g.morphTargetsRelative=true;
  g.setIndex([0,1,2,0,2,3]);
  const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial());
  const a=new T.Bone(),b=new T.Bone();a.name="Hips";b.name="Spine";m.add(a);a.add(b);m.bind(new T.Skeleton([a,b]));
  assert.ok(clipClothing(m));
  assert.equal(g.index.count,9); // previous all-or-nothing cut lost both triangles
  assert.equal(g.attributes.position.count,7); // one shared crossing, not duplicated
  assert.equal(m.userData.clothingCut.crossings,3);
  for(let i=4;i<7;i++){
    assert.ok(Math.abs(g.attributes.position.getY(i)-1.37)<1e-6);
    assert.ok(Math.abs(g.attributes.uv.getY(i)-.5)<1e-6);
    assert.ok(Math.abs(g.morphAttributes.position[0].getY(i)-.01)<1e-6);
    assert.ok(Math.abs(g.attributes.skinWeight.getX(i)-.5)<1e-6);
    assert.ok(Math.abs(g.attributes.skinWeight.getY(i)-.5)<1e-6);
    assert.notEqual(g.attributes.skinIndex.getX(i),g.attributes.skinIndex.getY(i));
  }
});

test("partial sleeve triangles stop at the weighted arm boundary",()=>{
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute([0,1,0, 1,1,0, 0,1.2,0],3));
  g.setAttribute("skinIndex",new T.Uint16BufferAttribute([0,1,0,0,0,1,0,0,0,1,0,0],4));
  g.setAttribute("skinWeight",new T.Float32BufferAttribute([1,0,0,0,.5,.5,0,0,1,0,0,0],4));
  g.setIndex([0,1,2]);
  const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial());
  const a=new T.Bone(),b=new T.Bone();a.name="Spine";b.name="ForearmL";m.add(a);a.add(b);m.bind(new T.Skeleton([a,b]));
  assert.ok(clipClothing(m));
  assert.equal(g.index.count,6);
  assert.equal(g.attributes.position.count,5);
  for(const i of new Set(g.index.array)){
    let arm=0;
    for(let j=0;j<4;j++)if(g.attributes.skinIndex.getComponent(i,j)===1)
      arm+=g.attributes.skinWeight.getComponent(i,j);
    assert.ok(arm<=.260001);
    if(i>=3)assert.ok(Math.abs(arm-.26)<1e-6);
  }
});

test("every local outfit has a continuous clipped edge, matching attributes and bounded knee fields",async()=>{
  let cuts=0, maximum=0, peakBend=0;
  for(const role of roles) for(const tier of ["models","lite"]){
    const rig=await loadCast(role,tier), a=animateCast(role,rig,tier==="lite");
    const shoe=a.scene.getObjectByName("Footwear"), shoeIndices=shoe.geometry.index.array.slice();
    const clothing=a.scene.children.filter(m=>m.isSkinnedMesh &&
      /^(Tailoring|Blouse|Uniform|Jacket|Trousers)$/.test(m.name));
    const oldNames=clothing.map(m=>Object.keys(m.morphTargetDictionary??{}));
    cropBody(a.scene);
    assert.deepEqual(shoe.geometry.index.array,shoeIndices);
    for(const m of a.scene.children.filter(m=>m.isSkinnedMesh&&m.visible)){
      const g=m.geometry,p=g.attributes.position;
      cuts+=m.userData.clothingCut.crossings;
      const ids=[...new Set(g.index.array)];
      for(const attr of [...Object.values(g.attributes),...Object.values(g.morphAttributes).flat()])
        assert.equal(attr.count,p.count,role+" "+m.name);
      for(const i of ids){
        assert.ok(p.getY(i)<=1.370001);
        if(m.name==="Skin")assert.ok(p.getY(i)<=.320001);
        let sum=0;
        for(let j=0;j<4;j++){
          assert.ok(g.attributes.skinIndex.getComponent(i,j)<m.skeleton.bones.length);
          sum+=g.attributes.skinWeight.getComponent(i,j);
        }
        assert.ok(Math.abs(sum-1)<.001);
      }
    }
    for(let i=0;i<clothing.length;i++){
      const m=clothing[i],g=m.geometry;
      assert.deepEqual(Object.keys(m.morphTargetDictionary).slice(0,oldNames[i].length),oldNames[i]);
      for(const side of ["L","R"]){
        const field=g.morphAttributes.position[m.morphTargetDictionary["LocalKnee"+side]];
        let max=0;
        for(let j=0;j<field.count;j++)max=Math.max(max,Math.hypot(field.getX(j),field.getZ(j)));
        assert.ok(max>.001 && max<=.012001,role+" "+tier+" "+side+" "+max);
        maximum=Math.max(maximum,max);
      }
    }
    const p={id:1,role,x:0,z:5,motion:"Crouch",low:true,stride:0,energy:100};
    for(let f=0;f<30;f++)positionBody(a,p,0,1/60,false);
    for(const m of clothing)for(const side of ["L","R"]){
      const weight=m.morphTargetInfluences[m.morphTargetDictionary["LocalKnee"+side]];
      assert.ok(weight>=0&&weight<=1);
      peakBend=Math.max(peakBend,weight);
    }
    // Motion cut must update the corrective weights to the new pose, even
    // when reduced motion disables decorative cloth sway.
    p.motion="Idle";p.low=false;
    positionBody(a,p,0,1/60,true,undefined,undefined,true);
    for(const m of clothing)for(const side of ["L","R"])
      assert.ok(m.morphTargetInfluences[m.morphTargetDictionary["LocalKnee"+side]]<.3);
  }
  assert.ok(cuts>100 && peakBend>.5);
  console.log({newCutVertices:cuts,maxKneeDisplacementMetres:maximum,peakBend});
});
