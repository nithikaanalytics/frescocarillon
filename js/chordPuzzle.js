(function (global) {
  "use strict";

  const SUCCESS_DURATION = 1.6;
  const ERROR_DURATION = 1.1;

  function createPuzzle(levelKey) {
    const chords = global.FrescoChordConfig
      ? global.FrescoChordConfig.getLevelChords(levelKey)
      : [];

    return {
      levelKey: levelKey || "level1",
      chords,
      activeChordIndex: 0,
      completedChords: [],
      progress: [],
      status: chords.length > 0 ? "idle" : "all_complete", // "idle" | "in_progress" | "success" | "error" | "all_complete"
      feedbackText: "",
      feedbackTimer: 0,
      timeSinceLastStrike: 0,
      harmonicEffects: [],
      onChordComplete: [],
      onAllComplete: [],
    };
  }

  function getActiveChord(puzzle) {
    if (!puzzle || puzzle.activeChordIndex >= puzzle.chords.length) {
      return null;
    }
    return puzzle.chords[puzzle.activeChordIndex];
  }

  function spawnHarmonicEffect(puzzle) {
    puzzle.harmonicEffects.push({
      age: 0,
      duration: 1.4,
    });
  }

  function recordStrike(puzzle, note) {
    const chord = getActiveChord(puzzle);
    if (!chord || puzzle.status === "all_complete") {
      return { result: "ignored", note };
    }

    // If previous sequence timed out, reset before validating new note
    if (
      puzzle.progress.length > 0 &&
      chord.maxGapSeconds &&
      puzzle.timeSinceLastStrike > chord.maxGapSeconds
    ) {
      puzzle.progress = [];
    }

    const expectedNote = chord.sequence[puzzle.progress.length];

    if (note === expectedNote) {
      puzzle.progress.push(note);
      puzzle.timeSinceLastStrike = 0;

      if (puzzle.progress.length === chord.sequence.length) {
        // Chord completed!
        puzzle.completedChords.push(chord.id);
        puzzle.status = "success";
        puzzle.feedbackText = `${chord.name} Unlocked!`;
        puzzle.feedbackTimer = SUCCESS_DURATION;
        puzzle.progress = [];
        spawnHarmonicEffect(puzzle);

        for (let i = 0; i < puzzle.onChordComplete.length; i++) {
          puzzle.onChordComplete[i](chord, puzzle);
        }

        puzzle.activeChordIndex += 1;
        if (puzzle.activeChordIndex >= puzzle.chords.length) {
          puzzle.status = "all_complete";
          puzzle.feedbackText = "All Acoustic Gates Unlocked!";
          for (let i = 0; i < puzzle.onAllComplete.length; i++) {
            puzzle.onAllComplete[i](puzzle);
          }
        }

        return { result: "complete", chord, note };
      }

      puzzle.status = "in_progress";
      puzzle.feedbackText = "";
      return {
        result: "match",
        chord,
        note,
        step: puzzle.progress.length,
        total: chord.sequence.length,
      };
    }

    // Incorrect note: show clear feedback and reset current sequence
    puzzle.progress = [];
    puzzle.timeSinceLastStrike = 0;
    puzzle.status = "error";
    puzzle.feedbackText = `Expected ${expectedNote} — Sequence Reset`;
    puzzle.feedbackTimer = ERROR_DURATION;

    return {
      result: "error",
      chord,
      expectedNote,
      receivedNote: note,
    };
  }

  function update(puzzle, dt) {
    if (!puzzle) return;

    const chord = getActiveChord(puzzle);
    let timedOut = false;
    if (puzzle.progress.length > 0 && chord && chord.maxGapSeconds) {
      puzzle.timeSinceLastStrike += dt;
      if (puzzle.timeSinceLastStrike > chord.maxGapSeconds) {
        puzzle.progress = [];
        puzzle.timeSinceLastStrike = 0;
        puzzle.status = "error";
        puzzle.feedbackText = "Too slow — Sequence Reset";
        puzzle.feedbackTimer = ERROR_DURATION;
        timedOut = true;
      }
    }

    if (!timedOut && puzzle.feedbackTimer > 0) {
      puzzle.feedbackTimer = Math.max(0, puzzle.feedbackTimer - dt);
      if (puzzle.feedbackTimer === 0 && puzzle.status !== "all_complete") {
        puzzle.status = puzzle.progress.length > 0 ? "in_progress" : "idle";
        puzzle.feedbackText = "";
      }
    }

    for (let i = puzzle.harmonicEffects.length - 1; i >= 0; i--) {
      const fx = puzzle.harmonicEffects[i];
      fx.age += dt;
      if (fx.age >= fx.duration) {
        puzzle.harmonicEffects.splice(i, 1);
      }
    }
  }

  function render(ctx, puzzle, width, height) {
    if (!puzzle) return;

    // 1. Harmonic visual effect (expanding concentric dome resonance waves)
    if (puzzle.harmonicEffects.length > 0) {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(width, height) * 0.45;
      ctx.save();
      for (let i = 0; i < puzzle.harmonicEffects.length; i++) {
        const fx = puzzle.harmonicEffects[i];
        const t = Math.min(1, fx.age / fx.duration);
        for (let ring = 0; ring < 3; ring++) {
          const rt = Math.max(0, t - ring * 0.14);
          if (rt <= 0) continue;
          const alpha = (1 - rt) * 0.42;
          ctx.strokeStyle = `rgba(245, 220, 147, ${alpha})`;
          ctx.lineWidth = Math.max(1.5, 6 * (1 - rt));
          ctx.beginPath();
          ctx.arc(cx, cy, rt * maxR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 2. Chord progress HUD (top-right corner)
    const chord = getActiveChord(puzzle);
    const panelW = 248;
    const panelH = 74;
    const px = width - panelW - 14;
    const py = 14;

    ctx.save();
    ctx.fillStyle = "rgba(38, 25, 16, 0.68)";
    ctx.fillRect(px, py, panelW, panelH);
    ctx.strokeStyle =
      puzzle.status === "error"
        ? "#d87d5c"
        : puzzle.status === "success" || puzzle.status === "all_complete"
        ? "#f5dc93"
        : "rgba(212, 162, 74, 0.7)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px, py, panelW, panelH);

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#f6ebd5";
    ctx.font = "600 13px Georgia, serif";

    if (chord) {
      ctx.fillText(
        `Chord ${puzzle.activeChordIndex + 1}/${puzzle.chords.length}: ${chord.name}`,
        px + 12,
        py + 9
      );

      // Draw note slots
      const slotW = 36;
      const slotH = 24;
      const gap = 8;
      const startX = px + 12;
      const slotY = py + 30;

      for (let i = 0; i < chord.sequence.length; i++) {
        const sx = startX + i * (slotW + gap);
        const matched = i < puzzle.progress.length;

        ctx.fillStyle = matched ? "#d4a24a" : "rgba(246, 235, 213, 0.12)";
        ctx.fillRect(sx, slotY, slotW, slotH);
        ctx.strokeStyle = matched ? "#fff3c4" : "rgba(224, 202, 166, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(sx, slotY, slotW, slotH);

        ctx.fillStyle = matched ? "#2e1d11" : "#f3e5cb";
        ctx.font = "700 11px Georgia, serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(chord.sequence[i], sx + slotW / 2, slotY + slotH / 2);
      }

      if (puzzle.feedbackText) {
        ctx.textAlign = "left";
        ctx.textBaseline = "top";
        ctx.fillStyle = puzzle.status === "error" ? "#f0a084" : "#f5dc93";
        ctx.font = "600 10px system-ui, -apple-system, sans-serif";
        ctx.fillText(puzzle.feedbackText, px + 12, py + 58);
      }
    } else {
      ctx.fillStyle = "#f5dc93";
      ctx.fillText("All Acoustic Gates Unlocked!", px + 12, py + 28);
    }

    ctx.restore();
  }

  global.FrescoChords = {
    create: createPuzzle,
    getActiveChord,
    recordStrike,
    update,
    render,
  };
})(window);
