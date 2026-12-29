(function (global) {
  "use strict";

  function render(ctx, state) {
    if (!ctx || !state) return;

    const { width, currentLevelKey, gates, chordPuzzle, unstableTiles, progress } = state;
    const isLevel2 = currentLevelKey === "level2";
    const levelLabel = isLevel2 ? "Level 2: Upper Gallery" : "Level 1: Dome Scaffold";
    const completed =
      global.FrescoProgress && progress
        ? global.FrescoProgress.isCompleted(progress, currentLevelKey)
        : false;

    const panelW = 248;
    const lineH = 16;

    const lines = [];
    // Objective
    const unlockedCount = Array.isArray(gates) ? gates.filter((g) => !g.locked).length : 0;
    const totalGates = Array.isArray(gates) ? gates.length : 0;
    const objectiveText =
      totalGates > 0 && unlockedCount === totalGates
        ? "Objective: Reach EXIT →"
        : `Objective: Unlock gates (${unlockedCount}/${totalGates})`;
    lines.push({ text: objectiveText, color: unlockedCount === totalGates ? "#f5dc93" : "#f6ebd5" });

    // Chord progress
    if (chordPuzzle) {
      const activeChord =
        global.FrescoChords && global.FrescoChords.getActiveChord(chordPuzzle);
      if (activeChord) {
        lines.push({
          text: `Chord: ${chordPuzzle.progress.length}/${activeChord.sequence.length} (${activeChord.sequence.join("→")})`,
          color: "#e9d5b4",
        });
      } else {
        lines.push({ text: "Chord: Complete ✓", color: "#f5dc93" });
      }
    }

    // Gate status
    if (Array.isArray(gates)) {
      for (let i = 0; i < gates.length; i++) {
        const g = gates[i];
        lines.push({
          text: `${g.name}: ${g.locked ? "Locked" : "Open"}`,
          color: g.locked ? "#f0a084" : "#b8e0a0",
        });
      }
    }

    // Active unstable tile countdowns
    if (Array.isArray(unstableTiles)) {
      const cracking = unstableTiles.filter((t) => t.state === "cracking");
      if (cracking.length > 0) {
        const shortest = Math.min(...cracking.map((t) => Math.max(0, t.duration - t.elapsed)));
        lines.push({
          text: `Tile collapsing: ${shortest.toFixed(1)}s`,
          color: shortest < 0.8 ? "#ff8c6b" : "#f5dc93",
        });
      } else {
        lines.push({ text: "Tiles: Stable", color: "#cbb38c" });
      }
    }

    const panelH = 30 + lines.length * lineH + 8;
    const px = 14;
    const py = 84; // Directly beneath the compact top-left title/FPS badge

    ctx.save();
    ctx.fillStyle = "rgba(38, 25, 16, 0.72)";
    ctx.fillRect(px, py, panelW, panelH);
    ctx.strokeStyle = "rgba(212, 162, 74, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px, py, panelW, panelH);

    // Header
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#f5dc93";
    ctx.font = "700 12px Georgia, serif";
    ctx.fillText(completed ? `${levelLabel} ✓` : levelLabel, px + 10, py + 8);

    // Status lines
    ctx.font = "11px system-ui, -apple-system, sans-serif";
    for (let i = 0; i < lines.length; i++) {
      ctx.fillStyle = lines[i].color;
      ctx.fillText(lines[i].text, px + 10, py + 28 + i * lineH);
    }
    ctx.restore();
  }

  global.FrescoHUD = {
    render,
  };
})(window);
