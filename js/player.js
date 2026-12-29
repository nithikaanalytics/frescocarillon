(function (global) {
  "use strict";

  const PALETTE = {
    cloak: "#b65a3f",
    cloakDark: "#823826",
    gold: "#d4a24a",
    goldLight: "#f5dc93",
    tunic: "#f3e5cb",
    tunicShadow: "#d9c3a0",
    leather: "#5a3820",
    leatherLight: "#7c5030",
    skin: "#eec8a4",
    skinShadow: "#cfa078",
    hair: "#3c2618",
    boot: "#3e2717",
    eye: "#2a1b12",
  };

  function createPlayer(initialWidth, initialHeight) {
    const startW = initialWidth || 1280;
    const startH = initialHeight || 720;
    const scale = Math.max(0.75, Math.min(1.25, startH / 720));

    return {
      // Logical pixel coordinates (bottom-center of feet is x + w/2, y + h)
      x: startW * 0.5 - (30 * scale) / 2,
      y: startH * 0.90 - 54 * scale,
      w: 30 * scale,
      h: 54 * scale,
      vx: 0,
      vy: 0,
      facing: 1, // 1 = right, -1 = left
      onGround: true,
      state: "idle", // "idle" | "walk" | "jump" | "fall" | "strike"
      animTime: 0,
      strikeTimer: 0,
      strikeDuration: 0.32,
      // Tuning constants (scaled dynamically on resize)
      moveSpeed: 290 * scale,
      jumpSpeed: 590 * scale,
      gravity: 1450 * scale,
    };
  }

  function createInput() {
    const keys = new Set();
    let jumpQueued = false;
    let strikeQueued = false;

    function onKeyDown(e) {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) {
        e.preventDefault();
      }
      if (!keys.has(e.code)) {
        if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
          jumpQueued = true;
        }
        if (e.code === "KeyE" || e.code === "KeyF" || e.code === "KeyJ") {
          strikeQueued = true;
        }
      }
      keys.add(e.code);
    }

    function onKeyUp(e) {
      keys.delete(e.code);
    }

    function onBlur() {
      keys.clear();
    }

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);

    return {
      getMoveDir() {
        const left = keys.has("ArrowLeft") || keys.has("KeyA") ? 1 : 0;
        const right = keys.has("ArrowRight") || keys.has("KeyD") ? 1 : 0;
        return right - left;
      },
      consumeJump() {
        const q = jumpQueued;
        jumpQueued = false;
        return q;
      },
      consumeStrike() {
        const q = strikeQueued;
        strikeQueued = false;
        return q;
      },
      destroy() {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
      },
    };
  }

  function resizePlayer(player, oldW, oldH, newW, newH) {
    if (oldW <= 0 || oldH <= 0) return;

    const footNormX = (player.x + player.w / 2) / oldW;
    const footNormY = (player.y + player.h) / oldH;
    const scale = Math.max(0.75, Math.min(1.25, newH / 720));

    player.w = 30 * scale;
    player.h = 54 * scale;
    player.moveSpeed = 290 * scale;
    player.jumpSpeed = 590 * scale;
    player.gravity = 1450 * scale;

    player.x = footNormX * newW - player.w / 2;
    player.y = footNormY * newH - player.h;

    clampToBounds(player, newW, newH);
  }

  function clampToBounds(player, width, height) {
    if (player.x < 0) {
      player.x = 0;
      player.vx = 0;
    } else if (player.x + player.w > width) {
      player.x = width - player.w;
      player.vx = 0;
    }

    if (player.y < 0) {
      player.y = 0;
      if (player.vy < 0) player.vy = 0;
    } else if (player.y + player.h > height) {
      player.y = height - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  }

  function updatePlayer(player, input, dt, width, height, platforms) {
    player.animTime += dt;

    // Horizontal input
    const moveDir = input.getMoveDir();
    if (player.strikeTimer > 0) {
      player.strikeTimer = Math.max(0, player.strikeTimer - dt);
      // Allow gentle momentum slow-down during strike
      player.vx = moveDir * player.moveSpeed * 0.35;
    } else {
      player.vx = moveDir * player.moveSpeed;
    }

    if (moveDir !== 0 && player.strikeTimer <= 0) {
      player.facing = moveDir;
    }

    // Strike placeholder trigger
    if (input.consumeStrike() && player.strikeTimer <= 0) {
      player.strikeTimer = player.strikeDuration;
      player.animTime = 0;
    }

    // Jump trigger
    if (input.consumeJump() && player.onGround) {
      player.vy = -player.jumpSpeed;
      player.onGround = false;
    }

    // Apply gravity
    const prevBottom = player.y + player.h;
    player.vy += player.gravity * dt;

    // Integrate position
    player.x += player.vx * dt;
    player.y += player.vy * dt;

    // Ground & platform detection (landing on top surface while descending)
    player.onGround = false;
    const platList = Array.isArray(platforms) ? platforms : [];
    const footLeft = player.x + player.w * 0.18;
    const footRight = player.x + player.w * 0.82;
    const newBottom = player.y + player.h;

    if (player.vy >= 0) {
      for (let i = 0; i < platList.length; i++) {
        const p = platList[i];
        const px = p.x * width;
        const py = p.y * height;
        const pw = p.w * width;

        const horizontallyOver = footRight > px && footLeft < px + pw;
        const crossedTop = prevBottom <= py + 6 && newBottom >= py;

        if (horizontallyOver && crossedTop) {
          player.y = py - player.h;
          player.vy = 0;
          player.onGround = true;
          break;
        }
      }
    }

    // Keep player inside visible game area
    clampToBounds(player, width, height);

    // Update animation state
    if (player.strikeTimer > 0) {
      player.state = "strike";
    } else if (!player.onGround) {
      player.state = player.vy < 0 ? "jump" : "fall";
    } else if (Math.abs(player.vx) > 5) {
      player.state = "walk";
    } else {
      player.state = "idle";
    }
  }

  // --- Reusable Character Drawing Helpers ---

  function drawShadow(ctx, w, h, onGround) {
    ctx.save();
    ctx.fillStyle = onGround ? "rgba(38, 25, 16, 0.34)" : "rgba(38, 25, 16, 0.12)";
    ctx.beginPath();
    ctx.ellipse(0, h * 0.5, w * (onGround ? 0.58 : 0.38), Math.max(3, h * 0.065), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLegs(ctx, w, h, state, t) {
    let leftSwing = 0;
    let rightSwing = 0;

    if (state === "walk") {
      leftSwing = Math.sin(t * 12) * 0.48;
      rightSwing = -leftSwing;
    } else if (state === "jump") {
      leftSwing = -0.35;
      rightSwing = 0.25;
    } else if (state === "fall") {
      leftSwing = 0.28;
      rightSwing = -0.22;
    }

    const hipY = h * 0.12;
    const legH = h * 0.38;
    const legW = w * 0.26;

    [
      { x: -w * 0.14, angle: leftSwing, color: PALETTE.leather },
      { x: w * 0.14, angle: rightSwing, color: PALETTE.leatherLight },
    ].forEach((leg) => {
      ctx.save();
      ctx.translate(leg.x, hipY);
      ctx.rotate(leg.angle);
      ctx.fillStyle = leg.color;
      ctx.fillRect(-legW / 2, 0, legW, legH * 0.72);
      // Boot
      ctx.fillStyle = PALETTE.boot;
      ctx.beginPath();
      ctx.roundRect(-legW * 0.55, legH * 0.68, legW * 1.35, legH * 0.32, 3);
      ctx.fill();
      ctx.restore();
    });
  }

  function drawCloak(ctx, w, h, state, t) {
    const sway =
      state === "walk"
        ? Math.sin(t * 12) * 4 + 5
        : state === "fall"
        ? -6
        : state === "jump"
        ? 8
        : Math.sin(t * 2.2) * 1.8;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-w * 0.24, -h * 0.18);
    ctx.quadraticCurveTo(-w * 0.62 - sway, h * 0.08, -w * 0.48 - sway, h * 0.30);
    ctx.lineTo(w * 0.06, h * 0.24);
    ctx.lineTo(w * 0.18, -h * 0.14);
    ctx.closePath();
    ctx.fillStyle = PALETTE.cloakDark;
    ctx.fill();

    // Gold trim along lower hem
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-w * 0.48 - sway, h * 0.30);
    ctx.lineTo(w * 0.06, h * 0.24);
    ctx.stroke();
    ctx.restore();
  }

  function drawTorso(ctx, w, h, bob) {
    ctx.save();
    ctx.translate(0, bob);

    // Cream linen tunic
    ctx.fillStyle = PALETTE.tunic;
    ctx.beginPath();
    ctx.roundRect(-w * 0.36, -h * 0.18, w * 0.72, h * 0.38, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.tunicShadow;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Terracotta shoulder mantle
    ctx.fillStyle = PALETTE.cloak;
    ctx.beginPath();
    ctx.moveTo(-w * 0.40, -h * 0.18);
    ctx.quadraticCurveTo(0, -h * 0.22, w * 0.40, -h * 0.18);
    ctx.lineTo(w * 0.34, -h * 0.02);
    ctx.quadraticCurveTo(0, h * 0.04, -w * 0.34, -h * 0.02);
    ctx.closePath();
    ctx.fill();

    // Gold brooch clasp
    ctx.fillStyle = PALETTE.goldLight;
    ctx.beginPath();
    ctx.arc(w * 0.12, -h * 0.10, Math.max(2.5, w * 0.09), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Leather belt
    ctx.fillStyle = PALETTE.leather;
    ctx.fillRect(-w * 0.37, h * 0.08, w * 0.74, h * 0.075);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(w * 0.02, h * 0.075, w * 0.14, h * 0.085);

    ctx.restore();
  }

  function drawHead(ctx, w, h, bob) {
    ctx.save();
    ctx.translate(0, bob - h * 0.33);

    const headR = w * 0.34;
    // Skin face
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(0, 0, headR, 0, Math.PI * 2);
    ctx.fill();

    // Hair / Renaissance cap
    ctx.fillStyle = PALETTE.hair;
    ctx.beginPath();
    ctx.arc(-headR * 0.12, -headR * 0.1, headR * 0.96, Math.PI * 0.85, Math.PI * 2.02);
    ctx.closePath();
    ctx.fill();

    // Terracotta artisan beret / cap
    ctx.fillStyle = PALETTE.cloak;
    ctx.beginPath();
    ctx.ellipse(-headR * 0.08, -headR * 0.56, headR * 1.15, headR * 0.45, -0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Expressive eye facing right (mirrored automatically by facing scale)
    ctx.fillStyle = PALETTE.eye;
    ctx.beginPath();
    ctx.ellipse(headR * 0.38, headR * 0.04, headR * 0.13, headR * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8ea";
    ctx.beginPath();
    ctx.arc(headR * 0.41, -headR * 0.02, headR * 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawMalletArm(ctx, w, h, state, t, strikeProgress, bob) {
    let angle = 0.25;
    if (state === "walk") {
      angle = -Math.sin(t * 12) * 0.38 + 0.15;
    } else if (state === "jump") {
      angle = -0.9;
    } else if (state === "fall") {
      angle = -0.5;
    } else if (state === "strike") {
      // Wind up quickly, swing down through arc
      if (strikeProgress < 0.35) {
        angle = -1.7 + (strikeProgress / 0.35) * -0.3;
      } else {
        const swing = (strikeProgress - 0.35) / 0.65;
        angle = -2.0 + Math.sin(swing * Math.PI * 0.72) * 2.55;
      }
    }

    ctx.save();
    ctx.translate(w * 0.08, bob - h * 0.10);
    ctx.rotate(angle);

    // Sleeve & hand
    ctx.fillStyle = PALETTE.tunic;
    ctx.beginPath();
    ctx.roundRect(-w * 0.10, -h * 0.02, w * 0.20, h * 0.26, 4);
    ctx.fill();
    ctx.fillStyle = PALETTE.skin;
    ctx.beginPath();
    ctx.arc(0, h * 0.24, w * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Small brass bell-striking mallet (placeholder prop)
    ctx.fillStyle = PALETTE.leather;
    ctx.fillRect(w * 0.02, h * 0.20, w * 0.56, Math.max(3, h * 0.055));
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.roundRect(w * 0.48, h * 0.13, w * 0.24, h * 0.20, 3);
    ctx.fill();
    ctx.strokeStyle = PALETTE.goldLight;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Subtle golden arc flash during active strike swing
    if (state === "strike" && strikeProgress >= 0.3 && strikeProgress <= 0.85) {
      const alpha = (1 - (strikeProgress - 0.3) / 0.55) * 0.65;
      ctx.strokeStyle = `rgba(245, 220, 147, ${alpha})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, h * 0.22, w * 0.85, -0.5, 0.9);
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderPlayer(ctx, player) {
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;
    const bob =
      player.state === "idle"
        ? Math.sin(player.animTime * 3.0) * 1.8
        : player.state === "walk"
        ? Math.abs(Math.sin(player.animTime * 12)) * -3.5
        : 0;
    const strikeProgress =
      player.state === "strike" ? 1 - player.strikeTimer / player.strikeDuration : 0;

    ctx.save();
    ctx.translate(cx, cy);

    drawShadow(ctx, player.w, player.h, player.onGround);

    // Mirror horizontally based on facing direction
    ctx.scale(player.facing, 1);

    drawCloak(ctx, player.w, player.h, player.state, player.animTime);
    drawLegs(ctx, player.w, player.h, player.state, player.animTime);
    drawTorso(ctx, player.w, player.h, bob);
    drawHead(ctx, player.w, player.h, bob);
    drawMalletArm(ctx, player.w, player.h, player.state, player.animTime, strikeProgress, bob);

    ctx.restore();
  }

  global.FrescoPlayer = {
    create: createPlayer,
    createInput,
    resize: resizePlayer,
    update: updatePlayer,
    render: renderPlayer,
  };
})(window);
