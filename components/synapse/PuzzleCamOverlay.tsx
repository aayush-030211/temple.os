"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Download, RotateCcw, Sparkles, Trash2, X } from "lucide-react";
import { HandFrame } from "@/lib/input/handTracker";
import { CameraStatus, HandPowerMode } from "@/stores/useHostileStore";
import {
  applyPhotoboothEffect,
  Box2D,
  clampPieceToBoard,
  computeCoverRect,
  computeHandFrameBox,
  COUNTDOWN_SECONDS,
  CoverRect,
  createFilmGrainCanvas,
  displaceCellOccupant,
  findNearestPiece,
  FIST_HOLD_MS,
  FRAME_GRACE_MS,
  FREEZE_HOLD_MS,
  isNearOwnCell,
  isPointInBoard,
  isPuzzleFist,
  MIN_FRAME_SIZE,
  mirroredNormToCanvas,
  PUZZLE_GRID,
  PUZZLE_STRIP_MAX,
  PuzzlePiece,
  reconcilePlacedState,
  SHATTER_COLS,
  SHATTER_DURATION_MS,
  SHATTER_ROWS,
  shuffleArray,
  snapPieceToCell,
} from "@/lib/input/puzzleEngine";
import { soundManager } from "@/lib/sound";

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

type PuzzleAppState = "tracking" | "countdown" | "puzzle" | "shattering";

interface StripPrint {
  id: number;
  canvas: HTMLCanvasElement;
  timeLabel: string;
}

const PrintThumb: React.FC<{ source: HTMLCanvasElement; alt: string }> = ({
  source,
  alt,
}) => {
  const thumbRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = thumbRef.current;
    if (!c) return;
    c.width = source.width;
    c.height = source.height;
    c.getContext("2d")?.drawImage(source, 0, 0);
  }, [source]);
  return (
    <canvas
      ref={thumbRef}
      aria-label={alt}
      className="w-full h-auto block bg-black"
    />
  );
};

interface ShatterFragment {
  canvas: HTMLCanvasElement;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  rotation: number;
  rotationSpeed: number;
  gravity: number;
}

export interface PuzzleCamOverlayProps {
  frame: HandFrame | null;
  cameraStatus?: CameraStatus;
  getVideoElement: () => HTMLVideoElement | null;
  onSelectMode?: (mode: HandPowerMode) => void;
  onExitPuzzle?: () => void;
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawMirroredVideo(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  rect: CoverRect,
  stageW: number
): void {
  ctx.save();
  ctx.translate(stageW, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, stageW - (rect.offX + rect.drawW), rect.offY, rect.drawW, rect.drawH);
  ctx.restore();
}

function drawLBrackets(
  ctx: CanvasRenderingContext2D,
  box: Box2D,
  color: string,
  lineWidth = 3.5,
  cornerLen = 20
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = "square";
  const len = Math.min(cornerLen, box.width * 0.25, box.height * 0.25);
  const corners: Array<[number, number, number, number]> = [
    [box.x, box.y, 1, 1],
    [box.x + box.width, box.y, -1, 1],
    [box.x, box.y + box.height, 1, -1],
    [box.x + box.width, box.y + box.height, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + len * dy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx + len * dx, cy);
    ctx.stroke();
  }
  ctx.restore();
}

export const PuzzleCamOverlay: React.FC<PuzzleCamOverlayProps> = ({
  frame,
  cameraStatus = "ready",
  getVideoElement,
  onSelectMode,
  onExitPuzzle,
}) => {
  const stageWrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const frameRef = useRef<HandFrame | null>(frame);
  frameRef.current = frame;
  const cameraStatusRef = useRef<CameraStatus>(cameraStatus);
  cameraStatusRef.current = cameraStatus;
  const getVideoRef = useRef(getVideoElement);
  getVideoRef.current = getVideoElement;

  const [galleryPrints, setGalleryPrints] = useState<StripPrint[]>([]);
  const [phaseLabel, setPhaseLabel] = useState("Show 2 hands to frame");
  const [phaseTone, setPhaseTone] = useState<"idle" | "live" | "armed" | "solved">("idle");
  const [placedSummary, setPlacedSummary] = useState({ placed: 0, total: 9, active: false, solved: false });
  const [confirmClear, setConfirmClear] = useState(false);

  const stripCountRef = useRef(0);
  stripCountRef.current = galleryPrints.length;

  const lastUiSyncRef = useRef({
    label: "",
    tone: "idle",
    placed: -1,
    active: false,
    solved: false,
  });

  // Mutable animation-loop state (zero React re-renders during 60-144 FPS loop)
  const simRef = useRef<{
    appState: PuzzleAppState;
    stageW: number;
    stageH: number;
    smoothBox: Box2D | null;
    lastSeenBox: Box2D | null;
    lastSeenAt: number;
    freezeHolding: boolean;
    freezeSince: number;
    freezeLastTrueAt: number;
    countdownStartedAt: number;
    lastCountdownDigit: number;
    flashAlpha: number;
    boardBox: Box2D | null;
    tileW: number;
    tileH: number;
    pieces: PuzzlePiece<HTMLCanvasElement>[];
    solved: boolean;
    fullPhotoboothCanvas: HTMLCanvasElement | null;
    dragHand: string | null;
    dragPiece: PuzzlePiece<HTMLCanvasElement> | null;
    dragOffsetX: number;
    dragOffsetY: number;
    pointerActive: boolean;
    pointerPos: { x: number; y: number } | null;
    fistHoldSince: number | null;
    shatterStartedAt: number;
    shatterFragments: ShatterFragment[];
    shatterPendingCanvas: HTMLCanvasElement | null;
    grainPattern: CanvasPattern | null;
    grainSeedOffset: number;
  }>({
    appState: "tracking",
    stageW: 960,
    stageH: 600,
    smoothBox: null,
    lastSeenBox: null,
    lastSeenAt: 0,
    freezeHolding: false,
    freezeSince: 0,
    freezeLastTrueAt: 0,
    countdownStartedAt: 0,
    lastCountdownDigit: 0,
    flashAlpha: 0,
    boardBox: null,
    tileW: 0,
    tileH: 0,
    pieces: [],
    solved: false,
    fullPhotoboothCanvas: null,
    dragHand: null,
    dragPiece: null,
    dragOffsetX: 0,
    dragOffsetY: 0,
    pointerActive: false,
    pointerPos: null,
    fistHoldSince: null,
    shatterStartedAt: 0,
    shatterFragments: [],
    shatterPendingCanvas: null,
    grainPattern: null,
    grainSeedOffset: 0,
  });

  const resetBoard = useCallback(() => {
    const sim = simRef.current;
    sim.appState = "tracking";
    sim.boardBox = null;
    sim.pieces = [];
    sim.solved = false;
    sim.fullPhotoboothCanvas = null;
    sim.dragHand = null;
    sim.dragPiece = null;
    sim.pointerActive = false;
    sim.pointerPos = null;
    sim.fistHoldSince = null;
    sim.freezeHolding = false;
    sim.freezeSince = 0;
    sim.lastCountdownDigit = 0;
    sim.shatterFragments = [];
    sim.shatterPendingCanvas = null;
    sim.lastSeenBox = null;
    sim.lastSeenAt = 0;
  }, []);

  const triggerSolveSave = useCallback(() => {
    const sim = simRef.current;
    if (sim.appState !== "puzzle" || !sim.boardBox || !sim.fullPhotoboothCanvas) return;
    if (stripCountRef.current >= PUZZLE_STRIP_MAX) {
      resetBoard();
      return;
    }
    const reallySolved = reconcilePlacedState(sim.pieces, sim.boardBox, sim.tileW, sim.tileH);
    if (!reallySolved) {
      resetBoard();
      return;
    }

    const src = sim.fullPhotoboothCanvas;
    const box = sim.boardBox;
    const fragW = src.width / SHATTER_COLS;
    const fragH = src.height / SHATTER_ROWS;
    const frags: ShatterFragment[] = [];

    for (let r = 0; r < SHATTER_ROWS; r++) {
      for (let c = 0; c < SHATTER_COLS; c++) {
        const sx = c * fragW;
        const sy = r * fragH;
        const fragCanvas = document.createElement("canvas");
        fragCanvas.width = Math.max(1, Math.ceil(fragW));
        fragCanvas.height = Math.max(1, Math.ceil(fragH));
        fragCanvas
          .getContext("2d")
          ?.drawImage(src, sx, sy, fragW, fragH, 0, 0, fragCanvas.width, fragCanvas.height);

        const cx = box.x + sx + fragW / 2;
        const cy = box.y + sy + fragH / 2;
        const dirX = cx - (box.x + box.width / 2);
        const dirY = cy - (box.y + box.height / 2);
        const dirLen = Math.max(1, Math.hypot(dirX, dirY));
        const speed = 110 + Math.random() * 190;

        frags.push({
          canvas: fragCanvas,
          x: cx,
          y: cy,
          w: fragW,
          h: fragH,
          vx: (dirX / dirLen) * speed + (Math.random() - 0.5) * 48,
          vy: (dirY / dirLen) * speed + (Math.random() - 0.5) * 48 - 70,
          rotation: 0,
          rotationSpeed: (Math.random() - 0.5) * 7,
          gravity: 260 + Math.random() * 90,
        });
      }
    }

    sim.shatterPendingCanvas = src;
    sim.shatterFragments = frags;
    sim.shatterStartedAt = performance.now();
    sim.appState = "shattering";
    sim.fistHoldSince = null;
    soundManager.playPuzzleComplete();
  }, [resetBoard]);

  // Escape key exits Puzzle Studio safely back to desktop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && onExitPuzzle) {
        e.preventDefault();
        soundManager.playClick();
        onExitPuzzle();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onExitPuzzle]);

  // Reset confirm button automatically after 3 seconds
  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 3000);
    return () => clearTimeout(t);
  }, [confirmClear]);

  // Canvas ResizeObserver (high-DPI crisp vector graphics, zero distortion)
  useEffect(() => {
    const wrap = stageWrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const nextW = rect.width;
      const nextH = rect.height;

      const sim = simRef.current;
      const prevW = sim.stageW;
      const prevH = sim.stageH;

      canvas.width = Math.round(nextW * dpr);
      canvas.height = Math.round(nextH * dpr);
      const ctx = canvas.getContext("2d");
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (sim.boardBox && prevW > 0 && prevH > 0 && (prevW !== nextW || prevH !== nextH)) {
        const sx = nextW / prevW;
        const sy = nextH / prevH;
        sim.boardBox = {
          x: sim.boardBox.x * sx,
          y: sim.boardBox.y * sy,
          width: sim.boardBox.width * sx,
          height: sim.boardBox.height * sy,
        };
        sim.tileW = Math.floor(sim.boardBox.width / PUZZLE_GRID);
        sim.tileH = Math.floor(sim.boardBox.height / PUZZLE_GRID);
        sim.pieces.forEach((p) => {
          p.w = p.col === PUZZLE_GRID - 1 ? sim.boardBox!.width - p.col * sim.tileW : sim.tileW;
          p.h = p.row === PUZZLE_GRID - 1 ? sim.boardBox!.height - p.row * sim.tileH : sim.tileH;
          if (p.placed) {
            p.x = sim.boardBox!.x + p.col * sim.tileW;
            p.y = sim.boardBox!.y + p.row * sim.tileH;
          } else {
            p.x *= sx;
            p.y *= sy;
            clampPieceToBoard(p, sim.boardBox!);
          }
          p.renderX = p.x;
          p.renderY = p.y;
        });
      }

      sim.stageW = nextW;
      sim.stageH = nextH;
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  // Main 60-144Hz GPU-accelerated canvas render & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const sim = simRef.current;
    if (!sim.grainPattern) {
      try {
        sim.grainPattern = ctx.createPattern(createFilmGrainCanvas(128), "repeat");
      } catch {
        sim.grainPattern = null;
      }
    }

    let rafId = 0;
    let prevNow = performance.now();

    const syncHud = (label: string, tone: "idle" | "live" | "armed" | "solved") => {
      const placed =
        sim.appState === "puzzle" ? sim.pieces.filter((p) => p.placed).length : 0;
      const active = sim.appState === "puzzle";
      const solved = sim.solved && active;
      const last = lastUiSyncRef.current;
      if (
        last.label !== label ||
        last.tone !== tone ||
        last.placed !== placed ||
        last.active !== active ||
        last.solved !== solved
      ) {
        last.label = label;
        last.tone = tone;
        last.placed = placed;
        last.active = active;
        last.solved = solved;
        setPhaseLabel(label);
        setPhaseTone(tone);
        setPlacedSummary({
          placed,
          total: sim.pieces.length || 9,
          active,
          solved,
        });
      }
    };

    const drawLiveBWBox = (
      video: HTMLVideoElement,
      rect: CoverRect,
      box: Box2D,
      nowMs: number
    ) => {
      // Darken outer canvas subtly so viewfinder gleams
      ctx.save();
      ctx.fillStyle = "rgba(4, 7, 15, 0.56)";
      ctx.beginPath();
      ctx.rect(0, 0, sim.stageW, sim.stageH);
      ctx.rect(box.x, box.y, box.width, box.height);
      ctx.fill("evenodd");
      ctx.restore();

      // GPU-accelerated high-contrast B&W filter + subtle animated film grain inside box
      ctx.save();
      ctx.beginPath();
      ctx.rect(box.x, box.y, box.width, box.height);
      ctx.clip();

      if ("filter" in ctx) {
        ctx.filter = "grayscale(1) contrast(1.36) brightness(1.06)";
      }
      drawMirroredVideo(ctx, video, rect, sim.stageW);
      if ("filter" in ctx) {
        ctx.filter = "none";
      }

      if (sim.grainPattern) {
        ctx.save();
        ctx.globalCompositeOperation = "overlay";
        ctx.globalAlpha = 0.085;
        const gx = ((nowMs * 0.07) % 128) | 0;
        const gy = ((nowMs * 0.11) % 128) | 0;
        ctx.translate(-gx, -gy);
        ctx.fillStyle = sim.grainPattern;
        ctx.fillRect(box.x + gx, box.y + gy, box.width + 128, box.height + 128);
        ctx.restore();
      }

      // Faint viewfinder 3x3 rule-of-thirds guides
      ctx.strokeStyle = "rgba(255, 210, 125, 0.22)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      for (let i = 1; i < PUZZLE_GRID; i++) {
        const vx = box.x + (box.width * i) / PUZZLE_GRID;
        const hy = box.y + (box.height * i) / PUZZLE_GRID;
        ctx.beginPath();
        ctx.moveTo(vx, box.y);
        ctx.lineTo(vx, box.y + box.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(box.x, hy);
        ctx.lineTo(box.x + box.width, hy);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.restore();
    };

    const capturePuzzleFromBox = (video: HTMLVideoElement, rect: CoverRect, box: Box2D, nowMs: number) => {
      const w = Math.max(PUZZLE_GRID * 24, Math.round(box.width));
      const h = Math.max(PUZZLE_GRID * 24, Math.round(box.height));

      const cropCanvas = document.createElement("canvas");
      cropCanvas.width = w;
      cropCanvas.height = h;
      const cropCtx = cropCanvas.getContext("2d");
      if (!cropCtx) return;

      cropCtx.save();
      cropCtx.translate(-box.x, -box.y);
      drawMirroredVideo(cropCtx, video, rect, sim.stageW);
      cropCtx.restore();

      const img = cropCtx.getImageData(0, 0, w, h);
      applyPhotoboothEffect(img.data);
      cropCtx.putImageData(img, 0, 0);

      sim.fullPhotoboothCanvas = cropCanvas;
      sim.flashAlpha = 0.92;
      soundManager.playPuzzleShutter();

      const tileW = Math.floor(w / PUZZLE_GRID);
      const tileH = Math.floor(h / PUZZLE_GRID);
      const pieces: PuzzlePiece<HTMLCanvasElement>[] = [];

      for (let row = 0; row < PUZZLE_GRID; row++) {
        for (let col = 0; col < PUZZLE_GRID; col++) {
          const sx = col * tileW;
          const sy = row * tileH;
          const pw = col === PUZZLE_GRID - 1 ? w - sx : tileW;
          const ph = row === PUZZLE_GRID - 1 ? h - sy : tileH;

          const tileCanvas = document.createElement("canvas");
          tileCanvas.width = pw;
          tileCanvas.height = ph;
          tileCanvas
            .getContext("2d")
            ?.drawImage(cropCanvas, sx, sy, pw, ph, 0, 0, pw, ph);

          pieces.push({
            row,
            col,
            w: pw,
            h: ph,
            x: box.x + sx,
            y: box.y + sy,
            renderX: box.x + sx,
            renderY: box.y + sy,
            renderScale: 1,
            animFromX: box.x + sx,
            animFromY: box.y + sy,
            animToX: box.x + sx,
            animToY: box.y + sy,
            animStartedAt: nowMs,
            animDurationMs: 220,
            animating: false,
            displacing: false,
            placed: false,
            dragging: false,
            snapFlashAt: 0,
            canvas: tileCanvas,
          });
        }
      }

      const slots: Array<{ x: number; y: number }> = [];
      for (let row = 0; row < PUZZLE_GRID; row++) {
        for (let col = 0; col < PUZZLE_GRID; col++) {
          slots.push({ x: box.x + col * tileW, y: box.y + row * tileH });
        }
      }
      shuffleArray(slots);

      pieces.forEach((p, idx) => {
        p.x = slots[idx].x;
        p.y = slots[idx].y;
        p.renderX = box.x + p.col * tileW;
        p.renderY = box.y + p.row * tileH;
      });
      // Animate initial shuffle cleanly outward from original snapshot!
      pieces.forEach((p) => {
        if (isNearOwnCell(p, box, tileW, tileH)) {
          snapPieceToCell(pieces, p, box, tileW, tileH, nowMs, false);
        } else {
          const tx = p.x;
          const ty = p.y;
          p.animFromX = p.renderX;
          p.animFromY = p.renderY;
          p.animToX = tx;
          p.animToY = ty;
          p.animStartedAt = nowMs;
          p.animDurationMs = 340;
          p.animating = true;
          p.displacing = true;
        }
      });

      sim.boardBox = { x: box.x, y: box.y, width: w, height: h };
      sim.tileW = tileW;
      sim.tileH = tileH;
      sim.pieces = pieces;
      sim.solved = pieces.every((p) => p.placed);
      sim.appState = "puzzle";
      sim.fistHoldSince = null;
      sim.dragHand = null;
      sim.dragPiece = null;
    };

    const handleDragForInput = (
      handId: string,
      pinching: boolean,
      pos: { x: number; y: number },
      nowMs: number
    ) => {
      if (pinching) {
        if (sim.dragHand === null) {
          const candidate = findNearestPiece(sim.pieces, pos.x, pos.y);
          if (candidate) {
            sim.dragHand = handId;
            sim.dragPiece = candidate;
            sim.dragOffsetX = pos.x - candidate.x;
            sim.dragOffsetY = pos.y - candidate.y;
            candidate.dragging = true;
            candidate.placed = false;
            candidate.animating = false;
            candidate.displacing = false;
            soundManager.playPuzzleGrab();
          }
        } else if (sim.dragHand === handId && sim.dragPiece) {
          sim.dragPiece.x = pos.x - sim.dragOffsetX;
          sim.dragPiece.y = pos.y - sim.dragOffsetY;
        }
      } else if (sim.dragHand === handId && sim.dragPiece) {
        const piece = sim.dragPiece;
        piece.dragging = false;
        const box = sim.boardBox;
        if (box) {
          if (isNearOwnCell(piece, box, sim.tileW, sim.tileH)) {
            snapPieceToCell(sim.pieces, piece, box, sim.tileW, sim.tileH, nowMs, false);
            const count = sim.pieces.filter((p) => p.placed).length;
            soundManager.playPuzzleSnap(count);
          } else {
            clampPieceToBoard(piece, box);
            piece.animToX = piece.x;
            piece.animToY = piece.y;
            const cx = piece.x + piece.w / 2;
            const cy = piece.y + piece.h / 2;
            const dropCol = Math.min(
              PUZZLE_GRID - 1,
              Math.max(0, Math.floor((cx - box.x) / sim.tileW))
            );
            const dropRow = Math.min(
              PUZZLE_GRID - 1,
              Math.max(0, Math.floor((cy - box.y) / sim.tileH))
            );
            const displaced = displaceCellOccupant(
              sim.pieces,
              piece,
              dropRow,
              dropCol,
              box,
              sim.tileW,
              sim.tileH,
              nowMs
            );
            if (displaced) soundManager.playPuzzleDisplace();
          }
        }
        sim.dragHand = null;
        sim.dragPiece = null;
        if (box) {
          sim.solved = reconcilePlacedState(sim.pieces, box, sim.tileW, sim.tileH);
        }
      }
    };

    const drawHandOverlay = (
      handsLandmarks: Array<{ pts: Array<{ x: number; y: number }>; pinching: boolean }>,
      overBoardOnly: Box2D | null
    ) => {
      for (const hand of handsLandmarks) {
        const pts = hand.pts;
        if (overBoardOnly && !pts.some((p) => isPointInBoard(p.x, p.y, overBoardOnly))) {
          continue;
        }

        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.shadowColor = hand.pinching
          ? "rgba(255, 210, 125, 0.9)"
          : "rgba(125, 211, 252, 0.72)";
        ctx.shadowBlur = 9;
        ctx.strokeStyle = hand.pinching
          ? "rgba(255, 210, 125, 0.92)"
          : "rgba(248, 244, 236, 0.84)";
        ctx.lineWidth = 2.1;

        for (const [a, b] of HAND_CONNECTIONS) {
          const pA = pts[a];
          const pB = pts[b];
          if (!pA || !pB) continue;
          ctx.beginPath();
          ctx.moveTo(pA.x, pA.y);
          ctx.lineTo(pB.x, pB.y);
          ctx.stroke();
        }

        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const isFocus = i === 4 || i === 8;
          ctx.fillStyle = isFocus
            ? hand.pinching
              ? "#ffd27d"
              : "#7dd3fc"
            : "#ffffff";
          ctx.beginPath();
          ctx.arc(p.x, p.y, isFocus ? 3.8 : 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    const drawFistHoldRing = (progress: number, isSave: boolean) => {
      const cx = sim.stageW * 0.5;
      const cy = sim.stageH - 54;
      const r = 20;

      ctx.save();
      ctx.fillStyle = "rgba(8, 12, 22, 0.78)";
      drawRoundedRectPath(ctx, cx - 120, cy - 26, 240, 52, 26);
      ctx.fill();
      ctx.strokeStyle = isSave
        ? "rgba(95, 174, 110, 0.5)"
        : "rgba(224, 83, 61, 0.5)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx - 84, cy, r * 0.68, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        cx - 84,
        cy,
        r * 0.68,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * Math.min(1, progress)
      );
      ctx.strokeStyle = isSave ? "#5fae6e" : "#e0533d";
      ctx.lineWidth = 3.2;
      ctx.lineCap = "round";
      ctx.stroke();

      ctx.fillStyle = "#F8F4EC";
      ctx.font = "600 11px monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(
        isSave ? "HOLD FIST · SAVE TO STRIP" : "HOLD FIST · RETAKE",
        cx - 60,
        cy
      );
      ctx.restore();
    };

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(50, Math.max(4, now - prevNow));
      prevNow = now;
      const dtSec = dt / 1000;
      const smoothAlpha = 1 - Math.exp(-dt * 0.022);
      const pieceFollowAlpha = 1 - Math.exp(-dt * 0.036);

      ctx.clearRect(0, 0, sim.stageW, sim.stageH);

      const video = getVideoRef.current();
      const videoReady = Boolean(video && video.readyState >= 2 && video.videoWidth > 0);
      const rect = videoReady
        ? computeCoverRect(video!.videoWidth, video!.videoHeight, sim.stageW, sim.stageH)
        : computeCoverRect(640, 480, sim.stageW, sim.stageH);

      const camStatus = cameraStatusRef.current;
      if (videoReady) {
        drawMirroredVideo(ctx, video!, rect, sim.stageW);
      } else {
        ctx.fillStyle = "#080c16";
        ctx.fillRect(0, 0, sim.stageW, sim.stageH);
        ctx.fillStyle = "rgba(248, 244, 236, 0.72)";
        ctx.font = "12px monospace";
        ctx.textAlign = "center";
        ctx.fillText(
          camStatus === "loading_model"
            ? "Loading hand tracking model…"
            : "Starting webcam stream…",
          sim.stageW / 2,
          sim.stageH / 2
        );
      }

      if (videoReady && (camStatus === "starting" || camStatus === "loading_model")) {
        ctx.save();
        ctx.fillStyle = "rgba(8, 12, 22, 0.78)";
        drawRoundedRectPath(ctx, sim.stageW * 0.5 - 125, 18, 250, 30, 15);
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 210, 125, 0.4)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#ffd27d";
        ctx.font = "600 10.5px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("LOADING HAND TRACKER…", sim.stageW * 0.5, 33);
        ctx.restore();
      }

      const curFrame = frameRef.current;
      const rawHands = curFrame?.detected ? curFrame.hands : [];

      const mappedHands = rawHands.map((h) => ({
        slot: h.slot,
        pinching: h.isPinching,
        fist: h.isClosedFist || isPuzzleFist(h.landmarks),
        pts: h.landmarks.map((pt) => mirroredNormToCanvas(pt, rect)),
      }));

      // Global Fist-Hold Reset / Save when not dragging and not tracking
      const draggingNow = sim.dragHand !== null && sim.dragPiece !== null;
      const anyFist = mappedHands.some((h) => h.fist);
      if (anyFist && !draggingNow && (sim.appState === "puzzle" || sim.appState === "countdown")) {
        if (sim.fistHoldSince === null) sim.fistHoldSince = now;
        const holdElapsed = now - sim.fistHoldSince;
        if (holdElapsed >= FIST_HOLD_MS) {
          sim.fistHoldSince = null;
          if (sim.appState === "puzzle" && sim.solved) {
            triggerSolveSave();
          } else {
            resetBoard();
            soundManager.playClick();
          }
          return;
        }
      } else {
        sim.fistHoldSince = null;
      }

      // 1. SHATTERING ANIMATION
      if (sim.appState === "shattering") {
        const elapsed = now - sim.shatterStartedAt;
        const t = Math.min(1, elapsed / SHATTER_DURATION_MS);

        if (t >= 1) {
          const pending = sim.shatterPendingCanvas;
          sim.shatterPendingCanvas = null;
          sim.shatterFragments = [];
          resetBoard();
          if (pending && stripCountRef.current < PUZZLE_STRIP_MAX) {
            const nowDate = new Date();
            const label = nowDate.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });
            setGalleryPrints((prev) =>
              prev.length >= PUZZLE_STRIP_MAX
                ? prev
                : [
                    ...prev,
                    {
                      id: Date.now() + Math.random(),
                      canvas: pending,
                      timeLabel: label,
                    },
                  ]
            );
          }
          syncHud("Saved to photo strip!", "solved");
          return;
        }

        const fadeStart = 0.45;
        ctx.save();
        for (const frag of sim.shatterFragments) {
          frag.x += frag.vx * dtSec;
          frag.y += frag.vy * dtSec;
          frag.vy += frag.gravity * dtSec;
          frag.rotation += frag.rotationSpeed * dtSec;
          const alpha =
            t < fadeStart ? 1 : Math.max(0, 1 - (t - fadeStart) / (1 - fadeStart));
          const sc = 1 - t * 0.25;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.translate(frag.x, frag.y);
          ctx.rotate(frag.rotation);
          ctx.scale(sc, sc);
          ctx.drawImage(frag.canvas, -frag.w / 2, -frag.h / 2, frag.w, frag.h);
          ctx.restore();
        }
        ctx.restore();
        syncHud("Saving print to strip…", "solved");
        return;
      }

      // 2. TRACKING (2-hand frame preview + double-pinch freeze lock)
      if (sim.appState === "tracking") {
        const stripFull = stripCountRef.current >= PUZZLE_STRIP_MAX;

        if (!stripFull && mappedHands.length >= 2) {
          const hA = mappedHands[0];
          const hB = mappedHands[1];
          const rawBox = computeHandFrameBox(hA.pts[8], hB.pts[8], sim.stageW, sim.stageH);

          if (!sim.smoothBox) {
            sim.smoothBox = { ...rawBox };
          } else {
            sim.smoothBox.x += (rawBox.x - sim.smoothBox.x) * smoothAlpha;
            sim.smoothBox.y += (rawBox.y - sim.smoothBox.y) * smoothAlpha;
            sim.smoothBox.width += (rawBox.width - sim.smoothBox.width) * smoothAlpha;
            sim.smoothBox.height += (rawBox.height - sim.smoothBox.height) * smoothAlpha;
          }
          sim.lastSeenBox = { ...sim.smoothBox };
          sim.lastSeenAt = now;

          const box = sim.smoothBox;
          const bigEnough = box.width >= MIN_FRAME_SIZE && box.height >= MIN_FRAME_SIZE;

          if (bigEnough && videoReady) {
            drawLiveBWBox(video!, rect, box, now);
          }

          const bothPinching = hA.pinching && hB.pinching && bigEnough;
          let freezeRatio = 0;

          if (bothPinching) {
            if (!sim.freezeHolding) {
              sim.freezeHolding = true;
              sim.freezeSince = now;
              soundManager.playPuzzleLock();
            }
            sim.freezeLastTrueAt = now;
            freezeRatio = Math.min(1, (now - sim.freezeSince) / FREEZE_HOLD_MS);

            if (now - sim.freezeSince >= FREEZE_HOLD_MS) {
              sim.freezeHolding = false;
              sim.freezeLastTrueAt = 0;
              sim.boardBox = { ...box };
              sim.appState = "countdown";
              sim.countdownStartedAt = now;
              sim.lastCountdownDigit = COUNTDOWN_SECONDS + 1;
              syncHud("Capturing in 3…", "armed");
              return;
            }
            syncHud("Hold both pinches to lock…", "armed");
          } else if (sim.freezeHolding && bigEnough && now - sim.freezeLastTrueAt < 95) {
            // Brief 95ms anti-flicker grace so micro-jitter mid-pinch doesn't cancel freeze lock
            freezeRatio = Math.min(1, (now - sim.freezeSince) / FREEZE_HOLD_MS);
            syncHud("Hold both pinches to lock…", "armed");
          } else {
            sim.freezeHolding = false;
            syncHud(
              bigEnough ? "Pinch both hands to capture" : "Spread hands wider to frame",
              "live"
            );
          }

          if (bigEnough) {
            drawLBrackets(ctx, box, bothPinching ? "#ffd27d" : "rgba(255, 210, 125, 0.85)");
            ctx.save();
            ctx.strokeStyle = bothPinching
              ? "rgba(255, 210, 125, 0.9)"
              : "rgba(255, 210, 125, 0.38)";
            ctx.lineWidth = bothPinching ? 2 : 1.2;
            ctx.strokeRect(box.x, box.y, box.width, box.height);

            // Top viewfinder telemetry pill
            const label = bothPinching
              ? `LOCKING ${Math.round(freezeRatio * 100)}%`
              : `3×3 FRAME · ${Math.round(box.width)}×${Math.round(box.height)}`;
            ctx.font = "600 10px monospace";
            const tw = ctx.measureText(label).width + 18;
            const px = Math.min(sim.stageW - tw - 8, Math.max(8, box.x));
            const py = Math.max(10, box.y - 24);
            ctx.fillStyle = "rgba(8, 12, 22, 0.82)";
            drawRoundedRectPath(ctx, px, py, tw, 18, 4);
            ctx.fill();
            ctx.fillStyle = bothPinching ? "#ffd27d" : "#F8F4EC";
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillText(label, px + 9, py + 9);
            ctx.restore();
          }

          // Finger pinch target rings
          for (const h of [hA, hB]) {
            const tip = h.pts[8];
            const thumb = h.pts[4];
            ctx.save();
            ctx.beginPath();
            ctx.arc(tip.x, tip.y, h.pinching ? 10 : 7, 0, Math.PI * 2);
            ctx.strokeStyle = h.pinching ? "#ffd27d" : "#7dd3fc";
            ctx.lineWidth = h.pinching ? 2.6 : 1.6;
            ctx.stroke();
            if (h.pinching && bothPinching) {
              ctx.beginPath();
              ctx.arc(tip.x, tip.y, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * freezeRatio);
              ctx.strokeStyle = "#5fae6e";
              ctx.lineWidth = 2.5;
              ctx.stroke();
            }
            if (thumb) {
              ctx.beginPath();
              ctx.moveTo(thumb.x, thumb.y);
              ctx.lineTo(tip.x, tip.y);
              ctx.strokeStyle = h.pinching
                ? "rgba(255, 210, 125, 0.7)"
                : "rgba(125, 211, 252, 0.25)";
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
            ctx.restore();
          }
        } else {
          sim.freezeHolding = false;
          const graceOk =
            !stripFull && sim.lastSeenBox && now - sim.lastSeenAt < FRAME_GRACE_MS;
          if (graceOk && videoReady && sim.lastSeenBox) {
            drawLiveBWBox(video!, rect, sim.lastSeenBox, now);
            drawLBrackets(ctx, sim.lastSeenBox, "rgba(255, 210, 125, 0.55)");
          } else {
            sim.smoothBox = null;
          }

          if (mappedHands.length === 1 && !stripFull) {
            const tip = mappedHands[0].pts[8];
            ctx.save();
            ctx.beginPath();
            ctx.arc(tip.x, tip.y, 7, 0, Math.PI * 2);
            ctx.strokeStyle = "#7dd3fc";
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.restore();
            syncHud("Show your second hand to frame", "live");
          } else if (stripFull) {
            syncHud("Strip complete (3/3) — download or clear", "solved");
          } else if (camStatus === "starting") {
            syncHud("Starting webcam…", "idle");
          } else if (camStatus === "loading_model") {
            syncHud("Loading hand tracker…", "armed");
          } else {
            syncHud("Show 2 hands to frame", "idle");
          }
        }
        return;
      }

      // 3. COUNTDOWN (locked box + circular 3-2-1 pulse)
      if (sim.appState === "countdown" && sim.boardBox) {
        const box = sim.boardBox;
        const elapsed = (now - sim.countdownStartedAt) / 1000;
        const remaining = COUNTDOWN_SECONDS - elapsed;

        if (remaining <= 0) {
          if (videoReady) {
            capturePuzzleFromBox(video!, rect, box, now);
            syncHud("Pinch a tile to rearrange", "live");
          } else {
            resetBoard();
          }
          return;
        }

        const digit = Math.ceil(remaining);
        if (digit !== sim.lastCountdownDigit) {
          sim.lastCountdownDigit = digit;
          soundManager.playPuzzleTick(digit);
        }

        if (videoReady) {
          drawLiveBWBox(video!, rect, box, now);
        }
        drawLBrackets(ctx, box, "#ffd27d", 4, 24);

        const cx = box.x + box.width / 2;
        const cy = box.y + box.height / 2;
        const frac = 1 - (remaining - Math.floor(remaining));
        const ringR = Math.max(36, Math.min(box.width, box.height) * 0.24);

        ctx.save();
        ctx.fillStyle = "rgba(8, 12, 22, 0.42)";
        ctx.fillRect(box.x, box.y, box.width, box.height);

        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 210, 125, 0.22)";
        ctx.lineWidth = 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
        ctx.strokeStyle = "#ffd27d";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.stroke();

        const popScale = 1 + (1 - Math.min(1, frac * 2.5)) * 0.18;
        ctx.translate(cx, cy);
        ctx.scale(popScale, popScale);
        ctx.fillStyle = "#ffd27d";
        ctx.font = `700 ${Math.round(ringR * 0.95)}px monospace`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(255, 210, 125, 0.55)";
        ctx.shadowBlur = 18;
        ctx.fillText(String(digit), 0, 2);
        ctx.restore();

        if (sim.fistHoldSince !== null) {
          drawFistHoldRing((now - sim.fistHoldSince) / FIST_HOLD_MS, false);
        }

        syncHud(`Capturing in ${digit}…`, "armed");
        return;
      }

      // 4. PUZZLE BOARD & SMOOTH TILE SOLVING
      if (sim.appState === "puzzle" && sim.boardBox) {
        const box = sim.boardBox;

        // Subtle stage dim behind puzzle board
        ctx.save();
        ctx.fillStyle = "rgba(4, 7, 15, 0.44)";
        ctx.fillRect(0, 0, sim.stageW, sim.stageH);
        ctx.restore();

        // Hand drag & mouse pointer fallback updates
        const activeLabels = new Set<string>();
        if (sim.pointerActive && sim.pointerPos) {
          activeLabels.add("pointer");
          handleDragForInput("pointer", true, sim.pointerPos, now);
        } else {
          if (sim.dragHand === "pointer" && sim.dragPiece && sim.pointerPos) {
            handleDragForInput("pointer", false, sim.pointerPos, now);
          }
          mappedHands.forEach((h) => {
            activeLabels.add(h.slot);
            // Ignore spurious pinch if user closed full fist
            const effPinch = h.pinching && !h.fist;
            handleDragForInput(h.slot, effPinch, h.pts[8], now);
          });
        }

        if (sim.dragHand && !activeLabels.has(sim.dragHand) && sim.dragPiece) {
          handleDragForInput(
            sim.dragHand,
            false,
            { x: sim.dragPiece.x + sim.dragOffsetX, y: sim.dragPiece.y + sim.dragOffsetY },
            now
          );
        }

        if (!sim.dragPiece) {
          sim.solved = reconcilePlacedState(sim.pieces, box, sim.tileW, sim.tileH);
        }

        // Hover piece highlight from first detected hand or mouse pointer
        const hoverPoint =
          sim.pointerPos ?? (mappedHands[0] ? mappedHands[0].pts[8] : null);
        const hoveredPiece =
          !sim.dragPiece && hoverPoint
            ? findNearestPiece(sim.pieces, hoverPoint.x, hoverPoint.y)
            : null;

        // Update butter-smooth 60-144Hz positions & scales on every piece
        for (const p of sim.pieces) {
          if (p.dragging) {
            p.renderX += (p.x - p.renderX) * pieceFollowAlpha;
            p.renderY += (p.y - p.renderY) * pieceFollowAlpha;
            p.renderScale += (1.045 - p.renderScale) * pieceFollowAlpha;
          } else if (p.animating) {
            const t = Math.min(1, (now - p.animStartedAt) / p.animDurationMs);
            const e = easeOutCubic(t);
            p.renderX = p.animFromX + (p.animToX - p.animFromX) * e;
            p.renderY = p.animFromY + (p.animToY - p.animFromY) * e;
            p.renderScale += (1 - p.renderScale) * pieceFollowAlpha;
            if (t >= 1) {
              p.x = p.animToX;
              p.y = p.animToY;
              p.renderX = p.animToX;
              p.renderY = p.animToY;
              p.animating = false;
              p.displacing = false;
              clampPieceToBoard(p, box);
              p.x = p.placed ? box.x + p.col * sim.tileW : p.x;
              p.y = p.placed ? box.y + p.row * sim.tileH : p.y;
              p.renderX = p.x;
              p.renderY = p.y;
            }
          } else {
            p.renderX += (p.x - p.renderX) * pieceFollowAlpha;
            p.renderY += (p.y - p.renderY) * pieceFollowAlpha;
            const targetScale = hoveredPiece === p ? 1.018 : 1.0;
            p.renderScale += (targetScale - p.renderScale) * pieceFollowAlpha;
          }
        }

        // Draw Board Container
        ctx.save();
        ctx.fillStyle = "rgba(6, 9, 17, 0.92)";
        ctx.fillRect(box.x, box.y, box.width, box.height);

        ctx.strokeStyle = "rgba(255, 210, 125, 0.16)";
        ctx.lineWidth = 1;
        for (let i = 1; i < PUZZLE_GRID; i++) {
          ctx.beginPath();
          ctx.moveTo(box.x + i * sim.tileW, box.y);
          ctx.lineTo(box.x + i * sim.tileW, box.y + box.height);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(box.x, box.y + i * sim.tileH);
          ctx.lineTo(box.x + box.width, box.y + i * sim.tileH);
          ctx.stroke();
        }

        // Highlight target magnetic cell when dragging near home slot
        if (sim.dragPiece && isNearOwnCell(sim.dragPiece, box, sim.tileW, sim.tileH)) {
          const tx = box.x + sim.dragPiece.col * sim.tileW;
          const ty = box.y + sim.dragPiece.row * sim.tileH;
          ctx.fillStyle = "rgba(95, 174, 110, 0.24)";
          ctx.fillRect(tx, ty, sim.dragPiece.w, sim.dragPiece.h);
          ctx.strokeStyle = "#5fae6e";
          ctx.lineWidth = 2;
          ctx.strokeRect(tx + 1, ty + 1, sim.dragPiece.w - 2, sim.dragPiece.h - 2);
        }
        ctx.restore();

        // Draw pieces (locked first, movable next, dragged on top)
        const sorted = [...sim.pieces].sort((a, b) => {
          const rankA = a.dragging ? 2 : a.placed ? 0 : 1;
          const rankB = b.dragging ? 2 : b.placed ? 0 : 1;
          return rankA - rankB;
        });

        for (const piece of sorted) {
          if (!piece.canvas) continue;
          const cx = piece.renderX + piece.w / 2;
          const cy = piece.renderY + piece.h / 2;
          const drawX = -piece.w / 2;
          const drawY = -piece.h / 2;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(piece.renderScale, piece.renderScale);

          if (piece.dragging) {
            ctx.shadowColor = "rgba(255, 210, 125, 0.85)";
            ctx.shadowBlur = 18;
          } else if (hoveredPiece === piece) {
            ctx.shadowColor = "rgba(125, 211, 252, 0.5)";
            ctx.shadowBlur = 10;
          }

          ctx.drawImage(piece.canvas, drawX, drawY, piece.w, piece.h);

          const sinceSnap = piece.snapFlashAt > 0 ? now - piece.snapFlashAt : 9999;
          if (sinceSnap < 380) {
            const flashAlpha = (1 - sinceSnap / 380) * 0.48;
            ctx.fillStyle = `rgba(95, 174, 110, ${flashAlpha.toFixed(3)})`;
            ctx.fillRect(drawX, drawY, piece.w, piece.h);
          }

          ctx.strokeStyle = piece.dragging
            ? "#ffd27d"
            : piece.placed
            ? "rgba(95, 174, 110, 0.88)"
            : hoveredPiece === piece
            ? "rgba(125, 211, 252, 0.85)"
            : "rgba(248, 244, 236, 0.42)";
          ctx.lineWidth = piece.dragging ? 2.5 : piece.placed ? 1.5 : 1.25;
          ctx.strokeRect(drawX, drawY, piece.w, piece.h);
          ctx.restore();
        }

        // Board outer frame
        ctx.save();
        ctx.strokeStyle = sim.solved ? "#5fae6e" : "#ffd27d";
        ctx.lineWidth = 3;
        ctx.strokeRect(box.x, box.y, box.width, box.height);
        ctx.restore();
        drawLBrackets(ctx, box, sim.solved ? "#5fae6e" : "#ffd27d", 4, 20);

        if (sim.solved) {
          ctx.save();
          ctx.fillStyle = "rgba(95, 174, 110, 0.14)";
          ctx.fillRect(box.x, box.y, box.width, box.height);

          const bannerW = Math.min(box.width * 0.88, 300);
          const bx = box.x + (box.width - bannerW) / 2;
          const by = box.y + box.height / 2 - 20;
          ctx.fillStyle = "rgba(8, 12, 22, 0.86)";
          drawRoundedRectPath(ctx, bx, by, bannerW, 40, 20);
          ctx.fill();
          ctx.strokeStyle = "rgba(95, 174, 110, 0.8)";
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = "#86efac";
          ctx.font = "700 11px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("COMPLETE! HOLD FIST TO SAVE", box.x + box.width / 2, by + 20);
          ctx.restore();
        }

        // Glowing Hand Skeletons over Board
        drawHandOverlay(mappedHands, box);

        // Live Hand Pinch Cursors over Puzzle Board
        for (const h of mappedHands) {
          const tip = h.pts[8];
          ctx.save();
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, h.pinching ? 8 : 6, 0, Math.PI * 2);
          ctx.strokeStyle = h.pinching ? "#ffd27d" : "#7dd3fc";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 2, 0, Math.PI * 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.restore();
        }

        // Fist-Hold Circular Progress Ring
        if (sim.fistHoldSince !== null) {
          drawFistHoldRing((now - sim.fistHoldSince) / FIST_HOLD_MS, sim.solved);
        }

        // Camera Shutter Flash Decay
        if (sim.flashAlpha > 0.01) {
          ctx.save();
          ctx.fillStyle = `rgba(255, 255, 255, ${sim.flashAlpha.toFixed(3)})`;
          ctx.fillRect(0, 0, sim.stageW, sim.stageH);
          ctx.restore();
          sim.flashAlpha = Math.max(0, sim.flashAlpha - dtSec * 3.1);
        }

        syncHud(
          sim.solved
            ? "Solved! Close fist to save to strip"
            : "Pinch any piece to solve (Fist = retake)",
          sim.solved ? "solved" : "live"
        );
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [resetBoard, triggerSolveSave]);

  const toStageCoords = (clientX: number, clientY: number): { x: number; y: number } | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handleDownloadStrip = () => {
    if (galleryPrints.length === 0) return;
    soundManager.playSubmitConfirm();

    const targetW = galleryPrints[0].canvas.width;
    const scaledHeights = galleryPrints.map((entry) =>
      Math.round(entry.canvas.height * (targetW / entry.canvas.width))
    );
    const border = 26;
    const gap = 18;
    const footerH = 44;
    const totalW = targetW + border * 2;
    const totalH =
      border * 2 +
      scaledHeights.reduce((sum, h) => sum + h, 0) +
      gap * Math.max(0, galleryPrints.length - 1) +
      footerH;

    const out = document.createElement("canvas");
    out.width = totalW;
    out.height = totalH;
    const oCtx = out.getContext("2d");
    if (!oCtx) return;

    oCtx.fillStyle = "#ffffff";
    oCtx.fillRect(0, 0, totalW, totalH);

    let y = border;
    galleryPrints.forEach((entry, idx) => {
      const h = scaledHeights[idx];
      oCtx.drawImage(entry.canvas, border, y, targetW, h);
      y += h + gap;
    });

    oCtx.fillStyle = "#524e46";
    oCtx.font = "600 12px monospace";
    oCtx.textAlign = "center";
    oCtx.textBaseline = "middle";
    oCtx.fillText("TEMPLE.OS // PUZZLE·CAM", totalW / 2, totalH - footerH * 0.5);

    out.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `temple_puzzle_strip_${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, "image/png");
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      soundManager.playClick();
      setConfirmClear(true);
      return;
    }
    soundManager.playWindowClose();
    setConfirmClear(false);
    setGalleryPrints([]);
    resetBoard();
  };

  const dotClass =
    phaseTone === "solved"
      ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
      : phaseTone === "armed"
      ? "bg-[#ffd27d] shadow-[0_0_8px_#ffd27d]"
      : phaseTone === "live"
      ? "bg-sky-400 shadow-[0_0_8px_#38bdf8]"
      : "bg-amber-400/70";

  return (
    <div
      data-hand-puzzle="true"
      className="fixed inset-0 z-10 pointer-events-auto flex items-center justify-center p-3 sm:p-6 bg-[#040711]/72 backdrop-blur-md transition-opacity duration-200"
    >
      <div className="w-full h-full max-w-6xl max-h-[88vh] smoked-glass-menu rounded-2xl border border-[#ffd27d]/25 shadow-2xl overflow-hidden flex flex-col">
        {/* Top Studio Bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 bg-black/30 shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 font-whyte-mono text-xs tracking-[0.18em] text-[#ffd27d] uppercase">
              <Camera className="w-3.5 h-3.5 text-[#ffd27d]" />
              <span>PUZZLE·CAM</span>
            </div>
            <span className="hidden sm:inline font-whyte-mono text-[10px] tracking-[0.1em] text-[#F8F4EC]/45 uppercase">
              Hand-Frame Photobooth
            </span>
          </div>

          <div className="flex items-center gap-2">
            {placedSummary.active && (
              <div
                className={`px-2.5 py-1 rounded-md border text-[10px] font-whyte-mono uppercase tracking-[0.06em] ${
                  placedSummary.solved
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                    : "border-[#ffd27d]/35 bg-[#ffd27d]/10 text-[#ffd27d]"
                }`}
              >
                {placedSummary.placed} / {placedSummary.total} Pieces
              </div>
            )}

            <div className="px-2.5 py-1 rounded-full border border-white/15 bg-black/45 flex items-center gap-2 text-[10px] font-whyte-mono text-[#F8F4EC]/90">
              <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
              <span className="max-w-[230px] truncate">{phaseLabel}</span>
            </div>

            {placedSummary.active && (
              <button
                onClick={() => {
                  soundManager.playClick();
                  resetBoard();
                }}
                title="Retake photo (or hold closed fist)"
                className="px-2.5 py-1 rounded-md border border-white/15 bg-white/5 hover:bg-white/10 text-[10px] font-whyte-mono text-[#F8F4EC]/80 flex items-center gap-1.5 transition-colors"
              >
                <RotateCcw className="w-3 h-3 text-[#ffd27d]" />
                <span className="hidden md:inline">Retake</span>
              </button>
            )}

            {placedSummary.solved && (
              <button
                onClick={triggerSolveSave}
                title="Save solved puzzle to photo strip"
                className="px-2.5 py-1 rounded-md border border-emerald-400/50 bg-emerald-500/20 hover:bg-emerald-500/30 text-[10px] font-whyte-mono text-emerald-200 flex items-center gap-1 transition-colors"
              >
                <Sparkles className="w-3 h-3" />
                <span>Save Print</span>
              </button>
            )}

            {onSelectMode && (
              <div className="flex rounded-md overflow-hidden border border-white/15 bg-black/35 text-[9.5px] font-whyte-mono shrink-0">
                <button
                  onClick={() => {
                    soundManager.unlockAudio();
                    soundManager.playClick();
                    onSelectMode("naruto");
                  }}
                  title="Switch to Naruto & Sasuke hand FX (Alt+J)"
                  className="px-2 py-1 text-[#F8F4EC]/75 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.14)] transition-colors"
                >
                  Naruto
                </button>
                <button
                  onClick={() => {
                    soundManager.unlockAudio();
                    soundManager.playClick();
                    onSelectMode("jjk");
                  }}
                  title="Switch to JJK Cursed Techniques (Alt+J)"
                  className="px-2 py-1 text-[#F8F4EC]/75 hover:text-cyan-300 hover:bg-cyan-400/15 transition-colors border-l border-white/10"
                >
                  JJK
                </button>
                <button
                  type="button"
                  className="px-2 py-1 bg-emerald-400/20 text-emerald-300 border-l border-white/10 cursor-default"
                >
                  Puzzle
                </button>
              </div>
            )}

            {onExitPuzzle && (
              <button
                onClick={() => {
                  soundManager.playClick();
                  onExitPuzzle();
                }}
                title="Exit Puzzle Studio (Esc or Alt+P)"
                aria-label="Exit Puzzle Studio"
                className="p-1.5 rounded-md border border-white/10 bg-white/5 hover:bg-white/15 text-[#F8F4EC]/70 hover:text-[#F8F4EC] transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main Workspace: Webcam Canvas Stage + Right Photo Strip Rail */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row">
          {/* Interactive Webcam & 3x3 Puzzle Stage */}
          <div ref={stageWrapRef} className="relative flex-1 min-h-[260px] bg-[#06080f] overflow-hidden">
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                if (simRef.current.appState !== "puzzle") return;
                const pos = toStageCoords(e.clientX, e.clientY);
                if (!pos) return;
                simRef.current.pointerActive = true;
                simRef.current.pointerPos = pos;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                const pos = toStageCoords(e.clientX, e.clientY);
                if (pos) simRef.current.pointerPos = pos;
              }}
              onPointerUp={(e) => {
                simRef.current.pointerActive = false;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
              }}
              onPointerLeave={() => {
                simRef.current.pointerActive = false;
                simRef.current.pointerPos = null;
              }}
              className="w-full h-full block touch-none"
            />

            {/* Bottom Gesture Legend */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 text-[9.5px] font-whyte-mono text-[#F8F4EC]/75">
              <div className="flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-full bg-black/60 border border-white/10 backdrop-blur-sm">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full border border-[#ffd27d]" />
                  <span>2-Hand Pinch: Frame &amp; Shoot</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full border border-emerald-400 border-dashed" />
                  <span>1-Hand Pinch: Drag Piece</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-rose-400/90" />
                  <span>Hold Fist: Save / Retake</span>
                </span>
              </div>
              <div className="hidden sm:block px-2.5 py-1 rounded-full bg-black/55 border border-white/10 text-[#F8F4EC]/55">
                Alt+J: Switch Pack · Esc: Work
              </div>
            </div>
          </div>

          {/* Right Smoked-Glass Photo Strip Rail */}
          <aside className="w-full md:w-56 lg:w-60 shrink-0 border-t md:border-t-0 md:border-l border-white/10 bg-black/35 flex flex-col">
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-white/10">
              <span className="font-whyte-mono text-[10.5px] uppercase tracking-[0.16em] text-[#ffd27d]">
                Photo Strip
              </span>
              <span className="font-whyte-mono text-[10.5px] text-[#F8F4EC]/60">
                {galleryPrints.length} / {PUZZLE_STRIP_MAX}
              </span>
            </div>

            {galleryPrints.length >= PUZZLE_STRIP_MAX && (
              <div className="mx-3 mt-2.5 px-2.5 py-2 rounded-md border border-emerald-400/40 bg-emerald-500/15 text-[10px] font-whyte-mono text-emerald-200 text-center">
                Strip complete — download PNG or clear to shoot again.
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto p-3 flex md:flex-col gap-3 items-center md:items-stretch">
              {galleryPrints.length === 0 ? (
                <div className="w-full py-10 px-2 text-center font-whyte-mono text-[10px] leading-relaxed text-[#F8F4EC]/45">
                  Your solved 3×3 B&amp;W prints appear here.
                  <br />
                  Complete 3 puzzles for a full photobooth strip.
                </div>
              ) : (
                [...galleryPrints].reverse().map((print, idx) => {
                  const num = galleryPrints.length - idx;
                  return (
                    <div
                      key={print.id}
                      className="shrink-0 w-36 md:w-full bg-[#faf8f3] p-1.5 pb-2.5 rounded-sm shadow-md border border-black/15 transition-transform duration-200 hover:scale-[1.02]"
                    >
                      <PrintThumb
                        source={print.canvas}
                        alt={`Puzzle print #${num}`}
                      />
                      <div className="mt-1.5 flex items-center justify-between px-0.5 font-whyte-mono text-[8.5px] tracking-[0.06em] text-[#575249]">
                        <span>#{String(num).padStart(2, "0")}</span>
                        <span>{print.timeLabel}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-white/10 flex flex-col gap-2 shrink-0">
              <button
                onClick={handleDownloadStrip}
                disabled={galleryPrints.length === 0}
                className="w-full py-2 px-3 rounded-lg border border-[#ffd27d]/50 bg-[#ffd27d]/15 hover:bg-[#ffd27d] hover:text-[#141008] disabled:opacity-35 disabled:hover:bg-[#ffd27d]/15 disabled:hover:text-[#ffd27d] text-[#ffd27d] font-whyte-mono text-[10px] uppercase tracking-[0.1em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Strip</span>
              </button>

              <button
                onClick={handleClearAll}
                className={`w-full py-1.5 px-3 rounded-lg border font-whyte-mono text-[10px] uppercase tracking-[0.08em] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  confirmClear
                    ? "border-rose-400 bg-rose-500/80 text-white"
                    : "border-rose-400/45 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200"
                }`}
              >
                <Trash2 className="w-3 h-3" />
                <span>{confirmClear ? "Confirm Clear?" : "Clear Strip"}</span>
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
