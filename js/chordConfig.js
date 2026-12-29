(function (global) {
  "use strict";

  // Data-driven harmonic chord combinations for each level.
  // maxGapSeconds is optional (null/0 disables the inter-strike timer).
  const LEVEL_CHORDS = {
    level1: [
      {
        id: "l1-triad",
        name: "Sunlit Triad",
        sequence: ["C4", "E4", "G4"],
        maxGapSeconds: 6,
      },
      {
        id: "l1-arch",
        name: "Arch Echo",
        sequence: ["E4", "G4", "A4"],
        maxGapSeconds: 6,
      },
    ],
    level2: [
      {
        id: "l2-dome",
        name: "Dome Resonance",
        sequence: ["C4", "F4", "A4", "C5"],
        maxGapSeconds: 5,
      },
      {
        id: "l2-crown",
        name: "Carillon Crown",
        sequence: ["F4", "G4", "C5"],
        maxGapSeconds: 5,
      },
    ],
  };

  global.FrescoChordConfig = {
    LEVEL_CHORDS,
    getLevelChords(levelKey) {
      return LEVEL_CHORDS[levelKey] || LEVEL_CHORDS.level1;
    },
  };
})(window);
