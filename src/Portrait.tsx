import { useEffect, useRef } from "react";
import tones from "./portrait.txt?raw";

// Each hex digit records a luminance sample from Anas’s photo.
// Transparent samples are periods. Staggering the rows packs the circles tightly.
const grid = tones.trim().split("\n");
const pitch = 10;
const size = grid[0].length * pitch;

export function Portrait({ dark }: { dark: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = getComputedStyle(canvas).color;
    ctx.beginPath();
    grid.forEach((row, y) => {
      const cy = ((y + 0.5) * size) / grid.length;
      for (let x = 0; x < row.length; x++) {
        if (row[x] === ".") continue;
        const tone = parseInt(row[x], 16) / 15;
        const radius =
          pitch * (dark ? 0.13 + 0.37 * tone : 0.5 - 0.44 * tone ** 1.45);
        const cx = (x + (y % 2 ? 0.75 : 0.25)) * pitch;
        ctx.moveTo(cx + radius, cy);
        ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
      }
    });
    ctx.fill();
  }, [dark]);

  return (
    <canvas
      className="portrait"
      ref={ref}
      role="img"
      aria-label="Dot matrix portrait of Anas Wagih"
      width={size}
      height={size}
    />
  );
}
