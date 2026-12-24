import { screened } from "./occlusion.js";
import * as T from "three";

// A single long batch can span the hotel. Only compact immutable, non-casting
// primitives. Preserve source transforms, instance colours and full bounds.
export function staticBatches(groups, camera, walls) {
  const matrix=new T.Matrix4(), previous=new T.Matrix4(), frustum=new T.Frustum();
  let first=true;
  const entries=[];
  for(const mesh of groups){
    if(!mesh.isInstancedMesh || mesh.castShadow || mesh.userData.keepFrame ||
       mesh.count<3 || !mesh.userData.fixedBatch)continue;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    const matrices=mesh.instanceMatrix.array.slice(), colors=mesh.instanceColor?.array.slice();
    const bounds=Array.from({length:mesh.count},(_,i)=>{
      mesh.getMatrixAt(i,matrix);
      return mesh.geometry.boundingBox.clone().applyMatrix4(matrix).expandByScalar(.012);
    });
    const order=Int32Array.from(bounds,(_,i)=>i);
    entries.push({mesh,matrices,colors,bounds,order});
  }
  return ()=>{
    camera.updateMatrixWorld();
    matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    if(!first && matrix.equals(previous)) return;
    first=false;
    previous.copy(matrix);
    frustum.setFromProjectionMatrix(matrix);
    for(const {mesh,matrices,colors,bounds,order} of entries){
      let count=0,dirty=false;
      if(frustum.intersectsBox(mesh.boundingBox)){
        for(let i=0;i<bounds.length;i++){
          if(!frustum.intersectsBox(bounds[i]))continue;
          if(walls && screened(camera.position,bounds[i],walls))continue;
          if(order[count]!==i){
            order[count]=i;dirty=true;
            for(let k=0;k<16;k++)mesh.instanceMatrix.array[count*16+k]=matrices[i*16+k];
            if(colors)for(let k=0;k<3;k++)mesh.instanceColor.array[count*3+k]=colors[i*3+k];
          }
          count++;
        }
      }
      mesh.count=count;
      if(dirty){
        mesh.instanceMatrix.needsUpdate=true;
        if(colors)mesh.instanceColor.needsUpdate=true;
      }
    }
  };
}
