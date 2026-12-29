(function (global) {
  "use strict";

  const STORAGE_KEY = "fresco_carillon_save_v1";
  const VALID_LEVELS = new Set(["level1", "level2"]);

  function defaultProgress() {
    return {
      unlockedLevels: ["level1"],
      completedLevels: [],
    };
  }

  function sanitizeProgress(raw) {
    if (!raw || typeof raw !== "object") {
      return defaultProgress();
    }

    const unlockedSet = new Set(["level1"]);
    if (Array.isArray(raw.unlockedLevels)) {
      for (let i = 0; i < raw.unlockedLevels.length; i++) {
        const key = raw.unlockedLevels[i];
        if (typeof key === "string" && VALID_LEVELS.has(key)) {
          unlockedSet.add(key);
        }
      }
    }

    const completedSet = new Set();
    if (Array.isArray(raw.completedLevels)) {
      for (let i = 0; i < raw.completedLevels.length; i++) {
        const key = raw.completedLevels[i];
        if (typeof key === "string" && VALID_LEVELS.has(key)) {
          completedSet.add(key);
          unlockedSet.add(key);
        }
      }
    }

    // Completing level1 always guarantees level2 is unlocked
    if (completedSet.has("level1")) {
      unlockedSet.add("level2");
    }

    return {
      unlockedLevels: Array.from(unlockedSet),
      completedLevels: Array.from(completedSet),
    };
  }

  function loadProgress(storage) {
    const store = storage || (typeof global.localStorage !== "undefined" ? global.localStorage : null);
    if (!store) return defaultProgress();

    try {
      const text = store.getItem(STORAGE_KEY);
      if (!text) return defaultProgress();
      const parsed = JSON.parse(text);
      return sanitizeProgress(parsed);
    } catch (_err) {
      // Safely recover from corrupted JSON or restricted storage
      return defaultProgress();
    }
  }

  function saveProgress(progress, storage) {
    const store = storage || (typeof global.localStorage !== "undefined" ? global.localStorage : null);
    if (!store) return false;

    try {
      const clean = sanitizeProgress(progress);
      store.setItem(STORAGE_KEY, JSON.stringify(clean));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function completeLevel(progress, levelKey, storage) {
    const clean = sanitizeProgress(progress);
    if (!VALID_LEVELS.has(levelKey)) return clean;

    if (!clean.completedLevels.includes(levelKey)) {
      clean.completedLevels.push(levelKey);
    }
    if (levelKey === "level1" && !clean.unlockedLevels.includes("level2")) {
      clean.unlockedLevels.push("level2");
    }

    saveProgress(clean, storage);
    return clean;
  }

  function isUnlocked(progress, levelKey) {
    return Boolean(progress && Array.isArray(progress.unlockedLevels) && progress.unlockedLevels.includes(levelKey));
  }

  function isCompleted(progress, levelKey) {
    return Boolean(progress && Array.isArray(progress.completedLevels) && progress.completedLevels.includes(levelKey));
  }

  function resetProgress(storage) {
    const fresh = defaultProgress();
    const store = storage || (typeof global.localStorage !== "undefined" ? global.localStorage : null);
    if (store) {
      try {
        store.removeItem(STORAGE_KEY);
      } catch (_err) {
        // Ignore storage removal errors
      }
    }
    return fresh;
  }

  global.FrescoProgress = {
    STORAGE_KEY,
    defaultProgress,
    sanitizeProgress,
    load: loadProgress,
    save: saveProgress,
    completeLevel,
    isUnlocked,
    isCompleted,
    reset: resetProgress,
  };
})(window);
