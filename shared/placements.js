// [room, model, X, support height, Z, yaw, scale, optional floor footprint]
const data = [
  ["North Arcade", "clock", 0, 1.17, -10.48, Math.PI, 1.32],
  ["Room 103", "case", -12.8, 0, -20.78, 0.25, 1.15, [1.12, 0.75]],
  ["Room 104", "case", -1.15, 0, -20.93, -0.25, 1, [1, 0.66]],
  ["Winter Salon", "urn", 1.08, 0, -20.91, 0, 1, [0.77, 0.77]],
  ["Winter Salon", "urn", 7, 0, -20.91, 0, 1, [0.77, 0.77]],
  ["Laundry", "crate", 12.84, 0, -20.67, 0, 1, [1, 0.66]],
  ["Reception", "case", -1.311, 0, -5.761, 0, 1, [0.817, 0.405]],
  ["Reception", "bell", 0.606, 1.177, -6.28, 0, 0.87],
  ["Reception", "telephone", 1.285, 1.177, -6.46, -0.18, 0.86],
  ["Reception", "key", -0.54, 1.177, -6.26, 0.36],
  ["Gallery corridor", "case", -3.09, 0, 1.721, 0.02, 1.12, [0.95, 0.5]],
  ["Gallery corridor", "case", -3.15, 0.514, 1.7, -0.11, 0.8],
  ["Gallery corridor", "clock", 3.643, 1.04, 0.343, -Math.PI / 2, 0.87],
  ["Room 101", "clock", -11.66, 1.124, -7.85, 0.18, 0.71],
  ["Room 101", "key", -10.42, 0.96, -7.84, -0.25],
  ["Room 101", "books", -11.66, 0.96, -7.85, -0.2, 0.7],
  ["Room 102", "case", -12.94, 0, 8.935, 0.08, 1, [0.91, 0.5]],
  ["Room 102", "books", -11.64, 0.96, 2.07, 0.15],
  ["Room 102", "bottle", -10.38, 0.96, 2.14, 0.1],
  ["Room 102", "cup", -10.61, 0.96, 2.24, -0.3],
  ["Security", "recorder", 9.56, 1.06, -7.884, 0.05, 0.84],
  ["Security", "cup", 12.39, 1.06, -7.85, 0],
  ["Kitchen", "bottle", 10.03, 0.985, 1.21, 0],
  ["Kitchen", "bottle", 10.23, 0.985, 1.32, -0.45, 0.87],
  ["Kitchen", "cup", 11.46, 0.985, 1.48, 0.55, 1.1],
  ["Kitchen", "cloche", 11.96, 0.985, 1.11, 0],
  ["Basement", "gauge", -40.99, 1.52, -3.862, 0],
  ["Basement", "gauge", -39.01, 1.52, -3.862, 0],
  ["Basement", "crate", -42.57, 0, -4.56, 0, 1, [1, 0.66]],
  ["Rooftop", "crate", 42.6, 0, -4.55, 0, 1, [1, 0.66]],
  ["Rooftop", "recorder", 41.17, 1.26, -4.9, -0.35, 0.8],
  ["Courtyard", "urn", -5.85, 0, 14.94, 0.2, 1, [0.77, 0.77]],
  ["Courtyard", "urn", 5.85, 0, 14.94, -0.2, 1, [0.77, 0.77]],
  ["Gallery corridor", "cell", 3.55, 1.04, -0.04, -Math.PI / 2],
  ["Kitchen", "cell", 12.09, 0.985, 1.54, 0],
  ["Basement", "cell", -42.57, 0.656, -4.4, 0],
  ["Rooftop", "cell", 42.6, 0.656, -4.4, 0],
];
export const placements = data.map(
  ([room, model, x, y, z, yaw, scale = 1, footprint]) => ({
    id:
      room.toLowerCase().replaceAll(" ", "-") +
      "-" +
      model +
      "-" +
      String(x) +
      "-" +
      String(z),
    room,
    model,
    x,
    y,
    z,
    yaw,
    scale,
    footprint,
    layer: x > 25 ? "roof" : x < -25 ? "basement" : "main",
    interaction:
      model === "cell"
        ? "collect"
        : model === "bell"
          ? "ring"
          : model === "telephone"
            ? "message"
            : "scenery",
  }),
);
export const cells = placements.filter((p) => p.model === "cell");
export function recordPoint(item, index) {
  return {
    x: item.x,
    y: index === 3 ? 1.328 : index === 2 ? 1.34 : 1.24,
    z: item.z - (index === 3 ? 0.5 : 0.86),
  };
}
