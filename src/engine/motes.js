import * as T from "three";
// World-anchored dust in the near cone. Wrap a small volume around the eye
// and fade its boundary. Depth testing keeps it behind the hotel geometry.
export function motes(scene, camera) {
  const count = 1050,
    xyz = new Float32Array(count * 3);
  let seed = 124789;
  for (let i = 0; i < xyz.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    xyz[i] = (seed / 4294967296) * 6;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(xyz, 3));
  const uniforms = {
    clock: { value: 0 },
    direction: { value: new T.Vector3() },
    level: { value: 0 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
    uniform float clock,level;
    uniform vec3 direction;
    varying float alpha;
    void main(){
      float phase=position.x*37.+position.z;
      vec3 drift=vec3(.065*sin(clock*.71+phase),-.039*clock,.046*cos(phase+.42*clock));
      vec3 delta=mod(position+drift-cameraPosition+3.,6.)-3.;
      vec3 v=mat3(viewMatrix)*delta;
      float d=length(delta);
      float axial=dot(normalize(v),direction);
      alpha=level*smoothstep(.93,.995,axial)*smoothstep(.32,.8,d)*(1.-smoothstep(1.5,2.95,d));
      gl_Position=projectionMatrix*vec4(v,1.);
      gl_PointSize=clamp((2.6+sin(phase))/max(.2,d),1.3,4.);
    }`,
    fragmentShader: `
      varying float alpha;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.83,.62,alpha*(1.-smoothstep(.05,.5,r)));
      }`,
  });
  const dust = new T.Points(geo, material);
  dust.name = "Suspended dust";
  dust.frustumCulled = false;
  scene.add(dust);
  return (time, beam, outside, reduced) => {
    dust.visible =
      !!beam.on && !outside && !reduced && camera.position.y < 2.65;
    if (!dust.visible) return;
    uniforms.clock.value = time;
    uniforms.direction.value
      .set(beam.x, beam.y + (beam.floorAim || 0), -1)
      .normalize();
    uniforms.level.value = 0.19 * Math.min(1, beam.power / 27);
  };
}
