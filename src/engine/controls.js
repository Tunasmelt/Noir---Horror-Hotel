export function controls(canvas, online, yaw) {
  const controller = new AbortController();
  const listen = (target, event, fn) =>
    target.addEventListener(event, fn, { signal: controller.signal });
  const keys = new Set();
  let inspecting = false,
    spin = 0,
    tip = 0;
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
    keys.add(code);
    if (code === "KeyF") {
      light = !light;
      pendingLight = light;
    }
    if (code === "KeyE") use = true;
    if (code === "Space") vault = true;
  }
  function clear() {
    keys.clear();
    inspecting = false;
    spin = tip = 0;
    use = vault = false;
  }
  listen(window, "keydown", (e) => {
    if (e.target.tagName === "SELECT" || e.ctrlKey || e.altKey || e.metaKey)
      return;
    if (e.code === "Space") e.preventDefault();
    if (!e.repeat) press(e.code);
  });
  listen(window, "keyup", (e) => keys.delete(e.code));
  listen(window, "blur", clear);
  listen(document, "visibilitychange", clear);
  function rotate(x, y, f) {
    if (inspecting) {
      turn(x * f, -y * f);
      return;
    }
    yaw -= x * f;
    pitch = Math.max(-1.54, Math.min(1.3, pitch - y * f));
  }
  let dragX, dragY;
  listen(canvas, "pointerdown", (e) => {
    dragX = e.clientX;
    dragY = e.clientY;
    canvas.focus({ preventScroll: true });
    if (online && e.pointerType === "mouse" && canvas.requestPointerLock)
      canvas.requestPointerLock()?.catch(() => {});
    canvas.setPointerCapture(e.pointerId);
  });
  listen(canvas, "pointermove", (e) => {
    if (!document.pointerLockElement && canvas.hasPointerCapture(e.pointerId)) {
      rotate(e.clientX - dragX, e.clientY - dragY, 0.005);
      dragX = e.clientX;
      dragY = e.clientY;
    }
  });
  listen(document, "mousemove", (e) => {
    if (document.pointerLockElement === canvas)
      rotate(e.movementX, e.movementY, 0.002);
  });
  const down = (k) => Number(keys.has(k));
  return {
    press,
    get pendingLight() {
      return pendingLight;
    },
    start() {
      clear();
      pendingLight = undefined;
      light = online;
    },
    holding: () => keys.has("KeyE"),
    inspect(view, dt) {
      inspecting = !!view?.active;
      if (!view) {
        spin = tip = 0;
        return;
      }
      if (inspecting)
        turn((down("ArrowRight") - down("ArrowLeft")) * dt * 1.4, 0);
      view.spin = spin;
      view.tip = tip;
    },
    release: (code) => keys.delete(code),
    look: () => [yaw, pitch],
    reset(a, b) {
      clear();
      yaw = a;
      pitch = b;
    },
    read(dt) {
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
