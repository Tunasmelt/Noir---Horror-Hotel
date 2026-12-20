export function disposeScene(scene) {
  const resources = new Set();
  scene.traverse((o) => {
    if (o.isInstancedMesh) resources.add(o);
    if (o.skeleton) resources.add(o.skeleton);
    if (o.isLight && o.map) resources.add(o.map);
    if (o.shadow) resources.add(o.shadow);
    if (o.geometry) resources.add(o.geometry);
    for (const material of [o.material].flat().filter(Boolean)) {
      resources.add(material);
      for (const field of Object.values(material))
        if (field?.isTexture) resources.add(field);
    }
  });
  resources.forEach((r) => r.dispose());
  scene.clear();
}
