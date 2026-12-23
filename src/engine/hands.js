import {batchShell,tuckElbow} from "./lampShell.js";
import { armTransition } from "./viewMotion.js";
import { armPosture } from "./posture.js";
import { armEffort } from "./exertion.js";
import { assistFrame } from "./firstAssist.js";
import { braceHands } from "./firstVault.js";
import { reachArc } from "./handling.js";
import { foldArm } from "./interactionClearance.js";
import { inspectionExchange, lowerLamp } from "./inspectionExchange.js";
import { canHoldLamp } from "../../shared/battery.js";
import { softContact, mountLamp } from "./pressure.js";
import { elbowPoint } from "./contact.js";
import { grain } from "./surfaces.js";
import { gripFrame } from "./grip.js";
import { pickupProjection } from "./pickupPresentation.js";
import { bindHands, wardrobe, barrelMount } from "./viewRig.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { disposeScene } from "./dispose.js";
import { gesture } from "../../shared/gestures.js";
import { coverStow } from "./firstCover.js";
import * as T from "three";
// A second depth pass keeps the view model independent of world depth.
export function hands(renderer, fail = console.error, lite = false) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.01, 3);
  const fill = new T.HemisphereLight(0xffeedd, 0x9091a8, 1.12),
    key = new T.DirectionalLight(0xffe7c3, 2.6);
  key.position.set(-1, 2, -1);
  scene.add(fill, key);
  const brass = 0xb47c3f,
    black = 0x18191d;
  function part(parent, g, c, x, y, z) {
    const m = new T.Mesh(
      g,
      new T.MeshPhongMaterial({
        color: c,
        shininess: c === brass ? 48 : 13,
        specular: c === brass ? 0xeec58f : 0x34302b,
      }),
    );
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const oval = (p, c, x, y, z, w, h, d) => {
    const m = part(p, new T.SphereGeometry(1, lite ? 10 : 14, lite ? 7 : 10), c, x, y, z);
    m.scale.set(w, h, d);
    return m;
  };
  const tube = (p, c, x, y, z, r, d) => {
    const m = part(p, new T.CylinderGeometry(r, r, d, 24), c, x, y, z);
    m.rotation.x = Math.PI / 2;
    return m;
  };
  const arms = [-1, 1].map((s) => {
    const g = new T.Group();
    scene.add(g);
    // Taper and folds radiating from the cuff seam.
    const fabric = new T.CylinderGeometry(0.106, 0.058, 0.71, lite ? 18 : 24, lite ? 32 : 48);
    const p = fabric.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        y = p.getY(i) + 0.355,
        z = p.getZ(i),
        a = Math.atan2(z, x);
      const fold =
        1 +
        Math.exp(-y * 5) *
          (0.12 * Math.sin(y * 127 + 1.5 * Math.sin(3 * a)) +
            0.07 * Math.cos(y * 75 + 4 * a)) +
        0.035 * Math.sin(a * 8 + y * 7);
      p.setXYZ(i, x * fold, p.getY(i), z * fold);
    }
    fabric.computeVertexNormals();
    const cuff = part(g, fabric, 0x2b282a, s * 0.077, -0.138, 0.39);
    if (!lite) {
      cuff.material.bumpMap = grain();
      cuff.material.bumpScale = 0.00025;
    }
    cuff.rotation.set(1.925, 0, 0, "YXZ");
    cuff.rotation.y = s * 0.24;
    const band = tube(g, black, 0, -0.011, 0.066, 0.061, 0.046);
    const edge = tube(g, brass, 0, -0.011, 0.051, 0.062, 0.006);
    const strap = tube(g, 0x6c4732, 0, -0.011, 0.076, 0.063, 0.018);
    for (let i = 0; i < 8; i++) {
      const a = i * 0.21 - 0.74;
      oval(
        g,
        0xc39357,
        Math.sin(a) * 0.063,
        Math.cos(a) * 0.063 - 0.011,
        0.076,
        0.003,
        0.002,
        0.001,
      );
    }
    const sleeve = new T.Group();
    for (const child of [...g.children]) sleeve.add(child);
    g.add(sleeve);
    sleeve.scale.set(0.79, 0.79, 1);
    if (s > 0) {
      sleeve.rotation.y = 1.42;
      sleeve.position.set(0.033, 0.001, 0.007);
      sleeve.applyMatrix4(barrelMount());
    } else sleeve.position.set(0, 0.002, 0.008);
    return { g, sleeve, cuff, band, strap, edge };
  });
  const supportSleeve = arms[0].sleeve.clone();
  scene.add(supportSleeve);
  const supportCuff = supportSleeve.children[0];
  const reflection = new T.Matrix4();
  let fitted,
    requested,
    rig,
    poseHand,
    pressure,
    disposed = false;
  let pending,
    requestId = 0;
  const loader = new GLTFLoader();
  function equip(role) {
    if (requested === role) return pending;
    requested = role;
    const revision = ++requestId;
    return (pending = loader
      .loadAsync((lite ? "/hands-lite/" : "/hands/") + role + ".glb")
      .then(({ scene: model }) => {
        if (disposed || requested !== role || requestId !== revision)
          return disposeScene(model);
        if (rig) {
          scene.remove(rig);
          disposeScene(rig);
        }
        rig = model;
        scene.add(rig);
        poseHand = bindHands(rig, arms, role, lite);
        pressure = softContact(
          rig.getObjectByProperty("isSkinnedMesh", true),
          torch,
        );
        fitted = role;
        const [cloth, strap, metal] = wardrobe[role];
        for (const arm of arms) {
          arm.cuff.material.color.setHex(cloth);
          arm.strap.material.color.setHex(strap);
          arm.edge.material.color.setHex(metal);
        }
      })
      .catch((e) => {
        if (!disposed && requested === role && requestId === revision) fail(e);
      }));
  }
  const torch = new T.Group();
  torch.name = "View lamp";
  arms[1].g.add(torch);
  mountLamp(torch);
  torch.updateMatrix();
  const lampProxies = [
    [new T.Vector3(0,0,-.18).applyMatrix4(torch.matrix),.049],
    [new T.Vector3(0,0,-.115).applyMatrix4(torch.matrix),.045],
    [new T.Vector3(0,0,.055).applyMatrix4(torch.matrix),.032],
    [new T.Vector3(0,0,.138).applyMatrix4(torch.matrix),.032],
    [new T.Vector3(),.063],
  ];
  const freeProxies = [[new T.Vector3(),.064],
    [new T.Vector3(.035,-.015,-.11),.045],
    [new T.Vector3(0,-.018,.058),.057]];
  let leftFold=0,rightFold=0;
  const casing = tube(torch, black, 0, 0, 0, 0.041, 0.237);
  if (!lite) {
    casing.material.bumpMap = grain();
    casing.material.bumpScale = 0.00016;
    for (const z of [-0.078, -0.071, 0.065, 0.071])
      tube(torch, 0x39302b, 0, 0, z, 0.0418, 0.002);
  }
  for (const z of [-0.11, -0.09, 0.078, 0.103])
    tube(torch, brass, 0, 0, z, 0.044, 0.008);
  tube(torch, 0x293339, 0, 0, -0.137, 0.067, 0.077);
  for (let i = 0; i < 4; i++)
    tube(torch, black, 0, 0, -0.126 - i * 0.011, 0.069, 0.005);
  tube(torch, brass, 0, 0, -0.18, 0.074, 0.016);
  tube(torch, black, 0, 0, 0.121, 0.046, 0.025);
  tube(torch, brass, 0, 0, 0.134, 0.038, 0.004);
  tube(torch, 0x302621, 0, 0, 0.138, 0.033, 0.005);
  tube(torch, 0x956938, 0, 0, 0.141, 0.017, 0.003);
  const enamel = tube(torch, 0x1e2627, 0, 0, 0.143, 0.012, 0.003);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    oval(
      torch,
      0x996b39,
      0.042 * Math.cos(a),
      0.042 * Math.sin(a),
      0.09,
      0.002,
      0.002,
      0.012,
    );
  }
  tube(torch, brass, 0, 0, -0.102, 0.053, 0.004);
  tube(torch, 0x33251a, 0, 0, -0.168, 0.074, 0.008);
  const rim = tube(torch, brass, 0, 0, -0.174, 0.075, 0.003);
  oval(torch, 0x211815, 0, 0.039, -0.009, 0.022, 0.009, 0.028);
  const button = oval(torch, brass, 0, 0.041, -0.009, 0.017, 0.007, 0.022);
  batchShell(torch,[rim,enamel,button]);
  let held,
    source,
    insert,
    previousReach = 0,
    lastPair,
    recovery = 0,
    lastPickup,
    releasePickup;
  const pickupAnchor = pickupProjection(), exchange=inspectionExchange();
  const lastWrist = new T.Vector3(),
    lastTurn = new T.Quaternion();
  const wristHome = new T.Vector3(),
    rotationHome = new T.Quaternion();
  const draw = (p, time, dt, dark, pose) => {
    if (!p || p.camera || p.out || p.caught || pose.cover >= 0.99) {
      lastPair = lastPickup = releasePickup = undefined;
      pickupAnchor.reset();
      exchange.reset();
      previousReach = recovery = leftFold = rightFold = 0;
      return;
    }
    equip(p.appearance || p.role);
    if (!rig) return;
    const t = pose.reduced ? 0 : time;
    camera.aspect = renderer.domElement.width / renderer.domElement.height;
    camera.updateProjectionMatrix();
    const { on, raised: lift, press: click, x: aimX, y: aimY } = pose.light;
    enamel.material.emissive.setHex(on ? 0x94632a : 0);
    rim.material.emissive.setHex(on ? 0xffd897 : 0);
    button.position.y = 0.046 - click * 0.006;
    const x = Math.min(0.305, 0.213 * camera.aspect);
    const right = arms[1].g,
      left = arms[0].g;
    right.position.set(
      x,
      -0.288 + 0.061 * lift + 0.004 * Math.sin(t * 2.7) - click * 0.019,
      -0.572,
    );
    right.rotation.set(0.04 + lift * 0.24 + aimY, 0.37 - aimX, -0.43, "YXZ");
    left.position.set(
      -x,
      -0.383 + 0.049 * pose.run + 0.005 * Math.cos(2.7 * t),
      -0.501,
    );
    left.rotation.set(0.13, -0.76, -0.26);
    button.material.emissive.setHex(on ? 0x86ca84 : 0);
    key.intensity = dark ? (on ? 1.1 : 0.23) : 2.5;
    fill.intensity = dark ? 0.32 : 1.1;
    right.position.x += 0.012 * pose.sway;
    right.position.y += 0.012 * pose.bob;
    left.position.y -= 0.016 * pose.sway;
    left.position.z -= 0.04 * pose.sway;
    right.position.z -= 0.056 * (pose.brake || 0);
    left.position.z -= 0.034 * (pose.brake || 0);
    const brace = pose.vaultHands ? 0 : pose.brace || 0;
    left.position.x += brace * x * 0.42;
    left.rotation.x -= brace * 0.49;
    left.rotation.z += brace * 0.31;
    left.position.z -= brace * 0.21;
    left.position.y -= (pose.land || 0) * 0.041;
    right.position.y -= (pose.land || 0) * 0.058;
    if (!pose.vaultHands) left.position.y += pose.arc * 0.169;
    right.position.y -= pose.arc * 0.09 + 0.021 * pose.run;
    right.rotation.z -= pose.run * 0.11;
    left.position.y -= pose.cover * 0.24;
    right.position.y -= coverStow(p) * 0.59;
    const {
      reach,
      twist,
      support,
      grip,
      point: pressFinger,
      sweep,
      retract,
    } = gesture(pose.reachBlocked && !p.gesture?.collected ? {...p,gesture:undefined}:p);
    const tuck = pose.tuck || 0,
      run = pose.run || 0;
    const sway = pose.reduced ? 0 : pose.sway;
    right.position.x -= 0.052 * tuck + 0.022 * run;
    right.position.y -= 0.071 * tuck + 0.024 * run + 0.021 * reach;
    right.position.z += 0.109 * tuck + 0.033 * run;
    right.rotation.x -= 0.42 * tuck + 0.116 * run + 0.06 * reach;
    right.rotation.y += 0.62 * tuck + 0.215 * run + 0.045 * sway;
    right.rotation.z += 0.18 * tuck + 0.052 * sway;
    left.rotation.z -= 0.091 * sway;
    left.position.x += 0.022 * sway;
    armEffort(left, right, pose);
    armPosture(left, right, pose, p);
    armTransition(left, right, pose, p);
    if (pose.pickupCut || pose.reachBlocked && !p.gesture?.collected) {
      lastPair = lastPickup = releasePickup = undefined;
      previousReach = recovery = leftFold = rightFold = 0;
    }
    pickupAnchor.apply(p, pose);
    const frame = pose.assist
      ? assistFrame(p, pose.assist, poseHand.assist, camera.aspect)
      : p.cover && !p.cover.entering
        ? undefined
        : gripFrame(
            p,
            pose,
            camera.aspect,
            poseHand.pad,
            poseHand.index,
            poseHand.wrap,
          );

    if(!frame?.collect)right.position.y -= 0.52 * T.MathUtils.smoothstep(frame?.mix || 0, 0, 0.33);
    if (!pose.reduced) right.position.y -= 0.36 * (pose.help?.returning || 0);
    if (held) held.visible = false;
    if (frame) {
      const target = frame.wrist;
      // Limit very oblique reaches at the screen boundary.
      if (!frame.collect && !frame.paired)
        target.x = T.MathUtils.clamp(
          target.x,
          -0.295 * camera.aspect,
          0.26 * camera.aspect,
        );
      if (!frame.collect && !frame.paired)
        target.y = T.MathUtils.clamp(target.y, -0.54, 0.19);
      left.position.lerp(target, frame.contact);
      left.quaternion.slerp(frame.rotation, frame.contact);
      if (!pose.reduced) {
        const path = reachArc(frame.contact, frame.contact < previousReach);
        left.position.x += path.x;
        left.position.y += path.y;
        left.position.z += path.z;
        left.rotateZ(path.roll);
      }
      if (frame.show && pose.object) {
        if (source !== pose.object) {
          if (held) scene.remove(held);
          source = pose.object;
          held = source.clone();
          insert = held.getObjectByName("Inspection insert");
          scene.add(held);
        }
        held.visible = true;
        if (insert) {
          const mix = pose.inspection?.mix || 0;
          insert.visible = mix > 0.002;
          if (frame.item === "record") insert.position.y = 0.488 + mix * 0.13;
          else insert.scale.y = mix;
        }
        held.scale.setScalar(frame.size);
        held.quaternion.copy(frame.turn);
        held.position
          .copy(frame.center)
          .add(
            new T.Vector3(0, -frame.origin * frame.size, 0).applyQuaternion(
              frame.turn,
            ),
          );
      }
    } else if (!pose.reachBlocked && !p.gesture?.target && !p.cover) {
      left.position.x += x * 0.58 * reach;
      left.position.y += 0.19 * reach;
      left.position.z -= 0.25 * reach;
      left.rotation.z += twist;
    }
    if (p.gesture?.searchSpot == null) left.position.x += 0.065 * sweep;
    if (
      !frame &&
      previousReach > 0.05 &&
      !pose.reduced &&
      !p.vault &&
      p.hidden == null &&
      !p.camera
    ) {
      recovery = 0.145;
      releasePickup = lastPickup;
      wristHome.copy(lastWrist);
      rotationHome.copy(lastTurn);
    }
    if (frame || pose.reduced || p.vault || p.hidden != null) {
      recovery = 0; releasePickup = undefined;
    }
    let releaseWeight = 0;
    if (recovery > 0) {
      // Begin an interrupted pickup return at the last displayed wrist.
      // Other reaches retain the original return envelope.
      if (!releasePickup) recovery = Math.max(0, recovery - dt);
      const k = T.MathUtils.smoothstep(recovery, 0, 0.145);
      if (releasePickup) { releaseWeight = k; recovery = Math.max(0, recovery - dt); }
      left.position.lerp(wristHome, k);
      left.quaternion.slerp(rotationHome, k);
    }
    if (frame || !recovery)
      lastPair = frame?.paired && frame.mirror ? frame : undefined;
    if (lastPair && !frame)
      right.position.y -= 0.52 * T.MathUtils.smoothstep(recovery, 0, 0.095);
    const normalSupport = pose.vaultHands
      ? braceHands(pose.vaultHands, left, right, poseHand.plant, camera.aspect)
      : frame || (recovery > 0.065 ? lastPair : undefined);
    leftFold = !frame && !normalSupport && pose.clearance
      ? foldArm(left,pose.clearance,freeProxies,leftFold,dt,pose.reduced) : 0;
    // Planted and paired actions retain their existing dedicated hand poses.
    const dedicated=!canHoldLamp(p)||pose.vaultHands||pose.assist||normalSupport?.paired||pose.search||p.gesture?.searchSpot!=null;
    if(dedicated)exchange.reset();
    const swap=dedicated?null:exchange.apply(normalSupport,left,pose.inspection,dt,pose.reduced,pose.pickupHardReset);
    const supportFrame=swap?swap.frame:normalSupport;
    supportSleeve.visible=!!supportFrame?.mirror;
    right.visible=!supportSleeve.visible;
    previousReach = frame?.contact || 0;
    lastPickup = frame?.collect ? {contact:frame.contact,curl:frame.curl,item:frame.item} : undefined;
    lastWrist.copy(left.position);
    lastTurn.copy(left.quaternion);
    // The elbow stays below the lens as the wrist turns independently.
    const cuff = arms[0].cuff;
    const wrist = new T.Vector3(0, -0.008, 0.055);
    const socket = arms[0].sleeve;
    const elbow = elbowPoint(
      new T.Vector3(-0.19, -0.21, 0.045),
      socket.localToWorld(wrist.clone()),
      new T.Vector3(-0.56, -1, 0.22),
    );
    // The camera has no upper arm. Hide the proximal end below the frustum
    // even at high reach or when the player looks down at the counter.
    tuckElbow(elbow,camera.fov);
    socket.worldToLocal(elbow);
    cuff.position.lerpVectors(wrist, elbow, 0.5);
    cuff.scale.y = (elbow.distanceTo(wrist) + 0.065) / 0.71;
    cuff.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      elbow.sub(wrist).normalize(),
    );
    right.position.y -= 0.044 * reach;
    right.position.x += 0.024 * reach;
    right.position.x -= x * 0.5 * support;
    right.position.z -= 0.18 * support;
    if(swap)lowerLamp(right,swap.lower);
    rightFold = right.visible && !pose.vaultHands && pose.clearance
      ? foldArm(right,pose.clearance,lampProxies,rightFold,dt,pose.reduced) : 0;

    if (supportFrame?.mirror) {
      socket.updateWorldMatrix(true, false);
      reflection.multiplyMatrices(supportFrame.mirror, socket.matrixWorld);
      reflection.decompose(
        supportSleeve.position,
        supportSleeve.quaternion,
        supportSleeve.scale,
      );
      const elbow = supportSleeve.worldToLocal(
        tuckElbow(elbowPoint(
          new T.Vector3(0.19, -0.21, 0.045),
          supportSleeve.localToWorld(wrist.clone()),
          new T.Vector3(0.56, -1, 0.22),
        ),camera.fov),
      );
      supportCuff.position.lerpVectors(wrist, elbow, 0.5);
      supportCuff.scale.y = (elbow.distanceTo(wrist) + 0.065) / 0.71;
      supportCuff.quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        elbow.sub(wrist).normalize(),
      );
    }
    poseHand(
      Math.max(frame?.contact ?? reach, (releasePickup?.contact||0)*releaseWeight, brace, pose.vaultHands?.load || 0),
      frame?.curl ?? Math.max(grip,(releasePickup?.curl||0)*releaseWeight),
      click,
      pressFinger,
      frame?.item ?? (releaseWeight>0?releasePickup?.item:undefined),
      supportFrame,
    );
    pressure(supportFrame, click);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    if (
      renderer.domElement?.dataset &&
      renderer.domElement.dataset.rig !== fitted
    )
      renderer.domElement.dataset.rig = fitted;
    renderer.autoClear = true;
  };
  draw.equip = equip;
  draw.ready = async (role) => {
    await equip(role);
    return !disposed && fitted === role;
  };
  draw.dispose = () => {
    disposed = true;
    if (held) scene.remove(held);
    disposeScene(scene);
  };
  return draw;
}
