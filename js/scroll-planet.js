/* ══════════════════════════════════════════════════════════════
   FULL-VIEWPORT BACKGROUND 3D PLANET (Scroll-Following)
   - Glides softly behind all portfolio sections after leaving #home
   - Morphs position, scale, ring inclination, and palette per section
   - Subtle, modern atmospheric presence preserving text legibility
   ══════════════════════════════════════════════════════════════ */
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

const SECTION_POSES = {
  about:     { x:  3.9,  y:  0.4, z: -2.4, scale: 1.05, c1: 0x6366f1, c2: 0x8b5cf6, glow: 0x818cf8, ringTilt: -0.34, ringYaw:  0.22 },
  resume:    { x: -4.2,  y:  0.2, z: -1.8, scale: 1.15, c1: 0x0ea5e9, c2: 0x10b981, glow: 0x38bdf8, ringTilt:  0.28, ringYaw: -0.25 },
  skills:    { x:  3.6,  y:  0.9, z: -2.8, scale: 0.98, c1: 0x8b5cf6, c2: 0x06b6d4, glow: 0xa78bfa, ringTilt: -0.22, ringYaw:  0.34 },
  portfolio: { x: -3.2,  y: -0.3, z: -3.2, scale: 1.18, c1: 0x06b6d4, c2: 0x6366f1, glow: 0x22d3ee, ringTilt:  0.36, ringYaw: -0.18 },
  contact:   { x:  3.4,  y: -1.35, z: -1.9, scale: 1.22, c1: 0x10b981, c2: 0x6366f1, glow: 0x34d399, ringTilt: -0.28, ringYaw:  0.16 }
};

(() => {
  const canvas = document.getElementById('bg-planet-canvas');
  if (!canvas) return;

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isDark = document.documentElement.classList.contains('dark');

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'low-power'
    });
  } catch (_) {
    canvas.style.display = 'none';
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 0, 10.5);

  function resize() {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  /* ── Planet Group ── */
  const group = new THREE.Group();
  const startPose = SECTION_POSES.about;
  group.position.set(startPose.x, startPose.y, startPose.z);
  scene.add(group);

  const planetMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(startPose.c1) },
      uColorB: { value: new THREE.Color(startPose.c2) },
      uGlow: { value: new THREE.Color(startPose.glow) },
      uDark: { value: isDark ? 1.0 : 0.0 }
    },
    transparent: true,
    vertexShader: `
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPosW = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform vec3 uGlow;
      uniform float uDark;
      varying vec3 vNormalW;
      varying vec3 vPosW;
      varying vec3 vLocal;

      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        vec3 L = normalize(vec3(0.75, 0.45, 0.85));

        vec3 p = normalize(vLocal);
        float swirl = sin(p.x * 3.8 + uTime * 0.22) * 0.8 + cos(p.z * 3.2 - uTime * 0.16) * 0.65;
        float band = 0.5 + 0.5 * sin(p.y * 7.2 + swirl);
        float ridge = 0.5 + 0.5 * sin(p.x * 9.5 - p.z * 8.0 + uTime * 0.12);
        vec3 albedo = mix(uColorA, uColorB, clamp(band * 0.72 + ridge * 0.28, 0.0, 1.0));

        float NdotL = dot(N, L);
        float lit = max(NdotL, 0.0);
        vec3 amb = mix(vec3(0.55, 0.60, 0.78), vec3(0.08, 0.11, 0.22), uDark);
        vec3 col = albedo * (amb + vec3(1.12, 1.09, 1.06) * lit);

        // Soft specular gleam
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 34.0);
        col += vec3(0.95, 0.98, 1.0) * spec * 0.26 * lit;

        // Atmospheric Fresnel limb glow
        float fres = pow(1.0 - max(dot(N, V), 0.0), 2.7);
        col += uGlow * fres * mix(0.85, 1.35, uDark);

        // Subtle modern translucency so it blends harmoniously in the background
        float alpha = mix(0.32, 0.52, uDark) + fres * mix(0.18, 0.34, uDark);
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.88));
      }
    `
  });

  const PLANET_R = 1.95;
  const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(PLANET_R, 64, 48), planetMat);
  group.add(planetMesh);

  /* ── Outer Atmosphere Halo ── */
  const haloMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(startPose.glow) },
      uIntensity: { value: isDark ? 0.68 : 0.34 }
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
      varying vec3 vNormalW;
      varying vec3 vPosW;
      void main() {
        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vPosW);
        float edge = clamp(-dot(N, V), 0.0, 1.0);
        float glow = clamp(pow(edge, 2.8) * 1.95, 0.0, 1.0);
        gl_FragColor = vec4(uColor, glow * uIntensity);
      }
    `
  });
  const haloMesh = new THREE.Mesh(new THREE.SphereGeometry(PLANET_R * 1.24, 40, 28), haloMat);
  group.add(haloMesh);

  /* ── Delicate Concentric Dual Rings ── */
  const ringPivot = new THREE.Group();
  ringPivot.rotation.x = startPose.ringTilt;
  ringPivot.rotation.y = startPose.ringYaw;
  group.add(ringPivot);

  const ringGeo = new THREE.RingGeometry(PLANET_R * 1.32, PLANET_R * 1.95, 96);
  const posAttr = ringGeo.attributes.position;
  const uvAttr = ringGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i++) {
    const rx = posAttr.getX(i), ry = posAttr.getY(i);
    uvAttr.setXY(i, (Math.sqrt(rx * rx + ry * ry) - PLANET_R * 1.32) / (PLANET_R * 0.63), 0.5);
  }
  const ringMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(startPose.glow) },
      uOpacity: { value: isDark ? 0.34 : 0.22 }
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
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float r = vUv.x;
        float fade = smoothstep(0.0, 0.12, r) * (1.0 - smoothstep(0.84, 1.0, r));
        float gap = 1.0 - smoothstep(0.0, 0.045, abs(r - 0.58)) * 0.85;
        float bands = 0.55 + 0.32 * sin(r * 48.0);
        gl_FragColor = vec4(uColor, fade * gap * bands * uOpacity);
      }
    `
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI * 0.5;
  ringPivot.add(ringMesh);

  /* ── Subtle Orbiting Moon ── */
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 24, 18),
    new THREE.MeshBasicMaterial({
      color: isDark ? 0xe0f2fe : 0xc7d2fe,
      transparent: true,
      opacity: isDark ? 0.68 : 0.45
    })
  );
  ringPivot.add(moonMesh);

  /* ── Track Active Section & Smoothly Interpolate Pose ── */
  const targetPos = new THREE.Vector3(startPose.x, startPose.y, startPose.z);
  const targetC1 = new THREE.Color(startPose.c1);
  const targetC2 = new THREE.Color(startPose.c2);
  const targetGlow = new THREE.Color(startPose.glow);
  let targetScale = startPose.scale;
  let targetTilt = startPose.ringTilt;
  let targetYaw = startPose.ringYaw;
  let scrollVel = 0;
  let lastSY = window.scrollY;
  let pointerX = 0, pointerY = 0;

  const secIds = ['about', 'resume', 'skills', 'portfolio', 'contact'];
  const secEls = secIds.map(id => document.getElementById(id)).filter(Boolean);

  function updatePoseFromScroll() {
    const sy = window.scrollY;
    const wh = window.innerHeight;
    const probe = sy + wh * 0.48;
    let activeId = 'about';
    for (let i = 0; i < secEls.length; i++) {
      if (probe >= secEls[i].offsetTop) activeId = secEls[i].id;
    }
    const pose = SECTION_POSES[activeId] || SECTION_POSES.about;
    const isNarrow = window.innerWidth < 768;
    const xScale = isNarrow ? 0.35 : 1.0;

    targetPos.set(pose.x * xScale, pose.y, pose.z - (isNarrow ? 1.4 : 0));
    targetScale = pose.scale * (isNarrow ? 0.72 : 1.0);
    targetC1.setHex(pose.c1);
    targetC2.setHex(pose.c2);
    targetGlow.setHex(pose.glow);
    targetTilt = pose.ringTilt;
    targetYaw = pose.ringYaw;
  }
  updatePoseFromScroll();

  window.addEventListener('scroll', () => {
    const sy = window.scrollY;
    scrollVel += (sy - lastSY) * 0.0018;
    scrollVel = Math.max(-0.22, Math.min(0.22, scrollVel));
    lastSY = sy;
    updatePoseFromScroll();
  }, { passive: true });
  window.addEventListener('resize', updatePoseFromScroll, { passive: true });
  window.addEventListener('pointermove', e => {
    pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  /* ── Theme Sync Hook ── */
  window.__updateScrollPlanetTheme = darkMode => {
    isDark = darkMode;
    planetMat.uniforms.uDark.value = darkMode ? 1.0 : 0.0;
    haloMat.uniforms.uIntensity.value = darkMode ? 0.68 : 0.34;
    haloMat.blending = darkMode ? THREE.AdditiveBlending : THREE.NormalBlending;
    haloMat.needsUpdate = true;
    ringMat.uniforms.uOpacity.value = darkMode ? 0.34 : 0.22;
    moonMesh.material.color.setHex(darkMode ? 0xe0f2fe : 0xc7d2fe);
    moonMesh.material.opacity = darkMode ? 0.68 : 0.45;
  };

  /* ── Smooth Animation Loop ── */
  let lastT = performance.now();
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastT) * 0.001, 0.05);
    lastT = now;

    if (!document.documentElement.classList.contains('planet-entered')) return;

    elapsed += dt;
    scrollVel *= 0.93;

    // Gentle floating drift + subtle mouse parallax
    const floatY = prefersReduced ? 0 : Math.sin(elapsed * 0.55) * 0.22;
    group.position.x += (targetPos.x - pointerX * 0.32 - group.position.x) * 0.04;
    group.position.y += (targetPos.y + floatY + pointerY * 0.22 - group.position.y) * 0.04;
    group.position.z += (targetPos.z - group.position.z) * 0.04;

    const s = group.scale.x + (targetScale - group.scale.x) * 0.045;
    group.scale.setScalar(s);

    planetMat.uniforms.uColorA.value.lerp(targetC1, 0.035);
    planetMat.uniforms.uColorB.value.lerp(targetC2, 0.035);
    planetMat.uniforms.uGlow.value.lerp(targetGlow, 0.035);
    haloMat.uniforms.uColor.value.lerp(targetGlow, 0.035);
    ringMat.uniforms.uColor.value.lerp(targetGlow, 0.035);
    planetMat.uniforms.uTime.value = elapsed;

    ringPivot.rotation.x += (targetTilt - ringPivot.rotation.x) * 0.04;
    ringPivot.rotation.y += (targetYaw - ringPivot.rotation.y) * 0.04;

    if (!prefersReduced) {
      planetMesh.rotation.y += dt * 0.14 + scrollVel;
      const ma = elapsed * 0.38;
      moonMesh.position.set(Math.cos(ma) * PLANET_R * 1.62, Math.sin(ma * 0.6) * 0.18, Math.sin(ma) * PLANET_R * 1.62);
    }

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
