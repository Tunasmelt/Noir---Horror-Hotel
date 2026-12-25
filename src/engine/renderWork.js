import {ShaderChunk} from "three";

// Retain Three's explicit ordering constraints, then fill depth with nearby
// opaque surfaces before shading more distant ones. Transparent order is unchanged.
export function nearFirst(a,b) {
  return a.groupOrder-b.groupOrder || a.renderOrder-b.renderOrder ||
    a.z-b.z || a.material.id-b.material.id || a.id-b.id;
}

// In the pinned Three release getPointLightInfo and getSpotLightInfo set
// visible=false when attenuation or the lamp intensity yields zero radiance.
// Keep the built-in shadow sampling, attenuation, BRDF and custom finishes.
const direct = ShaderChunk.lights_fragment_begin.replace(
  /(get(?:Point|Spot)LightInfo\([^;]*;[\s\S]*?)\bRE_Direct\(/g,
  "$1if ( directLight.visible ) RE_Direct("
);
const seen = new WeakSet();
export function skipUnlit(root) {
  root.traverse(({material:m})=>{
    if(!m || seen.has(m) || !(m.isMeshStandardMaterial || m.isMeshPhongMaterial || m.isMeshLambertMaterial))return;
    seen.add(m);
    const key=m.customProgramCacheKey(), compile=m.onBeforeCompile;
    m.customProgramCacheKey=()=>key+"-lit-only";
    m.onBeforeCompile=function(shader, renderer){
      compile.call(this,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace("#include <lights_fragment_begin>",direct);
    };
  });
}
