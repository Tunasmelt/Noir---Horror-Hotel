// Fixed signage follows the view from the gallery looking toward the courtyard.
export function directory(k) {
  const { box, label } = k;
  for (const [x, z, text, yaw] of [
    [0, 9.79, "COURTYARD   /   EXITS", Math.PI],
    [0, 9.84, "RECEPTION   /   LIFTS", 0],
  ]) {
    box("wood", x, 2.95, z, 3.46, 0.61, 0.042);
    label(
      text,
      x,
      2.95,
      z + (yaw ? -0.026 : 0.026),
      3.38,
      0.53,
      yaw,
      "#122f2a",
      "#ffe0a8",
    );
  }
  for (const d of [-1, 1]) {
    box("brass", d * 1.67, 3.37, 9.81, 0.03, 0.3, 0.03);
    for (const x of [-2.55, 2.55]) {
      box("brass", x, 3.07, d * 1.75, 0.032, 0.86, 0.032);
    }
  }
  for (const z of [-1.75, 1.75]) {
    box("wood", 0, 2.91, z, 5.22, 0.5, 0.084);
    for (const sign of [-1, 1]) {
      label(
        sign > 0 ? "RECEPTION    •    LIFTS" : "COURTYARD    •    EXITS",
        0,
        2.91,
        z + sign * 0.047,
        3.23,
        0.4,
        sign > 0 ? 0 : Math.PI,
        "#122f2a",
        "#f5dbab",
      );
      for (const d of [-1, 1])
        label(
          d < 0 ? (z < 0 ? "101" : "102") : z < 0 ? "SECURITY" : "KITCHEN",
          d * 2.1,
          2.91,
          z + sign * 0.047,
          0.91,
          0.37,
          sign > 0 ? 0 : Math.PI,
        );
    }
  }
}
