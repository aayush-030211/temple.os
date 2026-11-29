import { HandFrame, JjkTechniqueType } from "./handTracker";
import { useWindowStore } from "@/stores/useWindowStore";
import { useHostileStore } from "@/stores/useHostileStore";
import { TOPBAR_HEIGHT } from "@/lib/constants";
import { soundManager } from "@/lib/sound";

export interface KineticCursorState {
  visible: boolean;
  x: number;
  y: number;
  isPinching: boolean;
  isRightPinching: boolean;
  isScrolling: boolean;
  hoverClickable: boolean;
  handsCount: number;
  totalFingers: number;
  secondaryCursor: { visible: boolean; x: number; y: number } | null;
  isCastingPower: boolean;
  jjkTech: JjkTechniqueType;
  deniedAt: number;
  lastGestureLabel: string;
}

const JJK_LABELS: Record<JjkTechniqueType, string> = {
  neutral: "NEUTRAL",
  void: "INFINITE VOID",
  purple: "HOLLOW PURPLE",
  red: "RED",
  shrine: "MALEVOLENT SHRINE",
};

const INTERACTIVE_SELECTOR =
  "button, a, input, textarea, select, label, [role='button'], [data-app-id]";

function dispatchPointerAndMouse(
  target: EventTarget | null,
  pointerTypeName: string,
  mouseTypeName: string,
  px: number,
  py: number,
  button: number,
  buttons: number
) {
  if (!target || typeof window === "undefined") return;
  const init: MouseEventInit = {
    bubbles: true,
    cancelable: true,
    view: window,
    clientX: px,
    clientY: py,
    screenX: px,
    screenY: py,
    button,
    buttons,
  };
  if (typeof PointerEvent !== "undefined") {
    target.dispatchEvent(
      new PointerEvent(pointerTypeName, {
        ...init,
        pointerId: 1,
        pointerType: "mouse",
        isPrimary: true,
      })
    );
  }
  target.dispatchEvent(new MouseEvent(mouseTypeName, init));
}

function setRangeSliderFromX(slider: HTMLInputElement, clientX: number): void {
  const rect = slider.getBoundingClientRect();
  if (rect.width <= 0) return;
  const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  const min = parseFloat(slider.min || "0");
  const max = parseFloat(slider.max || "100");
  const step = parseFloat(slider.step || "1");
  let nextVal = min + ratio * (max - min);
  if (Number.isFinite(step) && step > 0) {
    nextVal = Math.round(nextVal / step) * step;
  }
  nextVal = Math.max(min, Math.min(max, nextVal));

  const nativeSetter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  )?.set;
  nativeSetter?.call(slider, String(nextVal));
  slider.dispatchEvent(new Event("input", { bubbles: true }));
  slider.dispatchEvent(new Event("change", { bubbles: true }));
}

function findScrollableContainer(start: Element | null): HTMLElement | null {
  let curr: Element | null = start;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    if (curr instanceof HTMLElement) {
      const style = window.getComputedStyle(curr);
      const overflowY = style.overflowY;
      if (
        (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
        curr.scrollHeight > curr.clientHeight + 4
      ) {
        return curr;
      }
    }
    curr = curr.parentElement;
  }
  return null;
}

export class GestureBridge {
  private wasPinching = false;
  private wasRightPinching = false;
  private dragWindowId: string | null = null;
  private dragOffset = { x: 0, y: 0 };

  private pinchDownPos = { x: 0, y: 0 };
  private pinchDownRawTarget: Element | null = null;
  private pinchDownInteractive: HTMLElement | null = null;
  private activeRangeSlider: HTMLInputElement | null = null;
  private lastClickPos = { x: 0, y: 0 };
  private lastClickAt = 0;

  private rightDownPos = { x: 0, y: 0 };
  private rightDownAt = 0;
  private rightLastY = 0;
  private isRightScrolling = false;

  private lastHoverTarget: Element | null = null;
  private lastHoverPos = { x: -1, y: -1 };

  private deniedAt = 0;
  private lastGestureLabel = "";

  public reset(): void {
    this.wasPinching = false;
    this.wasRightPinching = false;
    this.dragWindowId = null;
    this.pinchDownRawTarget = null;
    this.pinchDownInteractive = null;
    this.activeRangeSlider = null;
    this.isRightScrolling = false;
    this.lastHoverTarget = null;
  }

  public processFrame(frame: HandFrame): KineticCursorState {
    if (!frame.detected || typeof window === "undefined") {
      this.reset();
      return {
        visible: false,
        x: 0,
        y: 0,
        isPinching: false,
        isRightPinching: false,
        isScrolling: false,
        hoverClickable: false,
        handsCount: 0,
        totalFingers: 0,
        secondaryCursor: null,
        isCastingPower: false,
        jjkTech: "neutral",
        deniedAt: this.deniedAt,
        lastGestureLabel: this.lastGestureLabel,
      };
    }

    const px = frame.cursor.x * window.innerWidth;
    const py = frame.cursor.y * window.innerHeight;
    const hostile = useHostileStore.getState();
    const winStore = useWindowStore.getState();

    const secondaryHand = frame.hands.find(
      (h) =>
        h.cursor.x !== frame.cursor.x ||
        h.cursor.y !== frame.cursor.y ||
        (frame.hands.length > 1 && h.handedness !== frame.handedness)
    );
    const secondaryCursor =
      frame.hands.length > 1 && secondaryHand
        ? {
            visible: true,
            x: secondaryHand.cursor.x * window.innerWidth,
            y: secondaryHand.cursor.y * window.innerHeight,
          }
        : null;

    // Hostile Lockdown Guard: block all mouse, WM gesture, and reaction events cleanly
    if (hostile.lockdown) {
      const attempted =
        (frame.isPinching && !this.wasPinching) ||
        (frame.isRightPinching && !this.wasRightPinching) ||
        frame.gesture !== null;
      if (attempted) {
        this.deniedAt = Date.now();
        this.lastGestureLabel = "DENIED (LOCKED)";
        hostile.triggerRejectionPulse();
        soundManager.playError();
      }
      this.wasPinching = frame.isPinching;
      this.wasRightPinching = frame.isRightPinching;
      this.dragWindowId = null;
      this.pinchDownRawTarget = null;
      this.pinchDownInteractive = null;
      this.activeRangeSlider = null;
      this.isRightScrolling = false;

      return {
        visible: true,
        x: px,
        y: py,
        isPinching: frame.isPinching,
        isRightPinching: frame.isRightPinching,
        isScrolling: false,
        hoverClickable: false,
        handsCount: frame.hands.length,
        totalFingers: frame.totalFingers,
        secondaryCursor,
        isCastingPower: false,
        jjkTech: "neutral",
        deniedAt: this.deniedAt,
        lastGestureLabel: this.lastGestureLabel,
      };
    }

    // JJK Cursed Technique mode: prioritize 1:1 SAT0RU hand signs cleanly without desktop click interference
    if (hostile.reactionsEnabled && hostile.powerMode === "jjk") {
      this.reset();
      const jjkTech = frame.jjkTech;
      this.lastGestureLabel = JJK_LABELS[jjkTech];
      return {
        visible: false,
        x: px,
        y: py,
        isPinching: false,
        isRightPinching: false,
        isScrolling: false,
        hoverClickable: false,
        handsCount: frame.hands.length,
        totalFingers: frame.totalFingers,
        secondaryCursor: null,
        isCastingPower: jjkTech !== "neutral",
        jjkTech,
        deniedAt: this.deniedAt,
        lastGestureLabel: this.lastGestureLabel,
      };
    }

    // PuzzleCam Photobooth mode: suppress desktop window clicks while 2-hand framing/pinching puzzles run
    if (hostile.reactionsEnabled && hostile.powerMode === "puzzle") {
      this.reset();
      const bothPinching =
        frame.hands.length >= 2 && frame.hands[0].isPinching && frame.hands[1].isPinching;
      const anyPinching = frame.hands.some((h) => h.isPinching);
      const anyFist = frame.hands.some((h) => h.isClosedFist);
      this.lastGestureLabel = bothPinching
        ? "PUZZLE LOCK"
        : anyPinching
        ? "PUZZLE PINCH"
        : anyFist
        ? "PUZZLE FIST"
        : "PUZZLE CAM";
      return {
        visible: false,
        x: px,
        y: py,
        isPinching: false,
        isRightPinching: false,
        isScrolling: false,
        hoverClickable: false,
        handsCount: frame.hands.length,
        totalFingers: frame.totalFingers,
        secondaryCursor: null,
        isCastingPower: anyPinching || frame.hands.length >= 2,
        jjkTech: "neutral",
        deniedAt: this.deniedAt,
        lastGestureLabel: this.lastGestureLabel,
      };
    }

    const targetEl = this.resolveElementAt(px, py);
    const interactiveEl = targetEl?.closest(INTERACTIVE_SELECTOR) as HTMLElement | null;
    const hoverClickable = Boolean(
      interactiveEl ||
        (targetEl instanceof HTMLElement &&
          (targetEl.classList.contains("cursor-pointer") ||
            Boolean(targetEl.closest(".cursor-pointer"))))
    );
    const hit = this.hitTest(px, py);

    // 1. Virtual Mouse Hover (`pointerover` / `pointermove` / `mousemove`, enabling Dock magnification & app hover)
    this.syncHover(
      targetEl,
      px,
      py,
      frame.isPinching ? 1 : frame.isRightPinching ? 2 : 0
    );

    // 2. Primary Index Pinch -> Full Mouse Left-Click, Double-Click, Control Drag, Range Slider Scrub, or Titlebar Drag
    if (frame.isPinching && !this.wasPinching) {
      this.pinchDownPos = { x: px, y: py };
      this.pinchDownRawTarget = targetEl;
      this.pinchDownInteractive = interactiveEl;

      const onTitleBar = Boolean(targetEl?.closest(".smoked-glass-titlebar"));

      if (onTitleBar && !interactiveEl && hit.windowId) {
        const win = winStore.windows.find((w) => w.id === hit.windowId);
        if (win && !win.isMaximized) {
          winStore.focusWindow(win.id);
          this.dragWindowId = win.id;
          this.dragOffset = { x: px - win.position.x, y: py - win.position.y };
          this.lastGestureLabel = "DRAG WINDOW";
        }
      } else {
        if (hit.windowId) {
          winStore.focusWindow(hit.windowId);
        }
        if (
          interactiveEl instanceof HTMLInputElement &&
          interactiveEl.type === "range"
        ) {
          this.activeRangeSlider = interactiveEl;
          setRangeSliderFromX(interactiveEl, px);
          this.lastGestureLabel = "SCRUB SLIDER";
        } else {
          const downTarget = interactiveEl ?? targetEl;
          dispatchPointerAndMouse(downTarget, "pointerdown", "mousedown", px, py, 0, 1);
          this.lastGestureLabel = "PRESS";
        }
      }
    } else if (frame.isPinching && this.wasPinching) {
      if (this.dragWindowId) {
        const nextX = Math.max(0, Math.min(window.innerWidth - 120, px - this.dragOffset.x));
        const nextY = Math.max(
          TOPBAR_HEIGHT,
          Math.min(window.innerHeight - 100, py - this.dragOffset.y)
        );
        winStore.moveWindow(this.dragWindowId, { x: nextX, y: nextY });
      } else if (this.activeRangeSlider) {
        setRangeSliderFromX(this.activeRangeSlider, px);
      } else {
        dispatchPointerAndMouse(window, "pointermove", "mousemove", px, py, 0, 1);
      }
    } else if (!frame.isPinching && this.wasPinching) {
      const dist = Math.hypot(px - this.pinchDownPos.x, py - this.pinchDownPos.y);
      if (!this.dragWindowId && !this.activeRangeSlider) {
        const releaseRaw = this.pinchDownRawTarget ?? targetEl;
        const actionTarget =
          this.pinchDownInteractive ??
          (releaseRaw?.closest(".cursor-pointer") as HTMLElement | null) ??
          releaseRaw;

        dispatchPointerAndMouse(actionTarget, "pointerup", "mouseup", px, py, 0, 0);
        dispatchPointerAndMouse(window, "pointerup", "mouseup", px, py, 0, 0);

        if (dist < 44 && actionTarget) {
          if (
            actionTarget instanceof HTMLInputElement ||
            actionTarget instanceof HTMLTextAreaElement ||
            actionTarget instanceof HTMLSelectElement
          ) {
            actionTarget.focus();
          }

          if (actionTarget instanceof HTMLElement) {
            actionTarget.click();
          } else {
            actionTarget.dispatchEvent(
              new MouseEvent("click", {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: px,
                clientY: py,
                button: 0,
              })
            );
          }

          const now = Date.now();
          if (
            now - this.lastClickAt < 780 &&
            Math.hypot(px - this.lastClickPos.x, py - this.lastClickPos.y) < 44
          ) {
            actionTarget.dispatchEvent(
              new MouseEvent("dblclick", {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: px,
                clientY: py,
                button: 0,
              })
            );
            this.lastClickAt = 0;
            this.lastGestureLabel = "DOUBLE CLICK";
          } else {
            this.lastClickAt = now;
            this.lastClickPos = { x: px, y: py };
            this.lastGestureLabel = "CLICK";
          }
        }
      }
      this.dragWindowId = null;
      this.pinchDownRawTarget = null;
      this.pinchDownInteractive = null;
      this.activeRangeSlider = null;
    }
    this.wasPinching = frame.isPinching;

    // 3. Secondary Middle Pinch -> Right-Click (`contextmenu`) Tap or Smooth Wheel Scroll Drag
    if (frame.isRightPinching && !this.wasRightPinching) {
      this.rightDownPos = { x: px, y: py };
      this.rightDownAt = Date.now();
      this.rightLastY = py;
      this.isRightScrolling = false;
    } else if (frame.isRightPinching && this.wasRightPinching) {
      const movedY = py - this.rightDownPos.y;
      if (!this.isRightScrolling && Math.abs(movedY) > 14) {
        this.isRightScrolling = true;
      }
      if (this.isRightScrolling) {
        const dy = py - this.rightLastY;
        this.rightLastY = py;
        const deltaY = -dy * 2.6;
        if (Math.abs(deltaY) > 0.5) {
          if (targetEl) {
            targetEl.dispatchEvent(
              new WheelEvent("wheel", {
                bubbles: true,
                cancelable: true,
                clientX: px,
                clientY: py,
                deltaY,
              })
            );
          }
          const scroller = findScrollableContainer(targetEl);
          if (scroller) {
            scroller.scrollBy({ top: deltaY, behavior: "auto" });
          }
          this.lastGestureLabel = deltaY > 0 ? "SCROLL DOWN" : "SCROLL UP";
        }
      }
    } else if (!frame.isRightPinching && this.wasRightPinching) {
      const elapsed = Date.now() - this.rightDownAt;
      const dist = Math.hypot(px - this.rightDownPos.x, py - this.rightDownPos.y);
      if (!this.isRightScrolling && elapsed < 520 && dist < 24) {
        const ctxTarget = targetEl ?? document.body;
        ctxTarget.dispatchEvent(
          new MouseEvent("contextmenu", {
            bubbles: true,
            cancelable: true,
            view: window,
            clientX: px,
            clientY: py,
            screenX: px,
            screenY: py,
            button: 2,
            buttons: 0,
          })
        );
        soundManager.playClick();
        this.lastGestureLabel = "RIGHT CLICK";
      }
      this.isRightScrolling = false;
    }
    this.wasRightPinching = frame.isRightPinching;

    // 4. Discrete Window Management Gestures (swipe, spread, crush)
    if (frame.gesture) {
      const activeWin = this.resolveTargetWindow(hit.windowId);
      if (frame.gesture.type === "swipe-left" || frame.gesture.type === "swipe-right") {
        const visibleWins = winStore.windows.filter((w) => !w.isMinimized);
        if (visibleWins.length > 1) {
          const sorted = [...visibleWins].sort((a, b) => a.zIndex - b.zIndex);
          const nextToFocus =
            frame.gesture.type === "swipe-right" ? sorted[0] : sorted[sorted.length - 2];
          if (nextToFocus) {
            winStore.focusWindow(nextToFocus.id);
            soundManager.playClick();
          }
        } else if (activeWin) {
          winStore.minimizeWindow(activeWin.id);
          soundManager.playClick();
        }
        this.lastGestureLabel = frame.gesture.type.toUpperCase();
      } else if (!hostile.reactionsEnabled && frame.gesture.type === "spread" && activeWin) {
        winStore.toggleMaximize(activeWin.id);
        soundManager.playClick();
        this.lastGestureLabel = "EXPAND";
      } else if (!hostile.reactionsEnabled && frame.gesture.type === "crush" && activeWin) {
        winStore.closeWindow(activeWin.id);
        this.lastGestureLabel = "CLOSE";
      }
    }

    let isCastingPower = false;
    if (hostile.reactionsEnabled) {
      const rightPower = frame.hands.some((h) => h.slot === "right" && h.isNarutoOpen);
      const leftPower = frame.hands.some((h) => h.slot === "left" && h.isNarutoOpen);
      isCastingPower = rightPower || leftPower;
      if (rightPower && leftPower) {
        this.lastGestureLabel = "NARUTO + SASUKE";
      } else if (rightPower) {
        this.lastGestureLabel = "NARUTO";
      } else if (leftPower) {
        this.lastGestureLabel = "SASUKE";
      }
    }

    return {
      visible: true,
      x: px,
      y: py,
      isPinching: frame.isPinching,
      isRightPinching: frame.isRightPinching,
      isScrolling: this.isRightScrolling,
      hoverClickable,
      handsCount: frame.hands.length,
      totalFingers: frame.totalFingers,
      secondaryCursor,
      isCastingPower,
      jjkTech: "neutral",
      deniedAt: this.deniedAt,
      lastGestureLabel: this.lastGestureLabel,
    };
  }

  private resolveElementAt(px: number, py: number): Element | null {
    if (typeof document === "undefined") return null;
    const els = document.elementsFromPoint(px, py);
    for (const el of els) {
      // Accept BOTH HTML and SVG elements so icon buttons never fall through
      if (!el.closest("[data-hand-cursor]")) {
        return el;
      }
    }
    return null;
  }

  private syncHover(
    target: Element | null,
    px: number,
    py: number,
    buttons: number
  ): void {
    const movedEnough =
      Math.hypot(px - this.lastHoverPos.x, py - this.lastHoverPos.y) >= 1.5;

    if (target !== this.lastHoverTarget) {
      if (this.lastHoverTarget) {
        dispatchPointerAndMouse(
          this.lastHoverTarget,
          "pointerout",
          "mouseout",
          px,
          py,
          0,
          buttons
        );
      }
      if (target) {
        dispatchPointerAndMouse(target, "pointerover", "mouseover", px, py, 0, buttons);
      }
      this.lastHoverTarget = target;
    }

    if (movedEnough) {
      this.lastHoverPos = { x: px, y: py };
      if (target) {
        dispatchPointerAndMouse(target, "pointermove", "mousemove", px, py, 0, buttons);
      }
    }
  }

  private hitTest(px: number, py: number): { windowId: string | null; appId: string | null } {
    if (typeof document === "undefined") return { windowId: null, appId: null };
    const els = document.elementsFromPoint(px, py);
    for (const el of els) {
      if (el.closest("[data-hand-cursor]")) continue;
      const winEl = el.closest("[data-window-id]") as HTMLElement | null;
      if (winEl?.dataset.windowId) {
        return { windowId: winEl.dataset.windowId, appId: null };
      }
      const appEl = el.closest("[data-app-id]") as HTMLElement | null;
      if (appEl?.dataset.appId) {
        return { windowId: null, appId: appEl.dataset.appId };
      }
    }
    return { windowId: null, appId: null };
  }

  private resolveTargetWindow(hoveredId: string | null) {
    const wins = useWindowStore.getState().windows;
    if (hoveredId) {
      const hovered = wins.find((w) => w.id === hoveredId);
      if (hovered) return hovered;
    }
    const visible = wins.filter((w) => !w.isMinimized);
    if (visible.length === 0) return null;
    return [...visible].sort((a, b) => b.zIndex - a.zIndex)[0];
  }
}
