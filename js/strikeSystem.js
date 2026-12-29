(function (global) {
  "use strict";

  const DEFAULT_COOLDOWN = 0.28; // seconds
  const EFFECT_DURATION = 0.55;
  const MAX_HISTORY = 32;

  function createStrikeSystem(options) {
    const opts = options || {};
    const cooldownDuration =
      typeof opts.cooldown === "number" ? opts.cooldown : DEFAULT_COOLDOWN;

    return {
      cooldownDuration,
      cooldownTimer: 0,
      locked: false,
      lastStrike: null,
      history: [],
      effects: [],
      listeners: [],
    };
  }

  function onStrike(system, callback) {
    if (typeof callback === "function") {
      system.listeners.push(callback);
    }
  }

  function spawnImpactEffect(system, x, y, note, color) {
    const particles = [];
    const count = 10;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 2) * 0.15;
      const speed = 55 + (i % 3) * 32;
      particles.push({
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 20,
        r: 2.2 + (i % 3) * 0.9,
      });
    }

    system.effects.push({
      x,
      y,
      note,
      color: color || "#f5dc93",
      age: 0,
      duration: EFFECT_DURATION,
      particles,
    });
  }

  function tryStrike(system, bells, player, pointerPos, width, height, interactRange) {
    if (!system || !global.FrescoCarillon || !player) return null;

    // Prevent overlapping or rapid simultaneous strikes
    if (system.locked || system.cooldownTimer > 0) {
      return null;
    }

    system.locked = true;
    try {
      const hitBell = global.FrescoCarillon.interact(
        bells,
        player,
        pointerPos,
        width,
        height,
        interactRange
      );

      if (!hitBell) {
        return null;
      }

      system.cooldownTimer = system.cooldownDuration;

      const strikeEvent = {
        bellId: hitBell.id,
        note: hitBell.note,
        frequency: hitBell.frequency,
        timestamp: Date.now(),
      };

      system.lastStrike = strikeEvent;
      system.history.push(strikeEvent);
      if (system.history.length > MAX_HISTORY) {
        system.history.shift();
      }

      const rect = global.FrescoCarillon.getBellRect(hitBell, width, height);
      spawnImpactEffect(
        system,
        rect.x + rect.w / 2,
        rect.y + rect.h * 0.52,
        hitBell.note,
        hitBell.colors ? hitBell.colors.trim : "#f5dc93"
      );

      // Notify future chord puzzle / audio listeners
      for (let i = 0; i < system.listeners.length; i++) {
        system.listeners[i](strikeEvent, hitBell);
      }

      return strikeEvent;
    } finally {
      system.locked = false;
    }
  }

  function update(system, dt) {
    if (!system) return;

    if (system.cooldownTimer > 0) {
      system.cooldownTimer = Math.max(0, system.cooldownTimer - dt);
    }

    for (let i = system.effects.length - 1; i >= 0; i--) {
      const fx = system.effects[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        system.effects.splice(i, 1);
      }
    }
  }

  function render(ctx, system) {
    if (!system || system.effects.length === 0) return;

    ctx.save();
    for (let i = 0; i < system.effects.length; i++) {
      const fx = system.effects[i];
      const t = Math.min(1, fx.age / fx.duration);
      const alpha = 1 - t;

      // Expanding double golden impact ring
      ctx.strokeStyle = `rgba(245, 220, 147, ${alpha * 0.9})`;
      ctx.lineWidth = Math.max(1, 3.5 * alpha);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, 12 + t * 56, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = `rgba(216, 125, 92, ${alpha * 0.55})`;
      ctx.lineWidth = Math.max(1, 2.0 * alpha);
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, 6 + t * 36, 0, Math.PI * 2);
      ctx.stroke();

      // Mosaic tessera spark burst particles
      for (let p = 0; p < fx.particles.length; p++) {
        const pt = fx.particles[p];
        const px = fx.x + pt.vx * fx.age;
        const py = fx.y + pt.vy * fx.age + 45 * fx.age * fx.age;
        const sz = pt.r * (0.45 + 0.7 * alpha);

        ctx.fillStyle = p % 3 === 0
          ? `rgba(216, 125, 92, ${alpha})`
          : `rgba(255, 240, 185, ${alpha})`;

        if (p % 2 === 0) {
          // Diamond mosaic shard
          ctx.beginPath();
          ctx.moveTo(px, py - sz);
          ctx.lineTo(px + sz, py);
          ctx.lineTo(px, py + sz);
          ctx.lineTo(px - sz, py);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(px, py, sz, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Floating musical note feedback
      ctx.fillStyle = `rgba(255, 245, 210, ${alpha})`;
      ctx.font = "700 16px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`♪ ${fx.note}`, fx.x, fx.y - 26 - t * 34);
    }
    ctx.restore();
  }

  function clearHistory(system) {
    if (!system) return;
    system.history.length = 0;
    system.lastStrike = null;
  }

  global.FrescoStrike = {
    DEFAULT_COOLDOWN,
    create: createStrikeSystem,
    onStrike,
    tryStrike,
    update,
    render,
    clearHistory,
  };
})(window);
