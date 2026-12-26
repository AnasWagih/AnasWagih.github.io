import tones from "./portrait.txt?raw";
import { logo } from "./logo";

// One sample from the transparent photo per cell. Periods are empty space.
const levels =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_";
const grid = tones.trim().split("\n");
const side = grid.length;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

// Pack each dot of the header monogram with a disc of smaller particles.
function logoTargets() {
  const targets = [];
  const scale = (side * 0.91) / logo[0].length;
  for (const [row, line] of logo.entries()) {
    for (let col = 0; col < line.length; col++) {
      if (line[col] !== "#") continue;
      for (let i = 0; i < 48; i++) {
        const radius = Math.sqrt((i + 0.5) / 48) * 0.42;
        const angle = i * 2.399963;
        targets.push({
          x:
            side / 2 +
            scale * (col + 0.5 - logo[0].length / 2 + radius * Math.cos(angle)),
          y:
            side / 2 +
            scale * (row + 0.5 - logo.length / 2 + radius * Math.sin(angle)),
        });
      }
    }
  }
  return targets.sort((a, b) => a.y - b.y || a.x - b.x);
}

function samplePortrait() {
  const points = [];
  for (const [row, line] of grid.entries()) {
    for (let col = 0; col < line.length; col++) {
      const value = levels.indexOf(line[col]);
      if (value < 0) continue;
      const tone = value / (levels.length - 1);
      const edge =
        line[col - 1] === "." ||
        line[col + 1] === "." ||
        grid[row - 1]?.[col] === "." ||
        grid[row + 1]?.[col] === ".";
      const fade = smooth(clamp((side - row - 1) / 14));
      points.push({
        x: col + 0.5,
        y: row + 0.5,
        tone,
        edge,
        fade,
        opacity: 0,
        radius: 0,
        delay: (0.18 * row) / side + 0.15 * Math.random(),
        arc: (Math.random() - 0.5) * 19,
        dx: 0,
        dy: 0,
      });
    }
  }
  const targets = logoTargets();
  return points.map((p, i) => ({
    ...p,
    target: targets[Math.floor((i * targets.length) / points.length)],
  }));
}

export function portraitRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const points = samplePortrait();
  let color = "";
  function setTheme(dark: boolean) {
    color = getComputedStyle(canvas).getPropertyValue("--ink").trim();
    for (const p of points) {
      // Compensate for the area of a dot changing with its radius squared.
      const ink = dark ? p.tone ** 0.82 : (1 - p.tone) ** 0.53;
      const weight = p.edge ? Math.max(ink, 0.62) : ink;
      p.opacity = (0.19 + 0.81 * weight) * p.fade;
      p.radius = 0.145 + 0.225 * weight;
    }
    schedule();
  }
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0,
    last = 0,
    progress = 0,
    end = 0;
  let cursor: { x: number; y: number } | null = null;

  function paint(now: number) {
    frame = 0;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const step = motion.matches ? 1 : dt / 1.05;
    progress +=
      Math.sign(end - progress) * Math.min(step, Math.abs(end - progress));
    const response = motion.matches
      ? 1
      : 1 - Math.exp(-dt * (cursor ? 22 : 10));
    let moving = progress !== end;
    const scale = canvas.width / side;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, side, side);
    ctx.fillStyle = color;

    for (const p of points) {
      const t = smooth(clamp((progress - p.delay) / 0.67));
      const bend = p.arc * 4 * t * (1 - t);
      const x = p.x + (p.target.x - p.x) * t + bend;
      const y = p.y + (p.target.y - p.y) * t - bend * 0.5;

      let pushX = 0,
        pushY = 0;
      if (cursor && !motion.matches) {
        const rx = x - cursor.x,
          ry = y - cursor.y;
        const distance = Math.sqrt(rx * rx + ry * ry);
        const influence = clamp(1 - distance / 17) ** 2;
        pushX = (rx - ry * 0.35) * influence * 1.45;
        pushY = (ry + rx * 0.35) * influence * 1.45;
      }
      p.dx += (pushX - p.dx) * response;
      p.dy += (pushY - p.dy) * response;
      if (Math.abs(pushX - p.dx) + Math.abs(pushY - p.dy) > 0.005) {
        moving = true;
      } else {
        p.dx = pushX;
        p.dy = pushY;
      }
      ctx.globalAlpha = p.opacity * (1 - t) + 0.82 * t;
      ctx.beginPath();
      ctx.arc(
        x + p.dx,
        y + p.dy,
        p.radius * (1 - t) + 0.24 * t,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    if (moving) schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }
  function point(e: PointerEvent) {
    if (motion.matches || progress !== end || e.pointerType === "touch") return;
    const box = canvas.getBoundingClientRect();
    cursor = {
      x: ((e.clientX - box.left) * side) / box.width,
      y: ((e.clientY - box.top) * side) / box.height,
    };
    schedule();
  }
  function relax() {
    cursor = null;
    schedule();
  }
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerleave", relax);
  motion.addEventListener("change", relax);
  return {
    setTheme,
    morph(showLogo: boolean) {
      cursor = null;
      end = Number(showLogo);
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      canvas.removeEventListener("pointermove", point);
      canvas.removeEventListener("pointerleave", relax);
      motion.removeEventListener("change", relax);
    },
  };
}
