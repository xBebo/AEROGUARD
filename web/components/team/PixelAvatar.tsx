// 16×16 pixel-art portraits drawn as SVG squares. Each letter in a sprite is a palette
// slot; "." is transparent. Eyes ("E") get their own group so they can blink.
import type { CSSProperties } from "react";

const HIJAB = [
  "................",
  ".....HHHHHH.....",
  "....HHHHHHHH....",
  "...HHHHHHHHHH...",
  "...HHSSSSSSHH...",
  "..HHSSSSSSSSHH..",
  "..HHSESSSSESHH..",
  "..HHSESSSSESHH..",
  "..HHBSSSSSSBHH..",
  "..HHSSSMMSSSHH..",
  "..hHHSSSSSSHHh..",
  ".hHHHHSSSSHHHHh.",
  ".hHHHHHHHHHHHHh.",
  "hHHHHHHHHHHHHHHh",
  "CCCHHHHHHHHHHCCC",
  "CCCCHHHHHHHHCCCC",
];

const SHORT_HAIR = [
  "................",
  ".....AAAAAA.....",
  "....AAAAAAAA....",
  "...AAAAAAAAAA...",
  "...AASSSSSSAA...",
  "...ASSSSSSSSA...",
  "...ASESSSSESA...",
  "...sSESSSSESs...",
  "....SSSSSSSS....",
  "....SSSMMSSS....",
  ".....SSSSSS.....",
  "......SSSS......",
  "...CCCcSScCCC...",
  "..CCCCCccCCCCC..",
  ".CCCCCCccCCCCCC.",
  ".CCCCCCccCCCCCC.",
];

export interface Look {
  kind: "hijab" | "short";
  skin: string;
  /** Hijab or hair colour. */
  main: string;
  clothes: string;
  glasses?: boolean;
  beard?: boolean;
  /** Small badge pixels on the chest (a stethoscope for the doctor). */
  badge?: "stethoscope" | "pen";
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(Math.min(255, Math.max(0, v * k))));
  return `rgb(${c.join(" ")})`;
}

function sprite(look: Look) {
  const rows = (look.kind === "hijab" ? HIJAB : SHORT_HAIR).map((r) => r.split(""));
  if (look.glasses) {
    // Frames around both eyes on the eye row.
    const y = 6;
    const start = 4;
    "GEGGGGEG".split("").forEach((ch, i) => (rows[y]![start + i] = ch));
  }
  if (look.beard && look.kind === "short") {
    rows[8] = "....DSSSSSSD....".split("");
    rows[9] = "....DDSMMSDD....".split("");
    rows[10] = ".....DDDDDD.....".split("");
  }
  if (look.badge === "stethoscope") {
    rows[14]![2] = "T";
    rows[15]![3] = "T";
    rows[15]![12] = "T";
    rows[14]![13] = "T";
  }
  if (look.badge === "pen") {
    rows[14]![11] = "P";
    rows[15]![11] = "P";
  }
  return rows;
}

export function PixelAvatar({ look, label, delay = 0 }: { look: Look; label: string; delay?: number }) {
  const palette: Record<string, string> = {
    H: look.main,
    h: shade(look.main, 0.72),
    A: look.main,
    S: look.skin,
    s: shade(look.skin, 0.85),
    B: "#f29a9a",
    M: "#9c4a4a",
    E: "#1d1b1a",
    C: look.clothes,
    c: shade(look.clothes, 0.75),
    G: "#c3cad2",
    D: shade(look.main, 0.9),
    T: "#c9d2db",
    P: "#f5a524",
  };
  const pixels: { x: number; y: number; ch: string }[] = [];
  sprite(look).forEach((row, y) => row.forEach((ch, x) => ch !== "." && pixels.push({ x, y, ch })));

  return (
    <svg
      className="pixel-avatar"
      viewBox="0 0 16 16"
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      style={{ "--delay": `${delay}s` } as CSSProperties}
    >
      <g className="pixel-body">
        {pixels
          .filter((p) => p.ch !== "E")
          .map((p) => (
            <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={1.02} height={1.02} fill={palette[p.ch]} />
          ))}
        <g className="pixel-eyes">
          {pixels
            .filter((p) => p.ch === "E")
            .map((p) => (
              <rect key={`${p.x}-${p.y}`} x={p.x} y={p.y} width={1.02} height={1.02} fill={palette.E} />
            ))}
        </g>
      </g>
    </svg>
  );
}
