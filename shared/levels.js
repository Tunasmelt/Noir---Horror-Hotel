// X offsets separate the three independent floor meshes.
export function level({ x }) {
  return x > 25 ? "roof" : x < -25 ? "basement" : "main";
}
export const sameLevel = (a, b) => level(a) === level(b);
