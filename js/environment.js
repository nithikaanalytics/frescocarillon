(function (global) {
  "use strict";

  const PALETTE = {
    // Cream & plaster
    creamLight: "#f6ebd5",
    cream: "#e9d5b4",
    plasterWarm: "#dcc09a",
    plasterShadow: "#b99870",
    plasterDeep: "#8a6d4f",

    // Terracotta & ochre
    terracottaLight: "#d87d5c",
    terracotta: "#b65a3f",
    terracottaDark: "#823826",

    // Gold & brass
    goldLight: "#f5dc93",
    gold: "#d4a24a",
    goldDark: "#946823",

    // Wood / scaffolds
    woodLight: "#8d5d38",
    wood: "#6b4326",
    woodDark: "#452915",

    // Stone
    stoneLight: "#c8b79e",
    stone: "#a39179",
    stoneDark: "#6e5f4d",
    stoneDeep: "#463b2f",

    // Mosaic accents (historical lapis & sage)
    lapis: "#3c5a78",
    lapisLight: "#587ca0",
    sage: "#5b7358",

    // Atmosphere
    skyOculus: "#fff3d1",
    shadowInk: "rgba(38, 25, 16, 0.35)",
  };

  // Normalized platform definitions (x, y, w, h in 0..1 viewport ratios)
  // Positioned symmetrically and at reachable steps for future gameplay.
  const PLATFORMS = [
    // Main stone floor
    { x: 0.0, y: 0.90, w: 1.0, h: 0.10, type: "floor" },
    // Lower side ledges
    { x: 0.04, y: 0.74, w: 0.22, h: 0.04, type: "stone" },
    { x: 0.74, y: 0.74, w: 0.22, h: 0.04, type: "stone" },
    // Center lower altar / dais platform
    { x: 0.37, y: 0.77, w: 0.26, h: 0.042, type: "dais" },
    // Mid-level wooden scaffold walkways
    { x: 0.16, y: 0.58, w: 0.19, h: 0.028, type: "wood" },
    { x: 0.65, y: 0.58, w: 0.19, h: 0.028, type: "wood" },
    // Central stone balcony beneath the mosaic arch
    { x: 0.40, y: 0.53, w: 0.20, h: 0.036, type: "stone" },
    // Upper scaffold platforms for vertical exploration
    { x: 0.25, y: 0.39, w: 0.14, h: 0.025, type: "wood" },
    { x: 0.61, y: 0.39, w: 0.14, h: 0.025, type: "wood" },
  ];

  // Ambient dust motes in normalized coordinates
  const dustMotes = Array.from({ length: 28 }, (_, i) => ({
    x: 0.15 + ((i * 37) % 70) / 100,
    y: 0.08 + ((i * 53) % 76) / 100,
    r: 1.1 + (i % 4) * 0.65,
    speed: 0.008 + (i % 5) * 0.003,
    drift: (i * 1.7) % (Math.PI * 2),
    alpha: 0.18 + (i % 5) * 0.08,
  }));

  function roundRectPath(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // Layer 1: Ancient Renaissance dome interior & oculus
  function drawDomeBackground(ctx, w, h, time) {
    const cx = w * 0.5;
    const horizonY = h * 0.54;

    // Base warm plaster gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
    bgGrad.addColorStop(0, PALETTE.plasterDeep);
    bgGrad.addColorStop(0.28, PALETTE.plasterShadow);
    bgGrad.addColorStop(0.62, PALETTE.plasterWarm);
    bgGrad.addColorStop(1, PALETTE.stoneDark);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Inner dome shell curve
    const domeRx = w * 0.62;
    const domeRy = h * 0.56;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, horizonY, domeRx, domeRy, 0, Math.PI, 0, false);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();

    const domeGrad = ctx.createRadialGradient(cx, h * 0.08, h * 0.02, cx, h * 0.25, domeRx);
    domeGrad.addColorStop(0, PALETTE.skyOculus);
    domeGrad.addColorStop(0.18, PALETTE.creamLight);
    domeGrad.addColorStop(0.55, PALETTE.cream);
    domeGrad.addColorStop(1, PALETTE.plasterShadow);
    ctx.fillStyle = domeGrad;
    ctx.fill();
    ctx.restore();

    // Coffered dome ribs radiating from the oculus
    const oculusY = h * 0.075;
    const oculusRx = w * 0.085;
    const oculusRy = h * 0.032;

    ctx.save();
    ctx.strokeStyle = "rgba(130, 88, 45, 0.34)";
    ctx.lineWidth = Math.max(1.5, w * 0.0022);
    const ribCount = 12;
    for (let i = 0; i <= ribCount; i++) {
      const t = i / ribCount;
      const angle = Math.PI + t * Math.PI;
      const ox = cx + Math.cos(angle) * oculusRx;
      const oy = oculusY + Math.sin(angle) * oculusRy * 0.4;
      const ex = cx + Math.cos(angle) * domeRx * 0.92;
      const ey = horizonY + Math.sin(angle) * domeRy * 0.08;

      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.quadraticCurveTo(cx + Math.cos(angle) * (domeRx * 0.46), h * 0.16, ex, ey);
      ctx.stroke();
    }

    // Concentric coffer rings
    const rings = [0.22, 0.38, 0.54, 0.70, 0.86];
    rings.forEach((factor, idx) => {
      ctx.beginPath();
      ctx.ellipse(
        cx,
        horizonY - (1 - factor) * (horizonY - oculusY) * 0.88,
        oculusRx + (domeRx - oculusRx) * factor,
        oculusRy + h * 0.075 * factor,
        0,
        Math.PI,
        0,
        false
      );
      ctx.strokeStyle = idx % 2 === 0 ? "rgba(182, 90, 63, 0.25)" : "rgba(212, 162, 74, 0.32)";
      ctx.lineWidth = idx === 4 ? 3 : 2;
      ctx.stroke();
    });
    ctx.restore();

    // Oculus opening
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, oculusY, oculusRx, oculusRy, 0, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.skyOculus;
    ctx.fill();
    ctx.lineWidth = Math.max(3, w * 0.004);
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(cx, oculusY, oculusRx * 1.12, oculusRy * 1.25, 0, 0, Math.PI * 2);
    ctx.lineWidth = Math.max(2, w * 0.0025);
    ctx.strokeStyle = PALETTE.terracotta;
    ctx.stroke();
    ctx.restore();

    // Gentle animated sunlight shafts from the oculus
    const pulse = 0.88 + Math.sin(time * 0.7) * 0.12;
    ctx.save();
    const beamGrad = ctx.createLinearGradient(cx, oculusY, cx, h * 0.9);
    beamGrad.addColorStop(0, `rgba(255, 243, 200, ${0.26 * pulse})`);
    beamGrad.addColorStop(0.6, `rgba(245, 220, 147, ${0.09 * pulse})`);
    beamGrad.addColorStop(1, "rgba(245, 220, 147, 0)");
    ctx.fillStyle = beamGrad;

    ctx.beginPath();
    ctx.moveTo(cx - oculusRx * 0.85, oculusY);
    ctx.lineTo(cx + oculusRx * 0.85, oculusY);
    ctx.lineTo(cx + w * 0.28, h * 0.92);
    ctx.lineTo(cx - w * 0.28, h * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Layer 2: Decorative plaster walls & recessed clerestory arches
  function drawPlasterWalls(ctx, w, h) {
    const corniceY = h * 0.40;
    const wallBottom = h * 0.90;

    // Lower back wall behind columns
    const wallGrad = ctx.createLinearGradient(0, corniceY, 0, wallBottom);
    wallGrad.addColorStop(0, PALETTE.cream);
    wallGrad.addColorStop(0.55, PALETTE.plasterWarm);
    wallGrad.addColorStop(1, PALETTE.plasterShadow);
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, corniceY, w, wallBottom - corniceY);

    // Subtle aged plaster patches for warmth and texture
    ctx.save();
    const patches = [
      { x: 0.12, y: 0.60, rx: 0.08, ry: 0.09, c: "rgba(182, 90, 63, 0.06)" },
      { x: 0.84, y: 0.56, rx: 0.09, ry: 0.10, c: "rgba(182, 90, 63, 0.06)" },
      { x: 0.31, y: 0.72, rx: 0.07, ry: 0.06, c: "rgba(110, 82, 54, 0.08)" },
      { x: 0.68, y: 0.68, rx: 0.08, ry: 0.07, c: "rgba(110, 82, 54, 0.08)" },
    ];
    patches.forEach((p) => {
      ctx.beginPath();
      ctx.ellipse(p.x * w, p.y * h, p.rx * w, p.ry * h, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.c;
      ctx.fill();
    });
    ctx.restore();

    // Recessed arched windows in the upper gallery
    const windowPositions = [0.22, 0.78];
    windowPositions.forEach((px) => {
      const wx = px * w;
      const ww = w * 0.075;
      const wh = h * 0.15;
      const wy = h * 0.44;
      drawArchedWindow(ctx, wx, wy, ww, wh);
    });

    // Horizontal gilded cornice band separating dome from lower wall
    drawCorniceBand(ctx, 0, corniceY - h * 0.014, w, h * 0.028);
  }

  function drawArchedWindow(ctx, cx, topY, width, height) {
    const r = width / 2;
    const archCenterY = topY + r;

    ctx.save();
    // Recessed stone frame
    ctx.beginPath();
    ctx.arc(cx, archCenterY, r + 6, Math.PI, 0, false);
    ctx.lineTo(cx + r + 6, topY + height);
    ctx.lineTo(cx - r - 6, topY + height);
    ctx.closePath();
    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fill();

    // Warm glowing glass
    ctx.beginPath();
    ctx.arc(cx, archCenterY, r, Math.PI, 0, false);
    ctx.lineTo(cx + r, topY + height - 4);
    ctx.lineTo(cx - r, topY + height - 4);
    ctx.closePath();
    const glassGrad = ctx.createLinearGradient(cx, topY, cx, topY + height);
    glassGrad.addColorStop(0, PALETTE.skyOculus);
    glassGrad.addColorStop(0.55, PALETTE.goldLight);
    glassGrad.addColorStop(1, PALETTE.terracottaLight);
    ctx.fillStyle = glassGrad;
    ctx.fill();

    // Simple lead mullion cross
    ctx.strokeStyle = "rgba(92, 62, 38, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, topY);
    ctx.lineTo(cx, topY + height - 4);
    ctx.moveTo(cx - r, archCenterY + height * 0.25);
    ctx.lineTo(cx + r, archCenterY + height * 0.25);
    ctx.stroke();
    ctx.restore();
  }

  function drawCorniceBand(ctx, x, y, w, h) {
    ctx.save();
    ctx.fillStyle = PALETTE.stone;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x, y, w, h * 0.22);

    ctx.fillStyle = PALETTE.terracotta;
    ctx.fillRect(x, y + h * 0.28, w, h * 0.34);

    ctx.fillStyle = PALETTE.stoneDeep;
    ctx.fillRect(x, y + h * 0.78, w, h * 0.22);
    ctx.restore();
  }

  // Layer 3: Colorful mosaic frieze bands & central medallion
  function drawMosaicBand(ctx, x, y, w, h, tileSize) {
    const count = Math.ceil(w / tileSize);
    const colors = [PALETTE.terracotta, PALETTE.gold, PALETTE.lapis, PALETTE.creamLight, PALETTE.sage];

    ctx.save();
    ctx.fillStyle = PALETTE.stoneDeep;
    ctx.fillRect(x, y, w, h);

    for (let i = 0; i < count; i++) {
      const tx = x + i * tileSize;
      const midY = y + h / 2;
      const half = tileSize * 0.42;

      // Diamond tessera
      ctx.beginPath();
      ctx.moveTo(tx + tileSize / 2, y + 3);
      ctx.lineTo(tx + tileSize / 2 + half, midY);
      ctx.lineTo(tx + tileSize / 2, y + h - 3);
      ctx.lineTo(tx + tileSize / 2 - half, midY);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();

      // Inner gold dot
      ctx.beginPath();
      ctx.arc(tx + tileSize / 2, midY, Math.max(1.5, h * 0.14), 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.creamLight : PALETTE.goldLight;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCentralMosaicMedallion(ctx, cx, cy, radius) {
    ctx.save();
    // Outer terracotta ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.terracotta;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.gold;
    ctx.stroke();

    // Lapis inner ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.lapis;
    ctx.fill();

    // 12-point golden rosette (carillon bell-sun motif)
    const petals = 12;
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.18);
      ctx.quadraticCurveTo(radius * 0.16, -radius * 0.45, 0, -radius * 0.72);
      ctx.quadraticCurveTo(-radius * 0.16, -radius * 0.45, 0, -radius * 0.18);
      ctx.fillStyle = i % 2 === 0 ? PALETTE.goldLight : PALETTE.creamLight;
      ctx.fill();
      ctx.restore();
    }

    // Center cream disc
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.2, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.terracottaLight;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.goldLight;
    ctx.stroke();
    ctx.restore();
  }

  function drawMosaicDecorations(ctx, w, h) {
    const tileSize = Math.max(18, Math.round(w * 0.022));
    // Upper frieze beneath dome cornice
    drawMosaicBand(ctx, 0, h * 0.425, w, Math.max(14, h * 0.026), tileSize);
    // Lower wainscoting mosaic border
    drawMosaicBand(ctx, 0, h * 0.845, w, Math.max(12, h * 0.022), tileSize);

    // Central arched mosaic niche behind the mid balcony
    const cx = w * 0.5;
    const medallionR = Math.min(w, h) * 0.095;
    drawCentralMosaicMedallion(ctx, cx, h * 0.50, medallionR);
  }

  // Layer 4: Wooden scaffolds (supporting verticality and restoration theme)
  function drawWoodenScaffold(ctx, x, topY, width, bottomY) {
    const postW = Math.max(6, width * 0.045);

    ctx.save();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.fillStyle = PALETTE.wood;

    // Cross-bracing behind posts
    const tiers = 3;
    const tierH = (bottomY - topY) / tiers;
    ctx.lineWidth = Math.max(3, postW * 0.55);
    for (let i = 0; i < tiers; i++) {
      const y1 = topY + i * tierH;
      const y2 = y1 + tierH;

      ctx.strokeStyle = PALETTE.wood;
      ctx.beginPath();
      ctx.moveTo(x + postW / 2, y1);
      ctx.lineTo(x + width - postW / 2, y2);
      ctx.moveTo(x + width - postW / 2, y1);
      ctx.lineTo(x + postW / 2, y2);
      ctx.stroke();

      // Horizontal ledger beam
      ctx.fillStyle = PALETTE.woodLight;
      ctx.fillRect(x - 4, y1 - 3, width + 8, 7);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x - 4, y1 - 3, width + 8, 7);
    }

    // Left and right vertical timber posts
    [x, x + width - postW].forEach((px) => {
      ctx.fillStyle = PALETTE.wood;
      ctx.fillRect(px, topY - 10, postW, bottomY - topY + 10);
      ctx.fillStyle = PALETTE.woodLight;
      ctx.fillRect(px, topY - 10, postW * 0.3, bottomY - topY + 10);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(px, topY - 10, postW, bottomY - topY + 10);
    });

    // Rope lashings at joints
    ctx.fillStyle = PALETTE.cream;
    for (let i = 0; i <= tiers; i++) {
      const ly = topY + i * tierH;
      if (ly > bottomY - 4) continue;
      ctx.fillRect(x - 2, ly - 3, postW + 4, 5);
      ctx.fillRect(x + width - postW - 2, ly - 3, postW + 4, 5);
    }

    ctx.restore();
  }

  // Layer 5: Architectural pillars & decorative arches
  function drawPillar(ctx, cx, topY, bottomY, shaftW) {
    const half = shaftW / 2;
    const capH = shaftW * 0.65;
    const baseH = shaftW * 0.7;

    ctx.save();
    // Subtle cast shadow
    ctx.fillStyle = "rgba(42, 28, 18, 0.18)";
    ctx.fillRect(cx + half, topY + capH, shaftW * 0.22, bottomY - topY - capH);

    // Shaft gradient (3D cylindrical feel)
    const shaftGrad = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
    shaftGrad.addColorStop(0, PALETTE.stoneDark);
    shaftGrad.addColorStop(0.28, PALETTE.cream);
    shaftGrad.addColorStop(0.65, PALETTE.stoneLight);
    shaftGrad.addColorStop(1, PALETTE.stoneDeep);
    ctx.fillStyle = shaftGrad;
    ctx.fillRect(cx - half, topY + capH, shaftW, bottomY - topY - capH - baseH);

    // Fluting lines
    ctx.strokeStyle = "rgba(70, 59, 47, 0.22)";
    ctx.lineWidth = 1.5;
    for (let f = -0.3; f <= 0.35; f += 0.22) {
      const fx = cx + f * shaftW;
      ctx.beginPath();
      ctx.moveTo(fx, topY + capH + 4);
      ctx.lineTo(fx, bottomY - baseH - 4);
      ctx.stroke();
    }

    // Capital (top)
    roundRectPath(ctx, cx - half - shaftW * 0.28, topY, shaftW * 1.56, capH * 0.48, 3);
    ctx.fillStyle = PALETTE.creamLight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.stoneDeep;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    roundRectPath(ctx, cx - half - shaftW * 0.14, topY + capH * 0.46, shaftW * 1.28, capH * 0.54, 3);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
    ctx.stroke();

    // Base plinth (bottom)
    roundRectPath(ctx, cx - half - shaftW * 0.20, bottomY - baseH, shaftW * 1.4, baseH * 0.45, 2);
    ctx.fillStyle = PALETTE.stoneLight;
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.stoneDark;
    ctx.fillRect(cx - half - shaftW * 0.32, bottomY - baseH * 0.55, shaftW * 1.64, baseH * 0.55);
    ctx.strokeRect(cx - half - shaftW * 0.32, bottomY - baseH * 0.55, shaftW * 1.64, baseH * 0.55);

    ctx.restore();
  }

  function drawDecorativeArch(ctx, x1, x2, springY, archHeight) {
    const cx = (x1 + x2) / 2;
    const rx = (x2 - x1) / 2;
    const thickness = Math.max(12, rx * 0.16);

    ctx.save();
    // Outer terracotta voussoir ring
    ctx.beginPath();
    ctx.ellipse(cx, springY, rx, archHeight, 0, Math.PI, 0, false);
    ctx.lineWidth = thickness;
    ctx.strokeStyle = PALETTE.terracotta;
    ctx.stroke();

    // Inner gold trim
    ctx.beginPath();
    ctx.ellipse(cx, springY, rx - thickness * 0.46, archHeight - thickness * 0.46, 0, Math.PI, 0, false);
    ctx.lineWidth = Math.max(3, thickness * 0.18);
    ctx.strokeStyle = PALETTE.goldLight;
    ctx.stroke();

    // Keystone at apex
    const ky = springY - archHeight;
    roundRectPath(ctx, cx - thickness * 0.55, ky - thickness * 0.65, thickness * 1.1, thickness * 1.25, 3);
    ctx.fillStyle = PALETTE.creamLight;
    ctx.fill();
    ctx.strokeStyle = PALETTE.stoneDeep;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawArchitecture(ctx, w, h) {
    const floorY = h * 0.90;
    const pillarW = Math.max(24, w * 0.036);
    const pillarTopY = h * 0.40;
    const pillarXs = [w * 0.09, w * 0.35, w * 0.65, w * 0.91];

    // Decorative arches spanning between the pillars
    drawDecorativeArch(ctx, pillarXs[0], pillarXs[1], h * 0.52, h * 0.11);
    drawDecorativeArch(ctx, pillarXs[1], pillarXs[2], h * 0.52, h * 0.14);
    drawDecorativeArch(ctx, pillarXs[2], pillarXs[3], h * 0.52, h * 0.11);

    // Wooden scaffolds flanking the center
    drawWoodenScaffold(ctx, w * 0.17, h * 0.39, w * 0.17, floorY);
    drawWoodenScaffold(ctx, w * 0.66, h * 0.39, w * 0.17, floorY);

    // Foreground pillars
    pillarXs.forEach((px) => {
      drawPillar(ctx, px, pillarTopY, floorY, pillarW);
    });
  }

  // Layer 6: Playable stone & wood platforms (aligned for future gameplay)
  function drawPlatform(ctx, plat, w, h) {
    const x = Math.round(plat.x * w);
    const y = Math.round(plat.y * h);
    const pw = Math.round(plat.w * w);
    const ph = Math.round(plat.h * h);

    ctx.save();
    if (plat.type === "floor") {
      // Main stone floor
      const floorGrad = ctx.createLinearGradient(0, y, 0, y + ph);
      floorGrad.addColorStop(0, PALETTE.stoneLight);
      floorGrad.addColorStop(0.25, PALETTE.stone);
      floorGrad.addColorStop(1, PALETTE.stoneDeep);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(x, y, pw, ph);

      // Gold-edged top lip
      ctx.fillStyle = PALETTE.cream;
      ctx.fillRect(x, y, pw, 4);

      // Floor stone joint lines
      ctx.strokeStyle = "rgba(54, 42, 30, 0.32)";
      ctx.lineWidth = 1.5;
      const blockW = Math.max(48, w * 0.06);
      for (let bx = 0; bx < pw; bx += blockW) {
        ctx.beginPath();
        ctx.moveTo(bx, y + 4);
        ctx.lineTo(bx, y + ph);
        ctx.stroke();
      }
    } else if (plat.type === "wood") {
      // Timber plank walkway
      roundRectPath(ctx, x, y, pw, ph, 3);
      ctx.fillStyle = PALETTE.wood;
      ctx.fill();
      ctx.fillStyle = PALETTE.woodLight;
      ctx.fillRect(x + 2, y + 2, pw - 4, Math.max(3, ph * 0.28));
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Plank seams
      const seamStep = Math.max(24, pw / 5);
      ctx.strokeStyle = "rgba(40, 22, 10, 0.45)";
      ctx.lineWidth = 1;
      for (let sx = x + seamStep; sx < x + pw - 6; sx += seamStep) {
        ctx.beginPath();
        ctx.moveTo(sx, y + 2);
        ctx.lineTo(sx, y + ph - 2);
        ctx.stroke();
      }
    } else {
      // Stone or dais platform with carved underside shadow
      ctx.fillStyle = PALETTE.shadowInk;
      roundRectPath(ctx, x + 4, y + 6, pw, ph, 4);
      ctx.fill();

      roundRectPath(ctx, x, y, pw, ph, 4);
      const stoneGrad = ctx.createLinearGradient(0, y, 0, y + ph);
      stoneGrad.addColorStop(0, PALETTE.creamLight);
      stoneGrad.addColorStop(0.28, PALETTE.stoneLight);
      stoneGrad.addColorStop(1, PALETTE.stoneDark);
      ctx.fillStyle = stoneGrad;
      ctx.fill();

      if (plat.type === "dais") {
        // Decorative terracotta & gold trim on the central altar platform
        ctx.fillStyle = PALETTE.terracotta;
        ctx.fillRect(x + 8, y + ph * 0.45, pw - 16, ph * 0.26);
        ctx.fillStyle = PALETTE.gold;
        ctx.fillRect(x + 4, y + 2, pw - 8, 3);
      }

      ctx.strokeStyle = PALETTE.stoneDeep;
      ctx.lineWidth = 2;
      roundRectPath(ctx, x, y, pw, ph, 4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawPlatforms(ctx, w, h) {
    PLATFORMS.forEach((plat) => drawPlatform(ctx, plat, w, h));
  }

  // Subtle ambient dust motes floating in the oculus light
  function drawDustMotes(ctx, w, h, time) {
    ctx.save();
    dustMotes.forEach((m) => {
      const yNorm = ((m.y - time * m.speed) % 0.82 + 0.82) % 0.82 + 0.06;
      const xNorm = m.x + Math.sin(time * 0.55 + m.drift) * 0.012;
      ctx.beginPath();
      ctx.arc(xNorm * w, yNorm * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 244, 204, ${m.alpha})`;
      ctx.fill();
    });
    ctx.restore();
  }

  const LEVEL_PLATFORMS = {
    level1: PLATFORMS,
    // Level 2: Two distinct platform lanes (lower floor lane + upper gallery lane)
    level2: [
      // Main stone floor
      { x: 0.0, y: 0.90, w: 1.0, h: 0.10, type: "floor" },
      // Lower stepping stones
      { x: 0.04, y: 0.74, w: 0.16, h: 0.036, type: "stone" },
      { x: 0.80, y: 0.74, w: 0.16, h: 0.036, type: "stone" },
      // Mid connector platforms linking lower and upper lanes
      { x: 0.21, y: 0.62, w: 0.15, h: 0.03, type: "wood" },
      { x: 0.64, y: 0.62, w: 0.15, h: 0.03, type: "wood" },
      { x: 0.41, y: 0.66, w: 0.18, h: 0.036, type: "dais" },
      // Upper gallery lane
      { x: 0.12, y: 0.44, w: 0.18, h: 0.028, type: "wood" },
      { x: 0.39, y: 0.42, w: 0.22, h: 0.032, type: "stone" },
      { x: 0.70, y: 0.44, w: 0.18, h: 0.028, type: "wood" },
    ],
  };

  function getLevelPlatforms(levelKey) {
    return LEVEL_PLATFORMS[levelKey] || LEVEL_PLATFORMS.level1;
  }

  // Offscreen cache for static Renaissance dome architecture (rebuilt only on resize or level change)
  let bgCacheCanvas = null;
  let bgCacheKey = "";

  function ensureStaticCache(w, h, levelKey) {
    const key = `${Math.round(w)}x${Math.round(h)}:${levelKey || "level1"}`;
    if (bgCacheCanvas && bgCacheKey === key) {
      return bgCacheCanvas;
    }

    if (typeof document === "undefined" || !document.createElement) {
      return null;
    }

    const off = document.createElement("canvas");
    off.width = Math.max(1, Math.round(w));
    off.height = Math.max(1, Math.round(h));
    const octx = off.getContext("2d");
    if (!octx) return null;

    const isLevel2 = levelKey === "level2";
    drawDomeBackground(octx, w, h, 0);

    if (isLevel2) {
      octx.save();
      octx.fillStyle = "rgba(42, 62, 92, 0.22)";
      octx.fillRect(0, 0, w, h);
      octx.restore();
    }

    drawPlasterWalls(octx, w, h);
    drawMosaicDecorations(octx, w, h);
    drawArchitecture(octx, w, h);
    getLevelPlatforms(levelKey).forEach((plat) => drawPlatform(octx, plat, w, h));

    bgCacheCanvas = off;
    bgCacheKey = key;
    return off;
  }

  function renderEnvironment(ctx, w, h, time, levelKey) {
    const cached = ensureStaticCache(w, h, levelKey);
    if (cached) {
      ctx.drawImage(cached, 0, 0, w, h);
    } else {
      const isLevel2 = levelKey === "level2";
      drawDomeBackground(ctx, w, h, time);
      if (isLevel2) {
        ctx.save();
        ctx.fillStyle = "rgba(42, 62, 92, 0.22)";
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      drawPlasterWalls(ctx, w, h);
      drawMosaicDecorations(ctx, w, h);
      drawArchitecture(ctx, w, h);
      getLevelPlatforms(levelKey).forEach((plat) => drawPlatform(ctx, plat, w, h));
    }

    // Gentle animated dust motes & subtle oculus shimmer on top of cached architecture
    drawDustMotes(ctx, w, h, time);
  }

  global.FrescoEnvironment = {
    PALETTE,
    PLATFORMS,
    LEVEL_PLATFORMS,
    getLevelPlatforms,
    render: renderEnvironment,
  };
})(window);
