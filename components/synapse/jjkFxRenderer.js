import * as THREE from "three";

const COUNT = 16000;
const SLASH_ARCS = 12;
const SLASH_SEGS = 6; // 6 segments per curved crescent slash arc

const VERTEX_SHADER = `
  attribute vec3 aToPos;
  attribute vec3 aFromColor;
  attribute vec3 aToColor;
  attribute float aFromSize;
  attribute float aToSize;
  attribute float aKind;
  attribute float aPhase;

  uniform float uPixelRatio;
  uniform float uMorph;
  uniform float uTime;

  varying vec3 vColor;

  void main() {
    float m = clamp(uMorph, 0.0, 1.0);
    // Quintic S-curve for buttery-smooth GPU morph transitions
    float e = m * m * m * (m * (m * 6.0 - 15.0) + 10.0);

    vec3 p = mix(position, aToPos, e);
    vec3 col = mix(aFromColor, aToColor, e);
    float sz = mix(aFromSize, aToSize, e);

    // Live GPU ambient simulation (zero CPU loops / zero buffer re-uploads)
    if (aKind > 0.5 && aKind < 1.5) {
      // Blood domain floor concentric ripples propagating smoothly outward
      float r = length(p.xz);
      float wave = sin(r * 0.72 - uTime * 3.8) * 0.4;
      p.y += wave * smoothstep(2.0, 10.0, r) * e;
      col.r += max(0.0, wave) * 0.75 * e;
    } else if (aKind >= 1.5 && aKind < 2.5) {
      // Continuously rising swirling crimson cinders
      float rise = (uTime * (4.0 + aPhase * 4.5) + aPhase * 32.0);
      p.y = -15.5 + mod(p.y + 15.5 + rise, 33.0);
      p.x += sin(uTime * 1.8 + aPhase * 19.0) * 1.1;
      p.z += cos(uTime * 1.5 + aPhase * 15.0) * 1.1;
    } else if (aKind >= 2.5) {
      // Breathing demonic core / eclipse glow
      float pulse = 1.0 + sin(uTime * 4.2 + aPhase * 6.2831) * 0.12;
      col *= mix(1.0, pulse, e);
      sz *= mix(1.0, 0.94 + 0.14 * pulse, e);
    }

    vColor = col;
    vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp(sz * uPixelRatio * (115.0 / max(1.0, -mvPosition.z)), 1.35, 42.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const FRAGMENT_SHADER = `
  uniform float uOpacity;
  varying vec3 vColor;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d2 = dot(uv, uv);
    if (d2 > 0.25) discard;

    // Silky dual-falloff core + outer additive bloom halo (clamped alpha for ANGLE/D3D11)
    float core = exp(-d2 * 24.0) * 1.35;
    float halo = exp(-d2 * 6.0) * 0.42;
    float alpha = clamp((core + halo) * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(vColor * alpha, alpha);
  }
`;

function genNeutral(i) {
  if (i < COUNT * 0.05) {
    const r = 14 + Math.random() * 20;
    const t = Math.random() * Math.PI * 2;
    const ph = Math.random() * Math.PI;
    return {
      x: r * Math.sin(ph) * Math.cos(t),
      y: r * Math.sin(ph) * Math.sin(t),
      z: r * Math.cos(ph),
      r: 0.14,
      g: 0.22,
      b: 0.38,
      s: 0.45,
      k: 0,
    };
  }
  return { x: 0, y: 0, z: 0, r: 0, g: 0, b: 0, s: 0, k: 0 };
}

function genRed(i) {
  const t = i / COUNT;
  if (t < 0.74) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const dx = Math.sin(phi) * Math.cos(theta);
    const dy = Math.sin(phi) * Math.sin(theta);
    const dz = Math.cos(phi);
    if (t < 0.1) {
      const r = Math.random() * 4.2;
      return { x: dx * r, y: dy * r, z: dz * r, r: 2.8, g: 0.9, b: 0.85, s: 2.6, k: 3 };
    }
    if (t < 0.32) {
      const r = 4.2 + Math.pow(Math.random(), 1.5) * 9;
      return { x: dx * r, y: dy * r, z: dz * r, r: 1.0, g: 0.08, b: 0.08, s: 1.3, k: 0 };
    }
    const armCount = 3;
    const spiralT = (t - 0.32) / 0.42;
    const angle = spiralT * 14 + (i % armCount) * ((Math.PI * 2) / armCount);
    const radius = 3 + spiralT * 31;
    return {
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
      z: (Math.random() - 0.5) * (8 * spiralT),
      r: 1.1,
      g: 0.06,
      b: 0.06,
      s: 1.1,
      k: 0,
    };
  }
  const SPIKES = 24;
  const k = i % SPIKES;
  const phi = Math.acos(1 - (2 * (k + 0.5)) / SPIKES);
  const theta = k * 2.39996;
  const r = 6 + Math.random() * 14;
  const jitter = 0.08 * r;
  return {
    x: r * Math.sin(phi) * Math.cos(theta) + (Math.random() - 0.5) * jitter,
    y: r * Math.sin(phi) * Math.sin(theta) + (Math.random() - 0.5) * jitter,
    z: r * Math.cos(phi) + (Math.random() - 0.5) * jitter,
    r: 1.2,
    g: 0.14,
    b: 0.1,
    s: 1.05,
    k: 0,
  };
}

function genVoid(i) {
  const frac = i / COUNT;
  if (frac < 0.04) {
    const r = Math.random() * 2.1;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    return {
      x: r * Math.sin(ph) * Math.cos(th),
      y: r * Math.sin(ph) * Math.sin(th),
      z: r * Math.cos(ph),
      r: 1.7,
      g: 1.8,
      b: 2.0,
      s: 2.0,
      k: 3,
    };
  }
  if (frac < 0.36) {
    const ringRadii = [5.2, 9.0, 12.8, 16.6, 20.4, 24.0];
    const ringIdx = i % ringRadii.length;
    const rad = ringRadii[ringIdx];
    const angle = (i / (COUNT * 0.32)) * Math.PI * 36 + ringIdx * 0.5;
    const isHorizon = ringIdx === ringRadii.length - 1;
    return {
      x: rad * Math.cos(angle),
      y: rad * Math.sin(angle),
      z: (Math.random() - 0.5) * (isHorizon ? 0.9 : 0.4),
      r: isHorizon ? 1.55 : 0.65,
      g: isHorizon ? 1.65 : 1.1,
      b: isHorizon ? 1.85 : 1.5,
      s: isHorizon ? 2.2 : 1.25,
      k: 0,
    };
  }
  if (frac < 0.48) {
    const rad = 18 + Math.random() * 14;
    const angle = Math.random() * Math.PI * 2;
    return {
      x: rad * Math.cos(angle),
      y: (Math.random() - 0.5) * 68,
      z: rad * Math.sin(angle),
      r: 0.25,
      g: 0.95,
      b: 1.4,
      s: 0.85,
      k: 0,
    };
  }
  const radius = 26 + Math.random() * 68;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  return {
    x: radius * Math.sin(phi) * Math.cos(theta),
    y: radius * Math.sin(phi) * Math.sin(theta),
    z: radius * Math.cos(phi),
    r: 0.14,
    g: 0.72,
    b: 1.35,
    s: 0.8,
    k: 0,
  };
}

function genPurple(i) {
  if (i % 5 === 0) {
    return {
      x: (Math.random() - 0.5) * 86,
      y: (Math.random() - 0.5) * 86,
      z: (Math.random() - 0.5) * 86,
      r: 0.75,
      g: 0.45,
      b: 1.25,
      s: 0.95,
      k: 0,
    };
  }
  if (i < COUNT * 0.12) {
    const r = Math.random() * 6;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    return {
      x: r * Math.sin(ph) * Math.cos(th),
      y: r * Math.sin(ph) * Math.sin(th),
      z: r * Math.cos(ph),
      r: 2.1,
      g: 1.5,
      b: 2.6,
      s: 2.6,
      k: 3,
    };
  }
  const r = 17;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  return {
    x: r * Math.sin(phi) * Math.cos(theta),
    y: r * Math.sin(phi) * Math.sin(theta),
    z: r * Math.cos(phi),
    r: 0.95,
    g: 0.42,
    b: 1.85,
    s: 2.3,
    k: 0,
  };
}

function sampleCrispRoof(i, maxX, maxZ, baseY, dropY, cornerLift) {
  const modeRoll = (i * 0.6180339887) % 1;
  let u, v;
  let isSpine = false;

  if (modeRoll < 0.34) {
    // Razor outer fascia border + upturned eaves rim
    const side = i % 4;
    const s = Math.random() * 2 - 1;
    const e = 0.96 + (Math.random() - 0.5) * 0.04;
    if (side === 0) { u = e; v = s; }
    else if (side === 1) { u = -e; v = s; }
    else if (side === 2) { u = s; v = e; }
    else { u = s; v = -e; }
    isSpine = true;
  } else if (modeRoll < 0.58) {
    // 4 crisp curved diagonal corner hip ridges
    const sU = i % 2 === 0 ? 1 : -1;
    const sV = (i >> 1) % 2 === 0 ? 1 : -1;
    const d = Math.random();
    u = sU * d + (Math.random() - 0.5) * 0.018;
    v = sV * d + (Math.random() - 0.5) * 0.018;
    isSpine = true;
  } else if (modeRoll < 0.78) {
    // Symmetrical radiating rafter ribs (taruki)
    const ribs = 16;
    const rib = ((i % ribs) / (ribs - 1)) * 2 - 1;
    const axisX = (i >> 4) % 2 === 0;
    if (axisX) {
      u = rib + (Math.random() - 0.5) * 0.012;
      v = Math.random() * 2 - 1;
    } else {
      v = rib + (Math.random() - 0.5) * 0.012;
      u = Math.random() * 2 - 1;
    }
    isSpine = false;
  } else {
    // Crisp interior pagoda tile fill
    u = Math.random() * 2 - 1;
    v = Math.random() * 2 - 1;
  }

  const au = Math.abs(u);
  const av = Math.abs(v);
  const edge = Math.max(au, av);
  // Concave Japanese sori curve: drops steeply from ridge then flares skyward at corners
  const sori =
    Math.pow(au * av, 1.35) * cornerLift + Math.pow(edge, 3.2) * (cornerLift * 0.36);
  const y = baseY - Math.pow(edge, 0.84) * dropY + sori + (Math.random() - 0.5) * 0.14;
  return { x: u * maxX, y, z: v * maxZ, isSpine };
}

function genShrine(i) {
  const t = i / COUNT;

  // 1. Razor-sharp Crimson Blood Moon Eclipse Halo behind the Shrine (0..11%)
  if (t < 0.11) {
    const isRim = Math.random() < 0.85;
    const ang = Math.random() * Math.PI * 2;
    const rad = isRim ? 19.6 + (Math.random() - 0.5) * 0.55 : 14 + Math.random() * 5.2;
    return {
      x: rad * Math.cos(ang),
      y: 3.4 + rad * Math.sin(ang),
      z: -16.5 + (Math.random() - 0.5) * 0.4,
      r: isRim ? 2.6 : 0.8,
      g: isRim ? 0.22 : 0.03,
      b: isRim ? 0.14 : 0.03,
      s: isRim ? 1.85 : 0.9,
      k: 3,
    };
  }

  // 2. Lower Upturned Concave Pagoda Roof (11..28%)
  if (t < 0.28) {
    const pt = sampleCrispRoof(i, 21.5, 14.5, 5.4, 5.0, 5.1);
    return {
      x: pt.x,
      y: pt.y,
      z: pt.z,
      r: pt.isSpine ? 2.3 : 1.05,
      g: pt.isSpine ? 0.42 : 0.06,
      b: pt.isSpine ? 0.28 : 0.06,
      s: pt.isSpine ? 1.4 : 0.9,
      k: 0,
    };
  }

  // 3. Upper Tier Roof + Curved Demon Horn Finials (28..45%)
  if (t < 0.45) {
    if (t > 0.408) {
      const side = i % 2 === 0 ? 1 : -1;
      const f = Math.random();
      if (f < 0.36) {
        // Horizontal ridge beam
        return {
          x: (Math.random() * 2 - 1) * 7.2,
          y: 12.1 + (Math.random() - 0.5) * 0.28,
          z: (Math.random() - 0.5) * 0.45,
          r: 2.35,
          g: 1.05,
          b: 0.85,
          s: 1.45,
          k: 0,
        };
      }
      // Graceful curved demon horns sweeping upward from ridge ends
      const hT = (f - 0.36) / 0.64;
      const ang = hT * Math.PI * 0.5;
      return {
        x: side * (6.9 + Math.sin(ang) * 4.4) + (Math.random() - 0.5) * 0.2,
        y: 12.0 + (1 - Math.cos(ang)) * 3.8 + (Math.random() - 0.5) * 0.18,
        z: (Math.random() - 0.5) * 0.35,
        r: 2.5,
        g: 1.75,
        b: 1.5,
        s: 1.55,
        k: 3,
      };
    }
    const pt = sampleCrispRoof(i, 13.8, 9.2, 11.7, 4.4, 4.3);
    return {
      x: pt.x,
      y: pt.y,
      z: pt.z,
      r: pt.isSpine ? 2.35 : 1.15,
      g: pt.isSpine ? 0.48 : 0.08,
      b: pt.isSpine ? 0.32 : 0.07,
      s: pt.isSpine ? 1.45 : 0.92,
      k: 0,
    };
  }

  // 4. Crisp Cylindrical Sanctuary Columns, Crossbeams & Fanged Demonic Maw (45..61%)
  if (t < 0.61) {
    const sub = (t - 0.45) / 0.16;
    if (sub < 0.48) {
      // 4 crisp cylindrical pillar shells + gold/bone trim rings
      const idx4 = i % 4;
      const px = (idx4 < 2 ? 1 : -1) * 9.8;
      const pz = idx4 % 2 === 0 ? 6.0 : -6.0;
      const th = Math.random() * Math.PI * 2;
      const y = -11.0 + Math.random() * 14.8;
      const isCollar = Math.abs(y - 2.3) < 0.55 || Math.abs(y + 10.2) < 0.55;
      const pr = isCollar ? 1.05 : 0.72 + (Math.random() - 0.5) * 0.12;
      return {
        x: px + pr * Math.cos(th),
        y,
        z: pz + pr * Math.sin(th),
        r: isCollar ? 2.1 : 1.05,
        g: isCollar ? 1.45 : 0.25,
        b: isCollar ? 1.3 : 0.22,
        s: isCollar ? 1.3 : 0.95,
        k: 0,
      };
    }
    if (sub < 0.7) {
      // Upturned Torii lintel beams framing the entrance cleanly
      const isTop = Math.random() < 0.65;
      const u = Math.random() * 2 - 1;
      const bz = (i % 2 === 0 ? 1 : -1) * 6.0;
      const archLift = isTop ? Math.pow(Math.abs(u), 2.2) * 1.15 : 0;
      const beamY = (isTop ? 2.5 : -9.5) + archLift;
      return {
        x: u * (isTop ? 13.8 : 11.2),
        y: beamY + (Math.random() - 0.5) * 0.42,
        z: bz + (Math.random() - 0.5) * 0.42,
        r: isTop ? 1.85 : 1.35,
        g: isTop ? 0.34 : 0.18,
        b: isTop ? 0.24 : 0.15,
        s: 1.15,
        k: 0,
      };
    }
    // Glowing inner Demonic Maw Eye + Top/Bottom Curved Bone Fangs
    const fangRoll = Math.random();
    if (fangRoll < 0.42) {
      // 6 pointed bone fangs above & below center portal
      const fangIdx = i % 6;
      const fx = -3.6 + fangIdx * 1.44;
      const isUpper = (i >> 3) % 2 === 0;
      const fLen = Math.random();
      const width = (1 - fLen) * 0.38;
      return {
        x: fx + (Math.random() - 0.5) * width,
        y: isUpper ? -1.1 - fLen * 1.65 : -5.9 + fLen * 1.65,
        z: (Math.random() - 0.5) * 0.4,
        r: 2.0,
        g: 1.8,
        b: 1.65,
        s: 1.25,
        k: 0,
      };
    }
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * 2.5;
    return {
      x: rad * Math.cos(ang),
      y: -3.5 + rad * Math.sin(ang) * 0.78,
      z: (Math.random() - 0.5) * 0.6,
      r: 3.0,
      g: 0.42,
      b: 0.18,
      s: 2.2,
      k: 3,
    };
  }

  // 5. Crisp Stepped Temple Plinths & Rounded Skull Mounds (61..76%)
  if (t < 0.76) {
    if (t < 0.68) {
      const upperStep = Math.random() < 0.52;
      const sx = upperStep ? 13.0 : 16.4;
      const sz = upperStep ? 8.4 : 10.8;
      const sy = upperStep ? -11.4 : -13.1;
      const side = i % 4;
      const u = Math.random() * 2 - 1;
      let x = u * sx;
      let z = u * sz;
      if (side === 0) { x = sx; z = u * sz; }
      else if (side === 1) { x = -sx; z = u * sz; }
      else if (side === 2) { z = sz; x = u * sx; }
      else { z = -sz; x = u * sx; }
      return {
        x: x + (Math.random() - 0.5) * 0.35,
        y: sy + (Math.random() - 0.5) * 0.38,
        z: z + (Math.random() - 0.5) * 0.35,
        r: 1.7,
        g: 1.1,
        b: 0.95,
        s: 1.18,
        k: 0,
      };
    }
    // Stacked rounded skull domes at base stairs
    const side = i % 2 === 0 ? 1 : -1;
    const skullIdx = i % 7;
    const sx = side * (13.2 + (skullIdx % 3) * 2.3);
    const sz = -2.2 + Math.floor(skullIdx / 3) * 2.4;
    const sy = -13.6 + (skullIdx % 2) * 1.15;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    const r = 1.05;
    return {
      x: sx + r * Math.sin(ph) * Math.cos(th),
      y: sy + r * Math.cos(ph) * 0.95,
      z: sz + r * Math.sin(ph) * Math.sin(th),
      r: 1.65,
      g: 1.42,
      b: 1.28,
      s: 1.2,
      k: 0,
    };
  }

  // 6. Live GPU Rippling Blood Mirror Lake (76..91%, k = 1 animated in vertex shader)
  if (t < 0.91) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 2.5 + Math.sqrt(Math.random()) * 40.5;
    return {
      x: rad * Math.cos(ang),
      y: -15.0,
      z: rad * Math.sin(ang) * 0.78,
      r: 0.85,
      g: 0.04,
      b: 0.04,
      s: 1.0,
      k: 1,
    };
  }

  // 7. Continuous Floating Crimson Ash & Embers (91..100%, k = 2 animated in vertex shader)
  return {
    x: (Math.random() - 0.5) * 64,
    y: -15.5 + Math.random() * 33,
    z: (Math.random() - 0.5) * 34,
    r: 2.25,
    g: 0.28,
    b: 0.14,
    s: 1.15,
    k: 2,
  };
}

function buildPreset(genFn) {
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const siz = new Float32Array(COUNT);
  const kind = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    const p = genFn(i);
    pos[i * 3] = p.x;
    pos[i * 3 + 1] = p.y;
    pos[i * 3 + 2] = p.z;
    col[i * 3] = p.r;
    col[i * 3 + 1] = p.g;
    col[i * 3 + 2] = p.b;
    siz[i] = p.s;
    kind[i] = p.k;
  }
  return { pos, col, siz, kind };
}

export class JjkFxRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      70,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.1,
      1000
    );
    this.camera.position.z = 62;

    // Precompute ALL 5 techniques once at startup for zero-stutter switching
    this.presets = {
      neutral: buildPreset(genNeutral),
      red: buildPreset(genRed),
      void: buildPreset(genVoid),
      purple: buildPreset(genPurple),
      shrine: buildPreset(genShrine),
    };

    const fromPos = new Float32Array(this.presets.neutral.pos);
    const toPos = new Float32Array(this.presets.neutral.pos);
    const fromCol = new Float32Array(this.presets.neutral.col);
    const toCol = new Float32Array(this.presets.neutral.col);
    const fromSiz = new Float32Array(this.presets.neutral.siz);
    const toSiz = new Float32Array(this.presets.neutral.siz);
    const kindArr = new Float32Array(this.presets.neutral.kind);
    const phaseArr = new Float32Array(COUNT);
    for (let i = 0; i < COUNT; i++) phaseArr[i] = Math.random();

    this.fromPos = fromPos;
    this.toPos = toPos;
    this.fromCol = fromCol;
    this.toCol = toCol;
    this.fromSiz = fromSiz;
    this.toSiz = toSiz;
    this.kindArr = kindArr;

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(fromPos, 3));
    this.geometry.setAttribute("aToPos", new THREE.BufferAttribute(toPos, 3));
    this.geometry.setAttribute("aFromColor", new THREE.BufferAttribute(fromCol, 3));
    this.geometry.setAttribute("aToColor", new THREE.BufferAttribute(toCol, 3));
    this.geometry.setAttribute("aFromSize", new THREE.BufferAttribute(fromSiz, 1));
    this.geometry.setAttribute("aToSize", new THREE.BufferAttribute(toSiz, 1));
    this.geometry.setAttribute("aKind", new THREE.BufferAttribute(kindArr, 1));
    this.geometry.setAttribute("aPhase", new THREE.BufferAttribute(phaseArr, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uPixelRatio: { value: dpr },
        uOpacity: { value: 0 },
        uMorph: { value: 1 },
        uTime: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(this.geometry, this.material);
    this.scene.add(this.points);

    // Smooth curved Crescent Cleave / Dismantle arcs (multi-segment lines, zero allocations in rAF)
    const totalSegVerts = SLASH_ARCS * SLASH_SEGS * 2;
    this.slashPositions = new Float32Array(totalSegVerts * 3);
    this.slashColors = new Float32Array(totalSegVerts * 3);
    this.slashGeo = new THREE.BufferGeometry();
    this.slashGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(this.slashPositions, 3)
    );
    this.slashGeo.setAttribute(
      "color",
      new THREE.BufferAttribute(this.slashColors, 3)
    );
    this.slashMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.slashMesh = new THREE.LineSegments(this.slashGeo, this.slashMat);
    this.scene.add(this.slashMesh);
    this.slashes = Array.from({ length: SLASH_ARCS }, () => ({
      life: 0,
      maxLife: 0.24,
      cooldown: Math.random() * 0.2,
    }));

    this.currentTech = "neutral";
    this.morphProgress = 1;
    this.shakeAmount = 0;
    this.opacity = 0;
    this.camZ = 62;
    this.disposed = false;
    this.startTs = performance.now();
    this.lastTs = this.startTs;

    this.animate = this.animate.bind(this);
    this.rafId = requestAnimationFrame(this.animate);
  }

  setTechnique(tech) {
    if (this.currentTech === tech) return;

    // Snapshot current eased visual state as the new 'from' state (smooth mid-morph interrupt!)
    const m = Math.max(0, Math.min(1, this.morphProgress));
    const e = m * m * m * (m * (m * 6 - 15) + 10);
    for (let i = 0; i < COUNT * 3; i++) {
      this.fromPos[i] += (this.toPos[i] - this.fromPos[i]) * e;
      this.fromCol[i] += (this.toCol[i] - this.fromCol[i]) * e;
    }
    for (let i = 0; i < COUNT; i++) {
      this.fromSiz[i] += (this.toSiz[i] - this.fromSiz[i]) * e;
    }

    const next = this.presets[tech] || this.presets.neutral;
    this.toPos.set(next.pos);
    this.toCol.set(next.col);
    this.toSiz.set(next.siz);
    this.kindArr.set(next.kind);

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aToPos.needsUpdate = true;
    this.geometry.attributes.aFromColor.needsUpdate = true;
    this.geometry.attributes.aToColor.needsUpdate = true;
    this.geometry.attributes.aFromSize.needsUpdate = true;
    this.geometry.attributes.aToSize.needsUpdate = true;
    this.geometry.attributes.aKind.needsUpdate = true;

    this.currentTech = tech;
    this.morphProgress = 0;
    // Shrine & Void use smooth cinematic dolly glide instead of jitter shake
    this.shakeAmount = tech === "red" || tech === "purple" ? 0.85 : 0;
    if (tech === "shrine") this.camZ = 67;
  }

  resize(width, height) {
    if (this.disposed) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(width, height, false);
    this.material.uniforms.uPixelRatio.value = dpr;
    this.camera.aspect = width / Math.max(1, height);
    this.camera.updateProjectionMatrix();
  }

  animate(now) {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.animate);

    const dtMs = Math.min(50, Math.max(4, now - this.lastTs));
    this.lastTs = now;
    const dtSec = dtMs * 0.001;
    const elapsedSec = (now - this.startTs) * 0.001;

    const targetOpacity = this.currentTech === "neutral" ? 0 : 1;
    const fadeSpeed = targetOpacity > this.opacity ? 0.012 : 0.0065;
    this.opacity += (targetOpacity - this.opacity) * (1 - Math.exp(-dtMs * fadeSpeed));

    if (this.opacity < 0.004 && this.currentTech === "neutral") {
      this.slashMat.opacity = 0;
      this.canvas.style.transform = "translate3d(0, 0, 0)";
      this.renderer.clear();
      return;
    }

    // Advance pure GPU morph clock cleanly over ~0.68s
    if (this.morphProgress < 1) {
      this.morphProgress = Math.min(1, this.morphProgress + dtSec / 0.68);
    }

    this.material.uniforms.uOpacity.value = this.opacity;
    this.material.uniforms.uMorph.value = this.morphProgress;
    this.material.uniforms.uTime.value = elapsedSec;

    // Smooth camera dolly surge into Malevolent Shrine
    const targetCamZ = this.currentTech === "shrine" ? 60.5 : 62.0;
    this.camZ += (targetCamZ - this.camZ) * (1 - Math.exp(-dtMs * 0.008));
    this.camera.position.z = this.camZ;

    // Brief tremor only for kinetic explosions (Red/Purple), crystal smooth for Shrine/Void
    if (this.shakeAmount > 0.01) {
      this.shakeAmount *= Math.exp(-dtSec * 9.0);
      const sx = (Math.random() - 0.5) * 11 * this.shakeAmount;
      const sy = (Math.random() - 0.5) * 11 * this.shakeAmount;
      this.canvas.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
    } else {
      this.shakeAmount = 0;
      this.canvas.style.transform = "translate3d(0, 0, 0)";
    }

    const rotAlpha = 1 - Math.exp(-dtMs * 0.0085);
    if (this.currentTech === "red") {
      this.points.rotation.x += (0 - this.points.rotation.x) * rotAlpha;
      this.points.rotation.z -= 2.9 * dtSec;
      this.points.rotation.y += 1.15 * dtSec;
    } else if (this.currentTech === "purple") {
      this.points.rotation.x += (0 - this.points.rotation.x) * rotAlpha;
      this.points.rotation.z += 3.6 * dtSec;
      this.points.rotation.y += 1.5 * dtSec;
    } else if (this.currentTech === "shrine") {
      const twoPi = Math.PI * 2;
      let rz = this.points.rotation.z % twoPi;
      if (rz > Math.PI) rz -= twoPi;
      if (rz < -Math.PI) rz += twoPi;
      this.points.rotation.z = rz * (1 - Math.min(1, rotAlpha * 1.4));
      this.points.rotation.x += (0.08 - this.points.rotation.x) * rotAlpha;
      const targetYaw = Math.sin(elapsedSec * 0.55) * 0.2;
      this.points.rotation.y += (targetYaw - this.points.rotation.y) * rotAlpha;
    } else if (this.currentTech === "void") {
      this.points.rotation.x += (0 - this.points.rotation.x) * rotAlpha;
      this.points.rotation.z += 0.14 * dtSec;
      this.points.rotation.y += 0.25 * dtSec;
    } else {
      this.points.rotation.x += (0 - this.points.rotation.x) * rotAlpha;
      this.points.rotation.y += 0.25 * dtSec;
    }

    this.updateSlashes(dtSec);
    this.renderer.render(this.scene, this.camera);
  }

  updateSlashes(dtSec) {
    const active = this.currentTech === "shrine" && this.opacity > 0.15;
    this.slashMat.opacity = active ? this.opacity * 0.95 : 0;
    if (!active) return;

    const sPos = this.slashPositions;
    const sCol = this.slashColors;

    for (let i = 0; i < SLASH_ARCS; i++) {
      const s = this.slashes[i];
      const baseFloat = i * SLASH_SEGS * 6;
      if (s.life > 0) {
        s.life -= dtSec;
        const k = Math.max(0, s.life / s.maxLife);
        for (let seg = 0; seg < SLASH_SEGS; seg++) {
          // Taper brightness cleanly toward arc ends, fiery white center fading to crimson
          const midWeight = 1 - Math.abs((seg + 0.5) / SLASH_SEGS - 0.5) * 1.6;
          const intensity = k * Math.max(0.15, midWeight);
          const o = baseFloat + seg * 6;
          sCol[o] = intensity;
          sCol[o + 1] = intensity * k * 0.55;
          sCol[o + 2] = intensity * k * 0.5;
          sCol[o + 3] = intensity * 0.95;
          sCol[o + 4] = intensity * k * 0.3;
          sCol[o + 5] = intensity * k * 0.25;
        }
      } else {
        s.cooldown -= dtSec;
        if (s.cooldown <= 0) {
          // Generate smooth 6-segment curved crescent blade slash
          const cx = (Math.random() - 0.5) * 44;
          const cy = -9 + Math.random() * 22;
          const cz = 3 + Math.random() * 14;
          const ang = (Math.random() - 0.5) * Math.PI * 0.85;
          const halfSpan = 8 + Math.random() * 11;
          const bend = (Math.random() < 0.5 ? 1 : -1) * (1.5 + Math.random() * 2.8);
          const dirX = Math.cos(ang);
          const dirY = Math.sin(ang);
          const normX = -dirY;
          const normY = dirX;

          for (let seg = 0; seg < SLASH_SEGS; seg++) {
            const u0 = (seg / SLASH_SEGS) * 2 - 1;
            const u1 = ((seg + 1) / SLASH_SEGS) * 2 - 1;
            const curve0 = (1 - u0 * u0) * bend;
            const curve1 = (1 - u1 * u1) * bend;
            const o = baseFloat + seg * 6;
            sPos[o] = cx + dirX * u0 * halfSpan + normX * curve0;
            sPos[o + 1] = cy + dirY * u0 * halfSpan + normY * curve0;
            sPos[o + 2] = cz;
            sPos[o + 3] = cx + dirX * u1 * halfSpan + normX * curve1;
            sPos[o + 4] = cy + dirY * u1 * halfSpan + normY * curve1;
            sPos[o + 5] = cz;
          }
          s.maxLife = 0.16 + Math.random() * 0.12;
          s.life = s.maxLife;
          s.cooldown = 0.05 + Math.random() * 0.14;
        } else {
          for (let seg = 0; seg < SLASH_SEGS * 6; seg++) {
            sCol[baseFloat + seg] = 0;
          }
        }
      }
    }

    this.slashGeo.attributes.position.needsUpdate = true;
    this.slashGeo.attributes.color.needsUpdate = true;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.geometry.dispose();
    this.material.dispose();
    this.slashGeo.dispose();
    this.slashMat.dispose();
    this.renderer.dispose();
  }
}
