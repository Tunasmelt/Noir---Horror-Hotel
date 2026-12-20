import { json } from "./source.js";
export const cast = [
  [
    "Silencer",
    {
      "caucasian-male-young": 0.82,
      "african-male-young": 0.18,
      "universal-male-young-maxmuscle-averageweight": 0.6,
    },
    null,
    null,
    "shoes03",
  ],
  [
    "Detective",
    {
      "caucasian-male-young": 0.6,
      "caucasian-male-old": 0.24,
      "asian-male-young": 0.16,
      "nose/nose-scale-depth-incr": 0.32,
    },
    "middleage_caucasian_male",
    "short04",
    "shoes01",
  ],
  [
    "Journalist",
    { "caucasian-female-young": 0.76, "asian-female-young": 0.24 },
    "young_caucasian_female",
    "bob01",
    "shoes03",
  ],
  [
    "Hacker",
    {
      "asian-male-young": 0.86,
      "caucasian-male-young": 0.14,
      "universal-male-young-averagemuscle-minweight": 0.28,
    },
    "young_asian_male",
    "short02",
    "shoes02",
  ],
  [
    "Medic",
    {
      "african-female-young": 0.85,
      "caucasian-female-young": 0.15,
      "universal-female-young-maxmuscle-averageweight": 0.26,
    },
    "young_african_female",
    "ponytail01",
    "shoes05",
  ],
  [
    "Insider",
    {
      "african-male-young": 0.42,
      "caucasian-male-young": 0.41,
      "african-male-old": 0.17,
      "universal-male-young-averagemuscle-maxweight": 0.33,
    },
    "middleage_african_male",
    "short01",
    "shoes03",
  ],
];
export function outfit(m, r, i) {
  const [, , skin, hair, shoe] = cast[i];
  const cloth = (name, id, options = {}) =>
    m.part(name, "clothes/" + id, { cover: true, ...options });
  if (!i) {
    cloth("Overcoat", "Coat", { tint: 0x343546 });
    cloth("Trousers", "male_casualsuit03", {
      tint: 0x424053,
      accept: (ps) => ps.some((p) => p.y < 0.96),
    });
  } else if (i === 1 || i === 5) {
    cloth("Tailoring", "male_elegantsuit01", {
      color: (p) => (p.y < 1 ? 0xddd9d0 : i === 1 ? 0xffeada : 0xffbb7f),
    });
    if (i === 1)
      cloth("Fedora", "fedora", {
        bone: "Head",
        cover: false,
        alter: (p) => {
          p.x *= 1.15;
          p.y += 0.007;
          p.z = (p.z - 0.075) * 1.08 + 0.075;
        },
        map: "proxies/clothes/fedora/textures/fedora_texture.png",
      });
    if (i === 5)
      cloth("Spectacles", "glasses", {
        cover: false,
        bone: "Head",
        alpha: 0.4,
      });
  } else if (i === 2)
    cloth("Blouse", "male_casualsuit03", {
      color: (p) => (p.y < 0.99 ? 0xa2999c : 0xffb3aa),
    });
  else if (i === 3) {
    cloth("Jacket", "male_casualsuit05", {
      color: (p) => (p.y < 1 ? 0x959096 : 0x94e0ff),
    });
    cloth("Pack", "Rucksack1", {
      cover: false,
      tint: 0x625758,
      alter: (p) => {
        if (p.z > 0) p.z += 0.028;
      },
    });
  } else
    cloth("Uniform", "male_worksuit01", {
      color: (p) => (p.y > 1.23 ? 0xd8e4d2 : 0xb7c185),
    });
  cloth("Footwear", shoe, {
    alter: (p) => {
      p.y -= [0.016, 0.034, 0.016, 0.016, 0.015, 0.01][i];
    },
    tint: i === 4 ? 0xd6c9b9 : 0xbaafa4,
    roughness: 0.49,
  });
  if (i) {
    const dir = "skins/" + skin + "/";
    m.part("Skin", "", {
      map: dir + json(dir + skin + ".json").mapDiffuse,
      roughness: 0.63,
      tint: i === 5 ? 0xffe7d5 : 0xfff7ed,
    });
    m.part("Iris", "eyes/Low-Poly", {
      bone: (v) => (v.x > 0 ? "EyeR" : "EyeL"),
      roughness: 0.23,
      tint: i === 4 ? 0xb6a498 : 0xdad5cf,
      alter: (p) => {
        p.z += i === 4 ? -0.0006 : 0.0017;
      },
      map:
        "proxies/eyes/Low-Poly/textures/" +
        (i === 2 ? "green" : "brown") +
        "_eye.png",
    });
    m.part("Brow", "eyebrows/eyebrow00" + [0, 4, 6, 3, 8, 5][i], {
      bone: "Head",
      alpha: 0.22,
      alter: (p) => {
        p.z += 0.0018;
      },
    });
    m.part("Lashes", "eyelashes/eyelashes02", { bone: "Head", alpha: 0.34 });
    m.part("Hair", "hair/" + hair, {
      bone: "Head",
      alpha: 0.29,
      alter: (p) => {
        if (i === 1 && p.y > r.pivots.EyeR.y + 0.033)
          p.y =
            r.pivots.EyeR.y + 0.033 + (p.y - r.pivots.EyeR.y - 0.033) * 0.17;
        if (i === 2 && p.z > r.pivots.EyeR.z) p.x -= 0.014;
      },
      tint: i === 3 ? 0x665955 : i === 4 ? 0x544541 : 0xc0aaa1,
    });
  } else {
    m.part("Gloves", "", {
      tint: 0x15141b,
      accept: (ps) => ps.every((p) => p.y < 1.57),
    });
    const eye = r.pivots.EyeR;
    m.part("Porcelain", "", {
      bone: "Head",
      accept: (ps) => ps.every((p) => p.y > eye.y - 0.16),
      color: (p) => {
        const x = Math.abs(p.x),
          y = p.y - eye.y;
        if (p.z < eye.z - 0.044 || y > 0.076 || x > 0.081 || y < -0.119)
          return 0x17161a;
        if (
          ((x - eye.x) / 0.026) ** 2 + ((y - 0.003) / 0.012) ** 2 < 1.12 ||
          (Math.abs(y + 0.076) < 0.005 && x < 0.032)
        )
          return 0x100e10;
        return 0xdfd5be;
      },
    });
  }
}
