import test from "node:test";
import assert from "node:assert/strict";
import { start, action, resolve } from "../shared/match.js";
import {
  aimPoint,
  doorFraction,
  doorPose,
  leverAngle,
} from "../shared/props.js";
import { gesture } from "../shared/gestures.js";
test("both sides of the door depress the same lever before release", () => {
  for (const side of [-1, 1]) {
    const s = start([1, 2]),
      p = s.players[1];
    Object.assign(p, { x: -4 + side, z: 5 });
    action(s, p)[1]();
    resolve(s, 0.28);
    const point = aimPoint(s, p),
      angle = leverAngle(p.gesture),
      panel = doorPose(1, doorFraction(s, 1), s.hinges[1]);
    assert.ok(angle < -0.3 && point.y < 1.0);
    assert.ok(
      Math.abs(
        point.x -
          panel.x -
          (side * 0.226 * Math.cos(panel.angle) +
            (0.72 - 0.133 * Math.cos(angle)) * Math.sin(panel.angle)),
      ) < 1e-6,
    );
    assert.equal(gesture(p).reach, 1);
    resolve(s, 0.21);
    assert.equal(gesture(p).reach, 0);
    assert.equal(leverAngle(p.gesture), 0);
  }
});
