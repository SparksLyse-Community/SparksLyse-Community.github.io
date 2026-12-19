type Stop = [number, string];

const RAMP: Stop[] = [
  [0, "#002f4a"],
  [0.2, "#00466c"],
  [0.38, "#0669a3"],
  [0.54, "#5ab6fb"],
  [0.64, "#b9c4b4"],
  [0.72, "#ffb55c"],
  [0.82, "#ffd69b"],
  [0.91, "#ffefdb"],
  [1, "#fff9f0"],
];

const hex = (value: string) =>
  [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));

function colorAt(ramp: Stop[], t: number): string {
  let i = 1;
  while (i < ramp.length - 1 && ramp[i][0] < t) i++;
  const [t0, c0] = ramp[i - 1];
  const [t1, c1] = ramp[i];
  const k = Math.min(1, Math.max(0, (t - t0) / (t1 - t0)));
  const [a, b] = [hex(c0), hex(c1)];
  return `#${a
    .map((v, j) => Math.round(v + (b[j] - v) * k).toString(16).padStart(2, "0"))
    .join("")}`;
}

const r1 = (n: number) => String(Math.round(n * 10) / 10);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function axes(long: number, diag: number): string {
  const l = r1(long);
  const d = r1(diag * Math.SQRT1_2);
  return `M0-${l}V${l}M-${l} 0H${l}M-${d}-${d} ${d} ${d}M-${d} ${d} ${d}-${d}`;
}

interface StarOptions {
  levels?: number;
  rotate?: number;
  ramp?: Stop[];
  soft?: boolean;
  className?: string;
}

export function star(x: number, y: number, r: number, o: StarOptions = {}): string {
  const { levels = 26, rotate = 0, ramp = RAMP, soft = false, className } = o;
  let layers = "";
  for (let i = 0; i < levels; i++) {
    const t = i / (levels - 1);
    const half = lerp(26, 4.5, t);
    const alpha = soft ? Math.min(1, 0.08 + t * 2.4) : 1;
    layers += `<path d="${axes(lerp(100, 66, t) - half, lerp(80, 52, t) - half)}" stroke="${colorAt(ramp, t)}" stroke-width="${r1(half * 2)}"${alpha < 1 ? ` opacity="${r1(alpha)}"` : ""}/>`;
  }
  const spin = rotate ? ` rotate(${rotate})` : "";
  return `<g transform="translate(${r1(x)} ${r1(y)}) scale(${Math.round(r * 10) / 1000})${spin}"><g${className ? ` class="${className}"` : ""} fill="none" stroke-linecap="round">${layers}</g></g>`;
}

export function halos(x: number, y: number, radii: number[], color: string, opacity: number): string {
  return radii
    .map(
      (r, i) =>
        `<g transform="translate(${x} ${y}) scale(${r / 100})"><path class="art-halo" style="--i:${radii.length - i}" d="${axes(74, 54)}" fill="none" stroke="${color}" stroke-linecap="round" stroke-width="52" opacity="${opacity}"/></g>`,
    )
    .join("");
}

function beam(d: string, width: number, levels = 16, className = ""): string {
  let out = "";
  for (let i = 0; i < levels; i++) {
    const t = i / (levels - 1);
    out += `<path d="${d}" stroke="${colorAt(RAMP, t)}" stroke-width="${r1(lerp(width, width * 0.16, t))}"/>`;
  }
  return `<g class="${className}" fill="none" stroke-linecap="round" stroke-linejoin="round">${out}</g>`;
}

function dust(w: number, h: number, count: number, seed: number, color = "#fff", opacity = 0.7): string {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = r1(rnd() * w);
    const y = r1(rnd() * h);
    const r = 1.2 + rnd() * 3.4;
    const ring = rnd() > 0.62;
    out += `<circle class="art-dust" style="--i:${i % 7}" cx="${x}" cy="${y}" r="${r1(ring ? r + 2 : r)}" ${
      ring ? `fill="none" stroke="${color}" stroke-width="1.4"` : `fill="${color}"`
    } opacity="${r1(opacity * (0.4 + rnd() * 0.6))}"/>`;
  }
  return out;
}

function field(id: string, w: number, h: number, stops: Stop[], angle: "down" | "diagonal" | "right" = "down"): string {
  const axis = { down: 'x2="0" y2="1"', diagonal: 'x2="1" y2="1"', right: 'x2="1" y2="0"' }[angle];
  return `<defs><linearGradient id="${id}" x1="0" y1="0" ${axis}>${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join("")}</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#${id})"/>`;
}

function glow(id: string, x: number, y: number, r: number, color: string, opacity: number): string {
  return `<defs><radialGradient id="${id}"><stop stop-color="${color}" stop-opacity="${opacity}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs><circle cx="${x}" cy="${y}" r="${r}" fill="url(#${id})"/>`;
}

const NIGHT: Stop[] = [[0, "#001a2b"], [0.6, "#00324f"], [1, "#005079"]];
const DAWN: Stop[] = [[0, "#bfe2fb"], [0.55, "#fdeeda"], [1, "#ffd09a"]];
const AMBER: Stop[] = [[0, "#ffe9cd"], [0.5, "#ffcf98"], [1, "#f8a95a"]];
const SKY: Stop[] = [[0, "#2f9be8"], [0.55, "#8fcdfb"], [1, "#e6f4ff"]];

export interface Scene {
  width: number;
  height: number;
  body: string;
}

const frame = (body: string, width = 800, height = 600): Scene => ({ width, height, body });

const TEAM: [number, number, number][] = [
  [400, 290, 104], [196, 168, 58], [612, 142, 66], [660, 388, 54],
  [446, 498, 48], [190, 430, 70], [402, 92, 34],
];
const TEAM_LINKS: [number, number][] = [[0, 1], [0, 2], [0, 3], [0, 4], [0, 5], [1, 6], [6, 2], [2, 3], [4, 5], [1, 5]];

function cloud(x: number, y: number, k: number, className: string): string {
  const parts = [["#cfe6f7", 0], ["#e8f4fd", 7], ["#ffffff", 16]] as const;
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="${className}" fill="none" stroke-linecap="round">${parts
    .map(([c, s]) => `<path d="M-120 40H120M-50-6H40M20-40H24" stroke="${c}" stroke-width="${96 - s * 2}"/>`)
    .join("")}</g></g>`;
}

export const scenes = {
  rise: () =>
    frame(
      field("r-f", 1600, 900, [[0, "#ffffff"], [0.42, "#eaf5fe"], [0.74, "#bfe2fb"], [1, "#ffd7a6"]]) +
        halos(800, 930, [1080, 860, 680], "#5ab6fb", 0.08) +
        star(800, 930, 500, { levels: 52, className: "art-turn" }),
      1600,
      900,
    ),

  zero: () =>
    frame(
      field("z-f", 800, 600, NIGHT, "diagonal") +
        halos(400, 300, [520, 400, 295, 205, 130], "#4fb3ff", 0.07) +
        dust(800, 600, 26, 7) +
        star(400, 300, 72, { className: "art-breathe" }),
    ),

  french: () => {
    const letters: [string, number, number, number, string][] = [
      ["é", 548, 214, 88, "#00466c"], ["ç", 706, 284, 60, "#00466c"], ["à", 404, 156, 50, "#0669a3"],
      ["œ", 724, 406, 62, "#8a4a0c"], ["ê", 646, 132, 46, "#0669a3"], ["ù", 752, 178, 36, "#0669a3"],
      ["î", 596, 318, 38, "#00466c"], ["è", 752, 500, 42, "#8a4a0c"],
    ];
    return frame(
      field("f-f", 800, 600, DAWN) +
        star(150, 560, 520, { levels: 44, className: "art-sway" }) +
        `<g font-family="'Host Grotesk', sans-serif" font-weight="500" text-anchor="middle">${letters
          .map(([c, x, y, s, col], i) => `<text class="art-float" style="--i:${i}" x="${x}" y="${y}" font-size="${s}" fill="${col}">${c}</text>`)
          .join("")}</g>`,
    );
  },

  open: () => {
    const curve = "M-30 96C40 110 70 250 150 316S300 372 400 392 560 420 640 426";
    return frame(
      field("o-f", 800, 600, [[0, "#002238"], [0.55, "#004a74"], [1, "#0b7dc0"]]) +
        glow("o-g", 640, 426, 300, "#bfe2fb", 0.4) +
        dust(800, 420, 22, 41) +
        beam(curve, 64, 22) +
        star(640, 426, 88, { className: "art-spin" }),
    );
  },

  chat: () =>
    frame(
      field("c-f", 800, 600, AMBER, "diagonal") +
        [0, 1, 2, 3, 4].map((i) => `<circle class="art-hop" style="--i:${i}" cx="${448 + i * 24}" cy="${278 - i * 13 - (i === 2 ? 4 : 0)}" r="${7 - Math.abs(2 - i)}" fill="#00466c"/>`).join("") +
        star(280, 340, 196, { levels: 34, className: "art-breathe" }) +
        star(634, 190, 98, { className: "art-breathe art-late" }),
    ),

  math: () =>
    frame(
      field("m-f", 800, 600, SKY, "diagonal") +
        Array.from({ length: 12 }, (_, i) =>
          star(160 + (i % 4) * 160, 140 + Math.floor(i / 4) * 160, 66, { levels: 18, className: "art-pop", rotate: 0 }).replace('class="art-pop"', `class="art-pop" style="--i:${(i % 4) + Math.floor(i / 4)}"`),
        ).join(""),
    ),

  weather: () =>
    frame(
      field("w-f", 800, 600, SKY) +
        glow("w-g", 470, 220, 330, "#fff3df", 0.9) +
        star(470, 220, 178, { levels: 34, className: "art-spin" }) +
        [0, 1, 2, 3, 4, 5].map((i) => `<path class="art-rain" style="--i:${(i * 3) % 6}" d="M${196 + i * 46} 466l-12 40" stroke="#0669a3" stroke-width="9" stroke-linecap="round"/>`).join("") +
        cloud(300, 378, 1, "art-drift") +
        cloud(646, 452, 0.62, "art-drift art-late"),
    ),

  time: () =>
    frame(
      field("t-f", 800, 600, NIGHT) +
        glow("t-g", 400, 300, 330, "#0669a3", 0.6) +
        Array.from({ length: 12 }, (_, i) => `<path transform="translate(400 300) rotate(${i * 30})" d="M0-236V-${i % 3 ? 226 : 206}" stroke="${i % 3 ? "#5ab6fb" : "#ffd69b"}" stroke-width="${i % 3 ? 9 : 14}" stroke-linecap="round"/>`).join("") +
        dust(800, 600, 14, 99) +
        `<g transform="translate(400 300)"><g class="art-hand-slow"><g transform="rotate(52)">${beam("M0 0V-104", 50)}</g></g><g class="art-hand">${beam("M0 0V-160", 36)}</g></g>` +
        star(400, 300, 62, { levels: 20 }),
    ),

  team: () =>
    frame(
      field("e-f", 800, 600, NIGHT, "diagonal") +
        dust(800, 600, 34, 13) +
        `<g stroke="#5ab6fb" stroke-width="2" opacity=".55">${TEAM_LINKS.map(([a, b], i) => `<path class="art-link" style="--i:${i}" pathLength="1" d="M${TEAM[a][0]} ${TEAM[a][1]}L${TEAM[b][0]} ${TEAM[b][1]}"/>`).join("")}</g>` +
        TEAM.map(([x, y, r], i) => star(x, y, r, { levels: r > 90 ? 28 : 18, className: "art-breathe" }).replace('class="art-breathe"', `class="art-breathe" style="--i:${i}"`)).join(""),
    ),

  partners: () =>
    frame(
      field("p-f", 800, 600, DAWN, "diagonal") +
        star(290, 300, 214, { levels: 36, className: "art-near" }) +
        star(520, 300, 214, { levels: 36, rotate: 22.5, className: "art-near art-late" }),
    ),

  dusk: () =>
    frame(
      field("d-f", 1600, 720, [[0, "#001a2b"], [0.45, "#003a5c"], [0.8, "#0a73b3"], [1, "#6cbcf6"]], "right") +
        glow("d-g", 1250, 430, 620, "#bfe2fb", 0.42) +
        dust(1600, 720, 44, 23) +
        star(1250, 430, 400, { levels: 48, soft: true, className: "art-turn" }),
      1600,
      720,
    ),

  journal: () =>
    frame(
      field("j-f", 1600, 600, [[0, "#ffe9cd"], [0.5, "#fdf1e2"], [1, "#bfe2fb"]], "right") +
        halos(1120, 320, [760, 590, 440, 320], "#f8a95a", 0.12) +
        star(1120, 320, 196, { levels: 36, className: "art-breathe" }) +
        star(420, 150, 40, { levels: 14, className: "art-breathe art-late" }) +
        star(230, 440, 62, { levels: 16, className: "art-breathe" }),
      1600,
      600,
    ),

  lost: () => {
    // « 404 » dessiné en constellation. Il manque une étoile dans le 0 :
    // un cercle en pointillés marque sa place, et ses liens restent en pointillés.
    const digits: { x: number; points: [number, number][]; links: [number, number][] }[] = [
      { x: 95, points: [[100, 0], [0, 170], [100, 170], [150, 170], [100, 260]], links: [[0, 1], [1, 2], [2, 3], [0, 2], [2, 4]] },
      { x: 325, points: [[75, 0], [145, 64], [145, 196], [75, 260], [5, 196], [5, 64]], links: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]] },
      { x: 555, points: [[100, 0], [0, 170], [100, 170], [150, 170], [100, 260]], links: [[0, 1], [1, 2], [2, 3], [0, 2], [2, 4]] },
    ];
    const top = 170;
    const missing = { digit: 1, point: 1 };
    const at = (d: number, p: number) => [digits[d].x + digits[d].points[p][0], top + digits[d].points[p][1]] as const;

    let links = "";
    let ghostLinks = "";
    let stars = "";
    let n = 0;
    digits.forEach((digit, d) => {
      for (const [a, b] of digit.links) {
        const [x1, y1] = at(d, a);
        const [x2, y2] = at(d, b);
        const path = `M${x1} ${y1}L${x2} ${y2}`;
        if (d === missing.digit && (a === missing.point || b === missing.point)) ghostLinks += `<path d="${path}"/>`;
        else links += `<path class="art-link" style="--i:${n++}" pathLength="1" d="${path}"/>`;
      }
      digit.points.forEach((_, p) => {
        if (d === missing.digit && p === missing.point) return;
        const [x, y] = at(d, p);
        const big = (d + p) % 3 === 0;
        stars += star(x, y, big ? 30 : 21, { levels: big ? 18 : 14, className: "art-breathe" }).replace(
          'class="art-breathe"',
          `class="art-breathe" style="--i:${(d * 3 + p) % 7}"`,
        );
      });
    });

    const [mx, my] = at(missing.digit, missing.point);
    return frame(
      field("l-f", 800, 600, NIGHT, "diagonal") +
        dust(800, 600, 30, 57) +
        glow("l-g", mx, my, 90, "#ffd69b", 0.12) +
        `<g stroke="#5ab6fb" stroke-width="2" stroke-linecap="round" opacity=".55">${links}</g>` +
        `<g stroke="#8fcdfb" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 9" opacity=".4">${ghostLinks}</g>` +
        stars +
        `<g transform="translate(${mx} ${my})"><circle class="art-hand" r="20" fill="none" stroke="#ffd69b" stroke-width="2" stroke-dasharray="3 7" stroke-linecap="round" opacity=".7"/><circle class="art-dust" r="4" fill="#ffd69b" opacity=".5"/></g>`,
    );
  },
} satisfies Record<string, () => Scene>;

export type SceneName = keyof typeof scenes;
