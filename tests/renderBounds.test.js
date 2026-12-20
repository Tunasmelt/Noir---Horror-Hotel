import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { loadCast, roles } from "./castFixture.js";
import { animateCast } from "../src/engine/actors.js";
import { fieldLamp } from "../src/engine/fieldLamp.js";
import { actorBounds, poseTest } from "../src/engine/actorBounds.js";
import { screenHotel, screened } from "../src/engine/occlusion.js";

test("solid wall screening leaves doorway edges, overhead props and shadow casters intact", () => {
  const eye = new T.Vector3(0, 1.65, 4);
  const wall = [[0, 0, 4, 0.3]];
  const box = new T.Box3(new T.Vector3(-1, 0, -4), new T.Vector3(1, 2, -2));
  assert.ok(screened(eye, box, wall));
  assert.ok(!screened(eye, box, [[0, 0, 0.3, 4]]));
  assert.ok(
    !screened(eye, box, [
      [-2, 0, 3, 0.3],
      [2, 0, 3, 0.3],
    ]),
  );
  box.max.x = 3.01;
  assert.ok(!screened(eye, box, wall));
  box.max.set(1, 4, -2);
  assert.ok(!screened(eye, box, wall));
  const mesh = new T.Mesh(new T.BoxGeometry());
  mesh.position.set(0, 1, -3);
  mesh.updateMatrixWorld();
  screenHotel([mesh], eye, wall);
  const view = { intersectsObject: () => true, intersectsBox: () => true };
  assert.equal(mesh.intersectsFrustum(view), false);
  mesh.castShadow = true;
  assert.equal(mesh.intersectsFrustum(view), true);
  mesh.castShadow = false;
  eye.set(0, 1, -2);
  assert.equal(mesh.intersectsFrustum(view), true);
  eye.set(-4, 1, 0);
  assert.ok(
    screened(eye, new T.Box3(new T.Vector3(1, 0, -1), new T.Vector3(4, 3, 1)), [
      [0, 0, 0.3, 4],
    ]),
  );
});

for (const tier of ["lite", "models"])
  test(
    tier + " pose envelopes cover every skinned vertex after lamp IK",
    async () => {
      const v = new T.Vector3();
      for (const role of roles) {
        const a = animateCast(
          role,
          await loadCast(role, tier),
          tier === "lite",
        );
        const lamp = fieldLamp(a.scene),
          refresh = actorBounds(a.scene);
        a.scene.position.set(4, 0, -8);
        a.scene.rotation.y = 1.3;
        for (const [i, motion] of [
          "Idle",
          "Run",
          "Crouch",
          "Captured",
          "Crawl",
        ].entries()) {
          const p = {
            role,
            x: 4,
            z: -8,
            motion,
            stride: 0.21 * i,
            yaw: -1.84,
            pitch: 0.8 - i * 0.43,
            light: true,
            battery: 80,
            caught: motion === "Captured",
          };
          a.play(motion, 0.1, p, undefined, i === 1);
          lamp(p, 0.1, i === 1);
          a.scene.updateMatrixWorld(true);
          refresh();
          a.scene.traverse((m) => {
            if (!m.isSkinnedMesh) return;
            assert.ok(
              m.frustumCulled &&
                m.boundingSphere.radius > 0 &&
                m.boundingSphere.radius < 3,
              role + m.name,
            );
            for (let j = 0; j < m.geometry.attributes.position.count; j++) {
              m.getVertexPosition(j, v);
              if (!m.boundingSphere.containsPoint(v))
                assert.fail([role, motion, m.name, j].join(" "));
            }
          });
        }
      }
    },
  );
test("tight mesh boxes skip objects outside the view and keep window edges", () => {
  const frame = new T.Mesh(new T.BoxGeometry());
  frame.userData.keepFrame = true;
  const prop = new T.Mesh(new T.BoxGeometry());
  prop.position.set(12, 1, 0);
  prop.updateMatrixWorld();
  screenHotel([frame, prop], new T.Vector3(), []);
  assert.equal(frame.intersectsFrustum, T.Mesh.prototype.intersectsFrustum);
  const f = {
    intersectsObject: () => true,
    intersectsBox: (b) => b.min.x < 10,
  };
  assert.equal(prop.intersectsFrustum(f), false);
  prop.position.x = 5;
  prop.updateMatrixWorld();
  assert.equal(prop.intersectsFrustum(f), true);
});

test("joint bounds retain a limb spanning the light and reject an empty corner of the sphere", () => {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  camera.updateMatrixWorld();
  const cone = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix);
  const mesh = new T.Mesh();
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 3);
  const parts = [-2, 2].map((x) => ({
    pose: new T.Box3(
      new T.Vector3(x - 0.1, -0.1, -0.1),
      new T.Vector3(x + 0.1, 0.1, 0.1),
    ),
  }));
  const inside = poseTest(mesh, parts);
  mesh.position.set(0, 0, -3);
  mesh.updateMatrixWorld();
  assert.ok(inside(cone));
  mesh.position.y = 1.5;
  mesh.updateMatrixWorld();
  assert.ok(cone.intersectsObject(mesh));
  assert.equal(inside(cone), false);
  mesh.rotation.z = Math.PI / 2;
  mesh.scale.setScalar(1.15);
  mesh.updateMatrixWorld();
  assert.ok(inside(cone));
});
test("an actor retains camera and own-beam coverage when the light slot changes hands", () => {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  const view = new T.Frustum().setFromProjectionMatrix(camera.projectionMatrix);
  const cone = view.clone();
  const lights = new WeakSet([cone]);
  const mesh = new T.Mesh();
  mesh.boundingSphere = new T.Sphere(new T.Vector3(), 3);
  mesh.position.set(0, 1.5, -3);
  mesh.updateMatrixWorld();
  const root = { lampFrustum: cone };
  const testPose = poseTest(
    mesh,
    [
      {
        pose: new T.Box3(new T.Vector3(-1, -0.1, 0), new T.Vector3(1, 0.1, 0)),
      },
    ],
    root,
    lights,
  );
  assert.ok(testPose(view));
  assert.ok(testPose(cone));
  root.lampFrustum = null;
  assert.ok(testPose(view));
  assert.equal(testPose(cone), false);
});
