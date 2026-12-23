import * as T from "three";

// The private view has no face/arms (the hand pass owns them). Cut crossing
// triangles at the actual boundary instead of discarding whole triangles.
const armBone = /Arm|Forearm|Hand|Thumb|Index|Middle|Ring|Little/;
const HEIGHT = 1.37, ARM = .26;
export function clipClothing(mesh) {
  const g = mesh.geometry, p = g.attributes.position;
  const attrs = Object.entries(g.attributes);
  const morphs = Object.values(g.morphAttributes).flat();
  const entries = [...attrs.map(x => x[1]), ...morphs];
  const data = new Map(entries.map(a => [a, Array.from(a.array)]));
  const {skinIndex: si, skinWeight: sw} = g.attributes;
  const arms = mesh.skeleton.bones.map(b => armBone.test(b.name));
  const scalar = [
    Array.from({length:p.count}, (_,i) => HEIGHT-p.getY(i)),
    Array.from({length:p.count}, (_,i) => ARM-Array.from({length:4}, (_,j) =>
      arms[si.getComponent(i,j)] ? sw.getComponent(i,j) : 0).reduce((a,b)=>a+b,0))
  ];
  // All six costumes cover the hips/torso. Keep exposed ankle skin but not
  // the private rig's undershirt/arm/torso skin under the moving fabric.
  if (mesh.name === "Skin")
    scalar.push(Array.from({length:p.count}, (_,i) => .32-p.getY(i)));
  let count = p.count, crossings = 0;
  const caches = scalar.map(() => new Map());
  function split(a,b,plane) {
    if (Math.abs(scalar[plane][a]) < 1e-8) return a;
    if (Math.abs(scalar[plane][b]) < 1e-8) return b;
    const key = a<b ? a+":"+b : b+":"+a, cache = caches[plane];
    if (cache.has(key)) return cache.get(key);
    const t = scalar[plane][a]/(scalar[plane][a]-scalar[plane][b]);
    const i = count++;
    cache.set(key,i); crossings++;
    for (const field of scalar) field.push(T.MathUtils.lerp(field[a],field[b],t));
    scalar[plane][i]=0;
    for (const attr of entries) {
      if(attr===si || attr===sw) continue;
      const arr=data.get(attr), size=attr.itemSize;
      for(let j=0;j<size;j++)
        arr.push(T.MathUtils.lerp(arr[a*size+j],arr[b*size+j],t));
      // Normal and tangent directions remain unit-length; morph deltas do not.
      if(attr===g.attributes.normal || attr===g.attributes.tangent) {
        const offset=i*size, length=Math.hypot(arr[offset],arr[offset+1],arr[offset+2]);
        if(length>1e-8) for(let j=0;j<3;j++) arr[offset+j]/=length;
        if(size===4) arr[offset+3]=arr[offset+3]<0?-1:1;
      }
    }
    // Skin indices are categorical. Merge actual joint influences, retaining
    // the strongest four, and normalize rather than interpolating bone IDs.
    const idx=data.get(si), weights=data.get(sw), joint=new Map();
    for (const [v,f] of [[a,1-t],[b,t]]) for(let j=0;j<4;j++){
      const k=idx[v*4+j], w=weights[v*4+j]*f;
      joint.set(k,(joint.get(k)||0)+w);
    }
    const strongest=[...joint].sort((a,b)=>b[1]-a[1]).slice(0,4);
    const sum=strongest.reduce((s,v)=>s+v[1],0);
    for(let j=0;j<4;j++){
      idx.push(strongest[j]?.[0]??0);
      weights.push(sum>0 ? (strongest[j]?.[1]??0)/sum : +(j===0));
    }
    return i;
  }
  const source=g.index?.array ?? Array.from({length:p.count},(_,i)=>i);
  const chosen=[];
  for(let i=0;i<source.length;i+=3){
    let poly=[source[i],source[i+1],source[i+2]];
    for(let plane=0;plane<scalar.length && poly.length;plane++){
      const next=[], field=scalar[plane];
      for(let j=0;j<poly.length;j++){
        const a=poly[j], b=poly[(j+1)%poly.length];
        const inside=field[a]>=-1e-8, nextInside=field[b]>=-1e-8;
        if(inside) next.push(a);
        if(inside!==nextInside) next.push(split(a,b,plane));
      }
      poly=next.filter((v,j)=>v!==next[(j+next.length-1)%next.length]);
    }
    for(let j=1;j+1<poly.length;j++)
      if(poly[0]!==poly[j] && poly[j]!==poly[j+1] && poly[0]!==poly[j+1])
        chosen.push(poly[0],poly[j],poly[j+1]);
  }
  if(crossings){
    const copied=new Map(entries.map(a=>{
      const b=new T.BufferAttribute(new a.array.constructor(data.get(a)),a.itemSize,a.normalized);
      b.name=a.name; b.setUsage(a.usage); return [a,b];
    }));
    for(const [name,a] of attrs) g.setAttribute(name,copied.get(a));
    for(const [name,list] of Object.entries(g.morphAttributes))
      g.morphAttributes[name]=list.map(a=>copied.get(a));
  }
  g.setIndex(chosen);
  const pos=g.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i);
    pos.setZ(i,pos.getZ(i)-T.MathUtils.clamp((y-.22)/.9,0,1)*.221);
  }
  pos.needsUpdate=true;
  g.boundingBox=null; g.boundingSphere=null;
  mesh.userData.clothingCut={crossings, triangles:chosen.length/3};
  return chosen.length>0;
}

// A small local shape correction restores a little knee volume lost in linear
// blend skinning. It follows the final thigh/shin bend, including foot IK.
export function fitKnees(scene) {
  const targets=[];
  scene.updateMatrixWorld(true);
  const legs=["L","R"].map(side=>{
    const thigh=scene.getObjectByName("Thigh"+side);
    const shin=scene.getObjectByName("Shin"+side);
    const foot=scene.getObjectByName("Foot"+side);
    const center=scene.worldToLocal(shin.getWorldPosition(new T.Vector3()));
    return {side,thigh,shin,foot,center};
  });
  for(const mesh of scene.children.filter(m=>m.isSkinnedMesh && m.visible &&
    /^(Tailoring|Blouse|Uniform|Jacket|Trousers)$/.test(m.name))){
    const g=mesh.geometry, {position:p,skinIndex:si,skinWeight:sw}=g.attributes;
    const list=g.morphAttributes.position??[];
    if(list.length && !g.morphTargetsRelative) continue;
    g.morphTargetsRelative=true;
    g.morphAttributes.position=list;
    for(const leg of legs){
      const field=new T.BufferAttribute(new Float32Array(p.count*3),3);
      field.name="LocalKnee"+leg.side;
      const thigh=mesh.skeleton.bones.indexOf(leg.thigh),shin=mesh.skeleton.bones.indexOf(leg.shin);
      for(let i=0;i<p.count;i++){
        let a=0,b=0;
        for(let j=0;j<4;j++){
          const k=si.getComponent(i,j),w=sw.getComponent(i,j);
          if(k===thigh)a+=w;
          if(k===shin)b+=w;
        }
        const y=p.getY(i), dx=p.getX(i)-leg.center.x,
          dz=p.getZ(i)-leg.center.z + T.MathUtils.clamp((y-.22)/.9,0,1)*.221;
        const radial=Math.hypot(dx,dz);
        const mask=(1-T.MathUtils.smoothstep(Math.abs(y-leg.center.y),.045,.15)) *
          T.MathUtils.smoothstep(Math.min(a,b),.025,.32);
        if(radial>1e-6 && mask>0)
          field.setXYZ(i,dx/radial*.012*mask,0,dz/radial*.012*mask);
      }
      list.push(field);
      targets.push({mesh,leg,index:list.length-1});
    }
    mesh.updateMorphTargets();
  }
  const upper=new T.Vector3(),lower=new T.Vector3(),knee=new T.Vector3();
  return ()=>{
    scene.updateMatrixWorld(true);
    for(const leg of legs){
      leg.shin.getWorldPosition(knee);
      leg.thigh.getWorldPosition(upper).sub(knee);
      leg.foot.getWorldPosition(lower).sub(knee);
      leg.bend=T.MathUtils.smoothstep(Math.PI-upper.angleTo(lower),.35,1.55);
    }
    for(const {mesh,leg,index} of targets) mesh.morphTargetInfluences[index]=leg.bend;
  };
}
