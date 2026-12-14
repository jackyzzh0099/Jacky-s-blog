"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number; time: number };
type TrailPoint = Point & { life: number; brightness: number };

const gridIdleDelay = 110;
const gridFadeIn = 270;
const gridFadeOut = 620;

function contentMask(surface: HTMLElement, targets: Element[]) {
  const bounds = surface.getBoundingClientRect();
  const width = Math.ceil(bounds.width);
  const height = Math.ceil(bounds.height);
  const padding = 17;
  const cutouts = targets.map((target) => {
    const rect = target.getBoundingClientRect();
    const x = Math.floor(rect.left - bounds.left) - padding;
    const y = Math.floor(rect.top - bounds.top) - padding;
    return `<rect x="${x}" y="${y}" width="${Math.ceil(rect.width) + 2 * padding}" height="${Math.ceil(rect.height) + 2 * padding}" rx="6"/>`;
  }).join("");
  const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><defs><filter id="blur" filterUnits="userSpaceOnUse" x="-24" y="-24" width="${width + 48}" height="${height + 48}"><feGaussianBlur stdDeviation="7"/></filter><mask id="content" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="100%" height="100%" fill="white"/><g filter="url(#blur)">${cutouts}</g></mask></defs><rect width="100%" height="100%" fill="white" mask="url(#content)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(mask)}")`;
}

export function PointerGrid({ mobileContentSelector }: { mobileContentSelector?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const surface = canvas?.parentElement;
    const grid = surface?.parentElement;
    const container = grid?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !surface || !grid || !container || !ctx) return;

    const viewport = document.documentElement;
    const mobile = mobileContentSelector ? window.matchMedia("(width < 1024px)") : null;
    const maskedContent = mobileContentSelector ? Array.from(container.querySelectorAll(mobileContentSelector)) : [];
    const resize = new ResizeObserver(() => {
      const bounds = grid.getBoundingClientRect();
      grid.style.setProperty("--grid-viewport-width", `${viewport.clientWidth}px`);
      grid.style.setProperty("--grid-content-width", `${bounds.width}px`);
      grid.style.setProperty("--grid-content-height", `${bounds.height}px`);
      grid.dataset.extended = "";
      if (mobile?.matches) {
        grid.style.setProperty("--home-grid-content-mask", contentMask(surface, maskedContent));
      }
    });
    resize.observe(grid);
    resize.observe(viewport);
    for (const target of maskedContent) resize.observe(target);

    const dimTargets = Array.from(container.querySelectorAll("[data-grid-dim]"));
    const title = container.querySelector("h1");
    if (!dimTargets.length && title) dimTargets.push(title);

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let pointer: Point | null = null;
    let previous: Point | null = null;
    let trail: TrailPoint[] = [];
    let frame = 0;
    let lastGridFrame: number | null = null;
    let gridIntensity = 0;
    let spacing = 0;
    let accent = "";
    let width = 0;
    let height = 0;

    function tick(time: number) {
      frame = 0;
      if (pointer) {
        const point = pointer;
        pointer = null;
        const view = canvas!.getBoundingClientRect();
        const center = grid!.getBoundingClientRect();
        const x = point.x - view.left;
        const y = point.y - view.top;
        const inCenter = point.x >= center.left && point.x < center.right;
        const litHeight = inCenter ? center.height : window.innerHeight / 2;
        if (x >= 0 && y >= 0 && x < view.width && y < Math.min(view.height, litHeight)) {
          const next: Point = { x, y, time: point.time };
          const elapsed = previous ? next.time - previous.time : Infinity;
          const distance = previous ? Math.hypot(x - previous.x, y - previous.y) : Infinity;
          if (elapsed >= 16 || distance >= 12) {
            const joins = previous && elapsed < 110 && distance < 95;
            const steps = joins ? Math.min(4, Math.max(1, Math.ceil(distance / 15))) : 1;
            const speed = joins ? distance / Math.max(elapsed, 1) : 0;
            let edge = 72;
            for (const target of dimTargets) {
              const bounds = target.getBoundingClientRect();
              edge = Math.min(edge, Math.hypot(
                Math.max(bounds.left - point.x, 0, point.x - bounds.right),
                Math.max(bounds.top - point.y, 0, point.y - bounds.bottom),
              ));
            }
            const brightness = 0.38 + 0.62 * (edge / 72);

            for (let step = 1; step <= steps; step++) {
              const amount = step / steps;
              const from = joins ? previous! : next;
              trail.push({
                x: from.x + (x - from.x) * amount,
                y: from.y + (y - from.y) * amount,
                time: from.time + (next.time - from.time) * amount,
                life: speed > 1.05 ? 310 : 460,
                brightness,
              });
            }
            if (trail.length > 28) trail.splice(0, trail.length - 28);
            previous = next;
            spacing = parseFloat(getComputedStyle(surface!).backgroundSize) || 48;
            accent = getComputedStyle(canvas!).getPropertyValue("--accent").trim();
            const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
            if (width !== view.width || height !== view.height) {
              width = view.width;
              height = view.height;
              canvas!.width = Math.round(width * ratio);
              canvas!.height = Math.round(height * ratio);
              ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
            }
          }
        } else {
          previous = null;
        }
      }

      ctx!.clearRect(0, 0, width, height);
      const head = trail.at(-1);
      if (!head) return;

      const elapsed = Math.max(0, time - (lastGridFrame ?? head.time));
      lastGridFrame = time;
      const moving = time - head.time < gridIdleDelay;
      gridIntensity = moving
        ? Math.min(1, gridIntensity + elapsed / gridFadeIn)
        : Math.max(0, gridIntensity - elapsed / gridFadeOut);
      if (!moving && gridIntensity === 0) {
        trail = [];
        lastGridFrame = null;
        return;
      }

      const intensity = gridIntensity ** 2 * (3 - 2 * gridIntensity);
      trail = trail.filter((mark) => mark === head || time - mark.time < mark.life);
      const radius = spacing * 3;
      for (const mark of trail) {
        const leading = mark === head;
        const fade = 1 - Math.max(time - mark.time, 0) / mark.life;
        const strength = intensity * mark.brightness * (leading ? 0.62 : fade * 0.22 / trail.length);
        const light = ctx!.createRadialGradient(mark.x, mark.y, 0, mark.x, mark.y, radius);
        light.addColorStop(0, `rgb(${accent} / ${strength})`);
        light.addColorStop(0.42, `rgb(${accent} / ${strength * 0.68})`);
        light.addColorStop(0.76, `rgb(${accent} / ${strength * 0.23})`);
        light.addColorStop(1, `rgb(${accent} / 0)`);
        ctx!.strokeStyle = light;
        ctx!.lineWidth = leading ? 1.55 : 1.2;
        ctx!.shadowColor = leading ? `rgb(${accent} / ${strength * 0.65})` : "transparent";
        ctx!.shadowBlur = leading ? 17 : 0;
        ctx!.beginPath();
        for (let x = Math.ceil((mark.x - radius - 0.5) / spacing) * spacing + 0.5;
          x <= mark.x + radius; x += spacing) {
          ctx!.moveTo(x, mark.y - radius);
          ctx!.lineTo(x, mark.y + radius);
        }
        for (let y = Math.ceil((mark.y - radius - 0.5) / spacing) * spacing + 0.5;
          y <= mark.y + radius; y += spacing) {
          ctx!.moveTo(mark.x - radius, y);
          ctx!.lineTo(mark.x + radius, y);
        }
        ctx!.stroke();
      }
      frame = requestAnimationFrame(tick);
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || motion.matches) return;
      pointer = { x: event.clientX, y: event.clientY, time: performance.now() };
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function release() {
      pointer = previous = null;
    }

    function exit(event: PointerEvent) {
      if (event.relatedTarget === null) release();
    }

    function motionChange() {
      release();
      trail = [];
      lastGridFrame = null;
      gridIntensity = 0;
      ctx!.clearRect(0, 0, width, height);
      cancelAnimationFrame(frame);
      frame = 0;
    }

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", exit);
    window.addEventListener("scroll", release, { passive: true });
    window.addEventListener("blur", release);
    motion.addEventListener("change", motionChange);
    return () => {
      resize.disconnect();
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", exit);
      window.removeEventListener("scroll", release);
      window.removeEventListener("blur", release);
      motion.removeEventListener("change", motionChange);
      motionChange();
    };
  }, [mobileContentSelector]);

  return (
    <div className="pointer-grid" aria-hidden="true">
      <div className="pointer-grid-surface">
        <canvas ref={canvasRef} className="pointer-grid-trail" />
      </div>
    </div>
  );
}
