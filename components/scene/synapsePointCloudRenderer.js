import * as THREE from "three";

const MAX_POINTS = 54000;
const MIN_POINTS = 16000;

function seededRand(seed) {
  let s = seed | 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSynapsePointCloudRenderer(canvas, onContextLostChange) {
  const reducedMotionQuery =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  const getReducedMotion = () => Boolean(reducedMotionQuery && reducedMotionQuery.matches);

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight), false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.setClearColor(0x06080d, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    52,
    Math.max(1, canvas.clientWidth) / Math.max(1, canvas.clientHeight),
    0.5,
    180
  );
  camera.position.set(0, 14.5, 26);
  camera.lookAt(0, 1.2, -10);

  // Build God's Eye tactical point-cloud geometry:
  // Layer 0 = cyber terrain lattice & monolithic structures
  // Layer 1 = concentric radar rings
  // Layer 2 = floating orbital telemetry dust
  const positions = new Float32Array(MAX_POINTS * 3);
  const layers = new Float32Array(MAX_POINTS);
  const seeds = new Float32Array(MAX_POINTS * 3);
  const sizes = new Float32Array(MAX_POINTS);

  const rand = seededRand(1337);
  let idx = 0;

  const pushPoint = (x, y, z, layer, size) => {
    if (idx >= MAX_POINTS) return;
    positions[idx * 3] = x;
    positions[idx * 3 + 1] = y;
    positions[idx * 3 + 2] = z;
    layers[idx] = layer;
    seeds[idx * 3] = rand();
    seeds[idx * 3 + 1] = rand();
    seeds[idx * 3 + 2] = rand();
    sizes[idx] = size;
    idx++;
  };

  // 1. Monolithic Cyber Towers & Topographic Grid (~34k points)
  const gridCols = 160;
  const gridRows = 160;
  for (let r = 0; r < gridRows && idx < 34000; r++) {
    for (let c = 0; c < gridCols && idx < 34000; c++) {
      const u = (c / gridCols - 0.5) * 84;
      const v = (r / gridRows - 0.5) * 84 - 10;
      const radial = Math.hypot(u, v + 10);

      // Quantized architectural citadel steps near center, wave ridges farther out
      let elevation =
        Math.sin(u * 0.19) * Math.cos(v * 0.19) * 1.6 +
        Math.sin((u + v) * 0.08) * 1.1;

      if (radial > 14 && radial < 30 && Math.abs(Math.sin(u * 0.45)) > 0.88 && Math.abs(Math.cos(v * 0.45)) > 0.88) {
        elevation += 5.5 + rand() * 8.0;
      }

      pushPoint(u, elevation - 2.4, v, 0.0, 1.35 + rand() * 0.8);
    }
  }

  // 2. Concentric Radar Rings (~8k points)
  const ringRadii = [5, 10, 16, 23, 31];
  for (const rad of ringRadii) {
    const count = Math.floor(rad * 64);
    for (let i = 0; i < count && idx < 43000; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * rad;
      const z = Math.sin(angle) * rad - 10;
      pushPoint(x, -1.6 + (rand() - 0.5) * 0.15, z, 1.0, 1.8);
    }
  }

  // 3. Floating Ambient Data Dust (~11k points, subdued to keep desktop icons readable)
  while (idx < MAX_POINTS) {
    const x = (rand() - 0.5) * 88;
    const y = rand() * 20 - 1;
    const z = (rand() - 0.5) * 80 - 8;
    pushPoint(x, y, z, 2.0, 0.8 + rand() * 0.9);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aLayer", new THREE.BufferAttribute(layers, 1));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));
  geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geometry.setDrawRange(0, MAX_POINTS);

  const uniforms = {
    uTime: { value: 0 },
    uGlitch: { value: 0 },
    uRed: { value: 0 },
    uLock: { value: 0 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uPixelRatio: { value: renderer.getPixelRatio() },
    uReducedMotion: { value: getReducedMotion() ? 1.0 : 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute float aLayer;
      attribute vec3 aSeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uGlitch;
      uniform float uRed;
      uniform float uLock;
      uniform vec2 uPointer;
      uniform float uPixelRatio;
      uniform float uReducedMotion;

      varying float vDepth;
      varying float vLayer;
      varying float vSweep;
      varying float vSeed;
      varying float vGlitchBand;

      float hash11(float p) {
        p = fract(p * 0.1031);
        p *= p + 33.33;
        p *= p + p;
        return fract(p);
      }

      void main() {
        vec3 pos = position;
        float motionScale = mix(1.0, 0.15, uReducedMotion);

        // Subtle idle drift
        if (aLayer > 1.5) {
          pos.y += sin(uTime * 0.45 + aSeed.x * 6.2831) * 0.75 * motionScale;
          pos.x += cos(uTime * 0.31 + aSeed.y * 6.2831) * 0.55 * motionScale;
        } else {
          pos.y += sin(uTime * 0.65 + pos.x * 0.18 + pos.z * 0.14) * 0.18 * motionScale;
        }

        // Pointer repulsion field in XZ plane
        vec2 ptrWorld = vec2(uPointer.x * 24.0, -uPointer.y * 18.0 - 10.0);
        vec2 delta = pos.xz - ptrWorld;
        float dist = length(delta);
        if (dist < 7.5 && dist > 0.001) {
          float push = (1.0 - dist / 7.5);
          pos.xz += normalize(delta) * push * 1.45 * motionScale;
          pos.y += push * 0.9 * motionScale;
        }

        // Radar sweep intensity for floor/rings
        float angle = atan(pos.z + 10.0, pos.x);
        float sweepAngle = mod(uTime * 0.85, 6.2831853) - 3.1415926;
        float angDiff = abs(mod(angle - sweepAngle + 3.1415926, 6.2831853) - 3.1415926);
        vSweep = smoothstep(0.42, 0.0, angDiff) * step(aLayer, 1.5);

        // Glitch displacement: scanline jitter + per-slice horizontal tear
        float g = uGlitch * mix(1.0, 0.25, uReducedMotion);
        float sliceBand = floor(pos.y * 2.2 + uTime * 7.0);
        float sliceNoise = (hash11(sliceBand + aSeed.z * 3.1) - 0.5) * 2.0;
        float sliceMask = step(0.68, hash11(sliceBand * 1.7 + floor(uTime * 8.0)));
        pos.x += sliceNoise * sliceMask * g * 3.8;
        pos.z += sin(pos.y * 14.0 + uTime * 11.0) * g * 0.45;
        vGlitchBand = sliceMask * g;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        vDepth = -mvPosition.z;
        vLayer = aLayer;
        vSeed = aSeed.x;

        float baseSize = aSize * (0.9 + vSweep * 0.45 + uLock * 0.2);
        gl_PointSize = clamp((baseSize * uPixelRatio * 34.0) / max(vDepth, 1.2), 1.0, 4.4);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uGlitch;
      uniform float uRed;
      uniform float uLock;
      uniform float uReducedMotion;

      varying float vDepth;
      varying float vLayer;
      varying float vSweep;
      varying float vSeed;
      varying float vGlitchBand;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float r = length(uv);
        if (r > 0.5) discard;

        float core = smoothstep(0.5, 0.08, r);
        float depthFade = smoothstep(68.0, 5.0, vDepth);

        // Restrained smoked-silver telemetry palette (keeps desktop icons legible)
        vec3 nearMono = vec3(0.64, 0.68, 0.75);
        vec3 farMono = vec3(0.13, 0.16, 0.21);
        vec3 baseColor = mix(farMono, nearMono, depthFade);

        // Subtle radar highlight accent
        baseColor += vec3(0.18, 0.21, 0.26) * vSweep;

        // Chromatic RGB edge split scaled by glitch & lock
        float split = max(uGlitch, uLock * 0.6) * 0.34;
        float rChan = smoothstep(0.5, 0.05, length(uv - vec2(split * 0.16, 0.0)));
        float bChan = smoothstep(0.5, 0.05, length(uv + vec2(split * 0.16, 0.0)));
        vec3 splitColor = vec3(rChan * baseColor.r, core * baseColor.g, bChan * baseColor.b);
        baseColor = mix(baseColor, splitColor, clamp(uGlitch + uLock * 0.5, 0.0, 1.0));

        // Crimson hostile bleed driven by uRed
        vec3 hostileRed = mix(vec3(0.42, 0.04, 0.06), vec3(0.95, 0.16, 0.20), depthFade);
        vec3 finalColor = mix(baseColor, hostileRed, clamp(uRed, 0.0, 1.0));

        // Safe flicker capped <= 2.4 Hz (disabled in reduced-motion)
        float flickerWave = 0.86 + 0.14 * sin(uTime * 12.5 + vSeed * 25.0);
        float flicker = mix(1.0, flickerWave, clamp(max(uGlitch, uLock) * (1.0 - uReducedMotion), 0.0, 1.0));

        float layerDim = vLayer > 1.5 ? 0.58 : 1.0;
        float alpha = core * (0.14 + 0.34 * depthFade + vSweep * 0.20 + vGlitchBand * 0.22) * flicker * layerDim;
        gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 0.58));
      }
    `,
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);

  const target = {
    glitch: 0,
    red: 0,
    lock: 0,
    fxEnabled: true,
    pointerX: 0,
    pointerY: 0,
  };
  const current = {
    glitch: 0,
    red: 0,
    lock: 0,
    pointerX: 0,
    pointerY: 0,
  };

  let activeCount = MAX_POINTS;
  const frameWindow = [];
  let lastTimeMs = performance.now();
  let disposed = false;

  const handleContextLost = (e) => {
    e.preventDefault();
    onContextLostChange?.(true);
  };
  const handleContextRestored = () => {
    onContextLostChange?.(false);
  };
  canvas.addEventListener("webglcontextlost", handleContextLost, false);
  canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

  const damp = (cur, tgt, dt, attackRate, decayRate) => {
    const rate = tgt > cur ? attackRate : decayRate;
    return cur + (tgt - cur) * (1 - Math.exp(-rate * dt));
  };

  return {
    reducedMotion: getReducedMotion(),
    setTargets({ glitch, red, lock, fxEnabled }) {
      if (typeof glitch === "number") target.glitch = Math.max(0, Math.min(1, glitch));
      if (typeof red === "number") target.red = Math.max(0, Math.min(1, red));
      if (typeof lock === "number") target.lock = Math.max(0, Math.min(1, lock));
      if (typeof fxEnabled === "boolean") target.fxEnabled = fxEnabled;
    },
    setPointer(x, y, active = true) {
      target.pointerX = active ? Math.max(-1, Math.min(1, x)) : 0;
      target.pointerY = active ? Math.max(-1, Math.min(1, y)) : 0;
    },
    resize() {
      if (disposed) return;
      const w = Math.max(1, canvas.clientWidth);
      const h = Math.max(1, canvas.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      uniforms.uPixelRatio.value = renderer.getPixelRatio();
    },
    render(nowMs) {
      if (disposed) return;
      const dtMs = Math.min(50, Math.max(0.5, nowMs - lastTimeMs));
      lastTimeMs = nowMs;
      const dt = dtMs / 1000;

      // Adaptive point-count quality scaler targeting 60fps on integrated GPUs
      frameWindow.push(dtMs);
      if (frameWindow.length >= 30) {
        const avg = frameWindow.reduce((a, b) => a + b, 0) / frameWindow.length;
        frameWindow.length = 0;
        if (avg > 19.5 && activeCount > MIN_POINTS) {
          activeCount = Math.max(MIN_POINTS, Math.floor(activeCount * 0.8));
          geometry.setDrawRange(0, activeCount);
        } else if (avg < 12.0 && activeCount < MAX_POINTS) {
          activeCount = Math.min(MAX_POINTS, Math.floor(activeCount * 1.15));
          geometry.setDrawRange(0, activeCount);
        }
      }

      const fxScale = target.fxEnabled ? 1 : 0;
      current.glitch = damp(current.glitch, target.glitch * fxScale, dt, 12.0, 2.4);
      current.red = damp(current.red, target.red, dt, 10.0, 2.2);
      current.lock = damp(current.lock, target.lock, dt, 12.0, 2.8);
      current.pointerX = damp(current.pointerX, target.pointerX, dt, 8.0, 6.0);
      current.pointerY = damp(current.pointerY, target.pointerY, dt, 8.0, 6.0);

      uniforms.uTime.value += dt;
      uniforms.uGlitch.value = current.glitch;
      uniforms.uRed.value = current.red;
      uniforms.uLock.value = current.lock;
      uniforms.uPointer.value.set(current.pointerX, current.pointerY);
      uniforms.uReducedMotion.value = getReducedMotion() ? 1.0 : 0.0;

      // Subtle tactical orbital camera drift driven by pointer
      const motion = getReducedMotion() ? 0.15 : 1.0;
      camera.position.x = current.pointerX * 1.8 * motion;
      camera.position.y = 14.5 + current.pointerY * 0.9 * motion;
      camera.lookAt(0, 1.2, -10);

      renderer.render(scene, camera);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    },
  };
}
