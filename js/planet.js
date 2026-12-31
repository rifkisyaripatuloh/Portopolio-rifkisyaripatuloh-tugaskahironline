/* ══════════════════════════════════════════════════════════════
   3D REALISTIC INTERACTIVE PLANET (Three.js + Procedural PBR/GLSL)
   ══════════════════════════════════════════════════════════════ */
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const skipLoader = document.documentElement.classList.contains('skip-loader');
const yieldFrame = () => skipLoader ? Promise.resolve() : new Promise(resolve => setTimeout(resolve, 16));

(async () => {
  const section = document.getElementById('home');
  const aboutSection = document.getElementById('about');
  const stage = document.getElementById('planet-stage');
  const canvas = document.getElementById('planet-canvas');
  const fallback = document.getElementById('planet-fallback');
  const geoTag = document.getElementById('planet-geo-tag');
  const warpOverlay = document.getElementById('planet-warp-overlay');
  const btnJelajahi = document.getElementById('btn-jelajahi');
  const btnSpin = document.getElementById('planet-toggle-spin');
  const btnReset = document.getElementById('planet-reset-view');
  const presetBtns = Array.from(document.querySelectorAll('.planet-ctrl-btn[data-preset]'));
  if (!section || !stage || !canvas) {
    if (window.__finishLoader) window.__finishLoader();
    return;
  }

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isDark = document.documentElement.classList.contains('dark');

  if (window.__setLoaderProgress) window.__setLoaderProgress(22, 'Menyiapkan engine WebGL...');
  await yieldFrame();

  /* ── Initialize WebGL Renderer ── */
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
  } catch (_) {
    if (fallback) fallback.classList.add('show');
    if (window.__finishLoader) window.__finishLoader();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(0, 0.25, 8.6);

  /* ── Fast Deterministic 3D Noise (Seamless on Unit Sphere, Zero Polar Pinch) ── */
  const PERM = new Uint8Array(512);
  (() => {
    const p = new Uint8Array(256);
    let seed = 133742;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = p[i]; p[i] = p[j]; p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  })();

  const fade = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const hash3 = (x, y, z) => PERM[(PERM[(PERM[x & 255] + (y & 255)) & 255] + (z & 255)) & 255] / 255;

  function noise3(x, y, z) {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
    const fx = fade(x - ix), fy = fade(y - iy), fz = fade(z - iz);
    const n000 = hash3(ix, iy, iz);
    const n100 = hash3(ix + 1, iy, iz);
    const n010 = hash3(ix, iy + 1, iz);
    const n110 = hash3(ix + 1, iy + 1, iz);
    const n001 = hash3(ix, iy, iz + 1);
    const n101 = hash3(ix + 1, iy, iz + 1);
    const n011 = hash3(ix, iy + 1, iz + 1);
    const n111 = hash3(ix + 1, iy + 1, iz + 1);
    return lerp(
      lerp(lerp(n000, n100, fx), lerp(n010, n110, fx), fy),
      lerp(lerp(n001, n101, fx), lerp(n011, n111, fx), fy),
      fz
    );
  }

  function fbm3(x, y, z, octaves = 5) {
    let val = 0, amp = 0.5, freq = 1.0, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += amp * noise3(x * freq, y * freq, z * freq);
      norm += amp;
      freq *= 2.04;
      amp *= 0.5;
    }
    return val / norm;
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  /* ── Build High-Detail Procedural Planet Textures ── */
  function buildPlanetTextures(width = 768, height = 384) {
    const colorCanvas = document.createElement('canvas');
    const maskCanvas = document.createElement('canvas'); // R: elevation, G: ocean mask, B: city lights
    colorCanvas.width = maskCanvas.width = width;
    colorCanvas.height = maskCanvas.height = height;

    const cCtx = colorCanvas.getContext('2d');
    const mCtx = maskCanvas.getContext('2d');
    const cImg = cCtx.createImageData(width, height);
    const mImg = mCtx.createImageData(width, height);
    const cD = cImg.data, mD = mImg.data;
    const seaLevel = 0.515;
    let bestPin = null;
    let bestPinScore = -1;

    for (let y = 0; y < height; y++) {
      const v = (y + 0.5) / height;
      const phi = v * Math.PI;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      const absLat = Math.abs(cosPhi);

      for (let x = 0; x < width; x++) {
        const u = (x + 0.5) / width;
        const theta = u * Math.PI * 2;
        const sx = -sinPhi * Math.cos(theta);
        const sy = cosPhi;
        const sz = sinPhi * Math.sin(theta);

        // Fast 2-octave domain warp for organic coastlines
        const wx = fbm3(sx * 1.45 + 3.1, sy * 1.45 + 1.7, sz * 1.45 - 2.3, 2) - 0.5;
        const wy = fbm3(sx * 1.45 - 2.4, sy * 1.45 + 4.2, sz * 1.45 + 0.9, 2) - 0.5;
        const wz = fbm3(sx * 1.45 + 0.8, sy * 1.45 - 3.6, sz * 1.45 + 2.7, 2) - 0.5;

        const elevRaw = fbm3(
          (sx + wx * 0.62) * 1.95 + 1.2,
          (sy + wy * 0.62) * 1.95 - 0.6,
          (sz + wz * 0.62) * 1.95 + 2.4,
          5
        );
        const detail = fbm3(sx * 9.5 + 11.1, sy * 9.5 - 4.7, sz * 9.5 + 6.3, 2);
        const elev = elevRaw * 0.88 + detail * 0.12;
        const moisture = fbm3(sx * 2.8 - 5.2, sy * 2.8 + 2.1, sz * 2.8 - 1.4, 3);

        const idx = (y * width + x) * 4;
        let r, g, b;
        let isOcean = 0;
        let bumpVal = 0;
        let cityVal = 0;

        const iceEdge = 0.785 - elev * 0.08 + (detail - 0.5) * 0.09;
        const iceMask = smoothstep(iceEdge, iceEdge + 0.11, absLat);

        if (elev < seaLevel) {
          const depth = clamp((seaLevel - elev) / 0.24, 0, 1);
          const shelf = 1 - smoothstep(0.0, 0.24, depth);
          const deep = smoothstep(0.18, 0.95, depth);
          r = lerp(lerp(24, 12, deep), 42, shelf * 0.82);
          g = lerp(lerp(72, 34, deep), 148, shelf * 0.85);
          b = lerp(lerp(126, 74, deep), 182, shelf * 0.76);
          r += (detail - 0.5) * 8;
          g += (detail - 0.5) * 12;
          b += (detail - 0.5) * 16;
          isOcean = 255;
          bumpVal = 10;
        } else {
          const h = clamp((elev - seaLevel) / (1 - seaLevel), 0, 1);
          const hNorm = clamp(h / 0.36, 0, 1);
          bumpVal = 24 + Math.min(230, Math.round(hNorm * 215));

          let fr = lerp(34, 62, detail);
          let fg = lerp(82, 118, moisture);
          let fb = lerp(52, 66, detail * 0.6);

          const desertLat = smoothstep(0.18, 0.36, absLat) * (1 - smoothstep(0.56, 0.72, absLat));
          const arid = desertLat * smoothstep(0.52, 0.30, moisture);
          fr = lerp(fr, lerp(168, 198, detail), arid * 0.86);
          fg = lerp(fg, lerp(144, 168, detail), arid * 0.86);
          fb = lerp(fb, lerp(104, 124, detail), arid * 0.86);

          const coast = 1 - smoothstep(0.0, 0.032, h);
          fr = lerp(fr, 192, coast * 0.55);
          fg = lerp(fg, 180, coast * 0.55);
          fb = lerp(fb, 148, coast * 0.55);

          const rock = smoothstep(0.32, 0.64, hNorm + (detail - 0.5) * 0.25);
          fr = lerp(fr, 108, rock * 0.78);
          fg = lerp(fg, 112, rock * 0.78);
          fb = lerp(fb, 120, rock * 0.78);

          const snow = smoothstep(0.68, 0.92, hNorm + (detail - 0.5) * 0.14);
          fr = lerp(fr, 232, snow);
          fg = lerp(fg, 238, snow);
          fb = lerp(fb, 246, snow);

          r = fr; g = fg; b = fb;

          const coastalHabit = (1 - smoothstep(0.02, 0.38, h)) * (1 - smoothstep(0.62, 0.76, absLat));
          const cluster = fbm3(sx * 16.0 - 3.3, sy * 16.0 + 7.2, sz * 16.0 + 1.9, 2);
          const spark = noise3(sx * 48.0, sy * 48.0, sz * 48.0);
          const density = smoothstep(0.54, 0.78, cluster) * (0.4 + 0.6 * smoothstep(0.42, 0.85, spark));
          cityVal = clamp(Math.round(density * coastalHabit * (1 - arid * 0.45) * 255), 0, 255);

          if (h > 0.025 && h < 0.14 && absLat < 0.28 && sz > 0.25 && sx > -0.65 && sx < 0.65) {
            const score = sz * 1.4 - Math.abs(sx - 0.18) - Math.abs(cosPhi + 0.12);
            if (score > bestPinScore) {
              bestPinScore = score;
              bestPin = { x: sx, y: sy, z: sz };
            }
          }
        }

        if (iceMask > 0.001) {
          const iceTone = 224 + (detail - 0.5) * 24;
          r = lerp(r, iceTone * 0.95, iceMask);
          g = lerp(g, iceTone * 0.98, iceMask);
          b = lerp(b, Math.min(252, iceTone * 1.04), iceMask);
          isOcean = Math.round(lerp(isOcean, 95, iceMask));
          cityVal = Math.round(cityVal * (1 - iceMask));
        }

        cD[idx] = clamp(Math.round(r), 0, 255);
        cD[idx + 1] = clamp(Math.round(g), 0, 255);
        cD[idx + 2] = clamp(Math.round(b), 0, 255);
        cD[idx + 3] = 255;

        mD[idx] = bumpVal;
        mD[idx + 1] = isOcean;
        mD[idx + 2] = cityVal;
        mD[idx + 3] = 255;
      }
    }

    // Separate fast 512x256 cloud layer for silky wisps & snappy load time
    const cw = 512, ch = 256;
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = cw; cloudCanvas.height = ch;
    const clCtx = cloudCanvas.getContext('2d');
    const clImg = clCtx.createImageData(cw, ch);
    const clD = clImg.data;
    for (let y = 0; y < ch; y++) {
      const phi = ((y + 0.5) / ch) * Math.PI;
      const sinPhi = Math.sin(phi), cosPhi = Math.cos(phi);
      const bandBias = Math.sin(phi * 5.0) * 0.035;
      for (let x = 0; x < cw; x++) {
        const theta = ((x + 0.5) / cw) * Math.PI * 2;
        const sx = -sinPhi * Math.cos(theta);
        const sy = cosPhi;
        const sz = sinPhi * Math.sin(theta);
        const cwx = fbm3(sx * 2.1 + 7.1, sy * 2.1 - 3.2, sz * 2.1 + 1.4, 2) - 0.5;
        const cwy = fbm3(sx * 2.1 - 1.9, sy * 2.1 + 5.6, sz * 2.1 - 4.1, 2) - 0.5;
        const cloudBand = fbm3(
          (sx + cwx * 0.82) * 3.1 + 2.2,
          (sy + cwy * 0.42) * 4.4 - 1.1,
          (sz + cwx * 0.82) * 3.1 + 5.8,
          4
        );
        const cloudWisp = smoothstep(0.49, 0.77, cloudBand + bandBias);
        const idx = (y * cw + x) * 4;
        clD[idx] = 248;
        clD[idx + 1] = 250;
        clD[idx + 2] = 255;
        clD[idx + 3] = Math.round(cloudWisp * 228);
      }
    }

    cCtx.putImageData(cImg, 0, 0);
    mCtx.putImageData(mImg, 0, 0);
    clCtx.putImageData(clImg, 0, 0);

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const mkTex = (cnv, srgb = false) => {
      const tex = new THREE.CanvasTexture(cnv);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.anisotropy = maxAniso;
      if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    return {
      colorTex: mkTex(colorCanvas, true),
      maskTex: mkTex(maskCanvas, false),
      cloudTex: mkTex(cloudCanvas, false),
      pinDir: bestPin
        ? new THREE.Vector3(bestPin.x, bestPin.y, bestPin.z).normalize()
        : new THREE.Vector3(0.35, -0.14, 0.92).normalize()
    };
  }

  /* ── Procedural Cratered Moon Texture ── */
  function buildMoonTextures(width = 512, height = 256) {
    const cnv = document.createElement('canvas');
    cnv.width = width; cnv.height = height;
    const ctx = cnv.getContext('2d');
    const img = ctx.createImageData(width, height);
    const d = img.data;

    const craters = [];
    let s = 90817;
    const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 42; i++) {
      const z = rng() * 2 - 1;
      const t = rng() * Math.PI * 2;
      const r = Math.sqrt(Math.max(0, 1 - z * z));
      craters.push({ x: r * Math.cos(t), y: z, z: r * Math.sin(t), rad: 0.08 + rng() * 0.22 });
    }

    for (let y = 0; y < height; y++) {
      const phi = ((y + 0.5) / height) * Math.PI;
      const sinP = Math.sin(phi), cosP = Math.cos(phi);
      for (let x = 0; x < width; x++) {
        const theta = ((x + 0.5) / width) * Math.PI * 2;
        const sx = sinP * Math.cos(theta), sy = cosP, sz = sinP * Math.sin(theta);

        let n = fbm3(sx * 4.2 + 2.1, sy * 4.2 - 1.5, sz * 4.2 + 4.3, 4);
        let tone = 138 + (n - 0.5) * 90;
        for (let k = 0; k < craters.length; k++) {
          const c = craters[k];
          const dx = sx - c.x, dy = sy - c.y, dz = sz - c.z;
          const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (dist < c.rad) {
            const q = dist / c.rad;
            if (q < 0.78) tone -= (1 - q / 0.78) * 34;
            else tone += Math.sin((q - 0.78) / 0.22 * Math.PI) * 16;
          }
        }
        const idx = (y * width + x) * 4;
        const v = clamp(Math.round(tone), 55, 228);
        d[idx] = v;
        d[idx + 1] = clamp(v + 3, 0, 255);
        d[idx + 2] = clamp(v + 12, 0, 255);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cnv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ── Build Scene Hierarchy ── */
  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  // Sun direction (crisp dramatic 3/4 rim-key light)
  const sunDir = new THREE.Vector3(1.0, 0.42, 0.72).normalize();

  if (window.__setLoaderProgress) window.__setLoaderProgress(38, 'Membentuk topografi & lautan...');
  await yieldFrame();

  const { colorTex, maskTex, cloudTex, pinDir } = buildPlanetTextures(768, 384);

  if (window.__setLoaderProgress) window.__setLoaderProgress(72, 'Merender kawah bulan & atmosfer...');
  await yieldFrame();

  const moonTex = buildMoonTextures(512, 256);

  if (window.__setLoaderProgress) window.__setLoaderProgress(88, 'Menyelaraskan orbit & bintang...');
  await yieldFrame();

  // Planet tilt & interactive pivot
  const planetTilt = new THREE.Group();
  planetTilt.rotation.z = THREE.MathUtils.degToRad(21.5);
  planetTilt.rotation.x = THREE.MathUtils.degToRad(10);
  rootGroup.add(planetTilt);

  const planetSpin = new THREE.Group();
  planetTilt.add(planetSpin);

  const PLANET_RADIUS = 1.92;

  /* ── 1. Photorealistic Planet Surface Shader ── */
  const planetMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorMap: { value: colorTex },
      uMaskMap: { value: maskTex },
      uCloudMap: { value: cloudTex },
      uSunDir: { value: sunDir.clone() },
      uCloudOffset: { value: 0.0 },
      uDarkMode: { value: isDark ? 1.0 : 0.0 },
      uAtmoColor: { value: new THREE.Color(isDark ? 0x60a5fa : 0x6366f1) },
      uTwilightColor: { value: new THREE.Color(0xf59e0b) }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vPosW = worldPos.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uColorMap;
      uniform sampler2D uMaskMap;
      uniform sampler2D uCloudMap;
      uniform vec3 uSunDir;
      uniform float uCloudOffset;
      uniform float uDarkMode;
      uniform vec3 uAtmoColor;
      uniform vec3 uTwilightColor;

      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        vec3 L = normalize(uSunDir);

        vec3 albedo = texture2D(uColorMap, vUv).rgb;
        vec3 masks = texture2D(uMaskMap, vUv).rgb;
        float oceanMask = masks.g;
        float cityMask = masks.b;

        // Subtle cloud shadow projection
        vec2 shadowUv = vec2(vUv.x - uCloudOffset - 0.008, vUv.y - 0.004);
        float cloudShadow = texture2D(uCloudMap, shadowUv).a;

        float NdotL = dot(N, L);
        float dayFactor = smoothstep(-0.18, 0.22, NdotL);
        float directLight = max(NdotL, 0.0);

        // Ambient fill adapts harmoniously for Light vs Dark theme
        vec3 ambientColor = mix(vec3(0.30, 0.36, 0.56), vec3(0.03, 0.05, 0.11), uDarkMode);
        vec3 sunColor = mix(vec3(1.16, 1.13, 1.08), vec3(1.26, 1.21, 1.14), uDarkMode);

        vec3 lit = albedo * (ambientColor + sunColor * directLight * (1.0 - cloudShadow * 0.36));

        // Warm twilight scattering right along day/night terminator
        float terminator = smoothstep(-0.14, 0.0, NdotL) * (1.0 - smoothstep(0.0, 0.26, NdotL));
        lit += mix(vec3(0.55, 0.48, 0.95), uTwilightColor, 0.48) * terminator * 0.22;

        // Crisp specular glint across ocean water
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), mix(36.0, 68.0, oceanMask));
        vec3 specCol = mix(vec3(0.95, 0.97, 1.0), vec3(1.0, 0.95, 0.86), 0.35);
        lit += specCol * spec * oceanMask * dayFactor * (1.0 - cloudShadow * 0.65) * 0.58;

        // Night-side city lights glow softly inside shadow hemisphere
        float nightFactor = smoothstep(0.14, -0.26, NdotL);
        vec3 cityGlow = mix(vec3(1.0, 0.78, 0.42), vec3(0.75, 0.86, 1.0), 0.16);
        lit += cityGlow * cityMask * nightFactor * mix(0.28, 1.35, uDarkMode);

        // Surface Rayleigh Fresnel atmospheric limb scatter
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
        float rimLight = smoothstep(-0.35, 0.8, NdotL) * 0.75 + 0.25;
        vec3 scatterCol = mix(vec3(0.45, 0.62, 1.0), uAtmoColor, 0.55);
        lit += scatterCol * fresnel * rimLight * mix(0.55, 0.92, uDarkMode);

        gl_FragColor = vec4(lit, 1.0);
      }
    `
  });

  const planetMesh = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_RADIUS, 96, 64),
    planetMat
  );
  planetSpin.add(planetMesh);

  /* ── 2. Independent Lit Cloud Layer ── */
  const cloudMat = new THREE.ShaderMaterial({
    uniforms: {
      uCloudMap: { value: cloudTex },
      uSunDir: { value: sunDir.clone() },
      uDarkMode: { value: isDark ? 1.0 : 0.0 }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vPosW = worldPos.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D uCloudMap;
      uniform vec3 uSunDir;
      uniform float uDarkMode;
      varying vec2 vUv;
      varying vec3 vNormalW;
      varying vec3 vPosW;

      void main() {
        float alpha = texture2D(uCloudMap, vUv).a;
        if (alpha < 0.02) discard;
        vec3 N = normalize(vNormalW);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vPosW);

        float NdotL = dot(N, L);
        float light = smoothstep(-0.22, 0.35, NdotL);
        float term = smoothstep(-0.18, 0.0, NdotL) * (1.0 - smoothstep(0.0, 0.22, NdotL));
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0);

        vec3 nightCloud = mix(vec3(0.32, 0.38, 0.56), vec3(0.06, 0.09, 0.17), uDarkMode);
        vec3 dayCloud = vec3(0.98, 0.99, 1.0);
        vec3 col = mix(nightCloud, dayCloud, light);
        col += vec3(0.98, 0.68, 0.42) * term * 0.18;
        col += vec3(0.55, 0.68, 1.0) * rim * 0.18;

        gl_FragColor = vec4(col, alpha * mix(0.66, 0.78, light));
      }
    `
  });

  const cloudMesh = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_RADIUS * 1.018, 72, 48),
    cloudMat
  );
  planetTilt.add(cloudMesh);

  /* ── 3. Outer Atmospheric Glow Halo ── */
  const atmoMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uColorInner: { value: new THREE.Color(isDark ? 0x60a5fa : 0x6366f1) },
      uColorOuter: { value: new THREE.Color(isDark ? 0x7c3aed : 0x818cf8) },
      uIntensity: { value: isDark ? 1.35 : 0.72 }
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vPosW = worldPos.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uColorInner;
      uniform vec3 uColorOuter;
      uniform float uIntensity;
      varying vec3 vNormalW;
      varying vec3 vPosW;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        // Smooth zero-edge radial falloff on BackSide outer atmosphere shell
        float edge = clamp(-dot(N, V), 0.0, 1.0);
        float glow = clamp(pow(edge, 2.8) * 2.15, 0.0, 1.0);
        float sunSide = smoothstep(-0.45, 0.65, dot(N, normalize(uSunDir)));
        vec3 col = mix(uColorOuter, uColorInner, sunSide * 0.78 + 0.22);
        gl_FragColor = vec4(col, glow * (0.24 + sunSide * 0.76) * uIntensity);
      }
    `
  });

  const atmoMesh = new THREE.Mesh(
    new THREE.SphereGeometry(PLANET_RADIUS * 1.18, 72, 48),
    atmoMat
  );
  atmoMesh.renderOrder = 2;
  cloudMesh.renderOrder = 1;
  planetTilt.add(atmoMesh);

  /* ── 4. Translucent Planetary Ring System with Planet Shadow ── */
  const ringGeo = new THREE.RingGeometry(PLANET_RADIUS * 1.33, PLANET_RADIUS * 2.02, 160, 1);
  const rPos = ringGeo.attributes.position;
  const rUv = ringGeo.attributes.uv;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i), vy = rPos.getY(i);
    const rad = Math.sqrt(vx * vx + vy * vy);
    const u = (rad - PLANET_RADIUS * 1.33) / (PLANET_RADIUS * 0.69);
    rUv.setXY(i, u, 0.5);
  }

  const ringMat = new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: sunDir.clone() },
      uPlanetCenter: { value: new THREE.Vector3() },
      uPlanetRadius: { value: PLANET_RADIUS },
      uDarkMode: { value: isDark ? 1.0 : 0.0 }
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vPosW;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vPosW = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform vec3 uPlanetCenter;
      uniform float uPlanetRadius;
      uniform float uDarkMode;
      varying vec2 vUv;
      varying vec3 vPosW;

      void main() {
        float r = vUv.x;
        float outerFade = smoothstep(0.0, 0.08, r) * (1.0 - smoothstep(0.86, 1.0, r));
        float gap1 = 1.0 - smoothstep(0.0, 0.032, abs(r - 0.58)) * 0.88;
        float gap2 = 1.0 - smoothstep(0.0, 0.015, abs(r - 0.34)) * 0.55;
        float bands =
          0.52 +
          0.24 * sin(r * 92.0) +
          0.16 * sin(r * 210.0 + 1.2) +
          0.14 * cos(r * 38.0);
        float alpha = outerFade * gap1 * gap2 * clamp(bands, 0.12, 1.0) * mix(0.30, 0.42, uDarkMode);

        // Analytic ray-sphere shadow cast by the planet onto the ring
        vec3 rel = vPosW - uPlanetCenter;
        vec3 L = normalize(uSunDir);
        float tProj = dot(-rel, L);
        float shadow = 1.0;
        if (tProj > 0.0) {
          vec3 closest = rel + L * tProj;
          float d = length(closest);
          shadow = smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.08, d);
        }

        vec3 colA = mix(vec3(0.45, 0.48, 0.82), vec3(0.76, 0.82, 0.98), uDarkMode);
        vec3 colB = mix(vec3(0.38, 0.58, 0.86), vec3(0.56, 0.72, 0.98), uDarkMode);
        vec3 ringCol = mix(colA, colB, smoothstep(0.15, 0.88, r));
        ringCol *= mix(0.28, 1.05, shadow);

        gl_FragColor = vec4(ringCol, alpha * mix(0.55, 1.0, shadow));
      }
    `
  });

  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI * 0.5;
  planetTilt.add(ringMesh);

  /* ── 5. Interactive Geo Beacon Pin on Surface (Tasikmalaya, ID) ── */
  const pinLocal = pinDir.clone().multiplyScalar(PLANET_RADIUS * 1.008);
  const pinGroup = new THREE.Group();
  pinGroup.position.copy(pinLocal);
  pinGroup.lookAt(pinLocal.clone().multiplyScalar(2));

  const pinCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee })
  );
  const pinRing = new THREE.Mesh(
    new THREE.RingGeometry(0.055, 0.078, 32),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
  );
  const pinStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.005, 0.14, 8),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.65 })
  );
  pinStem.rotation.x = Math.PI * 0.5;
  pinStem.position.z = 0.07;
  pinGroup.add(pinCore, pinRing, pinStem);
  planetSpin.add(pinGroup);

  /* ── 6. Orbiting Realistic Cratered Moon + Subtle Orbit Path ── */
  const moonOrbitTilt = new THREE.Group();
  moonOrbitTilt.rotation.z = THREE.MathUtils.degToRad(14);
  moonOrbitTilt.rotation.x = THREE.MathUtils.degToRad(-16);
  rootGroup.add(moonOrbitTilt);

  const MOON_ORBIT_R = 4.35;
  const orbitPoints = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    orbitPoints.push(new THREE.Vector3(Math.cos(a) * MOON_ORBIT_R, 0, Math.sin(a) * MOON_ORBIT_R));
  }
  const orbitLineMat = new THREE.LineBasicMaterial({
    color: isDark ? 0x94a3b8 : 0x6366f1,
    transparent: true,
    opacity: isDark ? 0.18 : 0.2
  });
  const orbitLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbitPoints), orbitLineMat);
  moonOrbitTilt.add(orbitLine);

  const moonMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: moonTex },
      uSunDir: { value: sunDir.clone() },
      uDarkMode: { value: isDark ? 1.0 : 0.0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      uniform float uDarkMode;
      varying vec2 vUv;
      varying vec3 vNormalW;
      void main() {
        vec3 tex = texture2D(uMap, vUv).rgb;
        float lit = max(dot(normalize(vNormalW), normalize(uSunDir)), 0.0);
        vec3 amb = mix(vec3(0.42, 0.46, 0.62), vec3(0.05, 0.07, 0.12), uDarkMode);
        gl_FragColor = vec4(tex * (amb + vec3(1.12, 1.1, 1.08) * lit), 1.0);
      }
    `
  });
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 32), moonMat);
  moonOrbitTilt.add(moonMesh);

  /* ── 7. Multi-Layer Twinkling 3D Starfield ── */
  const starCount = 1500;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const starSize = new Float32Array(starCount);
  const starPhase = new Float32Array(starCount);
  const palette = [
    new THREE.Color(0xf8fafc),
    new THREE.Color(0xc7d2fe),
    new THREE.Color(0xbae6fd),
    new THREE.Color(0xddd6fe),
    new THREE.Color(0xfef3c7)
  ];
  let ss = 424242;
  const srand = () => ((ss = (ss * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < starCount; i++) {
    const rad = 18 + srand() * 54;
    const u = srand(), v = srand();
    const th = u * Math.PI * 2;
    const ph = Math.acos(2 * v - 1);
    starPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = rad * Math.cos(ph);
    starPos[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th);
    const c = palette[Math.floor(srand() * palette.length)];
    starCol[i * 3] = c.r;
    starCol[i * 3 + 1] = c.g;
    starCol[i * 3 + 2] = c.b;
    starSize[i] = 0.7 + Math.pow(srand(), 3) * 2.8;
    starPhase[i] = srand() * Math.PI * 2;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('aColor', new THREE.BufferAttribute(starCol, 3));
  starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSize, 1));
  starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhase, 1));

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: isDark ? 0.92 : 0.34 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uTint: { value: new THREE.Color(isDark ? 0xffffff : 0x4f46e5) }
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        vColor = aColor;
        vTwinkle = 0.58 + 0.42 * sin(uTime * 1.4 + aPhase);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uPixelRatio * (26.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      uniform vec3 uTint;
      varying vec3 vColor;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float core = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(mix(vColor, uTint, 0.25), core * vTwinkle * uOpacity);
      }
    `
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  /* ── Theme Synchronization Hook ── */
  function applyPlanetTheme(darkMode) {
    isDark = darkMode;
    const dVal = darkMode ? 1.0 : 0.0;
    planetMat.uniforms.uDarkMode.value = dVal;
    planetMat.uniforms.uAtmoColor.value.setHex(darkMode ? 0x60a5fa : 0x6366f1);
    cloudMat.uniforms.uDarkMode.value = dVal;
    atmoMat.uniforms.uColorInner.value.setHex(darkMode ? 0x60a5fa : 0x6366f1);
    atmoMat.uniforms.uColorOuter.value.setHex(darkMode ? 0x7c3aed : 0x818cf8);
    atmoMat.uniforms.uIntensity.value = darkMode ? 1.35 : 0.72;
    atmoMat.blending = darkMode ? THREE.AdditiveBlending : THREE.NormalBlending;
    atmoMat.needsUpdate = true;
    ringMat.uniforms.uDarkMode.value = dVal;
    moonMat.uniforms.uDarkMode.value = dVal;
    orbitLineMat.color.setHex(darkMode ? 0x94a3b8 : 0x6366f1);
    orbitLineMat.opacity = darkMode ? 0.18 : 0.2;
    starMat.uniforms.uOpacity.value = darkMode ? 0.92 : 0.34;
    starMat.uniforms.uTint.value.setHex(darkMode ? 0xffffff : 0x4f46e5);
  }
  window.__updatePlanetTheme = applyPlanetTheme;

  /* ── Responsive Layout & Camera Presets ── */
  let width = 1, height = 1, isMobile = false;
  let activePreset = 'orbit';
  const camTarget = new THREE.Vector3(0, 0.25, 8.6);
  const rootTarget = new THREE.Vector3(1.88, 0.08, 0.0);

  function computePresetTargets(preset) {
    isMobile = width < 1024;
    if (isMobile) {
      if (preset === 'close') {
        camTarget.set(0, 0.15, 6.2);
        rootTarget.set(0, 1.35, 0);
      } else if (preset === 'system') {
        camTarget.set(0, 1.25, 13.0);
        rootTarget.set(0, 2.05, 0);
      } else {
        camTarget.set(0, 0.35, 10.6);
        rootTarget.set(0, 1.9, 0);
      }
    } else {
      if (preset === 'close') {
        camTarget.set(0.5, 0.12, 5.25);
        rootTarget.set(1.55, -0.08, 0);
      } else if (preset === 'system') {
        camTarget.set(-0.2, 1.55, 12.1);
        rootTarget.set(2.05, 0.12, 0);
      } else {
        camTarget.set(0, 0.25, 8.65);
        rootTarget.set(1.88, 0.08, 0);
      }
    }
  }

  function handleResize() {
    const rect = section.getBoundingClientRect();
    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(width, height, false);
    starMat.uniforms.uPixelRatio.value = pr;
    computePresetTargets(activePreset);
  }
  handleResize();
  camera.position.copy(camTarget);
  rootGroup.position.copy(rootTarget);
  window.addEventListener('resize', handleResize);

  /* ── Interactive Drag-to-Orbit (Never Traps Vertical Scroll!) ── */
  let autoSpin = !prefersReduced;
  let isDragging = false;
  let touchCandidate = false;
  let touchStartX = 0, touchStartY = 0;
  let lastX = 0, lastY = 0;
  let targetYaw = -0.15, targetPitch = 0.06;
  let curYaw = targetYaw, curPitch = targetPitch;
  let velYaw = 0, velPitch = 0;
  let mouseParallaxX = 0, mouseParallaxY = 0;

  const updateSpinIcon = () => {
    if (!btnSpin) return;
    const icon = btnSpin.querySelector('i');
    if (icon) icon.className = autoSpin ? 'fa-solid fa-pause text-[10px]' : 'fa-solid fa-play text-[10px]';
  };
  updateSpinIcon();

  stage.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    lastX = touchStartX = e.clientX;
    lastY = touchStartY = e.clientY;
    velYaw = 0;
    velPitch = 0;
    if (e.pointerType === 'mouse') {
      isDragging = true;
      stage.classList.add('dragging');
      stage.setPointerCapture(e.pointerId);
    } else {
      // Wait for gesture direction so vertical touch swipes always scroll the page
      touchCandidate = true;
    }
  });

  window.addEventListener('pointermove', e => {
    if (width > 0 && height > 0) {
      mouseParallaxX = (e.clientX / width - 0.5) * 2;
      mouseParallaxY = (e.clientY / height - 0.5) * 2;
    }
    if (touchCandidate && !isDragging) {
      const adx = Math.abs(e.clientX - touchStartX);
      const ady = Math.abs(e.clientY - touchStartY);
      if (adx > 6 || ady > 6) {
        if (adx > ady * 1.15) {
          isDragging = true;
          touchCandidate = false;
          stage.classList.add('dragging');
        } else {
          touchCandidate = false;
          return;
        }
      } else {
        return;
      }
    }
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;

    velYaw = dx * 0.0055;
    velPitch = dy * 0.0042;
    targetYaw += velYaw;
    targetPitch = clamp(targetPitch + velPitch, -0.58, 0.58);
  }, { passive: true });

  const endDrag = () => {
    touchCandidate = false;
    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove('dragging');
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  /* ── Preset & Control Buttons ── */
  presetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activePreset = btn.dataset.preset;
      presetBtns.forEach(b => b.classList.toggle('is-active', b === btn));
      computePresetTargets(activePreset);
    });
  });

  if (btnSpin) {
    btnSpin.addEventListener('click', () => {
      autoSpin = !autoSpin;
      updateSpinIcon();
    });
  }

  if (btnReset) {
    btnReset.addEventListener('click', () => {
      activePreset = 'orbit';
      presetBtns.forEach(b => b.classList.toggle('is-active', b.dataset.preset === 'orbit'));
      targetYaw = -0.15;
      targetPitch = 0.06;
      velYaw = 0;
      velPitch = 0;
      computePresetTargets('orbit');
    });
  }

  /* ── Cinematic Fly-Into-Planet Entry Transition + Hide Planet After Enter ── */
  let isEntering = false;
  let planetHidden = false;
  let enterStart = 0;
  const ENTER_DURATION = 1.32; // seconds
  let enterJumpDone = false;
  let pendingTargetSelector = '#about';
  const enterStartCam = new THREE.Vector3();
  const enterStartRoot = new THREE.Vector3();
  let enterStartYaw = 0;
  let enterStartPitch = 0;
  const BASE_FOV = 38;
  const WARP_FOV = 80;

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function easeInQuart(t) {
    return t * t * t * t;
  }

  function resetPlanetCameraState() {
    isEntering = false;
    enterJumpDone = false;
    section.classList.remove('is-entering');
    camera.fov = BASE_FOV;
    camera.updateProjectionMatrix();
    stars.position.z = 0;
    activePreset = 'orbit';
    presetBtns.forEach(b => b.classList.toggle('is-active', b.dataset.preset === 'orbit'));
    computePresetTargets('orbit');
    camera.position.copy(camTarget);
    rootGroup.position.copy(rootTarget);
    targetPitch = 0.06;
    curPitch = 0.06;
    velYaw = 0;
    velPitch = 0;
  }

  function completeEnterToTarget(selector) {
    const targetEl = document.querySelector(selector) || aboutSection;
    // Unlock scroll & hide opening 3D planet stage completely
    document.documentElement.classList.remove('hero-locked');
    document.documentElement.classList.add('planet-entered');
    planetHidden = true;

    window.scrollTo({ top: 0, behavior: 'instant' });
    if (targetEl && targetEl.id !== 'about') {
      const top = targetEl.getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    }

    if (targetEl) {
      targetEl.classList.remove('is-arriving');
      void targetEl.offsetWidth;
      targetEl.classList.add('is-arriving');
    }

    // Refresh AOS, portfolio 3D canvas size & scroll-linked orbital UI after #home hides
    if (typeof AOS !== 'undefined' && AOS.refreshHard) AOS.refreshHard();
    if (typeof window.__resizePortfolioPlanets === 'function') window.__resizePortfolioPlanets();
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
  }

  function enterPortfolio(targetSelector = '#about') {
    if (isEntering) return;
    pendingTargetSelector = targetSelector || '#about';

    if (prefersReduced || document.documentElement.classList.contains('planet-entered')) {
      completeEnterToTarget(pendingTargetSelector);
      return;
    }

    isEntering = true;
    enterJumpDone = false;
    enterStart = performance.now();
    enterStartCam.copy(camera.position);
    enterStartRoot.copy(rootGroup.position);
    enterStartYaw = curYaw;
    enterStartPitch = curPitch;
    velYaw = 0;
    velPitch = 0;
    isDragging = false;
    stage.classList.remove('dragging');
    section.classList.add('is-entering');
  }

  function returnToPlanet() {
    planetHidden = false;
    document.documentElement.classList.remove('planet-entered');
    document.documentElement.classList.add('hero-locked');
    window.scrollTo({ top: 0, behavior: 'instant' });
    resetPlanetCameraState();
    handleResize();
    window.dispatchEvent(new Event('scroll'));
  }

  window.__enterPortfolio = enterPortfolio;
  window.__returnToPlanet = returnToPlanet;

  // Wire all [data-enter-target] triggers inside the hero (Jelajahi Profil, Lihat Portfolio, cue button)
  document.querySelectorAll('[data-enter-target]').forEach(el => {
    el.addEventListener('click', e => {
      e.preventDefault();
      enterPortfolio(el.getAttribute('data-enter-target') || '#about');
    });
  });

  /* ── Pause Rendering When Hidden or Out of View ── */
  let isVisible = true;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      isVisible = entries[0].isIntersecting;
    }, { threshold: 0.02 });
    io.observe(section);
  }

  /* ── Reusable Vectors for Geo Pin Projection ── */
  const pinWorld = new THREE.Vector3();
  const pinNormal = new THREE.Vector3();
  const planetCenterW = new THREE.Vector3();
  const toCam = new THREE.Vector3();
  const projV = new THREE.Vector3();

  /* ── Animation Loop ── */
  let lastTime = performance.now();
  let moonAngle = 0.65;
  let elapsed = 0;

  // Render first frame behind loader, then reveal smoothly
  renderer.render(scene, camera);
  requestAnimationFrame(() => {
    canvas.classList.add('ready');
    if (window.__finishLoader) window.__finishLoader();
  });

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) * 0.001, 0.05);
    lastTime = now;
    if ((planetHidden || !isVisible) && !isEntering) return;

    elapsed += dt;

    if (isEntering) {
      const p = clamp((now - enterStart) * 0.001 / ENTER_DURATION, 0, 1);
      const centerEase = easeInOutCubic(clamp(p / 0.62, 0, 1));
      const diveEase = easeInQuart(clamp((p - 0.14) / 0.86, 0, 1));

      // Re-center planet smoothly into the middle of the viewport
      rootGroup.position.lerpVectors(enterStartRoot, new THREE.Vector3(0, 0, 0), centerEase);

      // Rotate slightly forward & plunge camera straight through atmosphere
      planetSpin.rotation.y = enterStartYaw + p * 0.65;
      planetTilt.rotation.x = THREE.MathUtils.degToRad(10) + lerp(enterStartPitch, 0.0, centerEase);
      planetTilt.rotation.z = THREE.MathUtils.degToRad(21.5) * (1 - centerEase * 0.45);
      cloudMesh.rotation.y = planetSpin.rotation.y + elapsed * 0.06;
      planetMat.uniforms.uCloudOffset.value = (elapsed * 0.06) / (Math.PI * 2);

      // Camera plunges from start position into planet core with dynamic FOV warp
      camera.position.x = lerp(enterStartCam.x, 0, centerEase);
      camera.position.y = lerp(enterStartCam.y, 0.04, centerEase);
      camera.position.z = lerp(enterStartCam.z, PLANET_RADIUS * 0.72, diveEase);
      camera.fov = lerp(BASE_FOV, WARP_FOV, easeInQuart(clamp((p - 0.2) / 0.8, 0, 1)));
      camera.updateProjectionMatrix();
      camera.lookAt(0, 0, 0);

      // Subtle rushing starfield speed feeling
      stars.position.z = diveEase * 12;
      stars.rotation.y += dt * (0.04 + diveEase * 0.4);
      starMat.uniforms.uTime.value = elapsed;

      // Trigger atmospheric mist veil as camera pierces the cloud deck
      if (warpOverlay && p >= 0.56) {
        warpOverlay.classList.add('is-active');
      }

      // At peak atmospheric bloom, hide planet hero & reveal portfolio smoothly
      if (p >= 0.90 && !enterJumpDone) {
        enterJumpDone = true;
        completeEnterToTarget(pendingTargetSelector);

        setTimeout(() => {
          if (warpOverlay) warpOverlay.classList.remove('is-active');
          resetPlanetCameraState();
        }, 140);
      }

      planetMesh.getWorldPosition(planetCenterW);
      ringMat.uniforms.uPlanetCenter.value.copy(planetCenterW);
      renderer.render(scene, camera);
      return;
    }

    const scrollRatio = clamp(window.scrollY / Math.max(1, height), 0, 1);

    if (!isDragging) {
      if (autoSpin) targetYaw += dt * 0.14;
      targetYaw += velYaw;
      targetPitch = clamp(targetPitch + velPitch, -0.58, 0.58);
      velYaw *= 0.92;
      velPitch *= 0.92;
    }

    curYaw += (targetYaw - curYaw) * 0.085;
    curPitch += (targetPitch - curPitch) * 0.085;

    planetSpin.rotation.y = curYaw;
    planetTilt.rotation.x = THREE.MathUtils.degToRad(10) + curPitch + mouseParallaxY * 0.035;
    planetTilt.rotation.z = THREE.MathUtils.degToRad(21.5) - mouseParallaxX * 0.025;

    // Independent cloud drift + synchronized surface cloud shadow offset
    cloudMesh.rotation.y = curYaw + elapsed * 0.024;
    planetMat.uniforms.uCloudOffset.value = (elapsed * 0.024) / (Math.PI * 2);

    // Orbit moon smoothly
    if (!prefersReduced) moonAngle += dt * 0.14;
    moonMesh.position.set(
      Math.cos(moonAngle) * MOON_ORBIT_R,
      Math.sin(moonAngle * 0.5) * 0.14,
      Math.sin(moonAngle) * MOON_ORBIT_R
    );
    moonMesh.rotation.y = -moonAngle;

    // Subtle starfield drift
    stars.rotation.y = elapsed * 0.006 + curYaw * 0.04;
    starMat.uniforms.uTime.value = elapsed;

    // Pulse surface geo beacon ring
    const pulse = (elapsed * 0.9) % 1;
    pinRing.scale.setScalar(0.85 + pulse * 1.65);
    pinRing.material.opacity = (1 - pulse) * 0.85;

    // Ease camera and group smoothly toward active preset + gentle scroll glide
    camera.position.x += (camTarget.x + mouseParallaxX * 0.18 - camera.position.x) * 0.055;
    camera.position.y += (camTarget.y - mouseParallaxY * 0.14 + scrollRatio * 0.7 - camera.position.y) * 0.055;
    camera.position.z += (camTarget.z + scrollRatio * 1.2 - camera.position.z) * 0.055;

    rootGroup.position.lerp(rootTarget, 0.06);
    camera.lookAt(0, scrollRatio * 0.35, 0);

    // Sync planet center uniform for accurate ring shadow projection
    planetMesh.getWorldPosition(planetCenterW);
    ringMat.uniforms.uPlanetCenter.value.copy(planetCenterW);

    renderer.render(scene, camera);

    // Project 3D Geo Pin -> Floating HTML Label
    if (geoTag) {
      pinGroup.getWorldPosition(pinWorld);
      pinNormal.subVectors(pinWorld, planetCenterW).normalize();
      toCam.subVectors(camera.position, pinWorld).normalize();
      const facing = pinNormal.dot(toCam);
      if (facing > 0.24 && scrollRatio < 0.72) {
        projV.copy(pinWorld).project(camera);
        const sx = (projV.x * 0.5 + 0.5) * width;
        const sy = (-projV.y * 0.5 + 0.5) * height;
        geoTag.style.left = `${sx.toFixed(1)}px`;
        geoTag.style.top = `${sy.toFixed(1)}px`;
        const vis = smoothstep(0.24, 0.52, facing) * (1 - smoothstep(0.42, 0.72, scrollRatio));
        geoTag.style.opacity = vis.toFixed(3);
      } else {
        geoTag.style.opacity = '0';
      }
    }
  }

  requestAnimationFrame(animate);
})();
