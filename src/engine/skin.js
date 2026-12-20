import * as T from "three";
// Deterministic, tileable pores. Red drives bump, green controls the local
// specular width, blue adds low-frequency variation beneath the colour map.
export function pores() {
  const n = 256,
    pixels = new Uint8Array(4 * n * n);
  let seed = 0xa432;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const levels = [8, 16, 64, 128].map((k) => {
    const field = Float32Array.from({ length: k * k }, () => random() - 0.5);
    return (x, y) => {
      const u = (x * k) / n,
        v = (y * k) / n,
        i = Math.floor(u),
        j = Math.floor(v);
      const row = (t) =>
        T.MathUtils.lerp(field[t * k + i], field[t * k + ((i + 1) % k)], u - i);
      return T.MathUtils.lerp(row(j), row((j + 1) % k), v - j);
    };
  });
  for (let i = 0; i < n * n; i++) {
    const x = i % n,
      y = Math.floor(i / n),
      [a, b, c, d] = levels.map((f) => f(x, y));
    const tissue = 0.6 * a + 0.4 * b;
    const pore = Math.pow(Math.max(0, (random() - 0.66) * 3), 3);
    pixels.set(
      [
        145 + 46 * c + 74 * d - 67 * pore,
        206 + 45 * tissue + 37 * c + 21 * pore,
        128 + 188 * tissue + 34 * d,
        255,
      ],
      4 * i,
    );
  }
  const m = new T.DataTexture(pixels, n, n);
  m.name = "Skin microrelief";
  m.wrapS = m.wrapT = T.RepeatWrapping;
  m.repeat.set(12, 12);
  m.generateMipmaps = true;
  m.minFilter = T.LinearMipmapLinearFilter;
  m.magFilter = T.LinearFilter;
  m.needsUpdate = true;
  return m;
}
export function complexion(mesh, lite) {
  const { material, geometry: g, skeleton } = mesh;
  const eye = skeleton.getBoneByName("EyeR").getWorldPosition(new T.Vector3());
  const p = g.attributes.position,
    colors = new Float32Array(p.count * 3);
  const soft = (x, y) => Math.exp(-x * x - y * y);
  for (let i = 0; i < p.count; i++) {
    const x = Math.abs(p.getX(i)),
      y = p.getY(i) - eye.y,
      z = p.getZ(i) - eye.z;
    const front = T.MathUtils.smoothstep(z, -0.039, 0.009);
    const cheek = front * soft((x - 0.046) / 0.028, (y + 0.028) / 0.022);
    const lid = front * soft((x - eye.x) / 0.025, (y + 0.009) / 0.009);
    const nose = front * soft(x / 0.013, (y + 0.035) / 0.021);
    const ear = soft((x - 0.083) / 0.016, y / 0.043);
    const finger = 1 - T.MathUtils.smoothstep(p.getY(i), 0.81, 0.891);
    const blood = 0.9 * cheek + 0.62 * nose + 0.64 * ear + 0.41 * finger;
    colors.set(
      [
        1 - 0.16 * lid,
        0.99 - 0.208 * blood - 0.24 * lid,
        1 - 0.132 * blood - 0.12 * lid,
      ],
      i * 3,
    );
  }
  g.setAttribute("color", new T.BufferAttribute(colors, 3));
  material.vertexColors = true;
  material.roughness = lite ? 0.57 : 0.68;
  if (lite) return;
  material.roughnessMap = material.bumpMap = pores();
  material.bumpScale = 0.00027;
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <roughnessmap_fragment>",
        `
    #include <roughnessmap_fragment>
    float warmth=texelRoughness.b-.5;
    diffuseColor.rgb*=1.+vec3(.11,.21,.26)*warmth;
    float forehead=smoothstep(.86,1.,vColor.g);
    roughnessFactor*=mix(1.08,.93,forehead);
   `,
      )
      .replace(
        "#include <opaque_fragment>",
        `
    float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
    outgoingLight+=grazing*vec3(.22,.07,.035)*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);
    #include <opaque_fragment>`,
      );
  };
}
