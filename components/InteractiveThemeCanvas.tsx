"use client";

import React, { useEffect, useRef } from "react";
import type { FestivalTheme, Theme } from "@/components/ThemeProvider";

interface Props {
  theme: Theme;
  festival: FestivalTheme;
  isDark: boolean;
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

interface SleighTrailDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  color: string;
}

/**
 * Draws a charming vector Santa Claus in a red & gold sleigh pulled by
 * two prancing reindeer (with Rudolph's glowing red nose in front).
 */
function drawSantaSleigh(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  isDark: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  const scale = 0.88;
  ctx.scale(scale, scale);

  // Subtle ambient glow behind Santa sleigh so it reads cleanly in both dark & light themes
  const sleighGlow = ctx.createRadialGradient(25, -4, 4, 25, -4, 68);
  sleighGlow.addColorStop(
    0,
    isDark ? "rgba(251, 191, 36, 0.14)" : "rgba(220, 38, 38, 0.08)"
  );
  sleighGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = sleighGlow;
  ctx.beginPath();
  ctx.arc(25, -4, 68, 0, Math.PI * 2);
  ctx.fill();

  const galloping = Math.sin(t * 7);
  const galloping2 = Math.sin(t * 7 + 1.1);

  // Golden reins connecting sleigh to reindeer
  ctx.strokeStyle = isDark ? "rgba(251, 191, 36, 0.75)" : "rgba(180, 83, 9, 0.7)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(14, -6);
  ctx.quadraticCurveTo(38, 1, 56, -7 + galloping * 2);
  ctx.lineTo(84, -9 + galloping2 * 2);
  ctx.stroke();

  // Helper to draw a prancing reindeer
  const drawReindeer = (
    rx: number,
    ry: number,
    phase: number,
    isRudolph: boolean
  ) => {
    ctx.save();
    ctx.translate(rx, ry);
    const legSwing = Math.sin(t * 8 + phase) * 5;

    // Legs
    ctx.strokeStyle = "#78350F";
    ctx.lineWidth = 1.8;
    ctx.lineCap = "round";
    // Back legs
    ctx.beginPath();
    ctx.moveTo(-6, 3);
    ctx.lineTo(-10 - legSwing * 0.5, 11);
    ctx.moveTo(-4, 3);
    ctx.lineTo(-5 + legSwing * 0.4, 11);
    // Front legs
    ctx.moveTo(5, 3);
    ctx.lineTo(9 + legSwing * 0.6, 10);
    ctx.moveTo(6, 3);
    ctx.lineTo(11 - legSwing * 0.4, 11);
    ctx.stroke();

    // Body
    ctx.fillStyle = "#92400E";
    ctx.beginPath();
    ctx.ellipse(0, 0, 9.5, 4.8, -0.06, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.fillStyle = "#FEF3C7";
    ctx.beginPath();
    ctx.arc(-9.5, -1.5, 2, 0, Math.PI * 2);
    ctx.fill();

    // Neck & Head
    ctx.fillStyle = "#92400E";
    ctx.beginPath();
    ctx.moveTo(6, -2);
    ctx.lineTo(11, -9);
    ctx.lineTo(14, -8);
    ctx.lineTo(10, 1);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(14, -9.5, 4.5, 3, 0.1, 0, Math.PI * 2);
    ctx.fill();

    // Red festive collar
    ctx.strokeStyle = "#DC2626";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(7.5, -3);
    ctx.lineTo(11.5, -1.5);
    ctx.stroke();

    // Antlers
    ctx.strokeStyle = "#B45309";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(12, -12);
    ctx.lineTo(10, -18);
    ctx.moveTo(10.8, -15.5);
    ctx.lineTo(8, -16.5);
    ctx.moveTo(13, -12);
    ctx.lineTo(15, -18);
    ctx.moveTo(14.2, -15.5);
    ctx.lineTo(17, -16.5);
    ctx.stroke();

    // Rudolph glowing red nose!
    if (isRudolph) {
      const noseGlow = ctx.createRadialGradient(18.5, -9.5, 0.5, 18.5, -9.5, 8);
      noseGlow.addColorStop(0, "rgba(239, 68, 68, 0.95)");
      noseGlow.addColorStop(0.4, "rgba(239, 68, 68, 0.4)");
      noseGlow.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = noseGlow;
      ctx.beginPath();
      ctx.arc(18.5, -9.5, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#EF4444";
      ctx.beginPath();
      ctx.arc(18.5, -9.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  // Draw two reindeer
  drawReindeer(54, -4 + galloping * 2.2, 0, false);
  drawReindeer(84, -6 + galloping2 * 2.2, 1.4, true);

  // Sleigh golden runners
  ctx.strokeStyle = "#F59E0B";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-26, 11);
  ctx.lineTo(16, 11);
  ctx.quadraticCurveTo(25, 11, 24, 3);
  ctx.stroke();

  // Runner struts
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-16, 5);
  ctx.lineTo(-16, 11);
  ctx.moveTo(6, 5);
  ctx.lineTo(6, 11);
  ctx.stroke();

  // Gift sack & colorful presents in back of sleigh
  ctx.fillStyle = "#7C2D12";
  ctx.beginPath();
  ctx.ellipse(-15, -5, 8.5, 7.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Mini wrapped gift boxes sticking out
  ctx.fillStyle = "#10B981";
  ctx.fillRect(-20, -13, 6, 6);
  ctx.fillStyle = "#FBBF24";
  ctx.fillRect(-17.5, -13, 1.2, 6);
  ctx.fillStyle = "#38BDF8";
  ctx.fillRect(-13, -12, 5.5, 5.5);
  ctx.fillStyle = "#EF4444";
  ctx.fillRect(-10.8, -12, 1.2, 5.5);

  // Santa Claus body (red coat)
  ctx.fillStyle = "#DC2626";
  ctx.beginPath();
  ctx.ellipse(-1, -7, 7, 8, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Santa white coat trim & black belt
  ctx.fillStyle = "#18181B";
  ctx.fillRect(-7, -6, 12, 2.2);
  ctx.fillStyle = "#FBBF24";
  ctx.fillRect(-1.5, -6.2, 3, 2.6);

  // Santa head
  ctx.fillStyle = "#FDBA74";
  ctx.beginPath();
  ctx.arc(0, -17, 4.6, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek
  ctx.fillStyle = "rgba(239, 68, 68, 0.55)";
  ctx.beginPath();
  ctx.arc(2.2, -16.2, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy white beard
  ctx.fillStyle = "#F8FAFC";
  ctx.beginPath();
  ctx.arc(1.5, -14.2, 4.2, 0, Math.PI);
  ctx.fill();

  // Santa red hat + white fur brim + pom-pom
  ctx.fillStyle = "#DC2626";
  ctx.beginPath();
  ctx.moveTo(-4.5, -19.5);
  ctx.quadraticCurveTo(-2, -28, -9, -24 + Math.sin(t * 5) * 1.2);
  ctx.lineTo(4.5, -19.5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.ellipse(0, -19.8, 5.2, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-9.2, -23.8 + Math.sin(t * 5) * 1.2, 2.1, 0, Math.PI * 2);
  ctx.fill();

  // Santa waving arm
  ctx.strokeStyle = "#DC2626";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(3, -10);
  ctx.lineTo(10, -13 + Math.sin(t * 6) * 2.2);
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(10.5, -13.2 + Math.sin(t * 6) * 2.2, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Sleigh crimson body with gold trim
  ctx.fillStyle = "#B91C1C";
  ctx.beginPath();
  ctx.moveTo(-25, -4);
  ctx.quadraticCurveTo(-24, 6, -10, 6);
  ctx.lineTo(12, 6);
  ctx.quadraticCurveTo(21, 6, 19, -5);
  ctx.quadraticCurveTo(13, -3, 8, -2);
  ctx.lineTo(-16, -2);
  ctx.quadraticCurveTo(-22, -2, -25, -4);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "#FBBF24";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

export default function InteractiveThemeCanvas({
  theme,
  festival,
  isDark,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const showChristmas = festival === "christmas";
  const showInteractive = theme === "interactive";

  useEffect(() => {
    if (!showChristmas && !showInteractive) return;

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

    // Christmas snowfall state
    const flakeCount = Math.min(58, Math.max(26, Math.floor(width / 26)));
    const flakes: SnowFlake[] = Array.from({ length: flakeCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.0 + Math.random() * 1.8,
      vy: 0.42 + Math.random() * 0.78,
      vx: (Math.random() - 0.5) * 0.32,
      alpha: isDark ? 0.16 + Math.random() * 0.28 : 0.22 + Math.random() * 0.32,
      phase: Math.random() * Math.PI * 2,
    }));
    const sparkles: Sparkle[] = [];

    // Santa Claus sleigh state (glides periodically across upper sky)
    const santa = {
      x: -160,
      baseY: Math.min(115, Math.max(76, height * 0.12)),
      speed: 1.45,
      pauseFrames: 45,
    };
    const sleighTrail: SleighTrailDot[] = [];

    // Interactive Nebula constellation state
    const nodeCount = Math.min(50, Math.max(24, Math.floor(width / 28)));
    const nodes: StarNode[] = Array.from({ length: nodeCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: (Math.random() - 0.5) * 0.42,
      r: 1.1 + Math.random() * 1.4,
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
      if (showChristmas) {
        const colors = ["#F59E0B", "#EF4444", "#10B981", "#FDE68A"];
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
      }
      if (showInteractive) {
        ripples.push({ x: e.clientX, y: e.clientY, r: 8, alpha: 0.4 });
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
    let frame = 0;
    const render = () => {
      t += 0.016;
      frame += 1;
      ctx.clearRect(0, 0, width, height);

      if (showInteractive) {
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
          grad.addColorStop(0, "rgba(99, 102, 241, 0.11)");
          grad.addColorStop(0.5, "rgba(34, 211, 238, 0.04)");
          grad.addColorStop(1, "rgba(0, 0, 0, 0)");
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
        }

        // Constellation nodes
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
          ctx.globalAlpha = 0.4;
          ctx.fill();
        }

        // Constellation links
        for (let i = 0; i < nodes.length; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < nodes.length; j++) {
            const b = nodes[j];
            const dist = Math.hypot(a.x - b.x, a.y - b.y);
            if (dist < 115) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(b.x, b.y);
              ctx.strokeStyle = "rgba(129, 140, 248, 0.16)";
              ctx.globalAlpha = 1 - dist / 115;
              ctx.lineWidth = 0.75;
              ctx.stroke();
            }
          }
          if (pointer.active) {
            const pDist = Math.hypot(a.x - pointer.x, a.y - pointer.y);
            if (pDist < 160) {
              ctx.beginPath();
              ctx.moveTo(a.x, a.y);
              ctx.lineTo(pointer.x, pointer.y);
              ctx.strokeStyle = "rgba(34, 211, 238, 0.28)";
              ctx.globalAlpha = 1 - pDist / 160;
              ctx.lineWidth = 0.9;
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
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }

      if (showChristmas) {
        // 1. Subtle curved top fairy-light garland wire + twinkling bulbs
        const bulbSpacing = 54;
        const bulbCount = Math.ceil(width / bulbSpacing) + 1;
        const bulbColors = ["#EF4444", "#10B981", "#F59E0B", "#38BDF8"];

        ctx.beginPath();
        ctx.strokeStyle = isDark
          ? "rgba(255, 255, 255, 0.14)"
          : "rgba(15, 23, 42, 0.16)";
        ctx.lineWidth = 1;
        for (let i = 0; i < bulbCount; i++) {
          const bx = i * bulbSpacing;
          const by = 4 + Math.sin(i * 0.9) * 3;
          if (i === 0) ctx.moveTo(bx, by);
          else ctx.lineTo(bx, by);
        }
        ctx.stroke();

        for (let i = 0; i < bulbCount; i++) {
          const bx = i * bulbSpacing;
          const by = 4 + Math.sin(i * 0.9) * 3;
          const twinkle = 0.45 + 0.55 * Math.sin(t * 2.4 + i * 1.1);
          const col = bulbColors[i % bulbColors.length];

          ctx.beginPath();
          ctx.arc(bx, by + 2, 2.2, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = twinkle * (isDark ? 0.78 : 0.85);
          ctx.fill();

          ctx.beginPath();
          ctx.arc(bx, by + 2, 6.5, 0, Math.PI * 2);
          ctx.fillStyle = col;
          ctx.globalAlpha = twinkle * (isDark ? 0.15 : 0.12);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 2. Wind-reactive snowfall (theme-aware colors for both Light & Dark!)
        const wind = pointer.active ? ((pointer.x / width) - 0.5) * 0.75 : 0;
        for (const f of flakes) {
          f.y += f.vy;
          f.x += f.vx + wind + Math.sin(t + f.phase) * 0.22;
          if (f.y > height + 6) {
            f.y = -6;
            f.x = Math.random() * width;
          }
          if (f.x > width + 6) f.x = -6;
          if (f.x < -6) f.x = width + 6;

          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(248, 250, 252, ${f.alpha})`
            : `rgba(56, 139, 224, ${f.alpha})`;
          ctx.fill();
        }

        // 3. Flying Santa Claus & Rudolph Sleigh with golden stardust trail
        if (santa.pauseFrames > 0) {
          santa.pauseFrames -= 1;
        } else {
          santa.x += santa.speed;
          const sleighY = santa.baseY + Math.sin(t * 1.8) * 14;

          // Emit golden stardust trail behind runners
          if (frame % 3 === 0) {
            const trailColors = ["#FBBF24", "#FDE68A", "#F87171", "#34D399"];
            sleighTrail.push({
              x: santa.x - 24,
              y: sleighY + 6 + (Math.random() - 0.5) * 8,
              vx: -0.4 - Math.random() * 0.5,
              vy: (Math.random() - 0.5) * 0.4,
              r: 1.1 + Math.random() * 1.4,
              life: 1,
              color: trailColors[frame % trailColors.length],
            });
          }

          drawSantaSleigh(ctx, santa.x, sleighY, t, isDark);

          if (santa.x > width + 180) {
            santa.x = -160;
            santa.baseY = Math.min(
              150,
              Math.max(76, 72 + Math.random() * 65)
            );
            santa.pauseFrames = 240; // ~4s serene pause before next flyby
          }
        }

        // Render sleigh stardust trail
        for (let i = sleighTrail.length - 1; i >= 0; i--) {
          const p = sleighTrail[i];
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.022;
          if (p.life <= 0) {
            sleighTrail.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * p.life, 0, Math.PI * 2);
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.life * (isDark ? 0.8 : 0.65);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // 4. Festive click sparkles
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
          ctx.arc(s.x, s.y, 1.9 * s.life, 0, Math.PI * 2);
          ctx.fillStyle = s.color;
          ctx.globalAlpha = s.life * 0.85;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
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
  }, [showChristmas, showInteractive, isDark]);

  if (!showChristmas && !showInteractive) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none"
    />
  );
}
