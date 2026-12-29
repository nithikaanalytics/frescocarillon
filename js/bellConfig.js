(function (global) {
  "use strict";

  // Bell layout configurations separated from rendering logic.
  // Coordinates are normalized (0..1 of viewport width/height) and positioned
  // near accessible platforms in the Renaissance dome interior.
  const LEVEL_BELL_CONFIGS = {
    level1: [
      {
        id: "bell-1",
        note: "C4",
        frequency: 261.63,
        x: 0.22,
        y: 0.68,
        w: 0.05,
        h: 0.09,
        pattern: "diamond",
        colors: { primary: "#e9d5b4", accent: "#b65a3f", trim: "#d4a24a" },
        active: true,
      },
      {
        id: "bell-2",
        note: "E4",
        frequency: 329.63,
        x: 0.42,
        y: 0.68,
        w: 0.052,
        h: 0.092,
        pattern: "rosette",
        colors: { primary: "#f6ebd5", accent: "#3c5a78", trim: "#f5dc93" },
        active: true,
      },
      {
        id: "bell-3",
        note: "G4",
        frequency: 392.0,
        x: 0.60,
        y: 0.68,
        w: 0.05,
        h: 0.09,
        pattern: "star",
        colors: { primary: "#f3e5cb", accent: "#5b7358", trim: "#f5dc93" },
        active: true,
      },
    ],
    level2: [
      {
        id: "l2-bell-1",
        note: "C4",
        frequency: 261.63,
        x: 0.09,
        y: 0.63,
        w: 0.046,
        h: 0.084,
        pattern: "star",
        colors: { primary: "#f3e5cb", accent: "#3c5a78", trim: "#f5dc93" },
        active: true,
      },
      {
        id: "l2-bell-2",
        note: "F4",
        frequency: 349.23,
        x: 0.29,
        y: 0.28,
        w: 0.044,
        h: 0.08,
        pattern: "diamond",
        colors: { primary: "#e9d5b4", accent: "#b65a3f", trim: "#d4a24a" },
        active: true,
      },
      {
        id: "l2-bell-3",
        note: "G4",
        frequency: 392.0,
        x: 0.476,
        y: 0.41,
        w: 0.052,
        h: 0.095,
        pattern: "rosette",
        colors: { primary: "#f6ebd5", accent: "#5b7358", trim: "#f5dc93" },
        active: true,
      },
      {
        id: "l2-bell-4",
        note: "A4",
        frequency: 440.0,
        x: 0.66,
        y: 0.28,
        w: 0.044,
        h: 0.08,
        pattern: "chevron",
        colors: { primary: "#e9d5b4", accent: "#823826", trim: "#d4a24a" },
        active: true,
      },
      {
        id: "l2-bell-5",
        note: "C5",
        frequency: 523.25,
        x: 0.86,
        y: 0.63,
        w: 0.046,
        h: 0.084,
        pattern: "wave",
        colors: { primary: "#f3e5cb", accent: "#b65a3f", trim: "#f5dc93" },
        active: true,
      },
    ],
  };

  global.FrescoBellConfig = {
    LEVEL_BELL_CONFIGS,
    getLevelConfig(levelKey) {
      return LEVEL_BELL_CONFIGS[levelKey] || LEVEL_BELL_CONFIGS.level1;
    },
  };
})(window);
