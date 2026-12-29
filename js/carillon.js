(function (global) {
  "use strict";

  const DEFAULT_INTERACT_RANGE = 88;
  const ACTIVATION_DURATION = 0.65;

  function createBell(config) {
    return {
      id: config.id,
      note: config.note,
      frequency: config.frequency || 261.63,
      x: config.x,
      y: config.y,
      w: config.w,
      h: config.h,
      pattern: config.pattern || "diamond",
      colors: Object.assign(
        { primary: "#e9d5b4", accent: "#b65a3f", trim: "#d4a24a" },
        config.colors
      ),
      active: config.active !== false,
      state: config.active === false ? "inactive" : "normal", // "normal" | "highlighted" | "activated" | "inactive"
      activationTimer: 0,
      swingPhase: 0,
      swingAmp: 0,
    };
  }

  function createLevelBells(levelKey) {
    const configs = global.FrescoBellConfig
      ? global.FrescoBellConfig.getLevelConfig(levelKey)
      : [];
    return configs.map(createBell);
  }

  function getBellRect(bell, width, height) {
    return {
      x: bell.x * width,
      y: bell.y * height,
      w: bell.w * width,
      h: bell.h * height,
    };
  }

  function distanceToPlayer(bell, player, width, height) {
    const rect = getBellRect(bell, width, height);
    const bcx = rect.x + rect.w / 2;
    const bcy = rect.y + rect.h / 2;
    const pcx = player.x + player.w / 2;
    const pcy = player.y + player.h / 2;
    return Math.hypot(bcx - pcx, bcy - pcy);
  }

  function setActive(bell, isActive) {
    bell.active = Boolean(isActive);
    if (!bell.active) {
      bell.state = "inactive";
      bell.activationTimer = 0;
      bell.swingAmp = 0;
    } else if (bell.state === "inactive") {
      bell.state = "normal";
    }
  }

  function update(bells, player, dt, width, height, interactRange) {
    if (!Array.isArray(bells)) return;
    const range = typeof interactRange === "number" ? interactRange : DEFAULT_INTERACT_RANGE;

    for (let i = 0; i < bells.length; i++) {
      const bell = bells[i];

      if (!bell.active) {
        bell.state = "inactive";
        bell.activationTimer = 0;
        bell.swingAmp = 0;
        continue;
      }

      if (bell.activationTimer > 0) {
        bell.activationTimer = Math.max(0, bell.activationTimer - dt);
        if (bell.activationTimer > 0) {
          bell.swingPhase += dt * 16;
          bell.swingAmp = Math.max(0, bell.activationTimer / ACTIVATION_DURATION) * 0.24;
          bell.state = "activated";
          continue;
        }
      }

      bell.swingAmp = 0;
      if (player) {
        const dist = distanceToPlayer(bell, player, width, height);
        bell.state = dist <= range ? "highlighted" : "normal";
      } else {
        bell.state = "normal";
      }
    }
  }

  function interact(bells, player, pointerPos, width, height, interactRange) {
    if (!Array.isArray(bells) || !player) return null;
    const range = typeof interactRange === "number" ? interactRange : DEFAULT_INTERACT_RANGE;

    let target = null;
    let bestDist = Infinity;

    for (let i = 0; i < bells.length; i++) {
      const bell = bells[i];
      if (!bell.active) continue;

      const distToPlayer = distanceToPlayer(bell, player, width, height);
      if (distToPlayer > range) continue;

      if (pointerPos) {
        const rect = getBellRect(bell, width, height);
        const insideClick =
          pointerPos.x >= rect.x - 10 &&
          pointerPos.x <= rect.x + rect.w + 10 &&
          pointerPos.y >= rect.y - 10 &&
          pointerPos.y <= rect.y + rect.h + 10;
        if (insideClick) {
          target = bell;
          break;
        }
      }

      if (distToPlayer < bestDist) {
        bestDist = distToPlayer;
        target = bell;
      }
    }

    if (!target) return null;

    target.activationTimer = ACTIVATION_DURATION;
    target.swingPhase = 0;
    target.swingAmp = 0.24;
    target.state = "activated";
    return target;
  }

  // --- Decorative Plaster-Mosaic Bell Rendering ---

  function drawMosaicPattern(ctx, bell, w, h) {
    ctx.save();
    ctx.fillStyle = bell.colors.accent;
    ctx.strokeStyle = bell.colors.trim;
    ctx.lineWidth = 1.4;

    if (bell.pattern === "diamond") {
      ctx.beginPath();
      ctx.moveTo(0, h * 0.24);
      ctx.lineTo(w * 0.2, h * 0.48);
      ctx.lineTo(0, h * 0.72);
      ctx.lineTo(-w * 0.2, h * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (bell.pattern === "chevron") {
      for (let row = 0; row < 2; row++) {
        const ry = h * (0.36 + row * 0.22);
        ctx.beginPath();
        ctx.moveTo(-w * 0.26, ry);
        ctx.lineTo(0, ry - h * 0.1);
        ctx.lineTo(w * 0.26, ry);
        ctx.stroke();
      }
    } else if (bell.pattern === "rosette") {
      ctx.beginPath();
      ctx.arc(0, h * 0.48, Math.min(w, h) * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = bell.colors.trim;
      ctx.beginPath();
      ctx.arc(0, h * 0.48, Math.min(w, h) * 0.07, 0, Math.PI * 2);
      ctx.fill();
    } else if (bell.pattern === "wave") {
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, h * 0.48);
      ctx.quadraticCurveTo(-w * 0.15, h * 0.32, 0, h * 0.48);
      ctx.quadraticCurveTo(w * 0.15, h * 0.64, w * 0.3, h * 0.48);
      ctx.lineWidth = 2.4;
      ctx.stroke();
    } else if (bell.pattern === "star") {
      const cx = 0;
      const cy = h * 0.48;
      const rOuter = Math.min(w, h) * 0.2;
      const rInner = rOuter * 0.45;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? rOuter : rInner;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawBell(ctx, bell, width, height, time) {
    const rect = getBellRect(bell, width, height);
    const pivotX = rect.x + rect.w / 2;
    const pivotY = rect.y;
    const w = rect.w;
    const h = rect.h;
    const swingAngle = Math.sin(bell.swingPhase) * bell.swingAmp;

    ctx.save();

    // Hanging support chain up into the dome/arch
    ctx.strokeStyle = bell.state === "inactive" ? "rgba(90, 78, 66, 0.45)" : "#5c4a38";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pivotX, Math.max(0, pivotY - h * 0.9));
    ctx.lineTo(pivotX, pivotY);
    ctx.stroke();

    // State glow / sound ripple behind the bell
    if (bell.state === "highlighted") {
      const pulse = 0.8 + Math.sin(time * 5) * 0.2;
      ctx.fillStyle = `rgba(245, 220, 147, ${0.24 * pulse})`;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY + h * 0.5, Math.max(w, h) * 0.72, 0, Math.PI * 2);
      ctx.fill();
    } else if (bell.state === "activated") {
      const progress = 1 - bell.activationTimer / ACTIVATION_DURATION;
      const ringR = Math.max(w, h) * (0.55 + progress * 0.75);
      const ringAlpha = Math.max(0, (1 - progress) * 0.75);
      ctx.strokeStyle = `rgba(245, 220, 147, ${ringAlpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pivotX, pivotY + h * 0.5, ringR, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.translate(pivotX, pivotY);
    ctx.rotate(swingAngle);

    if (bell.state === "inactive") {
      ctx.globalAlpha = 0.48;
    }

    // Ornate crown loop
    ctx.strokeStyle = bell.colors.trim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, w * 0.14, Math.PI, 0, false);
    ctx.stroke();

    // Bell body silhouette
    ctx.beginPath();
    ctx.moveTo(-w * 0.26, h * 0.12);
    ctx.quadraticCurveTo(-w * 0.34, h * 0.55, -w * 0.5, h * 0.86);
    ctx.lineTo(w * 0.5, h * 0.86);
    ctx.quadraticCurveTo(w * 0.34, h * 0.55, w * 0.26, h * 0.12);
    ctx.closePath();

    ctx.fillStyle = bell.colors.primary;
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = bell.state === "highlighted" || bell.state === "activated"
      ? "#fff3c4"
      : bell.colors.trim;
    ctx.stroke();

    // Rim band
    ctx.fillStyle = bell.colors.trim;
    ctx.fillRect(-w * 0.5, h * 0.76, w, h * 0.12);

    // Unique plaster-mosaic artwork
    drawMosaicPattern(ctx, bell, w, h);

    // Clapper
    ctx.fillStyle = "#463b2f";
    ctx.beginPath();
    ctx.arc(0, h * 0.93, Math.max(3, w * 0.11), 0, Math.PI * 2);
    ctx.fill();

    // Small note badge on crown
    ctx.fillStyle = "#3a2618";
    ctx.font = `700 ${Math.max(9, Math.round(w * 0.22))}px Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bell.note, 0, h * 0.22);

    ctx.restore();

    // Interaction indicator when player is in range
    if (bell.state === "highlighted") {
      const bob = Math.sin(time * 6) * 3;
      const iy = pivotY - 18 + bob;
      ctx.save();
      ctx.fillStyle = "rgba(38, 25, 16, 0.82)";
      ctx.fillRect(pivotX - 28, iy - 11, 56, 20);
      ctx.strokeStyle = "#f5dc93";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(pivotX - 28, iy - 11, 56, 20);
      ctx.fillStyle = "#f6ebd5";
      ctx.font = "600 10px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("E / Click", pivotX, iy - 1);
      ctx.restore();
    }
  }

  function render(ctx, bells, width, height, time) {
    if (!Array.isArray(bells)) return;
    for (let i = 0; i < bells.length; i++) {
      drawBell(ctx, bells[i], width, height, time);
    }
  }

  global.FrescoCarillon = {
    DEFAULT_INTERACT_RANGE,
    createBell,
    createLevelBells,
    getBellRect,
    distanceToPlayer,
    setActive,
    update,
    interact,
    render,
  };
})(window);
