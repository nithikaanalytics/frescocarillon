(function (global) {
  "use strict";

  const EPSILON = 0.001;

  function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function toPixelRect(normRect, width, height) {
    return {
      x: normRect.x * width,
      y: normRect.y * height,
      w: normRect.w * width,
      h: normRect.h * height,
      type: normRect.type || "solid",
      id: normRect.id,
    };
  }

  function getSolidRects(platforms, width, height) {
    if (!Array.isArray(platforms)) return [];
    return platforms.map((p) => toPixelRect(p, width, height));
  }

  // Clamp entity inside visible viewport walls (left, right, top, bottom)
  function resolveViewportWalls(entity, width, height) {
    let hitWall = false;
    let landed = false;

    if (entity.x < 0) {
      entity.x = 0;
      if (entity.vx < 0) entity.vx = 0;
      hitWall = true;
    } else if (entity.x + entity.w > width) {
      entity.x = width - entity.w;
      if (entity.vx > 0) entity.vx = 0;
      hitWall = true;
    }

    if (entity.y < 0) {
      entity.y = 0;
      if (entity.vy < 0) entity.vy = 0;
    } else if (entity.y + entity.h > height) {
      entity.y = height - entity.h;
      if (entity.vy > 0) entity.vy = 0;
      landed = true;
    }

    return { hitWall, landed };
  }

  // Resolve horizontal collisions against solid platforms/walls
  function resolveHorizontal(entity, solids, dx) {
    entity.x += dx;
    let hitLeft = false;
    let hitRight = false;

    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (!rectsOverlap(entity, s)) continue;

      if (dx > 0) {
        entity.x = s.x - entity.w;
        entity.vx = 0;
        hitRight = true;
      } else if (dx < 0) {
        entity.x = s.x + s.w;
        entity.vx = 0;
        hitLeft = true;
      } else {
        // Fallback push-out if spawned or resized overlapping
        const overlapLeft = entity.x + entity.w - s.x;
        const overlapRight = s.x + s.w - entity.x;
        if (overlapLeft < overlapRight) {
          entity.x = s.x - entity.w;
          hitRight = true;
        } else {
          entity.x = s.x + s.w;
          hitLeft = true;
        }
        entity.vx = 0;
      }
    }

    return { hitLeft, hitRight };
  }

  // Resolve vertical collisions against solid platforms/ground/ceilings
  function resolveVertical(entity, solids, dy) {
    entity.y += dy;
    let landed = false;
    let hitCeiling = false;

    for (let i = 0; i < solids.length; i++) {
      const s = solids[i];
      if (!rectsOverlap(entity, s)) continue;

      if (dy > 0) {
        entity.y = s.y - entity.h;
        entity.vy = 0;
        landed = true;
      } else if (dy < 0) {
        entity.y = s.y + s.h;
        entity.vy = 0;
        hitCeiling = true;
      } else {
        // Exact resting contact check
        const distTop = Math.abs(entity.y + entity.h - s.y);
        if (distTop <= 2) {
          entity.y = s.y - entity.h;
          landed = true;
        }
      }
    }

    // Accurate grounded check when vy === 0 (prevents flickering on edges)
    if (!landed && entity.vy >= 0) {
      const footProbe = {
        x: entity.x + 1,
        y: entity.y + entity.h,
        w: Math.max(1, entity.w - 2),
        h: 2,
      };
      for (let i = 0; i < solids.length; i++) {
        const s = solids[i];
        if (rectsOverlap(footProbe, s) && Math.abs(entity.y + entity.h - s.y) <= 2 + EPSILON) {
          entity.y = s.y - entity.h;
          landed = true;
          break;
        }
      }
    }

    return { landed, hitCeiling };
  }

  // Separated-axis collision resolution with sub-stepping to prevent corner snagging & tunneling
  function resolveEntityMovement(entity, dx, dy, width, height, platforms, structures) {
    const solids = getSolidRects(platforms, width, height);
    if (Array.isArray(structures)) {
      for (let i = 0; i < structures.length; i++) {
        solids.push(toPixelRect(structures[i], width, height));
      }
    }

    const maxStep = 12;
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / maxStep));
    const stepDx = dx / steps;
    const stepDy = dy / steps;

    let hitLeft = false;
    let hitRight = false;
    let hitCeiling = false;
    let landed = false;
    let hitWall = false;

    for (let s = 0; s < steps; s++) {
      const horiz = resolveHorizontal(entity, solids, stepDx);
      const vert = resolveVertical(entity, solids, stepDy);
      const bounds = resolveViewportWalls(entity, width, height);

      hitLeft = hitLeft || horiz.hitLeft;
      hitRight = hitRight || horiz.hitRight;
      hitCeiling = hitCeiling || vert.hitCeiling;
      hitWall = hitWall || bounds.hitWall;
      landed = vert.landed || bounds.landed;

      if (landed && stepDy > 0) break;
      if (hitCeiling && stepDy < 0) break;
    }

    entity.onGround = landed;

    return {
      onGround: entity.onGround,
      hitLeft,
      hitRight,
      hitCeiling,
      hitWall: hitWall || hitLeft || hitRight,
    };
  }

  // Find interactive objects (e.g., carillon bells) overlapping or near the entity
  function findOverlappingInteractives(entity, interactives, width, height, padding) {
    if (!Array.isArray(interactives) || interactives.length === 0) return [];
    const pad = typeof padding === "number" ? padding : 0;
    const probe = {
      x: entity.x - pad,
      y: entity.y - pad,
      w: entity.w + pad * 2,
      h: entity.h + pad * 2,
    };

    const hits = [];
    for (let i = 0; i < interactives.length; i++) {
      const item = interactives[i];
      const rect = item.x <= 1 && item.y <= 1 && item.w <= 1 && item.h <= 1
        ? toPixelRect(item, width, height)
        : item;
      if (rectsOverlap(probe, rect)) {
        hits.push(item);
      }
    }
    return hits;
  }

  global.FrescoCollision = {
    rectsOverlap,
    toPixelRect,
    getSolidRects,
    resolveViewportWalls,
    resolveHorizontal,
    resolveVertical,
    resolveEntityMovement,
    findOverlappingInteractives,
  };
})(window);
