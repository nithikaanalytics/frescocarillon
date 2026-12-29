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
};

function resizeCanvas() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  state.width = rect.width;
  state.height = rect.height;
  state.dpr = dpr;

  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function update(dt) {
  state.time += dt;
  if (dt > 0) {
    const currentFps = 1 / dt;
    state.fps = state.fps === 0 ? currentFps : state.fps * 0.9 + currentFps * 0.1;
  }
}

function render() {
  const { width, height, time, fps } = state;

  // Background fill
  ctx.fillStyle = "#2b241f";
  ctx.fillRect(0, 0, width, height);

  // Subtle responsive center frame
  const radius = Math.min(width, height) * 0.14;
  const pulse = 1 + Math.sin(time * 2.5) * 0.06;

  ctx.save();
  ctx.translate(width / 2, height / 2);

  ctx.beginPath();
  ctx.arc(0, 0, radius * pulse, 0, Math.PI * 2);
  ctx.strokeStyle = "#d9b06c";
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = "#f3e6cf";
  ctx.font = "600 22px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("Fresco Carillon", 0, -8);

  ctx.fillStyle = "#cbb89a";
  ctx.font = "13px system-ui, -apple-system, sans-serif";
  ctx.fillText(`${Math.round(width)} x ${Math.round(height)}  •  ${Math.round(fps)} FPS`, 0, 18);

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
  window.addEventListener("resize", resizeCanvas);
  state.rafId = window.requestAnimationFrame(gameLoop);
}

init();
