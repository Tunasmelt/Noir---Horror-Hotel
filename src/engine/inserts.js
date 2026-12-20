import * as T from "three";

// The source model owns these materials so the overlay can share and release
// its children with the same lifetime as the world pickup.
export const memos = [
  ["LARK   /   101", "The house went dark.", "The breaker is downstairs."],
  ["FINCH   /   102", "Three files. One signal.", "Use the roof radio."],
  ["NIGHT WATCH", "Check the corridor camera.", "It needs mains power."],
  ["PANTRY", "After the broadcast,", "either courtyard exit opens."],
];
export function insert(k, item, index) {
  const file = index != null;
  const map = k.paint(
    (c, w, h) => {
      if (file) {
        c.fillStyle = "#efe5c7";
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#983823";
        c.fillRect(0, 0, 13, h);
        c.strokeStyle = "#86563a";
        c.lineWidth = 2;
        c.strokeRect(22, 13, w - 34, h - 26);
        const [title, a, b] = memos[index];
        c.font = "bold 28px monospace";
        c.fillText(title, 44, 53);
        c.fillStyle = "#201b1c";
        c.font = "bold 37px Georgia";
        c.fillText(a, 44, 105, w - 73);
        c.fillText(b, 44, 150, w - 73);
      } else {
        c.fillStyle = "#132327";
        c.fillRect(0, 0, w, h);
        c.strokeStyle = "#edc989";
        c.lineWidth = 6;
        c.strokeRect(4, 4, w - 8, h - 8);
        c.fillStyle = "#ffda96";
        c.textAlign = "center";
        c.font = "bold 44px monospace";
        c.fillText("CHARGE +60", w / 2, 61);
        for (let j = 0; j < 10; j++) {
          c.fillStyle = j < 6 ? "#7df3c5" : "#3d5850";
          c.fillRect(26 + 46 * j, 84, 34, 33);
        }
      }
    },
    file ? 610 : 500,
    file ? 184 : 144,
  );
  const label = new T.Mesh(
    new T.PlaneGeometry(file ? 0.426 : 0.142, file ? 0.129 : 0.041),
    new T.MeshBasicMaterial({ map }),
  );
  label.name = "Inspection insert";
  label.visible = false;
  label.position.set(0, file ? 0.466 : 0.069, file ? 0.016 : 0.061);
  item.add(label);
}
