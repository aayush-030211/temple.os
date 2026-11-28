import { LandmarkSmoother, Point3D } from "./oneEuroFilter";

export type HandGestureEvent =
  | { type: "swipe-left" }
  | { type: "swipe-right" }
  | { type: "spread" }
  | { type: "crush" };

export type JjkTechniqueType = "neutral" | "void" | "purple" | "red" | "shrine";

export interface FingerStates {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
}

export interface SingleHandFrame {
  slot: "left" | "right";
  handedness: string;
  landmarks: Point3D[]; // 21 smoothed landmarks (mirrored X for screen)
  fingers: FingerStates;
  extendedCount: number; // 0..5
  cursor: { x: number; y: number }; // normalized 0..1 active viewport space
  isPinching: boolean; // thumb + index (Left click / drag)
  isRightPinching: boolean; // thumb + middle (Right click / wheel scroll)
  isOpenPalm: boolean;
  isNarutoOpen: boolean; // 3+ extended tips per naruto checkOpen()
  jjkTechnique: JjkTechniqueType;
  isClosedFist: boolean;
  isPeace: boolean;
  isThumbsUp: boolean;
  isThumbsDown: boolean;
  isRockOn: boolean;
}

export interface HandFrame {
  detected: boolean;
  landmarks: Point3D[]; // primary hand landmarks (backward-compatible)
  cursor: { x: number; y: number }; // normalized 0..1 primary pointer coords
  isPinching: boolean;
  isRightPinching: boolean;
  isOpenPalm: boolean;
  isClosedFist: boolean;
  gesture: HandGestureEvent | null;
  handedness?: string;
  hands: SingleHandFrame[];
  totalFingers: number; // 0..10 extended fingers across both hands
  jjkTech: JjkTechniqueType;
}

type FrameCallback = (frame: HandFrame) => void;
type ErrorCallback = (message: string) => void;

const MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const LOCAL_WASM_PATH = "/mediapipe/wasm";
const CDN_WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

function dist2D(a: Point3D, b: Point3D): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

/**
 * Maps central webcam coordinates (0.12..0.88) across full 0..1 screen bounds
 * so every OS corner (TopBar, Dock, bottom pills) stays comfortable to reach.
 */
function mapActiveZone(v: number, min = 0.12, max = 0.88): number {
  return clamp01((v - min) / (max - min));
}

export interface FingerAnalysis {
  fingers: FingerStates;
  extendedCount: number;
  handSize: number;
  pinchRatio: number;
  middlePinchRatio: number;
  isOpenPalm: boolean;
  isNarutoOpen: boolean;
  isClosedFist: boolean;
  isPeace: boolean;
  isThumbsUp: boolean;
  isThumbsDown: boolean;
  isRockOn: boolean;
}

/**
 * Exact open-hand detector from gprem09/naruto:
 * counts how many of the 4 fingers [index, middle, ring, pinky] have tips farther
 * from the wrist than their PIP joints; triggers at >= 3.
 */
export function checkNarutoOpenPalm(lm: Point3D[]): boolean {
  const wrist = lm[0];
  const tips = [8, 12, 16, 20];
  const pips = [6, 10, 14, 18];
  let count = 0;
  for (let i = 0; i < tips.length; i++) {
    if (dist2D(lm[tips[i]], wrist) > dist2D(lm[pips[i]], wrist)) {
      count++;
    }
  }
  return count >= 3;
}

export function classifyHandPose(
  lm: Point3D[],
  isPinching: boolean,
  isRightPinching: boolean
): FingerAnalysis {
  const wrist = lm[0];
  const thumbMcp = lm[2];
  const thumbIp = lm[3];
  const thumbTip = lm[4];
  const indexMcp = lm[5];
  const indexTip = lm[8];
  const middleMcp = lm[9];
  const middleTip = lm[12];
  const pinkyMcp = lm[17];

  const handSize = Math.max(0.05, dist2D(wrist, middleMcp));
  const pinchRatio = dist2D(thumbTip, indexTip) / handSize;
  const middlePinchRatio = dist2D(thumbTip, middleTip) / handSize;

  const isFingerUp = (tipIdx: number, pipIdx: number, mcpIdx: number) => {
    const dTip = dist2D(lm[tipIdx], wrist);
    const dPip = dist2D(lm[pipIdx], wrist);
    const dMcp = dist2D(lm[mcpIdx], wrist);
    return dTip > dPip * 1.1 && dTip > dMcp * 1.24;
  };

  const thumbSpread =
    dist2D(thumbTip, pinkyMcp) > dist2D(thumbIp, pinkyMcp) * 1.08 &&
    dist2D(thumbTip, indexMcp) / handSize > 0.44;
  const index = isFingerUp(8, 6, 5);
  const middle = isFingerUp(12, 10, 9);
  const ring = isFingerUp(16, 14, 13);
  const pinky = isFingerUp(20, 18, 17);

  const fingers: FingerStates = {
    thumb: thumbSpread,
    index,
    middle,
    ring,
    pinky,
  };

  const extendedCount =
    (thumbSpread ? 1 : 0) +
    (index ? 1 : 0) +
    (middle ? 1 : 0) +
    (ring ? 1 : 0) +
    (pinky ? 1 : 0);

  const fourFingersAvgDist =
    (dist2D(lm[8], wrist) +
      dist2D(lm[12], wrist) +
      dist2D(lm[16], wrist) +
      dist2D(lm[20], wrist)) /
    4;

  const isOpenPalm =
    index && middle && ring && pinky && !isPinching && !isRightPinching;
  const isNarutoOpen =
    checkNarutoOpenPalm(lm) && !isPinching && !isRightPinching;
  const isClosedFist =
    !index &&
    !middle &&
    !ring &&
    !pinky &&
    fourFingersAvgDist / handSize < 1.18 &&
    !isPinching &&
    !isRightPinching;

  const isPeace =
    index && middle && !ring && !pinky && !isPinching && !isRightPinching;
  const thumbDeltaY = thumbTip.y - thumbMcp.y;
  const thumbOnly = thumbSpread && !index && !middle && !ring && !pinky && !isPinching && !isRightPinching;
  const isThumbsUp = thumbOnly && thumbDeltaY < -handSize * 0.35;
  const isThumbsDown = thumbOnly && thumbDeltaY > handSize * 0.35;
  const isRockOn = index && pinky && !middle && !ring && !isPinching;

  return {
    fingers,
    extendedCount,
    handSize,
    pinchRatio,
    middlePinchRatio,
    isOpenPalm,
    isNarutoOpen,
    isClosedFist,
    isPeace,
    isThumbsUp,
    isThumbsDown,
    isRockOn,
  };
}

/**
 * Classifies SAT0RU / JJK hand signs robustly (scale-invariant):
 * - Hollow Purple: thumb + index pinch
 * - Malevolent Shrine: 4-5 finger open hand
 * - Infinite Void: index + middle extended/crossed (Gojo domain sign)
 * - Reverse Cursed Technique Red: index finger pointing up
 */
export function detectJjkTechnique(
  lm: Point3D[],
  pose: FingerAnalysis
): JjkTechniqueType {
  const indexReach = dist2D(lm[8], lm[0]);
  const middleReach = Math.max(0.01, dist2D(lm[12], lm[0]));
  const pinchOutward = !pose.isClosedFist || indexReach > middleReach * 1.28;
  if (pinchOutward && (pose.pinchRatio < 0.38 || dist2D(lm[8], lm[4]) < 0.042)) {
    return "purple";
  }
  const { index, middle, ring, pinky } = pose.fingers;
  if (index && middle && ring && pinky) {
    return "shrine";
  }
  if (index && middle && !ring && !pinky) {
    return "void";
  }
  if (index && !middle && !ring && !pinky) {
    return "red";
  }
  return "neutral";
}

export function detectTwoHandHeart(a: SingleHandFrame, b: SingleHandFrame): boolean {
  if (a.isClosedFist || b.isClosedFist) return false;
  const thumbDist = dist2D(a.landmarks[4], b.landmarks[4]);
  const indexDist = dist2D(a.landmarks[8], b.landmarks[8]);
  const archUp =
    a.landmarks[8].y < a.landmarks[4].y && b.landmarks[8].y < b.landmarks[4].y;
  return thumbDist < 0.14 && indexDist < 0.14 && archUp;
}

class HandSlotTracker {
  public smoother = new LandmarkSmoother(21, 2.0, 0.09);
  public isPinching = false;
  public isRightPinching = false;
  public lastWristPos: { x: number; y: number } | null = null;
  public prevPalmPos: { x: number; y: number } | null = null;
  public pinchAnchor: { x: number; y: number } | null = null;
  public pinchSnapUntil = 0;
  public lastPinchEndedAt = 0;
  public wristHistory: Array<{ x: number; t: number }> = [];
  public openPalmSince: number | null = null;
  public lastOpenPalmSeenAt = 0;
  public spreadFiredForHold = false;
  public powerActive = false;
  public powerHoldSince: number | null = null;
  public lastPowerSustainAt = 0;

  public reset(): void {
    this.smoother.reset();
    this.isPinching = false;
    this.isRightPinching = false;
    this.lastWristPos = null;
    this.prevPalmPos = null;
    this.pinchAnchor = null;
    this.pinchSnapUntil = 0;
    this.lastPinchEndedAt = 0;
    this.wristHistory = [];
    this.openPalmSince = null;
    this.lastOpenPalmSeenAt = 0;
    this.spreadFiredForHold = false;
    this.powerActive = false;
    this.powerHoldSince = null;
    this.lastPowerSustainAt = 0;
  }
}

export class HandTracker {
  private landmarker: import("@mediapipe/tasks-vision").HandLandmarker | null = null;
  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private running = false;
  private lastInferAt = 0;
  private lastInferTs = 0;
  private lastVideoTime = -1;
  private readonly minInferIntervalMs = 15; // up to ~60fps fluent tracking

  private slots: Record<"left" | "right", HandSlotTracker> = {
    left: new HandSlotTracker(),
    right: new HandSlotTracker(),
  };
  private primarySlot: "left" | "right" | null = null;

  private lastSwipeAt = 0;
  private lastSpreadAt = 0;
  private lastCrushAt = 0;
  private jjkCommitted: JjkTechniqueType = "neutral";
  private jjkCandidate: { tech: JjkTechniqueType; since: number } | null = null;

  public async start(onFrame: FrameCallback, onError: ErrorCallback): Promise<boolean> {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      onError("Webcam API unavailable in this browser");
      return false;
    }

    this.running = true;
    this.lastVideoTime = -1;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 60, min: 24 },
          facingMode: "user",
        },
        audio: false,
      });

      if (!this.running) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      this.stream = stream;
      const video = document.createElement("video");
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      video.srcObject = stream;
      await video.play();
      this.video = video;

      const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");

      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks(LOCAL_WASM_PATH);
      } catch {
        vision = await FilesetResolver.forVisionTasks(CDN_WASM_PATH);
      }

      const opts = {
        runningMode: "VIDEO" as const,
        numHands: 2,
        minHandDetectionConfidence: 0.55,
        minHandPresenceConfidence: 0.55,
        minTrackingConfidence: 0.55,
      };

      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "GPU" },
          ...opts,
        });
      } catch {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
          ...opts,
        });
      }

      if (!this.running) {
        this.stop();
        return false;
      }

      const loop = (now: number) => {
        if (!this.running) return;
        this.rafId = requestAnimationFrame(loop);

        if (document.visibilityState === "hidden") return;
        if (!this.video || !this.landmarker || this.video.readyState < 2) return;
        if (now - this.lastInferAt < this.minInferIntervalMs) return;
        if (this.video.currentTime === this.lastVideoTime) return;

        this.lastVideoTime = this.video.currentTime;
        this.lastInferAt = now;
        const monotonicTs = Math.max(this.lastInferTs + 1, Math.round(now));
        this.lastInferTs = monotonicTs;
        try {
          const res = this.landmarker.detectForVideo(this.video, monotonicTs);
          const frame = this.processResult(res, monotonicTs);
          onFrame(frame);
        } catch (err) {
          console.warn("[HandTracker] Inference frame error:", err);
        }
      };

      this.rafId = requestAnimationFrame(loop);
      return true;
    } catch (err: unknown) {
      const msg =
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Webcam permission denied"
          : err instanceof Error
          ? err.message
          : "Failed to initialize webcam hand tracking";
      onError(msg);
      this.stop();
      return false;
    }
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.video) {
      this.video.srcObject = null;
      this.video = null;
    }
    if (this.landmarker) {
      try {
        this.landmarker.close();
      } catch {
        // ignore close errors
      }
      this.landmarker = null;
    }
    this.slots.left.reset();
    this.slots.right.reset();
    this.primarySlot = null;
    this.jjkCommitted = "neutral";
    this.jjkCandidate = null;
  }

  private processResult(
    res: import("@mediapipe/tasks-vision").HandLandmarkerResult,
    nowMs: number
  ): HandFrame {
    const rawHands = res.landmarks ?? [];
    if (rawHands.length === 0) {
      this.slots.left.reset();
      this.slots.right.reset();
      this.primarySlot = null;
      this.jjkCommitted = "neutral";
      this.jjkCandidate = null;
      return {
        detected: false,
        landmarks: [],
        cursor: { x: 0.5, y: 0.5 },
        isPinching: false,
        isRightPinching: false,
        isOpenPalm: false,
        isClosedFist: false,
        gesture: null,
        hands: [],
        totalFingers: 0,
        jjkTech: "neutral",
      };
    }

    // Assign stable left/right slots so smoothers never jump across frames
    const seenSlots = new Set<"left" | "right">();
    const analyzedHands: SingleHandFrame[] = [];

    for (let i = 0; i < Math.min(2, rawHands.length); i++) {
      const raw = rawHands[i];
      if (!raw || raw.length < 21) continue;

      const mirroredRaw: Point3D[] = raw.map((pt) => ({
        x: 1 - pt.x,
        y: pt.y,
        z: pt.z ?? 0,
      }));

      const rawLabel = (res.handedness?.[i]?.[0]?.categoryName ?? "").toLowerCase();
      // Mirroring selfie camera flips left/right side on screen cleanly
      let targetSlot: "left" | "right" =
        rawLabel === "left"
          ? "right"
          : rawLabel === "right"
          ? "left"
          : mirroredRaw[0].x >= 0.5
          ? "right"
          : "left";

      if (seenSlots.has(targetSlot)) {
        targetSlot = targetSlot === "right" ? "left" : "right";
      }
      seenSlots.add(targetSlot);

      const slotState = this.slots[targetSlot];
      const lm = slotState.smoother.smooth(mirroredRaw, nowMs);
      const wrist = lm[0];
      const indexTip = lm[8];
      slotState.lastWristPos = { x: wrist.x, y: wrist.y };

      // Preliminary ratios before hysteresis update
      const basePose = classifyHandPose(lm, slotState.isPinching, slotState.isRightPinching);

      // Left-click pinch hysteresis (thumb + index)
      if (!slotState.isPinching && basePose.pinchRatio < 0.37) {
        slotState.isPinching = true;
        slotState.pinchSnapUntil = nowMs + 170;
      } else if (slotState.isPinching && basePose.pinchRatio > 0.52) {
        slotState.isPinching = false;
        slotState.pinchAnchor = null;
        slotState.pinchSnapUntil = 0;
        slotState.lastPinchEndedAt = nowMs;
      }

      // Right-click / scroll pinch hysteresis (thumb + middle, only if not primary-pinching)
      if (!slotState.isRightPinching && !slotState.isPinching && basePose.middlePinchRatio < 0.35) {
        slotState.isRightPinching = true;
      } else if (slotState.isRightPinching && basePose.middlePinchRatio > 0.50) {
        slotState.isRightPinching = false;
        slotState.lastPinchEndedAt = nowMs;
      }

      const pose = classifyHandPose(lm, slotState.isPinching, slotState.isRightPinching);

      // Intentional power summon gate:
      // 1) Never trigger during or immediately after mouse clicks/scrolls (450ms cooldown)
      // 2) Require full 5-finger open palm held steadily ~260ms to ignite
      // 3) Sustain cleanly while >= 3 fingers open (with 120ms anti-flicker grace)
      const middleMcp = lm[9];
      const palmSpeed = slotState.prevPalmPos
        ? Math.hypot(middleMcp.x - slotState.prevPalmPos.x, middleMcp.y - slotState.prevPalmPos.y)
        : 0;
      slotState.prevPalmPos = { x: middleMcp.x, y: middleMcp.y };

      const inWorkCooldown =
        slotState.isPinching ||
        slotState.isRightPinching ||
        nowMs - slotState.lastPinchEndedAt < 450;

      if (inWorkCooldown) {
        slotState.powerActive = false;
        slotState.powerHoldSince = null;
      } else if (slotState.powerActive) {
        if (pose.isNarutoOpen) {
          slotState.lastPowerSustainAt = nowMs;
        } else if (nowMs - slotState.lastPowerSustainAt > 120) {
          slotState.powerActive = false;
          slotState.powerHoldSince = null;
        }
      } else {
        const isFullSpread =
          pose.isOpenPalm &&
          pose.fingers.thumb &&
          pose.pinchRatio > 0.56 &&
          pose.middlePinchRatio > 0.52;
        if (isFullSpread && palmSpeed < 0.045) {
          if (slotState.powerHoldSince === null) {
            slotState.powerHoldSince = nowMs;
          } else if (nowMs - slotState.powerHoldSince >= 260) {
            slotState.powerActive = true;
            slotState.lastPowerSustainAt = nowMs;
            slotState.powerHoldSince = null;
          }
        } else {
          slotState.powerHoldSince = null;
        }
      }

      // Cursor stabilization: freeze pointer briefly on pinch approach + initial click window so small UI targets stay locked
      const rawCursorX = mapActiveZone(indexTip.x);
      const rawCursorY = mapActiveZone(indexTip.y);
      let cursorX = rawCursorX;
      let cursorY = rawCursorY;

      if (pose.pinchRatio < 0.52 || slotState.isPinching) {
        if (!slotState.pinchAnchor) {
          slotState.pinchAnchor = { x: rawCursorX, y: rawCursorY };
        }
        const drift = Math.hypot(
          rawCursorX - slotState.pinchAnchor.x,
          rawCursorY - slotState.pinchAnchor.y
        );
        const insideLockWindow =
          nowMs < slotState.pinchSnapUntil || (!slotState.isPinching && drift < 0.036);
        if (insideLockWindow && drift < 0.065) {
          cursorX = slotState.pinchAnchor.x;
          cursorY = slotState.pinchAnchor.y;
        }
      } else {
        slotState.pinchAnchor = null;
      }

      analyzedHands.push({
        slot: targetSlot,
        handedness: targetSlot === "right" ? "Right" : "Left",
        landmarks: lm,
        fingers: pose.fingers,
        extendedCount: pose.extendedCount,
        cursor: { x: cursorX, y: cursorY },
        isPinching: slotState.isPinching,
        isRightPinching: slotState.isRightPinching,
        isOpenPalm: pose.isOpenPalm,
        isNarutoOpen: slotState.powerActive,
        jjkTechnique: detectJjkTechnique(lm, pose),
        isClosedFist: pose.isClosedFist,
        isPeace: pose.isPeace,
        isThumbsUp: pose.isThumbsUp,
        isThumbsDown: pose.isThumbsDown,
        isRockOn: pose.isRockOn,
      });
    }

    if (!seenSlots.has("left")) this.slots.left.reset();
    if (!seenSlots.has("right")) this.slots.right.reset();

    if (analyzedHands.length === 0) {
      return {
        detected: false,
        landmarks: [],
        cursor: { x: 0.5, y: 0.5 },
        isPinching: false,
        isRightPinching: false,
        isOpenPalm: false,
        isClosedFist: false,
        gesture: null,
        hands: [],
        totalFingers: 0,
        jjkTech: "neutral",
      };
    }

    // Maintain sticky primary pointer hand so bringing up a 2nd hand doesn't steal cursor
    if (!this.primarySlot || !seenSlots.has(this.primarySlot)) {
      this.primarySlot = seenSlots.has("right") ? "right" : analyzedHands[0].slot;
    }

    const primary =
      analyzedHands.find((h) => h.slot === this.primarySlot) ?? analyzedHands[0];
    const primaryTracker = this.slots[primary.slot];
    const wrist = primary.landmarks[0];

    let gesture: HandGestureEvent | null = null;

    // 1. Crush detection on primary hand (open palm -> closed fist within 420ms)
    if (primary.isOpenPalm) {
      primaryTracker.lastOpenPalmSeenAt = nowMs;
      if (primaryTracker.openPalmSince === null) {
        primaryTracker.openPalmSince = nowMs;
        primaryTracker.spreadFiredForHold = false;
      }
    } else {
      primaryTracker.openPalmSince = null;
      primaryTracker.spreadFiredForHold = false;
    }

    if (
      primary.isClosedFist &&
      nowMs - primaryTracker.lastOpenPalmSeenAt <= 420 &&
      nowMs - this.lastCrushAt > 950
    ) {
      this.lastCrushAt = nowMs;
      primaryTracker.lastOpenPalmSeenAt = 0;
      gesture = { type: "crush" };
    }

    // 2. Swipe detection (190ms wrist sweep while open-ish hand)
    primaryTracker.wristHistory.push({ x: wrist.x, t: nowMs });
    primaryTracker.wristHistory = primaryTracker.wristHistory.filter(
      (p) => nowMs - p.t <= 190
    );
    if (
      !gesture &&
      !primary.isPinching &&
      !primary.isRightPinching &&
      !primary.isClosedFist &&
      primaryTracker.wristHistory.length >= 2 &&
      nowMs - this.lastSwipeAt > 650
    ) {
      const oldest = primaryTracker.wristHistory[0];
      const dx = wrist.x - oldest.x;
      if (Math.abs(dx) > 0.24) {
        this.lastSwipeAt = nowMs;
        primaryTracker.wristHistory = [];
        gesture = { type: dx > 0 ? "swipe-right" : "swipe-left" };
      }
    }

    // 3. Open palm spread hold (> 380ms stationary open 5-finger palm)
    if (
      !gesture &&
      primary.isOpenPalm &&
      primary.fingers.thumb &&
      primaryTracker.openPalmSince !== null &&
      !primaryTracker.spreadFiredForHold &&
      nowMs - primaryTracker.openPalmSince > 380 &&
      nowMs - this.lastSpreadAt > 1100
    ) {
      const recentMove =
        primaryTracker.wristHistory.length >= 2
          ? Math.abs(wrist.x - primaryTracker.wristHistory[0].x)
          : 0;
      if (recentMove < 0.08) {
        primaryTracker.spreadFiredForHold = true;
        this.lastSpreadAt = nowMs;
        gesture = { type: "spread" };
      }
    }

    const totalFingers = analyzedHands.reduce((sum, h) => sum + h.extendedCount, 0);

    // Pick non-neutral JJK sign with fast 85ms stability filter so flicker never flashes
    const rawJjk: JjkTechniqueType =
      analyzedHands.find((h) => h.jjkTechnique !== "neutral")?.jjkTechnique ?? "neutral";
    if (rawJjk === this.jjkCommitted) {
      this.jjkCandidate = null;
    } else if (this.jjkCandidate?.tech !== rawJjk) {
      this.jjkCandidate = { tech: rawJjk, since: nowMs };
    } else if (nowMs - this.jjkCandidate.since >= 85) {
      this.jjkCommitted = rawJjk;
      this.jjkCandidate = null;
    }

    return {
      detected: true,
      landmarks: primary.landmarks,
      cursor: primary.cursor,
      isPinching: primary.isPinching,
      isRightPinching: primary.isRightPinching,
      isOpenPalm: primary.isOpenPalm,
      isClosedFist: primary.isClosedFist,
      gesture,
      handedness: primary.handedness,
      hands: analyzedHands,
      totalFingers,
      jjkTech: this.jjkCommitted,
    };
  }
}
