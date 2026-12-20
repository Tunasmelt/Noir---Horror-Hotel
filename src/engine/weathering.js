import * as T from "three";
// World coordinates carry the wear across joins and stop furniture pieces
// from repeating the same stain. Vertex positions use the instance transform.
const finish = {
  paper: `
  float damp = max(smoothstep(2.18,3.36,pt.y),1.-smoothstep(.97,1.63,pt.y));
  float edge = stain.r+.14*damp+.09*(stain.g-.5);
  float tear = smoothstep(.77,.816,edge);
  float line = smoothstep(.699,.757,edge)*(1.-tear);
  diffuseColor.rgb*=1.-line*.63-.39*damp-.35*smoothstep(.42,.81,stain.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.165,.116,.074)*(.26+stain.b),tear);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.038,.027,.021),smoothstep(.86,.96,edge));
 `,
  rug: `
  float path = 1.-smoothstep(.03,.94,abs(pt.x+sin(pt.z*1.23)*.22));
  float thread = smoothstep(.42,.86,stain.b+.174*path);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.192,.061,.037),thread*.62);
  diffuseColor.rgb*=.63+.54*stain.r;
 `,
  floor: `
  diffuseColor.rgb*=.47+.77*stain.b;
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.029,.018,.013),.72*smoothstep(.56,.89,stain.r));
  specularStrength*=.38+1.19*stain.b;
 `,
  wood: `
  float nick = smoothstep(.73,.88,stain.r+.09*stain.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.106,.046),nick*.36);
  diffuseColor.rgb*=.72+.42*stain.g;
  specularStrength*=.3+.96*stain.g;
 `,
  brass: `
  float oxide=smoothstep(.59,.89,stain.r+.18*(stain.g-.5));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.028,.061,.047),oxide*.91);
  specularStrength*=1.-.85*oxide;
 `,
  enamel: `
  diffuseColor.rgb*=1.-.46*smoothstep(.51,.86,stain.g);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.121,.061,.031),smoothstep(.765,.842,stain.r));
 `,
  stone: `
  float wet=smoothstep(.41,.61,stain.r+.18*stain.b);
  diffuseColor.rgb*=1.-.39*wet;
  specularStrength*=.45+wet*3.35;
 `,
  tile: `
  diffuseColor.rgb*=1.-.55*smoothstep(.44,.84,stain.g);
  specularStrength*=.31+1.6*stain.b;
 `,
  plaster: `
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.039,.023),smoothstep(.5,.87,stain.g)*.82);
 `,
};
export function ageMaterials(mat, lite) {
  const tex = new T.TextureLoader().load("/finishes/erosion.png");
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  for (const [name, effect] of Object.entries(finish)) {
    if (lite && !["paper", "rug", "stone", "floor"].includes(name)) continue;
    const m = mat[name];
    m.erosionTexture = tex;
    m.customProgramCacheKey = () => "erosion-" + name;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.erosion = { value: tex };
      shader.vertexShader =
        "varying vec3 surfaceWorld;\n" +
        shader.vertexShader.replace(
          "#include <project_vertex>",
          `
    #include <project_vertex>
    vec4 wp=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      wp=instanceMatrix*wp;
    #endif
    surfaceWorld=(modelMatrix*wp).xyz;`,
        );
      shader.fragmentShader =
        "uniform sampler2D erosion; varying vec3 surfaceWorld;\n" +
        shader.fragmentShader.replace(
          "#include <specularmap_fragment>",
          `
    #include <specularmap_fragment>
    vec3 pt=surfaceWorld;
    vec3 normalAxis=abs(cross(dFdx(pt),dFdy(pt)));
    vec2 surfaceUV=normalAxis.y>max(normalAxis.x,normalAxis.z)?pt.xz:vec2(pt.x+pt.z,pt.y);
    vec3 stain=texture2D(erosion,surfaceUV/${name === "brass" || name === "wood" ? "2.4" : "6.2"}).rgb;
    ${effect}`,
        );
    };
  }
}
