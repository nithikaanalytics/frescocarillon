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
};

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
    window.FrescoPlayer.update(state.player, state.input, dt, state.width, state.height, platforms);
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

  // Render the main playable character
  if (player && window.FrescoPlayer) {
    window.FrescoPlayer.render(ctx, player);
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
  ctx.fillText(`${Math.round(width)} x ${Math.round(height)}  •  ${Math.round(fps)} FPS${playerState}`, 24, 42);
  ctx.fillStyle = "#cbb38c";
  ctx.fillText("Move: A/D or ←/→  •  Jump: W/Space  •  Strike: E", 24, 57);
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
  if (window.FrescoPlayer) {
    state.player = window.FrescoPlayer.create(state.width, state.height);
    state.input = window.FrescoPlayer.createInput();
  }
  window.addEventListener("resize", resizeCanvas);
  state.rafId = window.requestAnimationFrame(gameLoop);
}

init();
