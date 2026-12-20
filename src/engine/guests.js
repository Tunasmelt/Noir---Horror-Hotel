import { guests } from "../../shared/guests.js";

// Small personal effects sit on the marble, clear of the evidence and moving drawer.
export function guestStories(k) {
  const { box, orb, tube, label, shade } = k;
  for (const [i, { x, z, name, number }] of guests.entries()) {
    k.section();
    const ink = [0x21433c, 0x742539, 0x4b2822, 0x1a3b53][i];
    if (i >= 2) {
      shade(x, z, 3.3, 1.96);
      box("wood", x, 0.48, z, 2, 0.96, 0.83);
      box("marble", x, 0.934, z, 2.05, 0.052, 0.878);
      box("brass", x, 0.889, z, 2.014, 0.016, 0.854);
      for (let j = 0; j < 3; j++) {
        const y = 0.209 + j * 0.274;
        box(0x190f0e, x, y, z + 0.435, 1.92, 0.24, 0.034);
        if (j === 2) continue;
        box("wood", x, y, z + 0.465, 1.85, 0.176, 0.031);
        for (const d of [-0.46, 0.46])
          tube("brass", x + d, y, z + 0.51, 0.034, 0.2, 0.034, 0, Math.PI / 2);
      }
      for (const d of [-0.975, 0.975])
        box("brass", x + d, 0.48, z + 0.421, 0.019, 0.79, 0.017);
      label(
        number + "  /  " + name,
        x,
        2.83,
        z - 0.46,
        1.64,
        0.35,
        0,
        "#21191b",
      );
      k.lamp(x + (i === 2 ? -0.95 : 0.95), z + 0.67, 2.43);
    } else {
      // An amber reading light for the programme and desktop.
      const bulb = k.lit(0xffcb80);
      box("brass", x, 2.26, z - 1.6, 0.93, 0.066, 0.15);
      box(bulb, x, 2.214, z - 1.6, 0.88, 0.034, 0.11);
      box("brass", x, 2.26, z - 1.71, 0.062, 0.062, 0.2);
      k.lamps.push([x, 2.12, z - 0.79, 0xffbc76, 5]);
    }
    // A framed bill from the last performance and a row of railway tickets.
    const frame = x + (i < 2 ? 1.17 : 0.57),
      back = z + (i < 2 ? -1.785 : -0.3);
    const title = ["NIGHT WIRE", "THE RECITAL", "LAST EDITION", "PLATE  04"][i];
    box("wood", frame, 1.49, back, 0.68, 0.96, 0.055);
    box("brass", frame, 1.49, back + 0.03, 0.61, 0.89, 0.018);
    box(ink, frame, 1.49, back + 0.045, 0.57, 0.85, 0.014);
    orb(0xd6a761, frame, 1.623, back + 0.057, 0.364, 0.364, 0.012);
    for (let j = 0; j < 9; j++) {
      const h = 0.055 + 0.21 * Math.sin(j * 3.67) ** 2;
      box(
        0x17161c,
        frame + (j - 4) * 0.061,
        1.377 + h / 2,
        back + 0.07,
        0.063,
        h,
        0.012,
      );
    }
    label(title, frame, 1.245, back + 0.085, 0.526, 0.132);
    if (i < 2) {
      // Pin the frame over the dresser, beside the room name.
      for (let j = 0; j < 3; j++) {
        const u = x - 0.91 + j * 0.22;
        box(
          0xe1c28a,
          u,
          1.36 + 0.033 * j,
          back,
          0.193,
          0.28,
          0.016,
          0.02,
          j * 0.07,
        );
        orb("brass", u, 1.47 + 0.033 * j, back + 0.018, 0.022, 0.022, 0.022);
        for (let t = 0; t < 3; t++)
          box(
            ink,
            u,
            1.38 + 0.033 * j - t * 0.04,
            back + 0.013,
            0.126,
            0.009,
            0.009,
          );
      }
    }
    // A broadcast microphone, a small music stand, a typewriter and a plate camera.
    const a = x + (i < 2 ? 0.73 : -0.39),
      b = z - (i < 2 ? 0.22 : 0);
    if (i < 2) {
      tube("brass", a, 0.984, b, 0.235, 0.048, 0.235);
      tube("brass", a, 1.15, b, 0.039, 0.308, 0.039);
      if (i === 0) {
        orb("iron", a, 1.475, b, 0.232, 0.39, 0.192);
        for (let j = -3; j <= 3; j++)
          tube(
            "brass",
            a,
            1.475 + 0.039 * j,
            b,
            0.242 - j * j * 0.005,
            0.014,
            0.2 - j * j * 0.004,
          );
        box("brass", a, 1.477, b + 0.1, 0.017, 0.283, 0.012);
      } else {
        box("wood", a, 1.408, b, 0.51, 0.37, 0.035);
        for (const side of [-1, 1]) {
          box(0xe6d0a3, a + side * 0.115, 1.408, b + 0.022, 0.217, 0.33, 0.008);
          for (let j = 0; j < 10; j++)
            box(
              "iron",
              a + side * 0.115,
              1.51 - j * 0.017 - (j >= 5 ? 0.051 : 0),
              b + 0.029,
              0.18,
              0.003,
              0.004,
            );
          for (let j = 0; j < 14; j++)
            orb(
              "iron",
              a + side * 0.115 - 0.075 + (j % 7) * 0.024,
              1.484 - Math.floor(j / 7) * 0.138 + Math.sin(j) * 0.022,
              b + 0.033,
              0.016,
              0.014,
              0.005,
            );
        }
      }
    } else if (i === 2) {
      box("iron", a, 1.016, b, 0.681, 0.112, 0.461);
      box(0x1c3937, a, 1.135, b - 0.095, 0.631, 0.178, 0.238);
      tube("iron", a, 1.255, b - 0.101, 0.117, 0.748, 0.117, 0, Math.PI / 2);
      box(0xf1ddae, a, 1.42, b - 0.149, 0.431, 0.365, 0.011);
      for (let j = 0; j < 6; j++)
        box(
          "iron",
          a - 0.018,
          1.526 - j * 0.024,
          b - 0.14,
          0.294 + 0.041 * Math.cos(j),
          0.005,
          0.005,
        );
      for (let r = 0; r < 3; r++)
        for (let j = -4; j <= 4; j++)
          tube(
            "brass",
            a + j * 0.063,
            1.084 + r * 0.016,
            b + 0.173 - r * 0.064,
            0.048,
            0.026 + r * 0.032,
            0.048,
          );
      box("wood", a, 1.085, b + 0.224, 0.35, 0.035, 0.032);
    } else {
      box("wood", a, 1.169, b - 0.087, 0.56, 0.418, 0.241);
      for (const d of [-1, 1])
        box("brass", a + 0.247 * d, 1.169, b - 0.087, 0.019, 0.43, 0.25);
      for (let j = 0; j < 7; j++)
        box(
          j % 2 ? "iron" : ink,
          a,
          1.17,
          b + 0.048 + 0.027 * j,
          0.393 - 0.024 * j,
          0.348 - 0.018 * j,
          0.029,
        );
      for (let j = 0; j < 4; j++)
        orb(
          ["brass", "iron", "brass", 0x09151b][j],
          a,
          1.17,
          b + 0.25 + 0.021 * j,
          0.235 - 0.036 * j,
          0.235 - 0.036 * j,
          0.081,
        );
      orb(0x85b1ae, a - 0.027, 1.2, b + 0.348, 0.026, 0.026, 0.017);
    }
  }
}
