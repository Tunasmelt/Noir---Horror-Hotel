import * as T from "three";
import { piles, hooks, leafPose, pendulum } from "../../shared/traces.js";
export function scatter(scene) {
  const c = document.createElement("canvas");
  c.width = 192;
  c.height = 256;
  const a = c.getContext("2d");
  a.fillStyle = "#d3ba92";
  a.fillRect(0, 0, 192, 256);
  a.fillStyle = "#652d24";
  a.font = "bold 18px Georgia";
  a.fillText("HOLLOW HOTEL", 12, 32);
  a.font = "12px Georgia";
  a.fillText("DEPARTURES      /     03", 14, 54);
  for (let j = 0; j < 13; j++)
    a.fillRect(15, 65 + j * 13, 161, j === 0 ? 3 : 1);
  a.strokeStyle = "#965030";
  a.lineWidth = 3;
  a.strokeRect(94, 191, 74, 34);
  a.fillText("PAID", 115, 211);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const sheet = new T.PlaneGeometry(0.16, 0.219, 3, 5).rotateX(-Math.PI / 2);
  const p = sheet.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, 0.007 * (p.getZ(i) / 0.11) ** 2);
  sheet.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ map, side: T.DoubleSide });
  const leaves = piles.map((_, i) =>
    Array.from({ length: 4 }, (_, j) => {
      const m = new T.Mesh(sheet, mat);
      m.name = "Departure slip " + i + "/" + j;
      scene.add(m);
      return m;
    }),
  );
  const metal = new T.MeshStandardMaterial({
    color: 0xc69047,
    metalness: 0.45,
    roughness: 0.39,
  });
  const tags = hooks.map(([x, z], i) => {
    const pivot = new T.Group();
    pivot.name = "Service tags " + i;
    pivot.position.set(x, i ? 0.86 : 1.024, z);
    scene.add(pivot);
    const bracket = new T.Mesh(
      new T.CylinderGeometry(0.012, 0.012, 0.21, 10),
      metal,
    );
    bracket.rotation.x = Math.PI / 2;
    bracket.position.set(x, pivot.position.y, z - 0.08);
    scene.add(bracket);
    const ring = new T.Mesh(new T.TorusGeometry(0.036, 0.005, 6, 18), metal);
    ring.position.y = -0.028;
    pivot.add(ring);
    for (let k = 0; k < 3; k++) {
      const tag = new T.Mesh(new T.BoxGeometry(0.044, 0.145, 0.012), metal);
      tag.position.set((k - 1) * 0.035, -0.12, k * 0.012);
      tag.rotation.z = (k - 1) * 0.28;
      pivot.add(tag);
    }
    return pivot;
  });
  return (s, reduced) => {
    leaves.forEach((group, i) =>
      group.forEach((m, j) => {
        const q = leafPose(s, i, j, reduced);
        m.position.set(q.x, q.y, q.z);
        m.rotation.set(q.roll * 0.36, q.yaw, q.roll, "YXZ");
      }),
    );
    tags.forEach((m, i) => (m.rotation.z = pendulum(s, i, reduced)));
  };
}
