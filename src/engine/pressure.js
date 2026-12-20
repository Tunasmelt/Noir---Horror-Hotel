import * as T from "three";
export const lampRadius = 0.0257;
export function mountLamp(group) {
  group.position.set(-0.0151, 0.0544, 0);
  group.rotation.set(0.12245, -0.0504, 0);
  group.scale.set(lampRadius / 0.041, lampRadius / 0.041, 0.93);
}
// Proxy volumes in metres, relative to the centre of the carried object.
// The label and brass terminals have no contact area along the grip edges.
export function boundsFor(frame, out) {
  const file = frame.item === "record";
  return out
    .set(file ? 0.226 : 0.095, file ? 0.275 : 0.108, file ? 0.028 : 0.056)
    .multiplyScalar(frame.size);
}
// CPU reference for measuring skinned vertices. Signed distance to a box
// is negative inside. Project to its closest face, rounding by 0.35 mm.
export function padPressure(v, half, weight = 1) {
  const a = half.x - Math.abs(v.x),
    b = half.y - Math.abs(v.y),
    c = half.z - Math.abs(v.z);
  const distance = Math.min(a, b, c);
  if (distance <= -0.00035) return v;
  const key = distance === a ? "x" : distance === b ? "y" : "z";
  v[key] +=
    (v[key] < 0 ? -1 : 1) * Math.min(0.009, distance + 0.00035) * weight;
  return v;
}
// After skinning the viewmodel has an identity root. Apply a small elastic
// correction in object space, leaving the skeletal pose and covers intact.
export function softContact(mesh, torch) {
  const material = mesh.material,
    prior = material.onBeforeCompile;
  const uniforms = {
    palmCenter: { value: new T.Vector3() },
    palmSpin: { value: new T.Matrix3() },
    palmBounds: { value: new T.Vector3() },
    palmAmount: { value: 0 },
    torchCenter: { value: new T.Vector3() },
    torchSpin: { value: new T.Matrix3() },
    torchActive: { value: 0 },
    switchPress: { value: 0 },
  };
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + "pressure96";
  material.onBeforeCompile = function (shader, renderer) {
    prior.call(this, shader, renderer);
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      `
 uniform vec3 palmCenter,palmBounds,torchCenter;
 uniform mat3 palmSpin,torchSpin;
 uniform float palmAmount,torchActive,switchPress;
 ` +
      shader.vertexShader.replace(
        "#include <skinning_vertex>",
        `
 #include <skinning_vertex>
 if(palmAmount>0.){
   vec3 at=(transformed-palmCenter)*palmSpin;
   vec3 gaps=palmBounds-abs(at);
   float d=min(min(gaps.x,gaps.y),gaps.z);
   if(d>-.00035){
     vec3 axis=d==gaps.x?vec3(1.,0.,0.):(d==gaps.y?vec3(0.,1.,0.):vec3(0.,0.,1.));
     transformed+=palmSpin*(axis*mix(vec3(-1.),vec3(1.),step(vec3(0.),at)))*(palmAmount*min(.009,d+.00035));
   }
 }
 if(torchActive>0.){
   vec3 at=(transformed-torchCenter)*torchSpin;
   float rad=length(at.xy);
   float button=step(.015,at.y)*(1.-smoothstep(.004,.015,length(vec2(at.x-.003,(at.z+.009)*.66))));
   float radius=${lampRadius}+.0004+.0018*smoothstep(.066,.072,at.z)+button*(.0065-.0038*switchPress);
   if(abs(at.z)<.105 && rad<radius && rad>.002){
     transformed+=torchSpin*vec3(at.xy/rad,0.)*min(.009,radius-rad);
   }
 }
 `,
      );
  };
  material.needsUpdate = true;
  const matrix = new T.Matrix4(),
    q = new T.Quaternion(),
    normal = new T.Vector3();
  return (f, press = 0) => {
    uniforms.switchPress.value = press;
    uniforms.palmAmount.value = f?.show
      ? T.MathUtils.smoothstep(f.contact, 0.42, 0.95)
      : 0;
    if (f?.show) {
      boundsFor(f, uniforms.palmBounds.value);
      uniforms.palmCenter.value.copy(f.center);
      if (f.item === "record")
        uniforms.palmCenter.value.addScaledVector(
          normal.set(0, 0, 1).applyQuaternion(f.turn),
          0.003 * f.size,
        );
      uniforms.palmSpin.value.setFromMatrix4(
        matrix.makeRotationFromQuaternion(f.turn),
      );
    }
    uniforms.torchActive.value = f?.mirror ? 0 : 1;
    torch.getWorldPosition(uniforms.torchCenter.value);
    torch.getWorldQuaternion(q);
    uniforms.torchSpin.value.setFromMatrix4(
      matrix.makeRotationFromQuaternion(q),
    );
  };
}
