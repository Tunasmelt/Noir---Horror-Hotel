// Desk centres in metres. The same lettering appears on the paper and in the HUD.
export const guests = [
  [-11, -8, "LARK", "RIGHT LIFT", "The right lift leads to the rooftop radio"],
  [
    -11,
    2,
    "FINCH",
    "LEFT LIFT",
    "Take the left lift to the basement generator",
  ],
  [
    -11.05,
    -21.03,
    "HERON",
    "STAFF PASSAGE",
    "Security has a shutter beside the roof lift",
  ],
  [
    -2.88,
    -21.03,
    "SWIFT",
    "EAST ROUTE",
    "Go east through the salon and laundry to reach Security",
  ],
].map(([x, z, name, title, clue], i) => ({
  x,
  z,
  name,
  title,
  clue,
  number: 101 + i,
}));
