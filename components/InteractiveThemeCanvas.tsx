"use client";

import React, { useEffect, useRef } from "react";
import type { Theme } from "@/components/ThemeProvider";

interface Props {
  theme: Theme;
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  vy: number;
  vx: number;
  alpha: number;
  phase: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface StarNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: string;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export default function InteractiveThemeCanvas({ theme }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (theme !== "christmas" && theme !== "interactive") return;

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pointer = { x: width * 0.5, y: height * 0.35, active: false };

    // Christmas state
    const flakeCount = Math.min(70, Math.max(30, Math.floor(width / 22)));
    const flakes: SnowFlake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.2 + Math.random() * 2.4,
      vy: 0.45 + Math.random() * 0.85,
      vx: (Math.random() - 0.5) * 0.35,
      alpha: 0.25 + Math.random() * 0.5,
      phase: Math.random() * Math.PI * 2,
    }));
    const sparkles: Sparkle[] = [];

    // Interactive Nebula constellation state
    const nodeCount = Math.min(58, Math.max(26, Math.floor(width / 26)));
    const nodes: StarNode[] = Array.from({ length: nodeCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.45,
      r: 1.3 + Math.random() * 1.6,
      hue: i % 3 === 0 ? "#22D3EE" : i % 3 === 1 ? "#818CF8" : "#A78BFA",
    }));
    const ripples: Ripple[] = [];

    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        pointer.x = e.touches[0].clientX;
        pointer.y = e.touches[0].clientY;
        pointer.active = true;
      }
    };

    const onClick = (e: MouseEvent) => {
      if (theme === "christmas") {
        const colors = ["#F59E0B", "#FDE68A", "#EF4444", "#34D399"];
        for (let i = 0; i < 12; i++) {
          const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.3;
          const speed = 0.8 + Math.random() * 1.8;
          sparkles.push({
            x: e.clientX,
            y: e.clientY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            color: colors[i % colors.length],
          });
        }
      } else if (theme === "interactive") {
        ripples.push({ x: e.clientX, y: e.clientY, r: 8, alpha: 0.45 });
        for (const n of nodes) {
          const dx = n.x - e.clientX;
          const dy = n.y - e.clientY;
          const dist = Math.hypot(dx, dy);
          if (dist > 0 && dist < 180) {
            const push = ((180 - dist) / 180) * 1.6;
            n.vx += (dx / dist) * push;
            n.vy += (dy / dist) * push;
          }
        }
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("click", onClick, { passive: true });

    let t = 0;
    const render = () => {
      t += 0.015;
      ctx.clearRect(0, 0, width, height);

      if (theme === "christmas") {
        // Subtle top fairy-light garland
        const bulbSpacing = 52;
        const bulbCount = Math.ceil(width / bulbSpacing) + 1;
        const bulbColors = ["#F59E0B", "#EF4444", "#10B981", "#FDE68A"];
        for (let i = 0; i < bulbCount; i++) {
          const bx = i * bulbSpacing;
          const by = 4 + Math.sin(i * 0.9) * 3;
          const twinkle = 0.45 + 0.55 * Math.sin(t * 2.2 + i * 1.1);
          const col = bulbColors[i % bulbColors.length];
          ctx.beginPath();
          ctx.arc(bx, by, 2.3, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = twinkle * 0.75;
          ctx.fill();

          ctx.beginPath();
          ctx.arc(bx, by, 7, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = twinkle * 0.14;
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Wind-reactive snowfall
        const wind = pointer.active ? ((pointer.x / width) - 0.5) * 0.9 : 0;
        for (const f of flakes) {
          f.y += f.vy;
          f.x += f.vx + wind + Math.sin(t + f.phase) * 0.25;
          if (f.y > height + 6) {
            f.y = -6;
            f.x = Math.random() * width;
          }
          if (f.x > width + 6) f.x = -6;
          if (f.x < -6) f.x = width + 6;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(248, 250, 252, ${f.alpha})`;
          ctx.fill();
        }

        // Click sparkles
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const s = sparkles[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vx *= 0.96;
          s.vy *= 0.96;
          s.life -= 0.025;
          if (s.life <= 0) {
            sparkles.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(s.x, s.y, 2 * s.life, 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.globalAlpha = s.life;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (theme === "interactive") {
        // Subtle cursor aurora spotlight
        if (pointer.active) {
          const grad = ctx.createRadialGradient(
            pointer.x,
            pointer.y,
            0,
            pointer.x,
            pointer.y,
            240
          );
          grad.addColorStop(0, "rgba(99, 102, 241, 0.13)");
          grad.addColorStop(0.5, "rgba(34, 211, 238, 0.05)");
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        }

        // Update & draw constellation nodes
        for (const n of nodes) {
          n.x += n.vx;
          n.y += n.vy;
          n.vx *= 0.992;
          n.vy *= 0.992;
          if (Math.abs(n.vx) < 0.15) n.vx += (Math.random() - 0.5) * 0.08;
          if (Math.abs(n.vy) < 0.15) n.vy += (Math.random() - 0.5) * 0.08;
          if (n.x < 0 || n.x > width) n.vx *= -1;
          if (n.y < 0 || n.y > height) n.vy *= -1;

          ctx.beginPath();
          ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
          ctx.fillStyle = n.hue;
          ctx.globalAlpha = 0.55;
          ctx.fill();
        }

        // Constellation links between nearby nodes & pointer
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist < 120) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = "rgba(129, 140, 248, 0.22)";
              ctx.globalAlpha = 1 - dist / 120;
              ctx.lineWidth = 0.8;
              ctx.stroke();
            }
          }
          if (pointer.active) {
            const pDist = Math.hypot(a.x - pointer.x, a.y - pointer.y);
            if (pDist < 170) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
              ctx.globalAlpha = 1 - pDist / 170;
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }
        }
        ctx.globalAlpha = 1;

        // Expanding click ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const r = ripples[i];
          r.r += 4.2;
          r.alpha *= 0.94;
          if (r.alpha < 0.02) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(34, 211, 238, ${r.alpha})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("click", onClick);
    };
  }, [theme]);

  if (theme !== "christmas" && theme !== "interactive") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-40 pointer-events-none"
    />
  );
}
