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
  tutorial: null,
  progress: null,
  levelConfig: null,
  currentLevelKey: "level1",
  lastBellNote: "",
  levelComplete: false,
  mode: "title", // "title" | "playing" | "paused" | "victory" | "failure"
};

const titleOverlayEl = document.getElementById("title-overlay");
const menuMainPanel = document.getElementById("menu-main");
const menuLevelsPanel = document.getElementById("menu-levels");
const menuInstructionsPanel = document.getElementById("menu-instructions");
const menuSettingsPanel = document.getElementById("menu-settings");
const menuPlayBtn = document.getElementById("menu-play-btn");
const menuLevelsBtn = document.getElementById("menu-levels-btn");
const menuInstructionsBtn = document.getElementById("menu-instructions-btn");
const menuSettingsBtn = document.getElementById("menu-settings-btn");
const menuVolumeSlider = document.getElementById("menu-volume-slider");
const menuMuteBtn = document.getElementById("menu-mute-btn");
const resetProgressBtn = document.getElementById("reset-progress-btn");
const startL1Btn = document.getElementById("start-l1-btn");
const startL2Btn = document.getElementById("start-l2-btn");

function showMenuPanel(panel) {
  [menuMainPanel, menuLevelsPanel, menuInstructionsPanel, menuSettingsPanel].forEach((p) => {
    if (p) p.classList.toggle("hidden", p !== panel);
  });
}
const pauseOverlayEl = document.getElementById("pause-overlay");
const resumeBtn = document.getElementById("resume-btn");
const pauseRestartBtn = document.getElementById("pause-restart-btn");
const failureOverlayEl = document.getElementById("failure-overlay");
const retryBtn = document.getElementById("retry-btn");
const overlayEl = document.getElementById("level-complete-overlay");
const completeTitleEl = document.getElementById("complete-title");
const completeMsgEl = document.getElementById("complete-message");
const nextLevelBtn = document.getElementById("next-level-btn");
const muteBtn = document.getElementById("mute-btn");
const volumeSlider = document.getElementById("volume-slider");

function syncTitleButtons() {
  if (!startL2Btn || !window.FrescoProgress) return;
  const unlocked = window.FrescoProgress.isUnlocked(state.progress, "level2");
  startL2Btn.disabled = !unlocked;
  startL2Btn.textContent = unlocked ? "Play Level 2" : "Level 2 (Locked)";
}

function setMode(newMode) {
  state.mode = newMode;
  if (titleOverlayEl) titleOverlayEl.classList.toggle("hidden", newMode !== "title");
  if (pauseOverlayEl) pauseOverlayEl.classList.toggle("hidden", newMode !== "paused");
  if (failureOverlayEl) failureOverlayEl.classList.toggle("hidden", newMode !== "failure");
  if (overlayEl) overlayEl.classList.toggle("hidden", newMode !== "victory");
  if (newMode === "title") syncTitleButtons();
}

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

  // Only advance active gameplay when playing
  if (state.mode !== "playing") {
    return;
  }

  if (state.player && state.input && window.FrescoPlayer) {
    const platforms = window.FrescoEnvironment
      ? window.FrescoEnvironment.getLevelPlatforms(state.currentLevelKey)
      : [];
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
      const prevCollapsed = state.unstableTiles.filter((t) => t.state === "collapsed").length;
      window.FrescoUnstableTiles.update(
        state.unstableTiles,
        state.player,
        dt,
        state.width,
        state.height
      );
      const nowCollapsed = state.unstableTiles.filter((t) => t.state === "collapsed").length;
      if (nowCollapsed > prevCollapsed && window.FrescoAudio) {
        window.FrescoAudio.playTileCrumble();
      }
      if (window.FrescoUnstableTiles.checkPlayerFall(state.unstableTiles, state.player, state.width, state.height)) {
        setMode("failure");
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

  if (window.FrescoTutorial && state.tutorial) {
    window.FrescoTutorial.update(
      state.tutorial,
      state.player,
      state.bells,
      state.chordPuzzle,
      state.gates
    );
  }

  // Exit detection after gates are unlocked
  if (!state.levelComplete && state.player && state.levelConfig && state.levelConfig.exit) {
    const allGatesUnlocked = state.gates.every((g) => !g.locked);
    if (allGatesUnlocked) {
      const ex = state.levelConfig.exit.x * state.width;
      const ey = state.levelConfig.exit.y * state.height;
      const ew = state.levelConfig.exit.w * state.width;
      const eh = state.levelConfig.exit.h * state.height;
      const pcx = state.player.x + state.player.w / 2;
      const pcy = state.player.y + state.player.h / 2;

      if (pcx >= ex && pcx <= ex + ew && pcy >= ey && pcy <= ey + eh) {
        state.levelComplete = true;
        if (window.FrescoAudio) {
          window.FrescoAudio.playVictory();
        }
        if (window.FrescoProgress) {
          state.progress = window.FrescoProgress.completeLevel(
            state.progress,
            state.currentLevelKey
          );
        }
        if (overlayEl) {
          if (state.currentLevelKey === "level1") {
            completeTitleEl.textContent = "Level 1 Complete!";
            completeMsgEl.textContent =
              "You mastered the carillon bells and unlocked the Sunlit Gate.";
            nextLevelBtn.textContent = "Continue to Level 2";
          } else {
            completeTitleEl.textContent = "Level 2 Complete!";
            completeMsgEl.textContent =
              "You harmonized the entire Renaissance Dome Carillon!";
            nextLevelBtn.textContent = "Play Again";
          }
          setMode("victory");
        }
      }
    }
  }
}

function render() {
  const { width, height, time, fps, player } = state;

  // Render the Renaissance dome interior environment
  if (window.FrescoEnvironment) {
    window.FrescoEnvironment.render(ctx, width, height, time, state.currentLevelKey);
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

  // Obvious exit doorway loaded from levelConfig
  const exitCfg = state.levelConfig ? state.levelConfig.exit : { x: 0.81, y: 0.74, w: 0.10, h: 0.16 };
  const ex = exitCfg.x * width;
  const ey = exitCfg.y * height;
  const ew = exitCfg.w * width;
  const eh = exitCfg.h * height;
  const gateOpen = state.gates.length === 0 || state.gates.every((g) => !g.locked);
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

  // Render contextual tutorial hint & objective progress
  if (window.FrescoTutorial && state.tutorial) {
    window.FrescoTutorial.render(ctx, state.tutorial, state.chordPuzzle, width);
  }

  // Render unified HUD (level, objectives, chord progress, gate status, tile countdowns)
  if (window.FrescoHUD) {
    window.FrescoHUD.render(ctx, state);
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

function loadLevel(levelKey) {
  state.currentLevelKey = levelKey;
  state.levelComplete = false;
  state.lastBellNote = "";
  if (overlayEl) {
    overlayEl.classList.add("hidden");
  }

  if (window.FrescoLevelConfig) {
    state.levelConfig = window.FrescoLevelConfig.getLevel(levelKey);
  }
  if (window.FrescoCarillon) {
    state.bells = window.FrescoCarillon.createLevelBells(levelKey);
  }
  if (window.FrescoStrike) {
    state.strikeSystem = window.FrescoStrike.create();
  }
  if (window.FrescoGates) {
    state.gates = window.FrescoGates.createLevelGates(levelKey);
  }
  if (window.FrescoUnstableTiles) {
    state.unstableTiles = window.FrescoUnstableTiles.createLevelTiles(levelKey);
  }
  if (window.FrescoChords) {
    state.chordPuzzle = window.FrescoChords.create(levelKey);
    if (window.FrescoGates) {
      state.chordPuzzle.onChordComplete.push((chord) => {
        window.FrescoGates.unlockByChordId(state.gates, chord.id);
        if (window.FrescoAudio) {
          window.FrescoAudio.playChord();
          window.FrescoAudio.playGateOpen();
        }
      });
    }
    if (window.FrescoStrike && state.strikeSystem) {
      window.FrescoStrike.onStrike(state.strikeSystem, (strikeEvent) => {
        if (window.FrescoAudio) {
          window.FrescoAudio.playBell(strikeEvent.frequency);
        }
        window.FrescoChords.recordStrike(state.chordPuzzle, strikeEvent.note);
      });
    }
  }
  if (window.FrescoTutorial) {
    state.tutorial = window.FrescoTutorial.create(levelKey);
  }
  if (window.FrescoPlayer) {
    state.player = window.FrescoPlayer.create(state.width, state.height);
    if (state.levelConfig && state.levelConfig.start) {
      state.player.x = state.width * state.levelConfig.start.x;
    }
  }
}

function init() {
  resizeCanvas();
  if (window.FrescoProgress) {
    state.progress = window.FrescoProgress.load();
  }
  loadLevel("level1");
  if (window.FrescoInput) {
    state.input = window.FrescoInput.create(canvas);
  }
  if (nextLevelBtn) {
    nextLevelBtn.addEventListener("click", () => {
      const next = state.currentLevelKey === "level1" ? "level2" : "level1";
      loadLevel(next);
      setMode("playing");
    });
  }
  if (menuPlayBtn) {
    menuPlayBtn.addEventListener("click", () => {
      loadLevel("level1");
      setMode("playing");
    });
  }
  if (menuLevelsBtn) {
    menuLevelsBtn.addEventListener("click", () => {
      syncTitleButtons();
      showMenuPanel(menuLevelsPanel);
    });
  }
  if (menuInstructionsBtn) {
    menuInstructionsBtn.addEventListener("click", () => showMenuPanel(menuInstructionsPanel));
  }
  if (menuSettingsBtn) {
    menuSettingsBtn.addEventListener("click", () => showMenuPanel(menuSettingsPanel));
  }
  document.querySelectorAll("[data-menu-back]").forEach((btn) => {
    btn.addEventListener("click", () => showMenuPanel(menuMainPanel));
  });
  if (menuVolumeSlider && window.FrescoAudio) {
    menuVolumeSlider.addEventListener("input", () => {
      const v = Number(menuVolumeSlider.value);
      window.FrescoAudio.setVolume(v / 100);
      if (volumeSlider) volumeSlider.value = String(v);
    });
  }
  if (menuMuteBtn && window.FrescoAudio) {
    menuMuteBtn.addEventListener("click", () => {
      const nowMuted = window.FrescoAudio.setMuted(!window.FrescoAudio.isMuted());
      menuMuteBtn.textContent = nowMuted ? "Unmute Audio" : "Mute Audio";
      if (muteBtn) muteBtn.classList.toggle("muted", nowMuted);
    });
  }
  if (resetProgressBtn && window.FrescoProgress) {
    resetProgressBtn.addEventListener("click", () => {
      state.progress = window.FrescoProgress.reset();
      syncTitleButtons();
    });
  }
  if (startL1Btn) {
    startL1Btn.addEventListener("click", () => {
      loadLevel("level1");
      setMode("playing");
    });
  }
  if (startL2Btn) {
    startL2Btn.addEventListener("click", () => {
      loadLevel("level2");
      setMode("playing");
    });
  }
  if (resumeBtn) {
    resumeBtn.addEventListener("click", () => setMode("playing"));
  }
  if (pauseRestartBtn) {
    pauseRestartBtn.addEventListener("click", () => {
      loadLevel(state.currentLevelKey);
      setMode("playing");
    });
  }
  if (retryBtn) {
    retryBtn.addEventListener("click", () => {
      loadLevel(state.currentLevelKey);
      setMode("playing");
    });
  }
  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyR" && state.mode !== "title") {
      loadLevel(state.currentLevelKey);
      setMode("playing");
    } else if (e.code === "Escape" || e.code === "KeyP") {
      if (state.mode === "playing") setMode("paused");
      else if (state.mode === "paused") setMode("playing");
    }
  });
  syncTitleButtons();
  setMode("title");
  if (muteBtn && window.FrescoAudio) {
    muteBtn.addEventListener("click", () => {
      const nowMuted = window.FrescoAudio.setMuted(!window.FrescoAudio.isMuted());
      muteBtn.classList.toggle("muted", nowMuted);
    });
  }
  if (volumeSlider && window.FrescoAudio) {
    volumeSlider.addEventListener("input", () => {
      window.FrescoAudio.setVolume(Number(volumeSlider.value) / 100);
    });
  }
  window.addEventListener("resize", resizeCanvas);
  state.rafId = window.requestAnimationFrame(gameLoop);
}

init();
