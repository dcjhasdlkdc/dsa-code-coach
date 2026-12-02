import { useEffect, useRef } from "react";

/**
 * Full-Viewport Hyper-Realistic 3D Royal Blue Galaxy Universe
 * - Fills the ENTIRE screen (top, middle, and bottom)
 * - 5,500+ stars with differential orbital physics & cosmic halo
 * - Dual-region volumetric nebula clouds covering top & bottom
 * - 1,400+ twinkling deep-space field stars distributed evenly across the full canvas
 * - Shooting star streaks & interactive 3D perspective tilt
 */
export default function ParticleBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let animationId;
    let width = 0;
    let height = 0;

    // Mouse tracking for 3D perspective tilt
    const mouse = {
      x: 0,
      y: 0,
      targetX: 0,
      targetY: 0,
    };

    // ── Royal Blue & Cosmic Sapphire Color Palette ──
    const ROYAL_BLUE_PALETTE = [
      { r: 255, g: 255, b: 255, weight: 0.32 }, // Diamond white core stars
      { r: 219, g: 234, b: 254, weight: 0.16 }, // Ice blue / stellar white (#dbeafe)
      { r: 96,  g: 165, b: 250, weight: 0.22 }, // Vibrant sapphire blue (#60a5fa)
      { r: 37,  g: 99,  b: 235, weight: 0.16 }, // Deep royal blue (#2563eb)
      { r: 56,  g: 189, b: 248, weight: 0.10 }, // Electric cyan / cerulean (#38bdf8)
      { r: 29,  g: 78,  b: 216, weight: 0.04 }, // Dark cobalt (#1d4ed8)
    ];

    function pickColor() {
      const rand = Math.random();
      let cum = 0;
      for (const col of ROYAL_BLUE_PALETTE) {
        cum += col.weight;
        if (rand <= cum) return col;
      }
      return ROYAL_BLUE_PALETTE[0];
    }

    let stars = [];
    let galaxy = [];
    let nebulaPuffs = [];
    let meteors = [];
    let lastMeteorTime = 0;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
      initScene();
    }

    function initScene() {
      stars = [];
      galaxy = [];
      nebulaPuffs = [];
      meteors = [];

      // ── 1. Full-Screen Deep Space Starfield (Evenly fills top to bottom) ──
      // ~1,400 twinkling background stars across the entire viewport
      const bgCount = Math.floor((width * height) / 1300);
      for (let i = 0; i < bgCount; i++) {
        const isBright = Math.random() < 0.08;
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: isBright ? Math.random() * 1.3 + 0.8 : Math.random() * 0.85 + 0.25,
          alpha: isBright ? Math.random() * 0.65 + 0.35 : Math.random() * 0.45 + 0.1,
          twinkle: Math.random() * Math.PI * 2,
          twinkleSpeed: Math.random() * 0.015 + 0.004,
          color: Math.random() > 0.45 ? "#ffffff" : Math.random() > 0.5 ? "#93c5fd" : "#60a5fa",
        });
      }

      // ── 2. Massive Full-Screen 3D Spiral Galaxy ──
      // Scale radius so galaxy arms comfortably sweep across the entire width & height
      const galaxyRadius = Math.max(width * 0.65, height * 0.72, 850);
      const PARTICLE_COUNT = 5500;
      const ARMS = 2;
      const ARM_TWIST = 3.6;

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        let r, theta, isCore;

        if (i < 1200) {
          // Central bulge & dense core
          isCore = true;
          const ratio = Math.pow(Math.random(), 2.0);
          r = ratio * (galaxyRadius * 0.35) + 8;
          theta = Math.random() * Math.PI * 2;
        } else if (i < 4200) {
          // Primary spiral arms sweeping wide
          isCore = false;
          const ratio = Math.pow(Math.random(), 1.4);
          r = ratio * galaxyRadius + 20;
          const armIndex = i % ARMS;
          const baseArmAngle = (armIndex * 2 * Math.PI) / ARMS;
          const spiralAngle = (r / galaxyRadius) * ARM_TWIST;
          const scatter = (Math.random() - 0.5) * (0.42 + (r / galaxyRadius) * 0.45);
          theta = baseArmAngle + spiralAngle + scatter;
        } else {
          // Outer halo & vertical disc dust filling the outer boundaries (top & bottom)
          isCore = false;
          const ratio = Math.random() * 0.95 + 0.15;
          r = ratio * galaxyRadius;
          theta = Math.random() * Math.PI * 2;
        }

        const distRatio = r / galaxyRadius;
        const orbitSpeed = (0.00055 + 0.00035 / (0.18 + distRatio)) * (Math.random() * 0.25 + 0.88);

        // Vertical disk thickness (wider dispersion so stars span vertically)
        const maxZ = isCore
          ? 55 * (1 - distRatio) + 16
          : 28 * Math.exp(-distRatio * 1.3) + 8;
        const localZ = (Math.random() - 0.5) * 2 * maxZ;

        const color = pickColor();
        const baseAlpha = isCore
          ? Math.random() * 0.85 + 0.25
          : Math.random() * 0.7 + 0.15;

        galaxy.push({
          r,
          theta,
          orbitSpeed,
          z: localZ,
          size: Math.random() * 1.5 + 0.35,
          color,
          alpha: baseAlpha,
          twinkle: Math.random() * Math.PI * 2,
          twinkleSpeed: Math.random() * 0.025 + 0.008,
          isCore,
        });
      }

      // ── 3. Full-Screen Volumetric Cosmic Nebula Clouds ──
      // Distributed from center outward to cover both top and bottom
      const PUFF_COUNT = 24;
      for (let i = 0; i < PUFF_COUNT; i++) {
        const distRatio = Math.random() * 0.8 + 0.1;
        const r = distRatio * galaxyRadius;
        const armIndex = i % ARMS;
        const baseArmAngle = (armIndex * 2 * Math.PI) / ARMS;
        const theta = baseArmAngle + (r / galaxyRadius) * ARM_TWIST + (Math.random() - 0.5) * 0.35;

        nebulaPuffs.push({
          r,
          theta,
          orbitSpeed: 0.0004,
          z: (Math.random() - 0.5) * 25,
          radius: Math.random() * 130 + 90,
          color: i % 2 === 0 ? "rgba(37, 99, 235, " : "rgba(56, 189, 248, ",
          alpha: Math.random() * 0.04 + 0.018,
        });
      }
    }

    function maybeSpawnMeteor(now) {
      if (now - lastMeteorTime > 4500 && Math.random() < 0.02 && meteors.length < 2) {
        lastMeteorTime = now;
        const startX = Math.random() * width;
        const startY = Math.random() * height * 0.6;
        const length = Math.random() * 160 + 100;
        const angle = Math.PI / 4 + (Math.random() - 0.5) * 0.4;
        meteors.push({
          x: startX,
          y: startY,
          vx: Math.cos(angle) * 15,
          vy: Math.sin(angle) * 15,
          length,
          alpha: 0.95,
          decay: 0.022,
        });
      }
    }

    function draw(now) {
      // Smooth mouse easing for 3D tilt
      mouse.x += (mouse.targetX - mouse.x) * 0.04;
      mouse.y += (mouse.targetY - mouse.y) * 0.04;

      // Base inclination: open angle so the disc covers top, middle, and bottom
      const basePitch = 1.02; // ~58° pitch (taller vertical perspective)
      const baseYaw = -0.28;  // ~-16° yaw
      const pitch = basePitch + mouse.y * 0.22;
      const yaw = baseYaw + mouse.x * 0.26;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);

      // Centered in the screen so the galaxy spans top and bottom evenly
      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const focalLength = 800;

      // Deep space abyss black
      ctx.fillStyle = "#030408";
      ctx.fillRect(0, 0, width, height);

      // ── 1. Full-Screen Background Twinkling Starfield ──
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.twinkle += s.twinkleSpeed;
        const tw = 0.5 + 0.5 * Math.sin(s.twinkle);
        ctx.globalAlpha = s.alpha * tw;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── 2. Full-Screen Ambient Cosmic Nebula Gradients ──
      // Central Galactic Core Glow
      const coreGlow = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        Math.max(width, height) * 0.65
      );
      coreGlow.addColorStop(0, "rgba(37, 99, 235, 0.13)");    // Vibrant royal blue core
      coreGlow.addColorStop(0.35, "rgba(30, 64, 175, 0.06)");  // Sapphire halo
      coreGlow.addColorStop(0.7, "rgba(56, 189, 248, 0.025)"); // Cerulean edge
      coreGlow.addColorStop(1, "rgba(3, 4, 8, 0)");
      ctx.globalAlpha = 1;
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, width, height);

      // Lower-Viewport Ambient Dust Glow (ensures bottom is never dark or empty)
      const bottomGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.82,
        0,
        width * 0.5,
        height * 0.82,
        Math.max(width * 0.55, 450)
      );
      bottomGlow.addColorStop(0, "rgba(30, 64, 175, 0.055)");
      bottomGlow.addColorStop(0.5, "rgba(56, 189, 248, 0.02)");
      bottomGlow.addColorStop(1, "rgba(3, 4, 8, 0)");
      ctx.fillStyle = bottomGlow;
      ctx.fillRect(0, 0, width, height);

      // ── 3. Full-Screen Volumetric Nebula Gas Clouds ──
      for (let i = 0; i < nebulaPuffs.length; i++) {
        const puff = nebulaPuffs[i];
        puff.theta += puff.orbitSpeed;

        const lx = Math.cos(puff.theta) * puff.r;
        const ly = Math.sin(puff.theta) * puff.r;
        const lz = puff.z;

        // 3D Pitch
        const py = ly * cosP - lz * sinP;
        const pz = ly * sinP + lz * cosP;

        // 3D Yaw
        const px = lx * cosY - pz * sinY;
        const fz = lx * sinY + pz * cosY;

        const scale = focalLength / (focalLength + fz + 300);
        const sx = centerX + px * scale;
        const sy = centerY + py * scale;
        const rScaled = puff.radius * scale;

        if (sx > -rScaled && sx < width + rScaled && sy > -rScaled && sy < height + rScaled) {
          const puffGrad = ctx.createRadialGradient(sx, sy, 0, sx, sy, rScaled);
          puffGrad.addColorStop(0, puff.color + puff.alpha * scale + ")");
          puffGrad.addColorStop(0.5, puff.color + (puff.alpha * 0.4 * scale) + ")");
          puffGrad.addColorStop(1, puff.color + "0)");

          ctx.fillStyle = puffGrad;
          ctx.beginPath();
          ctx.arc(sx, sy, rScaled, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ── 4. Project & Sort 5,500+ Stars Across the Entire Viewport ──
      const projected = [];

      for (let i = 0; i < galaxy.length; i++) {
        const p = galaxy[i];
        p.theta += p.orbitSpeed;
        p.twinkle += p.twinkleSpeed;

        const lx = Math.cos(p.theta) * p.r;
        const ly = Math.sin(p.theta) * p.r;
        const lz = p.z;

        // 3D Pitch
        const py = ly * cosP - lz * sinP;
        const pz = ly * sinP + lz * cosP;

        // 3D Yaw
        const px = lx * cosY - pz * sinY;
        const finalZ = lx * sinY + pz * cosY;

        // 3D Perspective Projection
        const scale = focalLength / (focalLength + finalZ + 300);
        const screenX = centerX + px * scale;
        const screenY = centerY + py * scale;

        // Frustum culling
        if (screenX < -20 || screenX > width + 20 || screenY < -20 || screenY > height + 20) {
          continue;
        }

        const tw = 0.5 + 0.5 * Math.sin(p.twinkle);
        const alpha = Math.min(1, p.alpha * (0.65 + 0.35 * tw) * Math.min(scale * 1.15, 1.25));
        const size = Math.max(0.4, p.size * scale * (0.8 + 0.3 * tw));

        projected.push({
          x: screenX,
          y: screenY,
          z: finalZ,
          size,
          color: p.color,
          alpha,
        });
      }

      // Sort back-to-front for proper depth layering
      projected.sort((a, b) => b.z - a.z);

      // Render projected stars
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const { r, g, b } = pt.color;

        // Sapphire/Royal-blue radiant glow on bright stars
        if (pt.size > 1.15 && pt.alpha > 0.4) {
          ctx.globalAlpha = pt.alpha * 0.3;
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, pt.size * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Stellar core point
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── 5. Shooting Star Streaks ──
      maybeSpawnMeteor(now || 0);

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;
        m.alpha -= m.decay;

        if (m.alpha <= 0 || m.x > width || m.y > height) {
          meteors.splice(i, 1);
          continue;
        }

        const tailX = m.x - (m.vx / 15) * m.length;
        const tailY = m.y - (m.vy / 15) * m.length;

        const grad = ctx.createLinearGradient(tailX, tailY, m.x, m.y);
        grad.addColorStop(0, "rgba(59, 130, 246, 0)");
        grad.addColorStop(0.7, `rgba(96, 165, 250, ${m.alpha * 0.5})`);
        grad.addColorStop(1, `rgba(255, 255, 255, ${m.alpha})`);

        ctx.globalAlpha = m.alpha;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
      animationId = requestAnimationFrame(draw);
    }

    function handleMouseMove(e) {
      mouse.targetX = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.targetY = (e.clientY / window.innerHeight) * 2 - 1;
    }

    function handleTouchMove(e) {
      if (e.touches.length > 0) {
        mouse.targetX = (e.touches[0].clientX / window.innerWidth) * 2 - 1;
        mouse.targetY = (e.touches[0].clientY / window.innerHeight) * 2 - 1;
      }
    }

    resize();
    draw(0);

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("touchmove", handleTouchMove, { passive: true });

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("touchmove", handleTouchMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        zIndex: 0,
        pointerEvents: "none",
      }}
    />
  );
}
