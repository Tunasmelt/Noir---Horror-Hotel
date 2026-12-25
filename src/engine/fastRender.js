import * as T from "three";

// Submit the existing world and first-person rigs as two indexed batches.
// Keep the original positions, UVs and skin weights for each retained vertex.
export function fastRender(renderer) {
  const draw = renderer.render.bind(renderer);
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 2048;
  const ctx=atlas.getContext("2d"), tiles = new WeakMap();
  const texture=new T.CanvasTexture(atlas);
  texture.generateMipmaps=false;
  texture.minFilter=T.LinearFilter;
  let slot=0, tool;
  function tile(map) {
    if (!map?.image?.width) return -1;
    if (tiles.has(map)) return tiles.get(map);
    if (slot===256) return -1;
    const id=slot++, x=(id%16)*128, y=Math.floor(id/16)*128;
    ctx.drawImage(map.image,x,y,128,128);
    tiles.set(map,id);
    texture.needsUpdate=true;
    return id;
  }
  const uniforms={
    atlas:{value:texture}, light:{value:new T.Vector4()},
    spill:{value:new T.Vector4()}, axis:{value:new T.Vector3()},
    haze:{value:new T.Color()}, power:{value:1}, exposure:{value:1},
    first:{value:0}
  };
  const mat=new T.ShaderMaterial({
    uniforms, side:T.FrontSide,
    vertexShader:`
      attribute vec4 tint;
      varying vec4 shade;
      varying vec2 coords;
      varying vec3 eye;
      void main(){
        vec4 p=viewMatrix*vec4(position,1.);
        eye=p.xyz; shade=tint; coords=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform sampler2D atlas;
      uniform vec4 light,spill;
      uniform vec3 axis,haze;
      uniform float power,exposure,first;
      varying vec4 shade;
      varying vec2 coords;
      varying vec3 eye;
      void main(){
        vec3 c=shade.rgb;
        float id=shade.w;
        if(id>=0.){
          vec2 cell=vec2(mod(id,16.),15.-floor(id/16.));
          vec4 ink=texture2D(atlas,(cell+(fract(coords)*.984+.008))/16.);
          if(ink.a<.45)discard;
          c*=ink.rgb;
        }
        vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
        float d=length(eye);
        float facing=.45+.55*abs(dot(n,normalize(vec3(.3,.8,.55))));
        float beam=smoothstep(.89,.992,dot(eye/d,light.xyz))*light.w/(1.+.045*d*d);
        vec3 delta=eye-spill.xyz;
        float other=smoothstep(.915,.994,dot(normalize(delta),axis))*spill.w/(1.+.16*dot(delta,delta));
        vec3 ambient=vec3(.18,.23,.32)+power*vec3(.68,.50,.37);
        vec3 bright=ambient+vec3(1.,.94,.78)*(beam+other);
        float fog=first>.5?0.:smoothstep(2.,21.,d);
        vec3 color=c*bright*facing*exposure;
        gl_FragColor=vec4(mix(color,haze,fog),1.);
      }`
  });
  const frustum=new T.Frustum(),vp=new T.Matrix4(),matrix=new T.Matrix4(),center=new T.Vector3();
  const cache=new WeakMap(), work=new T.Vector3(), col=new T.Color(), lamp=new T.Vector3();
  let vertices=0,indices=0,cam,hands,batch;
  function makeBatch(size){
    const g=new T.BufferGeometry(),scene=new T.Scene();
    const mesh=new T.Mesh(g,mat);
    mesh.frustumCulled=false; scene.add(mesh);
    const attr=(name,n)=>{
      const a=new T.BufferAttribute(new Float32Array(size*n),n).setUsage(T.DynamicDrawUsage);
      g.setAttribute(name,a);return a.array;
    };
    const pos=attr("position",3),uv=attr("uv",2),tint=attr("tint",4);
    g.setIndex(new T.BufferAttribute(new Uint32Array(size*6),1).setUsage(T.DynamicDrawUsage));
    return {g,scene,pos,uv,tint,index:g.index.array};
  }
  let world=makeBatch(131072),view=makeBatch(32768);
  // Reserve enough for a complete mesh even without WebAssembly reduction.
  // Retain the high-water mark across frames and release the old buffers.
  function reserve(requiredVertices, requiredIndices){
    if(requiredVertices*3<=batch.pos.length && requiredIndices<=batch.index.length)return;
    const size=Math.max(2*batch.pos.length/3,requiredVertices,Math.ceil(requiredIndices/6));
    const larger=makeBatch(size);
    for(const name of ["pos","uv","tint","index"])larger[name].set(batch[name]);
    batch.g.dispose();
    batch=larger;
    if(hands)view=batch;
    else world=batch;
  }
  function geometry(g,skin){
    const p=g.attributes.position;
    let ids=g.index?.array??Uint32Array.from({length:p.count},(_,i)=>i);
    if(tool && ids.length>180 && !p.isInterleavedBufferAttribute && p.array instanceof Float32Array){
      const goal=Math.max(36,Math.floor(ids.length*(skin ? .09 : .08)/3)*3);
      const [small]=tool.simplifySloppy(ids,p.array,3,null,goal,.12);
      if(small.length>=18)ids=small;
    }
    const unique=[], remap=new Map(), tri=new Uint32Array(ids.length);
    for(let i=0;i<ids.length;i++){
      const v=ids[i];
      if(!remap.has(v)){remap.set(v,unique.length);unique.push(v);}
      tri[i]=remap.get(v);
    }
    const result={unique,tri};cache.set(g,result);return result;
  }
  const poseStamp=new WeakMap(), bind=new T.Matrix4();
  let stamp=0;
  // Reuse the bone palette across every mesh attached to the same rig.
  function skinPoint(m,j){
    const a=m.geometry.attributes, idx=a.skinIndex.array, weights=a.skinWeight.array;
    const palette=m.skeleton.boneMatrices;
    work.applyMatrix4(m.bindMatrix);
    const {x,y,z}=work;
    let px=0,py=0,pz=0;
    for(let k=4*j;k<4*j+4;k++){
      const w=weights[k];
      if(!w)continue;
      const i=16*idx[k];
      px+=w*(palette[i]*x+palette[i+4]*y+palette[i+8]*z+palette[i+12]);
      py+=w*(palette[i+1]*x+palette[i+5]*y+palette[i+9]*z+palette[i+13]);
      pz+=w*(palette[i+2]*x+palette[i+6]*y+palette[i+10]*z+palette[i+14]);
    }
    work.set(px,py,pz).applyMatrix4(bind);
  }
  function emit(m,transform,color){
    const g=m.geometry, material=m.material, p=g.attributes.position;
    if(!g.boundingSphere)g.computeBoundingSphere();
    center.copy(g.boundingSphere.center).applyMatrix4(transform);
    if(!m.isSkinnedMesh){
      const r=g.boundingSphere.radius*transform.getMaxScaleOnAxis();
      const d=center.distanceToSquared(cam.position);
      if(!hands && (d>(21+r)**2||r*r<d*.00023))return;
      for(const plane of frustum.planes)if(plane.distanceToPoint(center)<-r)return;
    }
    const {unique,tri}=cache.get(g)??geometry(g,m.isSkinnedMesh);
    reserve(vertices+unique.length,indices+tri.length*(material.side===T.DoubleSide?2:1));
    const {pos,uv,tint,index}=batch;
    const base=vertices;
    const hair=material.name==="Hair";
    const id=hair?-1:tile(material.map), tex=g.attributes.uv, colors=g.attributes.color;
    const r=hair ? .18 : Math.sqrt(color.r), b=hair ? .085 : Math.sqrt(color.b), green=hair ? .12 : Math.sqrt(color.g);
    const skin=m.isSkinnedMesh;
    const direct=skin && p.array && g.attributes.skinWeight.array instanceof Float32Array &&
      !g.attributes.skinWeight.isInterleavedBufferAttribute && !g.attributes.skinIndex.isInterleavedBufferAttribute;
    if(direct){
      if(poseStamp.get(m.skeleton)!==stamp){
        m.skeleton.update();poseStamp.set(m.skeleton,stamp);
      }
      bind.multiplyMatrices(transform,m.bindMatrixInverse);
    }
    for(let i=0;i<unique.length;i++){
      const j=unique[i],k=vertices++;
      work.fromBufferAttribute(p,j);
      if(direct)skinPoint(m,j);
      else{
        if(skin)m.applyBoneTransform(j,work);
        work.applyMatrix4(transform);
      }
      pos[3*k]=work.x;pos[3*k+1]=work.y;pos[3*k+2]=work.z;
      uv[k*2]=tex?tex.getX(j):0;
      uv[k*2+1]=tex?(material.map?.flipY===false?1-tex.getY(j):tex.getY(j)):0;
      tint[4*k]=colors?r*Math.sqrt(colors.getX(j)):r;
      tint[4*k+1]=colors?green*Math.sqrt(colors.getY(j)):green;
      tint[4*k+2]=colors?b*Math.sqrt(colors.getZ(j)):b;
      tint[4*k+3]=id;
    }
    const reverse=(transform.determinant()<0)!==(material.side===T.BackSide);
    if(!reverse||material.side===T.DoubleSide)
      for(let i=0;i<tri.length;i++)index[indices++]=base+tri[i];
    if(reverse||material.side===T.DoubleSide)
      for(let i=tri.length-1;i>=0;i--)index[indices++]=base+tri[i];
  }
  function project(m){
    if(m.isSpotLight){
      const local=m.name==="Flashlight";
      if(!local&&!m.name.startsWith("Field spill"))return;
      center.setFromMatrixPosition(m.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      lamp.setFromMatrixPosition(m.target.matrixWorld).applyMatrix4(cam.matrixWorldInverse).sub(center).normalize();
      if(local)uniforms.light.value.set(lamp.x,lamp.y,lamp.z,Math.min(1.05,m.intensity*.035));
      else{
        uniforms.spill.value.set(center.x,center.y,center.z,m.intensity/56);
        uniforms.axis.value.copy(lamp);
      }
    }
    if(!m.isMesh||!m.material?.color||!m.material.visible||m.material.opacity<.5)return;
    if(!hands&&!m.isInstancedMesh&&!m.isSkinnedMesh&&m.frustumCulled&&!m.intersectsFrustum(frustum))return;
    if(m.isInstancedMesh){
      for(let i=0;i<m.count;i++){
        m.getMatrixAt(i,matrix);matrix.premultiply(m.matrixWorld);
        if(m.instanceColor)m.getColorAt(i,col);
        emit(m,matrix,m.instanceColor?col:m.material.color);
      }
    }else emit(m,m.matrixWorld,m.material.color);
  }
  function dirty(a,n){
    a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;
  }
  renderer.render=(scene,camera)=>{
    hands=!renderer.autoClear;cam=camera;batch=hands?view:world;
    uniforms.first.value=Number(hands);
    if(!hands){
      uniforms.spill.value.w=0;
      uniforms.haze.value.copy(scene.fog.color).convertLinearToSRGB();
      uniforms.exposure.value=renderer.toneMappingExposure;
    }
    scene.updateMatrixWorld();
    if(!camera.parent)camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    stamp++;vertices=indices=0;
    scene.traverseVisible(project);
    const {g}=batch;
    dirty(g.index,indices);
    for(const a of Object.values(g.attributes))dirty(a,vertices);
    g.setDrawRange(0,indices);
    draw(batch.scene,camera);
  };
  return {
    setup(t){tool=t;},
    power(n){uniforms.power.value=n;},
    dispose(){renderer.render=draw;world.g.dispose();view.g.dispose();mat.dispose();texture.dispose();}
  };
}
