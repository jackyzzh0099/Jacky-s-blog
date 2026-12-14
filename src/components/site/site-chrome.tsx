"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { CommandPalette } from "./command-palette";
import { Footer } from "./footer";
import { Header } from "./header";
import type { SiteSettings } from "@/lib/site";

const coverRange = 108;
const interactiveBlocks = ":is(.index-row, .field-index-link, .writing-link, .project-link)";
const interactiveCovers = ":is(.writing-link, .project-link) .artwork-image:has(img)";

/**
 * The public chrome (header, footer, search palette) must not render inside
 * the admin workspace, which has its own shell. Keeping the decision here
 * avoids duplicating the whole site tree into a second route group.
 */
export function SiteChrome({
  site,
  links,
  children,
}: {
  site: SiteSettings;
  links: { label: string; href: string }[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  useEffect(() => {
    const publicSite = document.querySelector(".public-site");
    if (!publicSite) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame: number | null = null;
    let pointer: { block: HTMLElement | null; x: number; y: number } | null = null;
    const litCovers = new Set<HTMLElement>();

    function release() {
      pointer = null;
      for (const cover of litCovers) cover.style.removeProperty("--cover-edge-opacity");
      litCovers.clear();
      if (frame !== null) window.cancelAnimationFrame(frame);
      frame = null;
    }

    function update() {
      frame = null;
      if (!pointer) return;
      const { block, x, y } = pointer;
      if (block) {
        const bounds = block.getBoundingClientRect();
        block.style.setProperty("--entry-light-x", `${x - bounds.left - block.clientLeft}px`);
        block.style.setProperty("--entry-light-y", `${y - bounds.top - block.clientTop}px`);
      }

      // Keep the gradient at the actual pointer. The border mask samples its
      // falloff on every edge, including both sides of a corner or card gap.
      const nearby = [];
      for (const element of publicSite!.querySelectorAll<HTMLElement>(interactiveCovers)) {
        const rect = element.getBoundingClientRect();
        if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight) continue;
        const dx = Math.max(rect.left - x, x - rect.right, 0);
        const dy = Math.max(rect.top - y, y - rect.bottom, 0);
        const distance = dx || dy
          ? Math.hypot(dx, dy)
          : Math.min(x - rect.left, rect.right - x, y - rect.top, rect.bottom - y);
        if (distance >= coverRange) continue;
        nearby.push({ element, x: x - rect.left, y: y - rect.top });
      }

      for (const cover of litCovers) {
        if (!nearby.some(item => item.element === cover)) {
          cover.style.removeProperty("--cover-edge-opacity");
          litCovers.delete(cover);
        }
      }
      for (const light of nearby) {
        const { style } = light.element;
        style.setProperty("--cover-edge-x", light.x + "px");
        style.setProperty("--cover-edge-y", light.y + "px");
        if (!litCovers.has(light.element)) {
          style.setProperty("--cover-edge-radius", coverRange + "px");
          style.setProperty("--cover-edge-opacity", "0.9");
          litCovers.add(light.element);
        }
      }
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== "mouse" || motion.matches || !(event.target instanceof Element)) return;
      if (!publicSite!.contains(event.target)) {
        release();
        return;
      }
      const block = event.target.closest<HTMLElement>(interactiveBlocks);
      pointer = { block, x: event.clientX, y: event.clientY };
      if (frame === null) frame = window.requestAnimationFrame(update);
    }

    function exit(event: PointerEvent) {
      if (event.relatedTarget === null) release();
    }

    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerout", exit);
    window.addEventListener("scroll", release, { passive: true });
    window.addEventListener("blur", release);
    motion.addEventListener("change", release);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerout", exit);
      window.removeEventListener("scroll", release);
      window.removeEventListener("blur", release);
      motion.removeEventListener("change", release);
      release();
    };
  }, [pathname]);

  if (pathname?.startsWith("/admin")) {
    return <>{children}</>;
  }

  return (
    <div className="public-site site-ambient flex min-h-dvh flex-col">
      <Header siteName={site.name} shortName={site.shortName} />
      <main id="main" className="min-w-0 grow">{children}</main>
      <Footer site={site} links={links} />
      <CommandPalette />
    </div>
  );
}
