(function (global) {
  "use strict";

  const LEVEL_GATES = {
    level1: [
      {
        id: "l1-gate-1",
        name: "Sunlit Gate",
        chordId: "l1-triad",
        x: 0.68,
        y: 0.72,
        w: 0.032,
        h: 0.18,
      },
      {
        id: "l1-gate-2",
        name: "Arch Gate",
        chordId: "l1-arch",
        x: 0.288,
        y: 0.72,
        w: 0.032,
        h: 0.18,
      },
    ],
    level2: [
      {
        id: "l2-gate-1",
        name: "Dome Gate",
        chordId: "l2-dome",
        x: 0.66,
        y: 0.72,
        w: 0.032,
        h: 0.18,
      },
      {
        id: "l2-gate-2",
        name: "Crown Gate",
        chordId: "l2-crown",
        x: 0.308,
        y: 0.72,
        w: 0.032,
        h: 0.18,
      },
    ],
  };

  const OPEN_SPEED = 1.6; // full open in ~0.62s
  const FLASH_DURATION = 1.1;

  function createGate(config) {
    return {
      id: config.id,
      name: config.name || config.id,
      chordId: config.chordId,
      x: config.x,
      y: config.y,
      w: config.w,
      h: config.h,
      locked: true,
      openProgress: 0, // 0 = closed, 1 = fully open
      flashTimer: 0,
    };
  }

  function createLevelGates(levelKey) {
    const configs = LEVEL_GATES[levelKey] || LEVEL_GATES.level1;
    return configs.map(createGate);
  }

  function unlockGate(gate) {
    if (!gate || !gate.locked) return false;
    gate.locked = false;
    gate.flashTimer = FLASH_DURATION;
    return true;
  }

  function lockGate(gate) {
    if (!gate || gate.locked) return false;
    gate.locked = true;
    return true;
  }

  function unlockByChordId(gates, chordId) {
    if (!Array.isArray(gates) || !chordId) return [];
    const unlocked = [];
    for (let i = 0; i < gates.length; i++) {
      if (gates[i].chordId === chordId && unlockGate(gates[i])) {
        unlocked.push(gates[i]);
      }
    }
    return unlocked;
  }

  function getSolidStructures(gates) {
    if (!Array.isArray(gates)) return [];
    const solids = [];
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      // Prevent passage while locked or still mostly closed
      if (g.locked || g.openProgress < 0.75) {
        solids.push({
          x: g.x,
          y: g.y,
          w: g.w,
          h: g.h,
          type: "gate",
          id: g.id,
        });
      }
    }
    return solids;
  }

  function update(gates, dt) {
    if (!Array.isArray(gates)) return;
    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      const target = g.locked ? 0 : 1;
      if (g.openProgress < target) {
        g.openProgress = Math.min(target, g.openProgress + OPEN_SPEED * dt);
      } else if (g.openProgress > target) {
        g.openProgress = Math.max(target, g.openProgress - OPEN_SPEED * dt);
      }

      if (g.flashTimer > 0) {
        g.flashTimer = Math.max(0, g.flashTimer - dt);
      }
    }
  }

  function render(ctx, gates, width, height, time) {
    if (!Array.isArray(gates)) return;

    for (let i = 0; i < gates.length; i++) {
      const g = gates[i];
      const x = g.x * width;
      const y = g.y * height;
      const w = g.w * width;
      const h = g.h * height;

      ctx.save();

      // Ornate stone frame pillars
      ctx.fillStyle = "#6e5f4d";
      ctx.fillRect(x - 6, y - 10, 6, h + 10);
      ctx.fillRect(x + w, y - 10, 6, h + 10);
      ctx.fillStyle = "#d4a24a";
      ctx.fillRect(x - 8, y - 14, w + 16, 8);

      // Unlocking golden flash aura
      if (g.flashTimer > 0) {
        const a = (g.flashTimer / FLASH_DURATION) * 0.55;
        ctx.fillStyle = `rgba(245, 220, 147, ${a})`;
        ctx.fillRect(x - 16, y - 18, w + 32, h + 22);
      }

      // Sliding acoustic gate bars (retract upward when opening)
      const closedH = h * (1 - g.openProgress);
      if (closedH > 2) {
        ctx.fillStyle = g.locked ? "#3b2c22" : "#5a4632";
        const barCount = 3;
        const barW = Math.max(3, w * 0.16);
        for (let b = 0; b < barCount; b++) {
          const bx = x + (b + 0.5) * (w / barCount) - barW / 2;
          ctx.fillRect(bx, y, barW, closedH);
        }

        // Crossbar
        if (closedH > h * 0.25) {
          ctx.fillStyle = "#b88435";
          ctx.fillRect(x, y + closedH * 0.55, w, 5);
        }

        // Decorative glowing lock medallion seal when locked
        if (g.locked) {
          const pulse = 0.8 + Math.sin(time * 3.5 + i) * 0.2;
          const cx = x + w / 2;
          const cy = y + closedH * 0.45;
          ctx.fillStyle = `rgba(182, 90, 63, ${0.85 * pulse})`;
          ctx.beginPath();
          ctx.arc(cx, cy, Math.max(8, w * 0.34), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#f5dc93";
          ctx.lineWidth = 2;
          ctx.stroke();

          // Small musical note glyph inside lock seal
          ctx.fillStyle = "#fff3d1";
          ctx.font = "700 12px Georgia, serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("♪", cx, cy + 1);
        }
      } else {
        // Unlocked subtle gold archway glow
        ctx.fillStyle = "rgba(245, 220, 147, 0.12)";
        ctx.fillRect(x, y, w, h);
      }

      ctx.restore();
    }
  }

  global.FrescoGates = {
    LEVEL_GATES,
    createGate,
    createLevelGates,
    unlockGate,
    lockGate,
    unlockByChordId,
    getSolidStructures,
    update,
    render,
  };
})(window);
