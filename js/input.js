(function (global) {
  "use strict";

  const PREVENT_SCROLL_CODES = new Set([
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "Space",
  ]);

  function isLeft(code) {
    return code === "ArrowLeft" || code === "KeyA";
  }

  function isRight(code) {
    return code === "ArrowRight" || code === "KeyD";
  }

  function isJump(code) {
    return code === "Space" || code === "ArrowUp";
  }

  function isInteract(code) {
    return code === "KeyE";
  }

  function createInput(targetCanvas) {
    const keys = new Set();
    let jumpQueued = false;
    let interactQueued = false;
    let pointerPos = null;

    function onKeyDown(e) {
      // Do not hijack browser shortcuts with Ctrl/Meta/Alt
      if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
      }

      if (PREVENT_SCROLL_CODES.has(e.code)) {
        e.preventDefault();
      }

      // Prevent repeated keydown events from triggering unintended actions
      if (!e.repeat && !keys.has(e.code)) {
        if (isJump(e.code)) {
          jumpQueued = true;
        }
        if (isInteract(e.code)) {
          interactQueued = true;
        }
      }

      keys.add(e.code);
    }

    function onKeyUp(e) {
      if (PREVENT_SCROLL_CODES.has(e.code)) {
        e.preventDefault();
      }
      keys.delete(e.code);
    }

    function onMouseDown(e) {
      // Only handle primary (left) mouse button clicks
      if (e.button !== 0) {
        return;
      }
      if (targetCanvas) {
        const rect = targetCanvas.getBoundingClientRect();
        pointerPos = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        };
      }
      interactQueued = true;
    }

    function onBlur() {
      keys.clear();
      jumpQueued = false;
      interactQueued = false;
    }

    window.addEventListener("keydown", onKeyDown, { passive: false });
    window.addEventListener("keyup", onKeyUp, { passive: false });
    window.addEventListener("blur", onBlur);

    if (targetCanvas) {
      targetCanvas.addEventListener("mousedown", onMouseDown);
    }

    return {
      isLeftHeld() {
        return keys.has("ArrowLeft") || keys.has("KeyA");
      },
      isRightHeld() {
        return keys.has("ArrowRight") || keys.has("KeyD");
      },
      getMoveDir() {
        const left = this.isLeftHeld() ? 1 : 0;
        const right = this.isRightHeld() ? 1 : 0;
        return right - left;
      },
      consumeJump() {
        const q = jumpQueued;
        jumpQueued = false;
        return q;
      },
      consumeInteract() {
        const q = interactQueued;
        interactQueued = false;
        return q;
      },
      consumePointerPos() {
        const p = pointerPos;
        pointerPos = null;
        return p;
      },
      hasActiveKey(code) {
        return keys.has(code);
      },
      destroy() {
        window.removeEventListener("keydown", onKeyDown);
        window.removeEventListener("keyup", onKeyUp);
        window.removeEventListener("blur", onBlur);
        if (targetCanvas) {
          targetCanvas.removeEventListener("mousedown", onMouseDown);
        }
      },
    };
  }

  global.FrescoInput = {
    create: createInput,
    isLeft,
    isRight,
    isJump,
    isInteract,
  };
})(window);
