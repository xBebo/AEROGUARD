"use client";

// Minimal SVG chart helpers: linear scales, nice ticks and an HTML tooltip positioned
// over a viewBox-scaled SVG. Charts are drawn left-to-right even in RTL pages.
import type { ReactNode } from "react";
import type { ModelKey } from "@/lib/fleet";

export const MODEL_VAR: Record<ModelKey, string> = {
  age: "var(--m-age)",
  age_sensor_3: "var(--m-s3)",
  expanded: "var(--m-exp)",
};

export type Scale = ((v: number) => number) & { invert: (p: number) => number };

export function linear(d0: number, d1: number, r0: number, r1: number): Scale {
  const k = (r1 - r0) / (d1 - d0 || 1);
  const f = ((v: number) => r0 + (v - d0) * k) as Scale;
  f.invert = (p: number) => d0 + (p - r0) / k;
  return f;
}

export function niceTicks(min: number, max: number, count = 5): number[] {
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  // Always end on a tick at or above max so data never spills past the last gridline.
  for (let v = Math.ceil(min / step) * step; ; v += step) {
    out.push(Math.round(v * 1e6) / 1e6);
    if (v >= max - 1e-9) break;
  }
  return out;
}

/** Wrapper that keeps an SVG and an absolutely positioned tooltip in the same box. */
export function Plot({ width, height, label, children, tip, onLeave, onMove }: {
  width: number;
  height: number;
  label: string;
  children: ReactNode;
  tip?: { x: number; y: number; content: ReactNode } | null;
  onLeave?: () => void;
  onMove?: (x: number, y: number) => void;
}) {
  return (
    <div className="plot" dir="ltr">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={label}
        onPointerLeave={onLeave}
        onPointerMove={
          onMove
            ? (e) => {
                const box = e.currentTarget.getBoundingClientRect();
                onMove(((e.clientX - box.left) / box.width) * width, ((e.clientY - box.top) / box.height) * height);
              }
            : undefined
        }
      >
        {children}
      </svg>
      {tip && (
        <div
          className={tip.x > width * 0.6 ? "tip tip-left" : "tip"}
          style={{ left: `${(tip.x / width) * 100}%`, top: `${(tip.y / height) * 100}%` }}
          role="status"
        >
          {tip.content}
        </div>
      )}
    </div>
  );
}

export function XAxis({ scale, ticks, y, label, x0, x1, format = String }: { scale: Scale; ticks: number[]; y: number; label?: string; x0: number; x1: number; format?: (v: number) => string }) {
  return (
    <g className="axis">
      <line x1={x0} x2={x1} y1={y} y2={y} className="axis-line" />
      {ticks.map((t) => (
        <text key={t} x={scale(t)} y={y + 16} textAnchor="middle">
          {format(t)}
        </text>
      ))}
      {label && (
        <text x={(x0 + x1) / 2} y={y + 34} textAnchor="middle" className="axis-label">
          {label}
        </text>
      )}
    </g>
  );
}

/** Horizontal grid lines with left tick labels. */
export function YGrid({ scale, ticks, x0, x1, label, format = String }: { scale: Scale; ticks: number[]; x0: number; x1: number; label?: string; format?: (v: number) => string }) {
  return (
    <g className="axis">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={x0} x2={x1} y1={scale(t)} y2={scale(t)} className="grid" />
          <text x={x0 - 8} y={scale(t) + 4} textAnchor="end">
            {format(t)}
          </text>
        </g>
      ))}
      {label && (
        <text x={x0 - 40} y={(scale(ticks[0]!) + scale(ticks[ticks.length - 1]!)) / 2} textAnchor="middle" className="axis-label" transform={`rotate(-90 ${x0 - 40} ${(scale(ticks[0]!) + scale(ticks[ticks.length - 1]!)) / 2})`}>
          {label}
        </text>
      )}
    </g>
  );
}

export function Swatch({ color, shape = "line" }: { color: string; shape?: "line" | "dot" | "dash" }) {
  return (
    <svg className="swatch" viewBox="0 0 18 10" aria-hidden="true">
      {shape === "dot" ? <circle cx="9" cy="5" r="4" fill={color} /> : <line x1="1" x2="17" y1="5" y2="5" stroke={color} strokeWidth="2.5" strokeDasharray={shape === "dash" ? "4 3" : undefined} strokeLinecap="round" />}
    </svg>
  );
}

export const fmt1 = (v: number) => v.toFixed(1);
export const signed = (v: number, digits = 1) => `${v > 0 ? "+" : ""}${v.toFixed(digits)}`;
