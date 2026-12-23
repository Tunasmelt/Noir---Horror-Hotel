import * as T from "three";
import {mergeGeometries} from "three/addons/utils/BufferGeometryUtils.js";

// Bake static fittings into two material families. Keep the live switch,
// emissive parts and textured casing as independent nodes.
export function batchShell(torch, movable){
  const groups=new Map();
  for(const mesh of torch.children){
    if(movable.includes(mesh)||mesh.material.bumpMap)continue;
    const {geometry:g,material:m}=mesh;
    const key=m.shininess;
    mesh.updateMatrix();
    g.applyMatrix4(mesh.matrix);
    const colors=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
    for(let i=0;i<colors.count;i++)colors.setXYZ(i,m.color.r,m.color.g,m.color.b);
    g.setAttribute("color",colors);
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(mesh);
  }
  for(const parts of groups.values()){
    const material=parts[0].material.clone();
    material.color.setHex(0xffffff);
    material.vertexColors=true;
    const merged=new T.Mesh(mergeGeometries(parts.map(m=>m.geometry)),material);
    merged.name="Lamp fittings";
    torch.add(merged);
    for(const mesh of parts){
      torch.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();
    }
  }
}
export function tuckElbow(elbow,fov){
  elbow.y=Math.min(elbow.y,elbow.z*Math.tan(fov*Math.PI/360)-.137);
  return elbow;
}
