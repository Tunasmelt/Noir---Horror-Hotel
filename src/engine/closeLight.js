import { ShaderChunk } from "three";

// Limit incident flashlight energy on actor surfaces at touching distance.
// Preserve the original cone, shadows, cutoff and all non-flashlight sources.
const attenuation =
  "getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay )";
const actorLights = ShaderChunk.lights_pars_begin.replace(
  attenuation,
  `getDistanceAttenuation(spotLight.distance >= 12.0 ? max(lightDistance, 2.2) : lightDistance, spotLight.distance, spotLight.decay)`,
);

// Install after skin and eye shaders, before adding the carried lamp.
export function closeLight(root) {
  const seen = new Set();
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    for (const mat of [mesh.material].flat()) {
      if (!mat?.isMeshStandardMaterial || seen.has(mat)) continue;
      seen.add(mat);
      const prior = mat.onBeforeCompile;
      const key = mat.customProgramCacheKey();
      mat.customProgramCacheKey = () => key + "/actor-flashlight-1";
      mat.onBeforeCompile = function (shader, renderer) {
        prior.call(this, shader, renderer);
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <lights_pars_begin>",
          actorLights,
        );
      };
    }
  });
}
