/**
 * One Euro Filter for low-latency landmark smoothing without high-frequency jitter.
 * Reference: Casiez, Roussel, Vogel (CHI 2012)
 */
export class OneEuroFilter {
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;

  private xPrev: number | null = null;
  private dxPrev = 0;
  private tPrev: number | null = null;

  constructor(minCutoff = 1.4, beta = 0.04, dCutoff = 1.0) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  public reset(): void {
    this.xPrev = null;
    this.dxPrev = 0;
    this.tPrev = null;
  }

  public filter(x: number, timestampSec: number): number {
    if (this.xPrev === null || this.tPrev === null) {
      this.xPrev = x;
      this.dxPrev = 0;
      this.tPrev = timestampSec;
      return x;
    }

    const dt = Math.max(1e-4, timestampSec - this.tPrev);
    this.tPrev = timestampSec;

    const dx = (x - this.xPrev) / dt;
    const edx = this.lowPass(dx, this.dxPrev, this.alpha(dt, this.dCutoff));
    this.dxPrev = edx;

    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    const filtered = this.lowPass(x, this.xPrev, this.alpha(dt, cutoff));
    this.xPrev = filtered;
    return filtered;
  }

  private alpha(dt: number, cutoff: number): number {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / dt);
  }

  private lowPass(x: number, prev: number, a: number): number {
    return a * x + (1 - a) * prev;
  }
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export class LandmarkSmoother {
  private filters: Array<[OneEuroFilter, OneEuroFilter, OneEuroFilter]> = [];

  constructor(
    private readonly count = 21,
    private readonly minCutoff = 1.6,
    private readonly beta = 0.06
  ) {
    this.init();
  }

  private init(): void {
    this.filters = Array.from({ length: this.count }, () => [
      new OneEuroFilter(this.minCutoff, this.beta),
      new OneEuroFilter(this.minCutoff, this.beta),
      new OneEuroFilter(this.minCutoff, this.beta),
    ]);
  }

  public reset(): void {
    for (const [fx, fy, fz] of this.filters) {
      fx.reset();
      fy.reset();
      fz.reset();
    }
  }

  public smooth(landmarks: Point3D[], timestampMs: number): Point3D[] {
    const tSec = timestampMs / 1000;
    return landmarks.map((pt, idx) => {
      const triple = this.filters[idx];
      if (!triple) return pt;
      return {
        x: triple[0].filter(pt.x, tSec),
        y: triple[1].filter(pt.y, tSec),
        z: triple[2].filter(pt.z, tSec),
      };
    });
  }
}
