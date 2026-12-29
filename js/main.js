const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");

const state = {
  width: 0,
  height: 0,
  dpr: 1,
  time: 0,
  fps: 0,
  lastTimestamp: 0,
  rafId: null,
  player: null,
  input: null,
  bells: [],
  strikeSystem: null,
  chordPuzzle: null,
  gates: [],
  unstableTiles: [],
  lastBellNote: "",
  levelComplete: false,
};

const LEVEL1_EXIT = { x: 0.81, y: 0.74, w: 0.10, h: 0.16 };

function resizeCanvas() {
  const prevWidth = state.width;
  const prevHeight = state.height;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.width = rect.width;
  state.height = rect.height;
  state.dpr = dpr;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (state.player && window.FrescoPlayer) {
    window.FrescoPlayer.resize(state.player, prevWidth, prevHeight, state.width, state.height);
  }
}

function update(dt) {
  state.time += dt;
  if (dt > 0) {
    const currentFps = 1 / dt;
    state.fps = state.fps === 0 ? currentFps : state.fps * 0.9 + currentFps * 0.1;
  }

  if (state.player && state.input && window.FrescoPlayer) {
    const platforms = window.FrescoEnvironment ? window.FrescoEnvironment.PLATFORMS : [];
    const onInteract = (player, pointerPos) => {
      if (window.FrescoStrike && state.strikeSystem) {
        const strike = window.FrescoStrike.tryStrike(
          state.strikeSystem,
          state.bells,
          player,
          pointerPos,
          state.width,
          state.height
        );
        if (strike) {
          state.lastBellNote = strike.note;
        }
      } else if (window.FrescoCarillon) {
        const hitBell = window.FrescoCarillon.interact(
          state.bells,
          player,
          pointerPos,
          state.width,
          state.height
        );
        if (hitBell) {
          state.lastBellNote = hitBell.note;
        }
      }
    };
    const gateStructures = window.FrescoGates
      ? window.FrescoGates.getSolidStructures(state.gates)
      : [];
    const tilePlatforms = window.FrescoUnstableTiles
      ? window.FrescoUnstableTiles.getSolidPlatforms(state.unstableTiles)
      : [];
    const allPlatforms = tilePlatforms.length > 0 ? platforms.concat(tilePlatforms) : platforms;

    window.FrescoPlayer.update(
      state.player,
      state.input,
      dt,
      state.width,
      state.height,
      allPlatforms,
      onInteract,
      gateStructures
    );

    if (window.FrescoUnstableTiles) {
      window.FrescoUnstableTiles.update(
        state.unstableTiles,
        state.player,
        dt,
        state.width,
        state.height
      );
      if (window.FrescoUnstableTiles.checkPlayerFall(state.unstableTiles, state.player, state.width, state.height)) {
        // Reset tiles and respawn player cleanly on failure
        window.FrescoUnstableTiles.resetTiles(state.unstableTiles);
        state.player = window.FrescoPlayer.create(state.width, state.height);
      }
    }
  }

  if (window.FrescoCarillon) {
    window.FrescoCarillon.update(
      state.bells,
      state.player,
      dt,
      state.width,
      state.height
    );
  }

  if (window.FrescoStrike && state.strikeSystem) {
    window.FrescoStrike.update(state.strikeSystem, dt);
  }

  if (window.FrescoChords && state.chordPuzzle) {
    window.FrescoChords.update(state.chordPuzzle, dt);
  }

  if (window.FrescoGates) {
    window.FrescoGates.update(state.gates, dt);
  }
}

function render() {
  const { width, height, time, fps, player } = state;

  // Render the Renaissance dome interior environment
  if (window.FrescoEnvironment) {
    window.FrescoEnvironment.render(ctx, width, height, time);
  } else {
    ctx.fillStyle = "#2b241f";
    ctx.fillRect(0, 0, width, height);
  }

  // Render decorative interactive carillon bells
  if (window.FrescoCarillon) {
    window.FrescoCarillon.render(ctx, state.bells, width, height, time);
  }

  // Render acoustic gates controlled by harmonic chords
  if (window.FrescoGates) {
    window.FrescoGates.render(ctx, state.gates, width, height, time);
  }

  if (window.FrescoUnstableTiles) {
    window.FrescoUnstableTiles.render(ctx, state.unstableTiles, width, height, time);
  }

  // Obvious exit doorway on the right side of Level 1
  const ex = LEVEL1_EXIT.x * width;
  const ey = LEVEL1_EXIT.y * height;
  const ew = LEVEL1_EXIT.w * width;
  const eh = LEVEL1_EXIT.h * height;
  const gateOpen = state.gates.length === 0 || !state.gates[0].locked;
  ctx.save();
  ctx.fillStyle = gateOpen ? "rgba(245, 220, 147, 0.28)" : "rgba(62, 42, 28, 0.45)";
  ctx.fillRect(ex, ey, ew, eh);
  ctx.strokeStyle = gateOpen ? "#f5dc93" : "rgba(212, 162, 74, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(ex, ey, ew, eh);
  ctx.fillStyle = gateOpen ? "#fff3d1" : "#cbb38c";
  ctx.font = "700 12px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(gateOpen ? "EXIT →" : "LOCKED", ex + ew / 2, ey + eh * 0.42);
  ctx.restore();

  // Render the main playable character
  if (player && window.FrescoPlayer) {
    window.FrescoPlayer.render(ctx, player);
  }

  // Render strike impact effects above the player & bells
  if (window.FrescoStrike && state.strikeSystem) {
    window.FrescoStrike.render(ctx, state.strikeSystem);
  }

  // Render chord puzzle progress HUD & harmonic effects
  if (window.FrescoChords && state.chordPuzzle) {
    window.FrescoChords.render(ctx, state.chordPuzzle, width, height);
  }

  // Subtle title badge, viewport/FPS readout & controls hint
  ctx.save();
  ctx.fillStyle = "rgba(38, 25, 16, 0.58)";
  ctx.fillRect(14, 14, 246, 62);
  ctx.strokeStyle = "rgba(212, 162, 74, 0.7)";
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 14, 246, 62);

  ctx.fillStyle = "#f6ebd5";
  ctx.font = "600 16px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("Fresco Carillon", 24, 22);

  ctx.fillStyle = "#e0caa6";
  ctx.font = "11px system-ui, -apple-system, sans-serif";
  const playerState = player ? `  •  ${player.state}` : "";
  const noteInfo = state.lastBellNote ? `  •  ♪ ${state.lastBellNote}` : "";
  ctx.fillText(
    `${Math.round(width)} x ${Math.round(height)}  •  ${Math.round(fps)} FPS${playerState}${noteInfo}`,
    24,
    42
  );
  ctx.fillStyle = "#cbb38c";
  ctx.fillText("Click or E: Interact  •  Move: A/D or ←/→", 24, 57);
  ctx.restore();

  // Bottom control instructions bar
  const barText = "←/→ or A/D: Move   |   Space or ↑: Jump   |   E or Click: Interact with Bell";
  ctx.save();
  ctx.font = "12px system-ui, -apple-system, sans-serif";
  const textW = ctx.measureText(barText).width;
  const barW = Math.min(width - 28, textW + 32);
  const barH = 28;
  const barX = (width - barW) / 2;
  const barY = height - barH - 12;

  ctx.fillStyle = "rgba(38, 25, 16, 0.62)";
  ctx.fillRect(barX, barY, barW, barH);
  ctx.strokeStyle = "rgba(212, 162, 74, 0.6)";
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, barY, barW, barH);

  ctx.fillStyle = "#f3e5cb";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(barText, width / 2, barY + barH / 2);
  ctx.restore();
}

function gameLoop(timestamp) {
  if (state.lastTimestamp === 0) {
    state.lastTimestamp = timestamp;
  }

  // Clamp delta time to avoid large jumps after tab switching
  const dt = Math.min((timestamp - state.lastTimestamp) / 1000, 0.1);
  state.lastTimestamp = timestamp;

  update(dt);
  render();

  state.rafId = window.requestAnimationFrame(gameLoop);
}

function init() {
  resizeCanvas();
  if (window.FrescoCarillon) {
    state.bells = window.FrescoCarillon.createLevelBells("level1");
  }
  if (window.FrescoStrike) {
    state.strikeSystem = window.FrescoStrike.create();
  }
  if (window.FrescoGates) {
    state.gates = window.FrescoGates.createLevelGates("level1");
  }
  if (window.FrescoUnstableTiles) {
    state.unstableTiles = window.FrescoUnstableTiles.createLevelTiles("level1");
  }
  if (window.FrescoChords) {
    state.chordPuzzle = window.FrescoChords.create("level1");
    if (window.FrescoGates) {
      state.chordPuzzle.onChordComplete.push((chord) => {
        window.FrescoGates.unlockByChordId(state.gates, chord.id);
      });
    }
    if (window.FrescoStrike && state.strikeSystem) {
      window.FrescoStrike.onStrike(state.strikeSystem, (strikeEvent) => {
        window.FrescoChords.recordStrike(state.chordPuzzle, strikeEvent.note);
      });
    }
  }
  if (window.FrescoPlayer) {
    state.player = window.FrescoPlayer.create(state.width, state.height);
    // Clear beginner-friendly starting position on the left side of Level 1
    state.player.x = state.width * 0.08;
  }
  if (window.FrescoInput) {
    state.input = window.FrescoInput.create(canvas);
  }
  window.addEventListener("resize", resizeCanvas);
  state.rafId = window.requestAnimationFrame(gameLoop);
}

init();
