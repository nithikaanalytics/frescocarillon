(function (global) {
  "use strict";

  function createTutorial(levelKey) {
    return {
      levelKey: levelKey || "level1",
      active: levelKey === "level1",
      moved: false,
      jumped: false,
      nearBell: false,
      struckBell: false,
      chordComplete: false,
      gateUnlocked: false,
    };
  }

  function update(tutorial, player, bells, chordPuzzle, gates) {
    if (!tutorial || !tutorial.active) return;

    if (player) {
      if (Math.abs(player.vx) > 25) {
        tutorial.moved = true;
      }
      if (!player.onGround && player.vy < 0) {
        tutorial.jumped = true;
      }
    }

    if (Array.isArray(bells)) {
      for (let i = 0; i < bells.length; i++) {
        if (bells[i].state === "highlighted") {
          tutorial.nearBell = true;
        }
        if (bells[i].state === "activated") {
          tutorial.struckBell = true;
        }
      }
    }

    if (chordPuzzle && chordPuzzle.completedChords && chordPuzzle.completedChords.length > 0) {
      tutorial.chordComplete = true;
    }

    if (Array.isArray(gates) && gates.length > 0 && !gates[0].locked) {
      tutorial.gateUnlocked = true;
    }
  }

  function getHintAndObjective(tutorial, chordPuzzle) {
    if (!tutorial) return { hint: "", objective: "" };

    if (!tutorial.active) {
      const done = chordPuzzle ? chordPuzzle.completedChords.length : 0;
      const total = chordPuzzle ? chordPuzzle.chords.length : 0;
      return {
        hint: "Unlock every harmonic chord to open the gallery gates.",
        objective: `Chords unlocked: ${done}/${total}`,
      };
    }

    if (tutorial.gateUnlocked) {
      return {
        hint: "Sunlit Gate is open! Walk right to the glowing EXIT doorway.",
        objective: "Objective: Enter the EXIT →",
      };
    }

    if (tutorial.struckBell || tutorial.nearBell) {
      const count = chordPuzzle ? chordPuzzle.progress.length : 0;
      const total =
        chordPuzzle && chordPuzzle.chords[0] ? chordPuzzle.chords[0].sequence.length : 3;
      return {
        hint: tutorial.struckBell
          ? "Strike C4 → E4 → G4 in order to unlock the Sunlit Gate."
          : "Carillon bell ahead! Press E or Click to strike it.",
        objective: `Chord progress: ${count}/${total} (C4 → E4 → G4)`,
      };
    }

    if (!tutorial.moved) {
      return {
        hint: "Welcome! Use ← / → or A / D to move toward the bells.",
        objective: "Objective: Approach the carillon bells",
      };
    }

    if (!tutorial.jumped) {
      return {
        hint: "Press Space or ↑ to jump across platforms and unstable tiles.",
        objective: "Objective: Explore & reach the bells",
      };
    }

    return {
      hint: "Approach a glowing carillon bell and press E or Click to strike it.",
      objective: "Objective: Ring C4 → E4 → G4",
    };
  }

  function render(ctx, tutorial, chordPuzzle, width) {
    if (!tutorial) return;

    const { hint, objective } = getHintAndObjective(tutorial, chordPuzzle);
    if (!hint) return;

    const boxW = Math.min(430, Math.max(260, width - 540));
    if (boxW < 220) return; // Hide on ultra-narrow viewports to avoid overlap

    const boxH = 44;
    const bx = (width - boxW) / 2;
    const by = 14;

    ctx.save();
    ctx.fillStyle = "rgba(38, 25, 16, 0.72)";
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeStyle = tutorial.gateUnlocked ? "#f5dc93" : "rgba(212, 162, 74, 0.65)";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#f6ebd5";
    ctx.font = "500 12px system-ui, -apple-system, sans-serif";
    ctx.fillText(hint, width / 2, by + 8);

    ctx.fillStyle = tutorial.gateUnlocked ? "#f5dc93" : "#e0caa6";
    ctx.font = "600 10px Georgia, serif";
    ctx.fillText(objective, width / 2, by + 26);
    ctx.restore();
  }

  global.FrescoTutorial = {
    create: createTutorial,
    update,
    getHintAndObjective,
    render,
  };
})(window);
