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

export type TrackerLifecycleStatus = "starting" | "loading_model" | "ready";
type FrameCallback = (frame: HandFrame) => void;
type ErrorCallback = (message: string) => void;
type StatusCallback = (status: TrackerLifecycleStatus) => void;

const LOCAL_MODEL_URL = "/mediapipe/models/hand_landmarker.task";
const REMOTE_MODEL_URL =
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const LOCAL_WASM_PATH = "/mediapipe/wasm";
const CDN_WASM_PATH = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

let cameraReleaseCooldownPromise: Promise<void> = Promise.resolve();

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

function formatCameraError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
      return "Camera permission denied — allow webcam access in browser";
    }
    if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
      return "No webcam detected on this device";
    }
    if (err.name === "NotReadableError" || err.name === "TrackStartError") {
      return "Webcam busy — close other camera apps and retry";
    }
    if (err.name === "OverconstrainedError") {
      return "Webcam format unsupported — retry";
    }
  }
  return err instanceof Error ? err.message : "Failed to initialize webcam hand tracking";
}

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
    dist2D(thumbTip, pinkyMcp) > dist2D(thumbIp, pinkyMcp) * 1.06 &&
    dist2D(thumbTip, indexMcp) / handSize > 0.38;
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
  private visionTasks: unknown = null;
  private handLandmarkerCtor:
    | typeof import("@mediapipe/tasks-vision").HandLandmarker
    | null = null;
  private activeDelegate: "GPU" | "CPU" = "GPU";
  private activeModelPath: string = LOCAL_MODEL_URL;
  private consecutiveInferErrors = 0;
  private switchingDelegate = false;

  private video: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private rafId: number | null = null;
  private running = false;
  private lastInferAt = 0;
  private lastInferTs = 0;
  private lastVideoTime = -1;
  private readonly minInferIntervalMs = 8; // yield per genuine camera frame (~60fps) without 16.6ms RAF beat skips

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

  private async openCameraStream(): Promise<MediaStream> {
    const attempts: MediaStreamConstraints[] = [
      {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 60 },
          facingMode: "user",
        },
        audio: false,
      },
      {
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      },
      { video: true, audio: false },
    ];

    let lastErr: unknown;
    for (let i = 0; i < attempts.length; i++) {
      try {
        return await withTimeout(
          navigator.mediaDevices.getUserMedia(attempts[i]),
          10000,
          "Webcam request timed out — check browser permission prompt"
        );
      } catch (err) {
        lastErr = err;
        const name = err instanceof DOMException ? err.name : "";
        if (name === "NotAllowedError" || name === "PermissionDeniedError") {
          throw err;
        }
        // Brief Windows DirectShow/MediaFoundation hardware release retry on NotReadableError
        if ((name === "NotReadableError" || name === "TrackStartError") && i < attempts.length - 1) {
          await new Promise((r) => setTimeout(r, 260));
        }
      }
    }
    throw lastErr;
  }

  private async waitForVideoFrameReady(video: HTMLVideoElement): Promise<void> {
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) return;
    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        video.removeEventListener("loadeddata", check);
        video.removeEventListener("playing", check);
        resolve();
      };
      const check = () => {
        if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
          done();
        }
      };
      const timer = setTimeout(done, 2500);
      video.addEventListener("loadeddata", check);
      video.addEventListener("playing", check);
      check();
    });
  }

  private async createLandmarkerWithFallback(
    vision: unknown,
    HandLandmarker: typeof import("@mediapipe/tasks-vision").HandLandmarker
  ): Promise<import("@mediapipe/tasks-vision").HandLandmarker> {
    const opts = {
      runningMode: "VIDEO" as const,
      numHands: 2,
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    };

    const candidates: Array<{ url: string; delegate: "GPU" | "CPU"; timeoutMs: number }> = [
      { url: LOCAL_MODEL_URL, delegate: "GPU", timeoutMs: 10000 },
      { url: LOCAL_MODEL_URL, delegate: "CPU", timeoutMs: 10000 },
      { url: REMOTE_MODEL_URL, delegate: "GPU", timeoutMs: 20000 },
      { url: REMOTE_MODEL_URL, delegate: "CPU", timeoutMs: 20000 },
    ];

    let lastErr: unknown;
    for (const c of candidates) {
      if (!this.running) throw new Error("Cancelled");
      try {
        const lm = await withTimeout(
          HandLandmarker.createFromOptions(
            vision as Parameters<typeof HandLandmarker.createFromOptions>[0],
            {
              baseOptions: { modelAssetPath: c.url, delegate: c.delegate },
              ...opts,
            }
          ),
          c.timeoutMs,
          `Hand model load timed out (${c.delegate})`
        );
        this.activeModelPath = c.url;
        this.activeDelegate = c.delegate;
        return lm;
      } catch (err) {
        lastErr = err;
        console.warn(`[HandTracker] Init attempt failed (${c.url} / ${c.delegate}):`, err);
      }
    }
    throw lastErr ?? new Error("Failed to load MediaPipe HandLandmarker model");
  }

  private async fallbackToCpuDelegate(): Promise<void> {
    if (
      this.switchingDelegate ||
      !this.running ||
      !this.visionTasks ||
      !this.handLandmarkerCtor ||
      this.activeDelegate === "CPU"
    ) {
      return;
    }
    this.switchingDelegate = true;
    try {
      const prev = this.landmarker;
      const next = await withTimeout(
        this.handLandmarkerCtor.createFromOptions(
          this.visionTasks as Parameters<
            typeof import("@mediapipe/tasks-vision").HandLandmarker.createFromOptions
          >[0],
          {
            baseOptions: { modelAssetPath: this.activeModelPath, delegate: "CPU" },
            runningMode: "VIDEO",
            numHands: 2,
            minHandDetectionConfidence: 0.5,
            minHandPresenceConfidence: 0.5,
            minTrackingConfidence: 0.5,
          }
        ),
        10000,
        "CPU hand tracker fallback timed out"
      );
      if (!this.running) {
        next.close();
        return;
      }
      this.landmarker = next;
      this.activeDelegate = "CPU";
      this.consecutiveInferErrors = 0;
      try {
        prev?.close();
      } catch {
        // ignore close error
      }
    } catch (err) {
      console.warn("[HandTracker] CPU delegate fallback failed:", err);
    } finally {
      this.switchingDelegate = false;
    }
  }

  public async start(
    onFrame: FrameCallback,
    onError: ErrorCallback,
    onStatus?: StatusCallback
  ): Promise<boolean> {
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      onError("Webcam API unavailable in this browser");
      return false;
    }

    this.running = true;
    this.lastVideoTime = -1;
    this.consecutiveInferErrors = 0;
    onStatus?.("starting");

    try {
      await cameraReleaseCooldownPromise;
      if (!this.running) return false;

      const stream = await this.openCameraStream();
      if (!this.running) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }

      this.stream = stream;
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.onended = () => {
          if (this.running) {
            onError("Webcam disconnected — click Hand Control to retry");
            this.stop();
          }
        };
      }

      const video = document.createElement("video");
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      video.srcObject = stream;
      await video.play().catch(() => {});
      await this.waitForVideoFrameReady(video);
      if (!this.running) {
        stream.getTracks().forEach((t) => t.stop());
        return false;
      }
      this.video = video;

      onStatus?.("loading_model");
      const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");

      let vision;
      try {
        vision = await withTimeout(
          FilesetResolver.forVisionTasks(LOCAL_WASM_PATH),
          8000,
          "Local WASM init timed out"
        );
      } catch {
        vision = await withTimeout(
          FilesetResolver.forVisionTasks(CDN_WASM_PATH),
          15000,
          "CDN WASM init timed out"
        );
      }
      if (!this.running) {
        this.stop();
        return false;
      }

      this.visionTasks = vision;
      this.handLandmarkerCtor = HandLandmarker;
      this.landmarker = await this.createLandmarkerWithFallback(vision, HandLandmarker);

      if (!this.running) {
        this.stop();
        return false;
      }

      onStatus?.("ready");

      const loop = (now: number) => {
        if (!this.running) return;
        this.rafId = requestAnimationFrame(loop);

        if (document.visibilityState === "hidden") return;
        if (!this.video || !this.landmarker) return;
        if (this.video.paused) {
          this.video.play().catch(() => {});
        }
        if (
          this.video.readyState < 2 ||
          this.video.videoWidth === 0 ||
          this.video.videoHeight === 0
        ) {
          return;
        }
        if (now - this.lastInferAt < this.minInferIntervalMs) return;
        if (this.video.currentTime === this.lastVideoTime) return;

        this.lastVideoTime = this.video.currentTime;
        this.lastInferAt = now;
        const monotonicTs = Math.max(this.lastInferTs + 1, Math.round(now));
        this.lastInferTs = monotonicTs;
        try {
          const res = this.landmarker.detectForVideo(this.video, monotonicTs);
          this.consecutiveInferErrors = 0;
          const frame = this.processResult(res, monotonicTs);
          onFrame(frame);
        } catch (err) {
          this.consecutiveInferErrors++;
          console.warn("[HandTracker] Inference frame error:", err);
          if (this.consecutiveInferErrors >= 5 && this.activeDelegate === "GPU") {
            void this.fallbackToCpuDelegate();
          }
        }
      };

      this.rafId = requestAnimationFrame(loop);
      return true;
    } catch (err: unknown) {
      if (!this.running) return false;
      onError(formatCameraError(err));
      this.stop();
      return false;
    }
  }

  public getVideoElement(): HTMLVideoElement | null {
    return this.video;
  }

  public stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      const tracks = this.stream.getTracks();
      tracks.forEach((t) => {
        t.onended = null;
        t.stop();
      });
      if (tracks.length > 0) {
        cameraReleaseCooldownPromise = new Promise((res) => setTimeout(res, 150));
      }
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
      const indexExtendedForPinch =
        dist2D(lm[8], lm[0]) > dist2D(lm[5], lm[0]) * 1.12;

      // Left-click pinch hysteresis (thumb + index), responsive engage without fist collision
      if (
        !slotState.isPinching &&
        !basePose.isClosedFist &&
        indexExtendedForPinch &&
        basePose.pinchRatio < 0.45
      ) {
        slotState.isPinching = true;
        slotState.pinchSnapUntil = nowMs + 170;
      } else if (
        slotState.isPinching &&
        (basePose.pinchRatio > 0.58 || basePose.isClosedFist)
      ) {
        slotState.isPinching = false;
        slotState.pinchAnchor = null;
        slotState.pinchSnapUntil = 0;
        slotState.lastPinchEndedAt = nowMs;
      }

      // Right-click / scroll pinch hysteresis (thumb + middle, only if not primary-pinching)
      if (
        !slotState.isRightPinching &&
        !slotState.isPinching &&
        !basePose.isClosedFist &&
        basePose.middlePinchRatio < 0.39
      ) {
        slotState.isRightPinching = true;
      } else if (
        slotState.isRightPinching &&
        (basePose.middlePinchRatio > 0.54 || basePose.isClosedFist)
      ) {
        slotState.isRightPinching = false;
        slotState.lastPinchEndedAt = nowMs;
      }

      const pose = classifyHandPose(lm, slotState.isPinching, slotState.isRightPinching);

      // Intentional power summon gate:
      // 1) Never trigger during or immediately after mouse clicks/scrolls (420ms cooldown)
      // 2) Require full 5-finger open palm held steadily ~220ms to ignite
      // 3) Sustain cleanly while >= 3 fingers open (with 120ms anti-flicker grace)
      const middleMcp = lm[9];
      const palmSpeed = slotState.prevPalmPos
        ? Math.hypot(middleMcp.x - slotState.prevPalmPos.x, middleMcp.y - slotState.prevPalmPos.y)
        : 0;
      slotState.prevPalmPos = { x: middleMcp.x, y: middleMcp.y };

      const inWorkCooldown =
        slotState.isPinching ||
        slotState.isRightPinching ||
        nowMs - slotState.lastPinchEndedAt < 420;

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
          pose.pinchRatio > 0.52 &&
          pose.middlePinchRatio > 0.48;
        if (isFullSpread && palmSpeed < 0.06) {
          if (slotState.powerHoldSince === null) {
            slotState.powerHoldSince = nowMs;
          } else if (nowMs - slotState.powerHoldSince >= 220) {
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

      if (pose.pinchRatio < 0.58 || slotState.isPinching) {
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
