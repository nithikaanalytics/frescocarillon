(function (global) {
  "use strict";

  // High-level layout metadata for each level, kept separate from the game engine.
  // Specific object arrays live in bellConfig.js, chordConfig.js, gates.js, and unstableTiles.js.
  const LEVEL_LAYOUTS = {
    level1: {
      id: "level1",
      name: "Dome Scaffold (Tutorial)",
      start: { x: 0.08, y: 0.90 },
      exit: { x: 0.81, y: 0.74, w: 0.10, h: 0.16 },
      teachingTip: "Strike C4 → E4 → G4 to open the Sunlit Gate, then walk to the EXIT.",
    },
    level2: {
      id: "level2",
      name: "Upper Carillon Gallery",
      start: { x: 0.06, y: 0.90 },
      exit: { x: 0.84, y: 0.74, w: 0.10, h: 0.16 },
      teachingTip: "Unlock both harmonic chords to open the gallery gates.",
    },
  };

  global.FrescoLevelConfig = {
    LEVEL_LAYOUTS,
    getLevel(levelKey) {
      return LEVEL_LAYOUTS[levelKey] || LEVEL_LAYOUTS.level1;
    },
  };
})(window);
