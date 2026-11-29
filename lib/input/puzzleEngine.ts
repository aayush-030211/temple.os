import { Point3D } from "./oneEuroFilter";

export const PUZZLE_GRID = 3;
export const PUZZLE_STRIP_MAX = 3;
export const FREEZE_HOLD_MS = 220;
export const COUNTDOWN_SECONDS = 3;
export const FIST_HOLD_MS = 450;
export const FRAME_GRACE_MS = 450;
export const SNAP_DISTANCE_RATIO = 0.45;
export const DISPLACE_ANIM_MS = 220;
export const SNAP_ANIM_MS = 140;
export const SHATTER_COLS = 6;
export const SHATTER_ROWS = 6;
export const SHATTER_DURATION_MS = 850;
export const FRAME_PADDING = 28;
export const MIN_FRAME_SIZE = 72;

export const PHOTOBOOTH_CONTRAST_ALPHA = 1.32;
export const PHOTOBOOTH_BRIGHTNESS_BETA = 10;
export const PHOTOBOOTH_NOISE_STD = 14;

export interface Box2D {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CoverRect {
  drawW: number;
  drawH: number;
  offX: number;
  offY: number;
}

export interface PuzzlePiece<TCanvas = HTMLCanvasElement> {
  row: number;
  col: number;
  w: number;
  h: number;
  x: number;
  y: number;
  renderX: number;
  renderY: number;
  renderScale: number;
  animFromX: number;
  animFromY: number;
  animToX: number;
  animToY: number;
  animStartedAt: number;
  animDurationMs: number;
  animating: boolean;
  displacing: boolean;
  placed: boolean;
  dragging: boolean;
  snapFlashAt: number;
  canvas?: TCanvas;
}

function dist2D(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Computes exact aspect-preserving `object-cover` mapping for drawing `srcW x srcH` video
 * onto a `dstW x dstH` canvas.
 */
export function computeCoverRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number
): CoverRect {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) {
    return { drawW: dstW, drawH: dstH, offX: 0, offY: 0 };
  }
  const srcAspect = srcW / srcH;
  const dstAspect = dstW / dstH;
  if (dstAspect > srcAspect) {
    const drawW = dstW;
    const drawH = dstW / srcAspect;
    return { drawW, drawH, offX: 0, offY: (dstH - drawH) * 0.5 };
  }
  const drawH = dstH;
  const drawW = dstH * srcAspect;
  return { drawW, drawH, offX: (dstW - drawW) * 0.5, offY: 0 };
}

/**
 * Maps HandTracker's already-mirrored normalized [0..1] landmark onto canvas pixel coordinates
 * aligned 1:1 with a video drawn via `computeCoverRect`.
 */
export function mirroredNormToCanvas(
  pt: { x: number; y: number },
  rect: CoverRect
): { x: number; y: number } {
  return {
    x: rect.offX + pt.x * rect.drawW,
    y: rect.offY + pt.y * rect.drawH,
  };
}

/**
 * Computes the clamped viewfinder bounding box spanned by two index fingertips in canvas space.
 */
export function computeHandFrameBox(
  tipA: { x: number; y: number },
  tipB: { x: number; y: number },
  canvasW: number,
  canvasH: number,
  padding = FRAME_PADDING
): Box2D {
  const minX = Math.min(tipA.x, tipB.x) - padding;
  const maxX = Math.max(tipA.x, tipB.x) + padding;
  const minY = Math.min(tipA.y, tipB.y) - padding;
  const maxY = Math.max(tipA.y, tipB.y) + padding;

  const x = Math.max(0, minX);
  const y = Math.max(0, minY);
  const width = Math.max(0, Math.min(canvasW, maxX) - x);
  const height = Math.max(0, Math.min(canvasH, maxY) - y);
  return { x, y, width, height };
}

/**
 * Robust geometric closed-fist detector for PuzzleCam save/reset hold:
 * avoids missing tight fists where the thumb touches the curled index finger.
 */
export function isPuzzleFist(lm: Point3D[]): boolean {
  if (lm.length < 21) return false;
  const wrist = lm[0];
  const pairs: Array<[number, number]> = [
    [8, 5],
    [12, 9],
    [16, 13],
    [20, 17],
  ];
  let curled = 0;
  for (const [tipIdx, mcpIdx] of pairs) {
    if (dist2D(lm[tipIdx], wrist) < dist2D(lm[mcpIdx], wrist) * 1.05) {
      curled++;
    }
  }
  return curled >= 4;
}

export function isPointInBoard(px: number, py: number, box: Box2D | null): boolean {
  if (!box) return false;
  return px >= box.x && px <= box.x + box.width && py >= box.y && py <= box.y + box.height;
}

export function clampPieceToBoard<T>(piece: PuzzlePiece<T>, box: Box2D): void {
  piece.x = Math.min(Math.max(piece.x, box.x), box.x + box.width - piece.w);
  piece.y = Math.min(Math.max(piece.y, box.y), box.y + box.height - piece.h);
}

export function startPieceTween<T>(
  piece: PuzzlePiece<T>,
  targetX: number,
  targetY: number,
  nowMs: number,
  durationMs: number,
  isDisplacement = false
): void {
  piece.animFromX = piece.renderX;
  piece.animFromY = piece.renderY;
  piece.animToX = targetX;
  piece.animToY = targetY;
  piece.x = targetX;
  piece.y = targetY;
  piece.animStartedAt = nowMs;
  piece.animDurationMs = Math.max(16, durationMs);
  piece.animating = true;
  piece.displacing = isDisplacement;
}

export function isNearOwnCell<T>(
  piece: PuzzlePiece<T>,
  box: Box2D,
  tileW: number,
  tileH: number
): boolean {
  const correctX = box.x + piece.col * tileW;
  const correctY = box.y + piece.row * tileH;
  const tolerance = Math.min(tileW, tileH) * SNAP_DISTANCE_RATIO;
  return Math.hypot(piece.x - correctX, piece.y - correctY) < tolerance;
}

export function reconcilePlacedState<T>(
  pieces: PuzzlePiece<T>[],
  box: Box2D | null,
  tileW: number,
  tileH: number
): boolean {
  if (!box || pieces.length === 0) return false;
  for (const piece of pieces) {
    if (piece.displacing || piece.dragging) continue;
    piece.placed = isNearOwnCell(piece, box, tileW, tileH);
  }
  return pieces.every((p) => p.placed);
}

/**
 * Finds the best puzzle piece to grab near canvas point (px, py),
 * biasing slightly toward unplaced pieces so nearby locked tiles aren't accidentally pulled.
 */
export function findNearestPiece<T>(
  pieces: PuzzlePiece<T>[],
  px: number,
  py: number
): PuzzlePiece<T> | null {
  let best: PuzzlePiece<T> | null = null;
  let bestScore = Infinity;
  for (const piece of pieces) {
    if (piece.displacing) continue;
    const cx = piece.x + piece.w / 2;
    const cy = piece.y + piece.h / 2;
    const d = Math.hypot(px - cx, py - cy);
    const hitRadius = Math.max(piece.w, piece.h) * 0.75;
    if (d < hitRadius) {
      const score = d + (piece.placed ? hitRadius * 0.35 : 0);
      if (score < bestScore) {
        best = piece;
        bestScore = score;
      }
    }
  }
  return best;
}

/**
 * Displaces any piece currently occupying (targetRow, targetCol) smoothly to a free slot.
 */
export function displaceCellOccupant<T>(
  pieces: PuzzlePiece<T>[],
  piece: PuzzlePiece<T>,
  targetRow: number,
  targetCol: number,
  box: Box2D,
  tileW: number,
  tileH: number,
  nowMs: number,
  grid = PUZZLE_GRID
): boolean {
  const cellX = box.x + targetCol * tileW;
  const cellY = box.y + targetRow * tileH;

  const occupant = pieces.find((p) => {
    if (p === piece || p.displacing) return false;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    return cx >= cellX && cx < cellX + tileW && cy >= cellY && cy < cellY + tileH;
  });
  if (!occupant) return false;
  if (occupant.row === targetRow && occupant.col === targetCol && occupant.placed) {
    return false;
  }

  occupant.placed = false;

  const freeCells: Array<{ row: number; col: number }> = [];
  for (let row = 0; row < grid; row++) {
    for (let col = 0; col < grid; col++) {
      if (row === targetRow && col === targetCol) continue;
      const cx0 = box.x + col * tileW;
      const cy0 = box.y + row * tileH;
      const taken = pieces.some((p) => {
        if (p === occupant || p === piece || p.displacing) return false;
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        return cx >= cx0 && cx < cx0 + tileW && cy >= cy0 && cy < cy0 + tileH;
      });
      if (!taken) freeCells.push({ row, col });
    }
  }

  const targetSlot =
    freeCells.length > 0
      ? freeCells[Math.floor(Math.random() * freeCells.length)]
      : { row: occupant.row, col: occupant.col };

  const jitterX = (Math.random() - 0.5) * tileW * 0.42;
  const jitterY = (Math.random() - 0.5) * tileH * 0.42;
  const rawX = box.x + targetSlot.col * tileW + jitterX;
  const rawY = box.y + targetSlot.row * tileH + jitterY;
  const clampedX = Math.min(Math.max(rawX, box.x), box.x + box.width - occupant.w);
  const clampedY = Math.min(Math.max(rawY, box.y), box.y + box.height - occupant.h);

  startPieceTween(occupant, clampedX, clampedY, nowMs, DISPLACE_ANIM_MS, true);
  return true;
}

export function snapPieceToCell<T>(
  pieces: PuzzlePiece<T>[],
  piece: PuzzlePiece<T>,
  box: Box2D,
  tileW: number,
  tileH: number,
  nowMs: number,
  instant = false
): void {
  displaceCellOccupant(pieces, piece, piece.row, piece.col, box, tileW, tileH, nowMs);
  const targetX = box.x + piece.col * tileW;
  const targetY = box.y + piece.row * tileH;
  piece.placed = true;
  piece.snapFlashAt = nowMs;
  if (instant) {
    piece.x = targetX;
    piece.y = targetY;
    piece.renderX = targetX;
    piece.renderY = targetY;
    piece.animating = false;
    piece.displacing = false;
  } else {
    startPieceTween(piece, targetX, targetY, nowMs, SNAP_ANIM_MS, false);
  }
}

export function shuffleArray<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function gaussianNoise(std: number): number {
  const u1 = Math.random() || 1e-6;
  const u2 = Math.random();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2) * std;
}

/**
 * Applies classic high-contrast monochrome photobooth film grain once at snapshot capture.
 * Live framing uses GPU Canvas2D filter + cached grain tile to avoid per-frame CPU pixel loops.
 */
export function applyPhotoboothEffect(data: Uint8ClampedArray): void {
  for (let i = 0; i < data.length; i += 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    let v = gray * PHOTOBOOTH_CONTRAST_ALPHA + PHOTOBOOTH_BRIGHTNESS_BETA;
    v += gaussianNoise(PHOTOBOOTH_NOISE_STD);
    v = v < 0 ? 0 : v > 255 ? 255 : v;
    data[i] = data[i + 1] = data[i + 2] = v;
  }
}

/**
 * Generates a tileable 128x128 grain canvas once so live B&W preview renders at 60-144 FPS on GPU.
 */
export function createFilmGrainCanvas(size = 128): HTMLCanvasElement {
  const grain = document.createElement("canvas");
  grain.width = size;
  grain.height = size;
  const gCtx = grain.getContext("2d");
  if (!gCtx) return grain;
  const img = gCtx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 90;
    d[i] = d[i + 1] = d[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v;
    d[i + 3] = 255;
  }
  gCtx.putImageData(img, 0, 0);
  return grain;
}
