/* ══════════════════════════════════════════════════════════════
   INTERACTIVE 3D PROJECT PLANETS CAROUSEL (#portfolio)
   - Dedicated Three.js stage with 5 large procedural 3D planets
   - Drag / swipe / arrows / raycast click to rotate between planets
   - Glowing 3D surface project beacon dots ("titik kumpulan project")
     with live projected HTML highlight callouts
   - Cinematic 3D dive-into-planet transition into sector showcase
   ══════════════════════════════════════════════════════════════ */
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const PLANETS = [
  {
    key: 'erp',
    code: 'PLANET 01 / 05',
    name: 'ERP & Ops',
    subtitle: 'ERP & Dashboard Operasional',
    accentHex: '#06b6d4',
    colors: { c1: [165, 243, 252], c2: [6, 182, 212], c3: [12, 42, 78], glow: 0x22d3ee, rim: 0x38bdf8 },
    hasRing: true,
    ringTilt: -0.34,
    hasMoon: false,
    seed: 101,
    projects: [
      { id: 'erp-01', code: 'ERP · 01', title: 'NEXORA ERP', lat: 18, lon: -18 },
      { id: 'erp-02', code: 'ERP · 02', title: 'Visidea Studio', lat: -14, lon: 24 }
    ]
  },
  {
    key: 'lms',
    code: 'PLANET 02 / 05',
    name: 'LMS & Web',
    subtitle: 'LMS & Sistem Informasi Web',
    accentHex: '#6366f1',
    colors: { c1: [199, 210, 254], c2: [99, 102, 241], c3: [26, 20, 74], glow: 0x818cf8, rim: 0xa78bfa },
    hasRing: false,
    hasMoon: true,
    seed: 207,
    projects: [
      { id: 'lms-01', code: 'LMS · 02', title: 'Neuralitika LMS', lat: 20, lon: -24 },
      { id: 'lms-02', code: 'WEB · 03', title: 'Pendaftaran Beasiswa', lat: -18, lon: 34 }
    ]
  },
  {
    key: 'spk',
    code: 'PLANET 03 / 05',
    name: 'SPK / DSS',
    subtitle: 'SPK & Decision Support',
    accentHex: '#10b981',
    colors: { c1: [167, 243, 208], c2: [16, 185, 129], c3: [6, 46, 38], glow: 0x34d399, rim: 0x2dd4bf },
    hasRing: true,
    ringTilt: 0.28,
    hasMoon: false,
    seed: 319,
    projects: [
      { id: 'spk-01', code: 'SPK · 04', title: 'Rekomendasi Sepeda Listrik', lat: 10, lon: -12 }
    ]
  },
  {
    key: 'landing',
    code: 'PLANET 04 / 05',
    name: 'Landing & CMS',
    subtitle: 'Landing Page & Client Area',
    accentHex: '#a855f7',
    colors: { c1: [245, 208, 254], c2: [168, 85, 247], c3: [48, 16, 86], glow: 0xc084fc, rim: 0xf472b6 },
    hasRing: false,
    hasMoon: true,
    seed: 431,
    projects: [
      { id: 'lnd-01', code: 'CMS · 05', title: 'Landing Page Visidea', lat: 22, lon: 18 },
      { id: 'lnd-02', code: 'WEB · 06', title: 'Website Biografi', lat: -22, lon: -30 }
    ]
  },
  {
    key: 'pos',
    code: 'PLANET 05 / 05',
    name: 'POS & Kasir',
    subtitle: 'POS & Sistem Kasir (Ready Slot)',
    accentHex: '#f59e0b',
    colors: { c1: [253, 230, 138], c2: [245, 158, 11], c3: [74, 30, 8], glow: 0xfbbf24, rim: 0xfb923c },
    hasRing: true,
    ringTilt: 0.2,
    hasMoon: false,
    seed: 557,
    projects: [
      { id: 'pos-01', code: 'POS · 07', title: 'Open Slot: POS & ERP Custom', lat: 14, lon: 12 }
    ]
  }
];

(() => {
  const stage = document.getElementById('pp-stage');
  const canvas = document.getElementById('pp-canvas');
  const labelsLayer = document.getElementById('pp-labels-layer');
  const mistOverlay = document.getElementById('pp-dive-mist');
  const titleEl = document.getElementById('pp-active-title');
  const codeEl = document.getElementById('pp-active-code');
  const subEl = document.getElementById('pp-active-sub');
  const listEl = document.getElementById('pp-project-chips');
  const enterBtn = document.getElementById('pp-enter-btn');
  const prevBtn = document.getElementById('pp-prev');
  const nextBtn = document.getElementById('pp-next');
  const dotsNav = Array.from(document.querySelectorAll('.pp-dot-btn[data-pp-idx]'));
  const viewWrap = document.getElementById('portfolio-view-wrap');
  const detailBackBtns = document.querySelectorAll('[data-pp-back]');
  const sectorGroups = document.querySelectorAll('.sector-group[data-sector-group]');
  const showAllBtn = document.getElementById('planet-show-all');

  if (!stage || !canvas) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isDark = document.documentElement.classList.contains('dark');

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
    stage.classList.add('pp-webgl-fallback');
    if (viewWrap) viewWrap.classList.add('is-detail-open');
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0.55, 8.2);

  /* ── Fast Seamless Procedural Surface Texture per Planet ── */
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  function makeRand(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  function buildSurfaceTexture(pData) {
    const w = 384, h = 192;
    const cnv = document.createElement('canvas');
    cnv.width = w; cnv.height = h;
    const ctx = cnv.getContext('2d');
    const img = ctx.createImageData(w, h);
    const d = img.data;
    const rng = makeRand(pData.seed);

    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const p3 = rng() * Math.PI * 2;
    const { c1, c2, c3 } = pData.colors;

    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h;
      const phi = v * Math.PI;
      const lat = Math.cos(phi);
      const absLat = Math.abs(lat);
      const sinP = Math.sin(phi);

      for (let x = 0; x < w; x++) {
        const u = (x + 0.5) / w;
        const th = u * Math.PI * 2;
        const sx = sinP * Math.cos(th);
        const sz = sinP * Math.sin(th);

        // Multi-frequency swirling planetary bands & continents
        const swirl =
          Math.sin(lat * 9.0 + Math.sin(th * 2.0 + p1) * 0.55) * 0.34 +
          Math.sin(sx * 4.6 + sz * 4.2 + p2) * 0.28 +
          Math.cos(sz * 8.4 - lat * 5.2 + p3) * 0.20 +
          Math.sin((sx - sz) * 12.0 + p1) * 0.12;
        const n = clamp(0.5 + swirl * 0.55, 0, 1);
        const polar = smoothstep(0.76, 0.96, absLat);

        let r, g, b;
        if (n < 0.48) {
          const t = smoothstep(0.08, 0.48, n);
          r = lerp(c3[0], c2[0], t);
          g = lerp(c3[1], c2[1], t);
          b = lerp(c3[2], c2[2], t);
        } else {
          const t = smoothstep(0.48, 0.92, n);
          r = lerp(c2[0], c1[0], t);
          g = lerp(c2[1], c1[1], t);
          b = lerp(c2[2], c1[2], t);
        }

        // Crisp subtle bright polar caps
        r = lerp(r, 240, polar * 0.58);
        g = lerp(g, 246, polar * 0.58);
        b = lerp(b, 255, polar * 0.58);

        const idx = (y * w + x) * 4;
        d[idx] = clamp(Math.round(r), 0, 255);
        d[idx + 1] = clamp(Math.round(g), 0, 255);
        d[idx + 2] = clamp(Math.round(b), 0, 255);
        d[idx + 3] = 255;
      }
    }

    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(cnv);
    tex.wrapS = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  /* ── Build Lighting & 5 Large Carousel Planets ── */
  const sunDir = new THREE.Vector3(0.82, 0.48, 0.95).normalize();
  const carouselGroup = new THREE.Group();
  scene.add(carouselGroup);

  const ORBIT_RX = 5.4;
  const ORBIT_RZ = 3.5;
  const PLANET_RADIUS = 1.44;
  const COUNT = PLANETS.length;

  const planetEntries = [];
  const clickMeshes = [];
  const beaconElements = [];

  PLANETS.forEach((pData, idx) => {
    const group = new THREE.Group();
    carouselGroup.add(group);

    const spinGroup = new THREE.Group();
    group.add(spinGroup);

    const tex = buildSurfaceTexture(pData);
    const surfMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uSunDir: { value: sunDir.clone() },
        uRimColor: { value: new THREE.Color(pData.colors.rim) },
        uGlowColor: { value: new THREE.Color(pData.colors.glow) },
        uDarkMode: { value: isDark ? 1.0 : 0.0 },
        uFocus: { value: idx === 0 ? 1.0 : 0.35 }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPosW = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uSunDir;
        uniform vec3 uRimColor;
        uniform vec3 uGlowColor;
        uniform float uDarkMode;
        uniform float uFocus;
        varying vec2 vUv;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vPosW);
          vec3 L = normalize(uSunDir);
          vec3 albedo = texture2D(uMap, vUv).rgb;
          float NdotL = dot(N, L);
          float lit = max(NdotL, 0.0);
          vec3 amb = mix(vec3(0.38, 0.42, 0.56), vec3(0.08, 0.11, 0.2), uDarkMode);
          vec3 col = albedo * (amb + vec3(1.16, 1.13, 1.1) * lit);

          // Glossy specular sheen
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 42.0);
          col += vec3(0.95, 0.98, 1.0) * spec * 0.26 * max(NdotL, 0.0);

          // Atmospheric Fresnel limb scatter
          float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);
          col += mix(uGlowColor, uRimColor, 0.45) * fres * mix(0.65, 1.05, uDarkMode) * (0.55 + 0.55 * uFocus);

          gl_FragColor = vec4(col, mix(0.72, 1.0, uFocus));
        }
      `,
      transparent: true
    });

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS, 64, 48), surfMat);
    mesh.userData.planetIdx = idx;
    spinGroup.add(mesh);
    clickMeshes.push(mesh);

    // Soft Outer Atmosphere Halo
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(pData.colors.glow) },
        uIntensity: { value: isDark ? 0.95 : 0.46 },
        uFocus: { value: idx === 0 ? 1.0 : 0.35 }
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: isDark ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vPosW = wp.xyz;
          vNormalW = normalize(mat3(modelMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform float uFocus;
        varying vec3 vNormalW;
        varying vec3 vPosW;
        void main() {
          vec3 N = normalize(vNormalW);
          vec3 V = normalize(cameraPosition - vPosW);
          float edge = clamp(-dot(N, V), 0.0, 1.0);
          float glow = clamp(pow(edge, 3.0) * 2.1, 0.0, 1.0);
          gl_FragColor = vec4(uColor, glow * uIntensity * (0.35 + 0.65 * uFocus));
        }
      `
    });
    const atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(PLANET_RADIUS * 1.18, 40, 28), atmoMat);
    group.add(atmoMesh);

    // Optional Tilted Ring System (ERP, SPK, POS)
    let ringMesh = null;
    if (pData.hasRing) {
      const ringGeo = new THREE.RingGeometry(PLANET_RADIUS * 1.28, PLANET_RADIUS * 1.72, 96);
      const posAttr = ringGeo.attributes.position;
      const uvAttr = ringGeo.attributes.uv;
      for (let i = 0; i < posAttr.count; i++) {
        const rx = posAttr.getX(i), ry = posAttr.getY(i);
        const rad = Math.sqrt(rx * rx + ry * ry);
        uvAttr.setXY(i, (rad - PLANET_RADIUS * 1.28) / (PLANET_RADIUS * 0.44), 0.5);
      }
      const ringMat = new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(pData.colors.glow) },
          uFocus: { value: idx === 0 ? 1.0 : 0.35 }
        },
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uColor;
          uniform float uFocus;
          varying vec2 vUv;
          void main() {
            float r = vUv.x;
            float fade = smoothstep(0.0, 0.14, r) * (1.0 - smoothstep(0.84, 1.0, r));
            float gap = 1.0 - smoothstep(0.0, 0.05, abs(r - 0.56)) * 0.78;
            float bands = 0.58 + 0.3 * sin(r * 52.0);
            float a = fade * gap * bands * (0.18 + 0.36 * uFocus);
            gl_FragColor = vec4(uColor, a);
          }
        `
      });
      ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = Math.PI * 0.5 + (pData.ringTilt || 0);
      ringMesh.rotation.y = 0.25;
      group.add(ringMesh);
    }

    // Optional Orbiting Mini Moon (LMS, Landing)
    let moonMesh = null;
    if (pData.hasMoon) {
      moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 24, 18),
        new THREE.MeshBasicMaterial({ color: isDark ? 0xe2e8f0 : 0xcbd5e1 })
      );
      group.add(moonMesh);
    }

    // 3D Project Beacon Dots on Planet Surface ("titik kumpulan project")
    const beacons = [];
    pData.projects.forEach((proj, pIdx) => {
      const phi = THREE.MathUtils.degToRad(90 - proj.lat);
      const theta = THREE.MathUtils.degToRad(proj.lon);
      const localPos = new THREE.Vector3().setFromSphericalCoords(PLANET_RADIUS * 1.01, phi, theta);

      const bGroup = new THREE.Group();
      bGroup.position.copy(localPos);
      bGroup.lookAt(localPos.clone().multiplyScalar(2));

      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.058, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      const halo = new THREE.Mesh(
        new THREE.RingGeometry(0.08, 0.125, 28),
        new THREE.MeshBasicMaterial({
          color: pData.colors.glow,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide
        })
      );
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.24, 8),
        new THREE.MeshBasicMaterial({ color: pData.colors.glow, transparent: true, opacity: 0.85 })
      );
      stem.rotation.x = Math.PI * 0.5;
      stem.position.z = 0.12;
      bGroup.add(core, halo, stem);
      spinGroup.add(bGroup);

      // Projected HTML Highlight Badge
      let labelEl = null;
      if (labelsLayer) {
        labelEl = document.createElement('button');
        labelEl.type = 'button';
        labelEl.className = 'pp-beacon-label';
        labelEl.style.setProperty('--b-accent', pData.accentHex);
        labelEl.innerHTML = `<span class="pp-beacon-dot"></span><span class="pp-beacon-text"><strong>${proj.code}</strong> ${proj.title}</span>`;
        labelEl.addEventListener('click', e => {
          e.stopPropagation();
          if (activeIdx === idx) {
            triggerDiveIntoPlanet(idx);
          } else {
            goToIndex(idx);
          }
        });
        labelsLayer.appendChild(labelEl);
        beaconElements.push(labelEl);
      }

      beacons.push({ bGroup, halo, proj, labelEl, phase: pIdx * 1.4 });
    });

    planetEntries.push({ data: pData, idx, group, spinGroup, surfMat, atmoMat, ringMesh, moonMesh, beacons, mesh });
  });

  /* ── Subtle Orbital Ring Guide on Floor Plane ── */
  const trackPts = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    trackPts.push(new THREE.Vector3(Math.sin(a) * ORBIT_RX, -1.65, Math.cos(a) * ORBIT_RZ));
  }
  const trackMat = new THREE.LineBasicMaterial({
    color: isDark ? 0x818cf8 : 0x6366f1,
    transparent: true,
    opacity: isDark ? 0.24 : 0.2
  });
  const trackLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(trackPts), trackMat);
  scene.add(trackLine);

  /* ── Soft Ambient Background Dust ── */
  const dustCount = 260;
  const dustPos = new Float32Array(dustCount * 3);
  const dustRng = makeRand(7771);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (dustRng() - 0.5) * 20;
    dustPos[i * 3 + 1] = (dustRng() - 0.5) * 9;
    dustPos[i * 3 + 2] = -6 + dustRng() * 12;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: isDark ? 0xc7d2fe : 0x6366f1,
    size: 0.055,
    transparent: true,
    opacity: isDark ? 0.55 : 0.28,
    depthWrite: false
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  /* ── State & UI Sync ── */
  let activeIdx = 0;
  let targetCarouselAngle = 0;
  let curCarouselAngle = 0;
  let isDiving = false;
  let diveStart = 0;
  let isDetailView = false;
  let dragSpinOffset = 0;
  let width = 1, height = 1;

  function syncInfoUI(idx) {
    const p = PLANETS[idx];
    if (!p) return;
    stage.style.setProperty('--pp-accent', p.accentHex);
    if (codeEl) codeEl.textContent = p.code;
    if (titleEl) titleEl.textContent = p.subtitle;
    if (subEl) subEl.textContent = `${p.projects.length} item di dalam planet ini`;
    if (listEl) {
      listEl.innerHTML = p.projects.map(pr =>
        `<span class="pp-proj-chip" style="--b-accent:${p.accentHex}"><i></i>${pr.title}</span>`
      ).join('');
    }
    dotsNav.forEach((d, i) => {
      const on = i === idx;
      d.classList.toggle('is-active', on);
      d.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  syncInfoUI(0);

  function goToIndex(idx) {
    if (isDiving) return;
    const norm = ((idx % COUNT) + COUNT) % COUNT;
    const diff = norm - activeIdx;
    let shortest = diff;
    if (diff > COUNT / 2) shortest -= COUNT;
    if (diff < -COUNT / 2) shortest += COUNT;
    activeIdx = norm;
    targetCarouselAngle -= shortest * ((Math.PI * 2) / COUNT);
    dragSpinOffset = 0;
    syncInfoUI(activeIdx);
  }

  function openSectorDetail(sectorKey) {
    isDetailView = true;
    if (viewWrap) viewWrap.classList.add('is-detail-open');

    if (showAllBtn) {
      const isAll = sectorKey === 'all';
      showAllBtn.classList.toggle('is-active', isAll);
      showAllBtn.setAttribute('aria-selected', isAll ? 'true' : 'false');
    }

    sectorGroups.forEach(group => {
      const match = sectorKey === 'all' || group.dataset.sectorGroup === sectorKey;
      group.classList.toggle('is-hidden', !match);
      if (match) {
        group.classList.add('aos-animate');
        group.classList.remove('is-entering-3d');
        void group.offsetWidth;
        group.classList.add('is-entering-3d');
      }
    });

    if (typeof AOS !== 'undefined' && AOS.refresh) AOS.refresh();
    window.dispatchEvent(new Event('scroll'));
  }

  function backToPlanetCarousel() {
    isDetailView = false;
    isDiving = false;
    if (viewWrap) viewWrap.classList.remove('is-detail-open');
    if (mistOverlay) mistOverlay.classList.remove('is-active');
    camera.fov = 36;
    camera.updateProjectionMatrix();
    camera.position.set(0, 0.55, width < 768 ? 9.6 : 8.2);
    handleResize();
  }

  function triggerDiveIntoPlanet(idx) {
    if (isDiving || isDetailView) return;
    if (idx !== activeIdx) {
      goToIndex(idx);
      return;
    }
    const pData = PLANETS[idx];
    if (prefersReduced) {
      openSectorDetail(pData.key);
      return;
    }
    isDiving = true;
    diveStart = performance.now();
    if (mistOverlay) {
      mistOverlay.style.setProperty('--mist-color', pData.accentHex);
      mistOverlay.classList.add('is-active');
    }
    // At peak glow zoom, reveal project list inside that planet smoothly
    setTimeout(() => {
      openSectorDetail(pData.key);
      setTimeout(() => {
        if (mistOverlay) mistOverlay.classList.remove('is-active');
        isDiving = false;
      }, 220);
    }, 620);
  }

  /* ── Controls & Events ── */
  if (prevBtn) prevBtn.addEventListener('click', () => goToIndex(activeIdx - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goToIndex(activeIdx + 1));
  if (enterBtn) enterBtn.addEventListener('click', () => triggerDiveIntoPlanet(activeIdx));
  dotsNav.forEach(d => d.addEventListener('click', () => goToIndex(parseInt(d.dataset.ppIdx, 10))));
  detailBackBtns.forEach(b => b.addEventListener('click', backToPlanetCarousel));
  if (showAllBtn) {
    showAllBtn.addEventListener('click', () => {
      if (isDetailView && showAllBtn.classList.contains('is-active')) {
        backToPlanetCarousel();
      } else {
        openSectorDetail('all');
      }
    });
  }

  /* ── Theme Sync Hook ── */
  window.__updatePortfolioPlanetsTheme = darkMode => {
    isDark = darkMode;
    planetEntries.forEach(entry => {
      entry.surfMat.uniforms.uDarkMode.value = darkMode ? 1.0 : 0.0;
      entry.atmoMat.uniforms.uIntensity.value = darkMode ? 0.95 : 0.46;
      entry.atmoMat.blending = darkMode ? THREE.AdditiveBlending : THREE.NormalBlending;
      entry.atmoMat.needsUpdate = true;
      if (entry.moonMesh) entry.moonMesh.material.color.setHex(darkMode ? 0xe2e8f0 : 0xcbd5e1);
    });
    trackMat.color.setHex(darkMode ? 0x818cf8 : 0x6366f1);
    trackMat.opacity = darkMode ? 0.24 : 0.2;
    dustMat.color.setHex(darkMode ? 0xc7d2fe : 0x6366f1);
    dustMat.opacity = darkMode ? 0.55 : 0.28;
  };

  /* ── Resize Handler ── */
  function handleResize() {
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    width = rect.width;
    height = rect.height;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const pr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(pr);
    renderer.setSize(width, height, false);
    if (!isDiving) {
      camera.position.z = width < 640 ? 10.6 : width < 1024 ? 9.1 : 8.1;
    }
  }
  handleResize();
  window.addEventListener('resize', handleResize);

  /* ── Drag / Swipe / Raycast Click ── */
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let isDragging = false;
  let touchCandidate = false;
  let dragStartX = 0, dragStartY = 0, lastX = 0;
  let totalDrag = 0;
  let hoverIdx = -1;

  stage.addEventListener('pointerdown', e => {
    if (isDiving || isDetailView) return;
    if (e.target.closest('button')) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStartX = lastX = e.clientX;
    dragStartY = e.clientY;
    totalDrag = 0;
    if (e.pointerType === 'mouse') {
      isDragging = true;
      stage.classList.add('is-dragging');
    } else {
      touchCandidate = true;
    }
  });

  window.addEventListener('pointermove', e => {
    // Track hover state cleanly for raycast click affordance
    const rect = stage.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom && !isDetailView) {
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickMeshes, false);
      hoverIdx = hits.length ? hits[0].object.userData.planetIdx : -1;
      stage.style.cursor = isDragging ? 'grabbing' : (hoverIdx !== -1 ? 'pointer' : 'grab');
    }

    if (touchCandidate && !isDragging) {
      const adx = Math.abs(e.clientX - dragStartX);
      const ady = Math.abs(e.clientY - dragStartY);
      if (adx > 6 || ady > 6) {
        if (adx > ady * 1.1) {
          isDragging = true;
          touchCandidate = false;
          stage.classList.add('is-dragging');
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
    lastX = e.clientX;
    totalDrag += Math.abs(dx);
    targetCarouselAngle += dx * 0.0052;
    dragSpinOffset += dx * 0.004;
  }, { passive: true });

  const finishDrag = e => {
    touchCandidate = false;
    if (!isDragging) return;
    isDragging = false;
    stage.classList.remove('is-dragging');

    if (totalDrag < 8) {
      // Treat as click on 3D planet
      const rect = stage.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(clickMeshes, false);
      if (hits.length) {
        const hitIdx = hits[0].object.userData.planetIdx;
        if (hitIdx === activeIdx) {
          triggerDiveIntoPlanet(hitIdx);
        } else {
          goToIndex(hitIdx);
        }
      }
    } else {
      // Snap cleanly to nearest planet in carousel
      const step = (Math.PI * 2) / COUNT;
      const snappedSteps = Math.round(-targetCarouselAngle / step);
      activeIdx = ((snappedSteps % COUNT) + COUNT) % COUNT;
      targetCarouselAngle = -snappedSteps * step;
      syncInfoUI(activeIdx);
    }
  };
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);

  /* ── Visibility Observer (Pause Render Loop Offscreen) ── */
  let isVisible = true;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      isVisible = entries[0].isIntersecting;
    }, { threshold: 0.02 });
    io.observe(stage);
  }

  /* ── Main Animation Loop ── */
  const projV = new THREE.Vector3();
  const worldPos = new THREE.Vector3();
  const planetPos = new THREE.Vector3();
  const normalW = new THREE.Vector3();
  const toCam = new THREE.Vector3();
  let lastT = performance.now();
  let elapsed = 0;

  // Expose helper to refresh canvas size once #home hides
  window.__resizePortfolioPlanets = handleResize;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastT) * 0.001, 0.05);
    lastT = now;

    if (document.documentElement.classList.contains('hero-locked')) return;
    if ((!isVisible || isDetailView) && !isDiving) return;

    elapsed += dt;

    // Ease carousel angle smoothly
    curCarouselAngle += (targetCarouselAngle - curCarouselAngle) * (isDragging ? 0.22 : 0.085);

    const step = (Math.PI * 2) / COUNT;
    const baseZ = width < 640 ? 10.6 : width < 1024 ? 9.1 : 8.1;

    if (isDiving) {
      const p = clamp((now - diveStart) * 0.001 / 0.68, 0, 1);
      const ease = p * p * p;
      camera.position.z = lerp(baseZ, ORBIT_RZ + PLANET_RADIUS * 0.55, ease);
      camera.position.y = lerp(0.55, 0.08, ease);
      camera.fov = lerp(36, 74, ease);
      camera.updateProjectionMatrix();
    } else {
      camera.position.y += (0.55 - camera.position.y) * 0.06;
      camera.position.z += (baseZ - camera.position.z) * 0.06;
    }

    camera.lookAt(0, -0.05, 0);

    planetEntries.forEach((entry, idx) => {
      const theta = curCarouselAngle + idx * step;
      const x = Math.sin(theta) * ORBIT_RX;
      const z = Math.cos(theta) * ORBIT_RZ;
      const depthNorm = (z + ORBIT_RZ) / (ORBIT_RZ * 2); // 0 = back, 1 = front

      entry.group.position.set(x, Math.sin(elapsed * 0.9 + idx) * 0.1 + (1 - depthNorm) * 0.45, z);
      const hoveredBoost = hoverIdx === idx && !isDiving ? 1.07 : 1.0;
      const targetScale = lerp(0.52, 1.05, Math.pow(depthNorm, 1.4)) * hoveredBoost;
      entry.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);

      // Rotate planets gently, active planet shows project beacons facing viewer
      if (idx === activeIdx) {
        entry.spinGroup.rotation.y += ((Math.sin(elapsed * 0.35) * 0.32 + dragSpinOffset * 0.25) - entry.spinGroup.rotation.y) * 0.06;
      } else if (!prefersReduced) {
        entry.spinGroup.rotation.y += dt * 0.26;
      }

      const focusVal = Math.pow(depthNorm, 2.0);
      entry.surfMat.uniforms.uFocus.value = focusVal;
      entry.atmoMat.uniforms.uFocus.value = focusVal;
      if (entry.ringMesh) entry.ringMesh.material.uniforms.uFocus.value = focusVal;

      if (entry.moonMesh) {
        const ma = elapsed * 0.85 + idx * 1.5;
        entry.moonMesh.position.set(Math.cos(ma) * 2.05, Math.sin(ma * 0.7) * 0.3, Math.sin(ma) * 2.05);
      }

      // Project 3D project beacon dots -> floating highlight labels ONLY for front active planet
      entry.group.getWorldPosition(planetPos);
      entry.beacons.forEach(b => {
        const pulse = ((elapsed * 0.95 + b.phase) % 1);
        b.halo.scale.setScalar(0.85 + pulse * 1.3);
        b.halo.material.opacity = (1 - pulse) * 0.92;

        if (!b.labelEl) return;
        if (idx === activeIdx && depthNorm > 0.72 && !isDiving && !isDetailView) {
          b.bGroup.getWorldPosition(worldPos);
          normalW.subVectors(worldPos, planetPos).normalize();
          toCam.subVectors(camera.position, worldPos).normalize();
          const facing = normalW.dot(toCam);
          if (facing > 0.18) {
            projV.copy(worldPos).project(camera);
            const sx = (projV.x * 0.5 + 0.5) * width;
            const sy = (-projV.y * 0.5 + 0.5) * height;
            b.labelEl.style.left = `${sx.toFixed(1)}px`;
            b.labelEl.style.top = `${sy.toFixed(1)}px`;
            b.labelEl.classList.add('is-visible');
          } else {
            b.labelEl.classList.remove('is-visible');
          }
        } else {
          b.labelEl.classList.remove('is-visible');
        }
      });
    });

    dustPoints.rotation.y = elapsed * 0.012;
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
