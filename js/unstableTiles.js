(function (global) {
  "use strict";

  const COLLAPSE_DURATION = 2.0; // exact 2 seconds elapsed time

  const LEVEL_UNSTABLE_TILES = {
    level1: [
      { id: "l1-tile-1", x: 0.36, y: 0.90, w: 0.08, h: 0.045 },
      { id: "l1-tile-2", x: 0.56, y: 0.90, w: 0.08, h: 0.045 },
    ],
    level2: [
      { id: "l2-tile-1", x: 0.32, y: 0.90, w: 0.09, h: 0.045 },
      { id: "l2-tile-2", x: 0.46, y: 0.90, w: 0.08, h: 0.045 },
      { id: "l2-tile-3", x: 0.59, y: 0.90, w: 0.09, h: 0.045 },
    ],
  };

  function createTile(config) {
    return {
      id: config.id,
      x: config.x,
      y: config.y,
      w: config.w,
      h: config.h,
      duration: typeof config.duration === "number" ? config.duration : COLLAPSE_DURATION,
      state: "intact", // "intact" | "cracking" | "collapsed"
      elapsed: 0,
      debris: [],
    };
  }

  function createLevelTiles(levelKey) {
    const configs = LEVEL_UNSTABLE_TILES[levelKey] || LEVEL_UNSTABLE_TILES.level1;
    return configs.map(createTile);
  }

  function resetTiles(tiles) {
    if (!Array.isArray(tiles)) return;
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      t.state = "intact";
      t.elapsed = 0;
      t.debris = [];
    }
  }

  function getSolidPlatforms(tiles) {
    if (!Array.isArray(tiles)) return [];
    const solids = [];
    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (t.state !== "collapsed") {
        solids.push({
          x: t.x,
          y: t.y,
          w: t.w,
          h: t.h,
          type: "unstable",
          id: t.id,
        });
      }
    }
    return solids;
  }

  function isPlayerStandingOnTile(tile, player, width, height) {
    if (!player || !player.onGround) return false;
    const tx = tile.x * width;
    const ty = tile.y * height;
    const tw = tile.w * width;
    const footLeft = player.x + 2;
    const footRight = player.x + player.w - 2;
    const footBottom = player.y + player.h;

    const overX = footRight > tx && footLeft < tx + tw;
    const onTopY = Math.abs(footBottom - ty) <= 4;
    return overX && onTopY;
  }

  function spawnDebris(tile) {
    const pieces = [];
    for (let i = 0; i < 8; i++) {
      pieces.push({
        ox: (i + 0.5) / 8,
        oy: 0.2 + (i % 2) * 0.4,
        vx: (i % 2 === 0 ? -1 : 1) * (15 + (i % 3) * 14),
        vy: 15 + (i % 4) * 20,
        size: 6 + (i % 3) * 3,
        rot: (i * 0.7) % Math.PI,
        vRot: (i % 2 === 0 ? -1 : 1) * 3.5,
        age: 0,
      });
    }
    tile.debris = pieces;
  }

  function update(tiles, player, dt, width, height) {
    if (!Array.isArray(tiles)) return;

    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];

      if (t.state === "intact") {
        if (isPlayerStandingOnTile(t, player, width, height)) {
          t.state = "cracking";
          t.elapsed = 0;
        }
      } else if (t.state === "cracking") {
        t.elapsed += dt;
        if (t.elapsed >= t.duration) {
          t.state = "collapsed";
          t.elapsed = t.duration;
          spawnDebris(t);
        }
      } else if (t.state === "collapsed") {
        for (let d = t.debris.length - 1; d >= 0; d--) {
          const p = t.debris[d];
          p.age += dt;
          p.vy += 420 * dt;
          p.rot += p.vRot * dt;
          if (p.age > 1.2) {
            t.debris.splice(d, 1);
          }
        }
      }
    }
  }

  // Detect when player falls through a collapsed tile gap
  function checkPlayerFall(tiles, player, width, height) {
    if (!Array.isArray(tiles) || !player) return null;

    const pCenterX = player.x + player.w / 2;
    const pBottom = player.y + player.h;

    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      if (t.state !== "collapsed") continue;

      const tx = t.x * width;
      const ty = t.y * height;
      const tw = t.w * width;
      const th = t.h * height;

      if (pCenterX >= tx && pCenterX <= tx + tw && pBottom > ty + th * 0.65) {
        return t;
      }
    }
    return null;
  }

  function render(ctx, tiles, width, height, time) {
    if (!Array.isArray(tiles)) return;

    for (let i = 0; i < tiles.length; i++) {
      const t = tiles[i];
      const tx = t.x * width;
      const ty = t.y * height;
      const tw = t.w * width;
      const th = t.h * height;

      ctx.save();

      if (t.state === "collapsed") {
        // Dark pit opening left behind
        ctx.fillStyle = "rgba(24, 15, 10, 0.85)";
        ctx.fillRect(tx, ty, tw, height - ty);

        // Falling debris chunks
        for (let d = 0; d < t.debris.length; d++) {
          const p = t.debris[d];
          const px = tx + p.ox * tw + p.vx * p.age;
          const py = ty + p.oy * th + p.vy * p.age;
          const alpha = Math.max(0, 1 - p.age / 1.2);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(p.rot);
          ctx.fillStyle = `rgba(182, 90, 63, ${alpha})`;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.75);
          ctx.restore();
        }
        ctx.restore();
        continue;
      }

      const ratio = t.state === "cracking" ? Math.min(1, t.elapsed / t.duration) : 0;
      const shake =
        t.state === "cracking"
          ? Math.sin(time * (24 + ratio * 30)) * (1.2 + ratio * 2.8)
          : 0;

      ctx.translate(shake, 0);

      // Plaster-mosaic tile body
      ctx.fillStyle = t.state === "cracking" ? "#d09e78" : "#dcc09a";
      ctx.fillRect(tx, ty, tw, th);

      // Subtle mosaic diamond inlay
      ctx.fillStyle = "#b65a3f";
      const midX = tx + tw / 2;
      const midY = ty + th / 2;
      ctx.beginPath();
      ctx.moveTo(midX, ty + 4);
      ctx.lineTo(midX + tw * 0.18, midY);
      ctx.lineTo(midX, ty + th - 4);
      ctx.lineTo(midX - tw * 0.18, midY);
      ctx.closePath();
      ctx.fill();

      // Warning pulse border when cracking
      if (t.state === "cracking") {
        const pulse = 0.55 + Math.sin(time * (8 + ratio * 16)) * 0.45;
        ctx.strokeStyle = `rgba(216, 76, 48, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tx, ty, tw, th);
      } else {
        ctx.strokeStyle = "#823826";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(tx, ty, tw, th);
      }

      // Progressive crack lines during the 2-second countdown
      if (ratio > 0) {
        ctx.strokeStyle = "#3a2216";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tx + tw * 0.25, ty);
        ctx.lineTo(tx + tw * 0.38, ty + th * (0.45 * Math.min(1, ratio * 2)));
        if (ratio > 0.35) {
          ctx.lineTo(tx + tw * 0.52, ty + th * Math.min(1, (ratio - 0.15) * 1.2));
        }
        if (ratio > 0.55) {
          ctx.moveTo(tx + tw * 0.72, ty);
          ctx.lineTo(tx + tw * 0.62, ty + th * Math.min(1, (ratio - 0.3) * 1.5));
        }
        ctx.stroke();

        // Subtle remaining countdown bar above tile
        const barW = tw * (1 - ratio);
        ctx.fillStyle = ratio > 0.6 ? "#d84c30" : "#f5dc93";
        ctx.fillRect(tx, ty - 5, barW, 3);
      }

      ctx.restore();
    }
  }

  global.FrescoUnstableTiles = {
    COLLAPSE_DURATION,
    LEVEL_UNSTABLE_TILES,
    createTile,
    createLevelTiles,
    resetTiles,
    getSolidPlatforms,
    isPlayerStandingOnTile,
    update,
    checkPlayerFall,
    render,
  };
})(window);
