import {controller as gamepadController,standardPad} from "./gamepad.js";
import {settings,actions} from "../settings.js";
export function controls(canvas, online, yaw) {
  const controller = new AbortController();
  const listen = (target, event, fn) =>
    target.addEventListener(event, fn, { signal: controller.signal });
  let blocked=false;
  const keys=new Set(),pad=gamepadController(),touches=new Map();
  const active=code=>keys.has(code)||pad.held.has(code)||touches.has(code);
  let inspecting = false,
    spin = 0,
    tip = 0;
  let shownX = 0, shownY = 0;
  function turn(x, y) {
    spin = Math.max(-0.66, Math.min(0.66, spin + x));
    tip = Math.max(-0.31, Math.min(0.31, tip + y));
  }
  let pitch = 0,
    light = online,
    pendingLight,
    use = false,
    vault = false;
  function press(code) {
    if(blocked)return;
    keys.add(code);
    trigger(code);
  }
  function trigger(code){
    if (code === "KeyF") {
      light = !light;
      pendingLight = light;
    }
    if (code === "KeyE") use = true;
    if (code === "Space") vault = true;
  }
  function clear() {
    keys.clear();pad.reset();touches.clear();
    pointer = undefined;
    inspecting = false;
    spin = tip = shownX = shownY = 0;
    use = vault = false;
  }
  function binding(code){
    if(code==="ArrowLeft"||code==="ArrowRight")return code;
    return Object.keys(actions).find(k=>settings().keys[k]===code);
  }
  listen(window, "keydown", (e) => {
    if (blocked || e.target.tagName === "SELECT" || e.ctrlKey || e.altKey || e.metaKey)
      return;
    if (e.code === "Space") e.preventDefault();
    const key=binding(e.code);
    if (key && !e.repeat) press(key);
  });
  listen(window, "keyup", (e) => keys.delete(binding(e.code)));
  listen(window, "blur", clear);
  listen(document, "visibilitychange", clear);
  function rotate(x, y, f, stick=false) {
    if(blocked)return;
    if(!stick)f *= settings().sensitivity / 100;
    if (inspecting) {
      turn(x * f, -y * f);
      return;
    }
    if(settings().invert)y=-y;
    yaw -= x * f;
    pitch = Math.max(-1.54, Math.min(1.3, pitch - y * f));
  }
  // A second finger must not replace the origin of a live drag.
  let dragX, dragY, pointer;
  const endDrag = (e) => {
    if (pointer === e.pointerId) pointer = undefined;
  };
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    listen(canvas, event, endDrag);
  listen(canvas, "pointerdown", (e) => {
    if (pointer != null) return;
    pointer = e.pointerId;
    dragX = e.clientX;
    dragY = e.clientY;
    canvas.focus({ preventScroll: true });
    if (online && e.pointerType === "mouse" && canvas.requestPointerLock)
      canvas.requestPointerLock()?.catch(() => {});
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas, "pointermove", (e) => {
    if (pointer === e.pointerId && !document.pointerLockElement && canvas.hasPointerCapture(e.pointerId)) {
      rotate(e.clientX - dragX, e.clientY - dragY, 0.005);
      dragX = e.clientX;
      dragY = e.clientY;
    }
  });
  listen(document, "mousemove", (e) => {
    if (document.pointerLockElement === canvas)
      rotate(e.movementX, e.movementY, 0.002);
  });
  const down = (k) => Number(active(k));
  const aimStick=(x,y,f)=>rotate(x,y,f,true);
  return {
    press,
    touch(code,id){
      if(blocked)return;
      if(!touches.has(code)){touches.set(code,new Set());trigger(code);}
      touches.get(code).add(id);
    },
    lift(code,id){
      const ids=touches.get(code);
      if(ids?.delete(id) && !ids.size)touches.delete(code);
    },
    block(value){blocked=value; clear();pendingLight=undefined;},
    get pendingLight() {
      return pendingLight;
    },
    start() {
      clear();
      pendingLight = undefined;
      light = online;
    },
    holding: () => active("KeyE"),
    inspect(view, dt, reduced = false) {
      inspecting = !!view?.active;
      if (!view) {
        spin = tip = shownX = shownY = 0;
        return;
      }
      if (inspecting) {
        turn((down("ArrowRight") - down("ArrowLeft")) * dt * 1.4, 0);
        // Bound a flick in radians per second. Freeze on release so there
        // is no residual rotation during stow. Reduced motion tracks directly.
        const distance = Math.hypot(spin - shownX, tip - shownY);
        const t = reduced || !distance ? 1 : Math.min(1, 8 * Math.min(dt, .04) / distance);
        shownX += (spin - shownX) * t;
        shownY += (tip - shownY) * t;
      }
      view.spin = shownX;
      view.tip = shownY;
    },
    release: (code) => keys.delete(code),
    look: () => [yaw, pitch],
    reset(a, b) {
      clear();
      yaw = a;
      pitch = b;
    },
    read(dt) {
      if(!blocked && !document.hidden && settings().gamepad)
        pad.poll(standardPad(),settings(),dt,trigger,aimStick);
      else pad.reset();
      if (!inspecting)
        yaw += dt * 2.125 * (down("ArrowLeft") - down("ArrowRight"));
      const k = {
        x: down("KeyD") - down("KeyA"),
        z: down("KeyS") - down("KeyW"),
        lean: down("KeyR") - down("KeyQ"),
        run: down("ShiftLeft"),
        low: down("KeyC"),
        light,
        vault,
        use,
        yaw,
        pitch,
      };
      use = vault = false;
      pendingLight = undefined;
      return k;
    },
    dispose() {
      controller.abort();
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    },
  };
}
