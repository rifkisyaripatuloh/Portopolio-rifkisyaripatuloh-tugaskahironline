/* ══════════════════════════════════════════════════════════════
   3D TECH CORE CONSTELLATION (#skills)
   - Dedicated interactive Three.js geodesic core + energy rings
     + orbiting skill node satellites responding to mouse parallax
   ══════════════════════════════════════════════════════════════ */
import * as THREE from 'https://unpkg.com/three@0.160.0/build/three.module.js';

(() => {
  const box = document.getElementById('skills-3d-box');
  const canvas = document.getElementById('skills-3d-canvas');
  if (!box || !canvas) return;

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
    box.style.display = 'none';
    return;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
  camera.position.set(0, 0.15, 5.2);

  function resize() {
    const r = box.getBoundingClientRect();
    const w = Math.max(120, r.width);
    const h = Math.max(120, r.height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const root = new THREE.Group();
  scene.add(root);

  /* ── Inner Glowing Crystalline Core ── */
  const coreMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0x818cf8 : 0x6366f1,
    transparent: true,
    opacity: isDark ? 0.36 : 0.24
  });
  const coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), coreMat);
  root.add(coreMesh);

  /* ── Outer Geodesic Wireframe Shell ── */
  const wireMat = new THREE.MeshBasicMaterial({
    color: isDark ? 0xa5b4fc : 0x4f46e5,
    wireframe: true,
    transparent: true,
    opacity: isDark ? 0.56 : 0.42
  });
  const wireMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.08, 1), wireMat);
  root.add(wireMesh);

  /* ── Dual Tilted Energy Orbit Rings ── */
  const ringMat1 = new THREE.MeshBasicMaterial({
    color: isDark ? 0x22d3ee : 0x0ea5e9,
    transparent: true,
    opacity: isDark ? 0.72 : 0.55,
    side: THREE.DoubleSide
  });
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.018, 12, 80), ringMat1);
  ring1.rotation.x = Math.PI * 0.42;
  ring1.rotation.y = 0.28;
  root.add(ring1);

  const ringMat2 = new THREE.MeshBasicMaterial({
    color: isDark ? 0xc084fc : 0x7c3aed,
    transparent: true,
    opacity: isDark ? 0.62 : 0.46,
    side: THREE.DoubleSide
  });
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.76, 0.014, 12, 80), ringMat2);
  ring2.rotation.x = -Math.PI * 0.34;
  ring2.rotation.y = -0.4;
  root.add(ring2);

  /* ── Orbiting Skill Node Satellites ── */
  const nodePalette = [0x6366f1, 0x06b6d4, 0x10b981, 0xa855f7, 0xf59e0b, 0xec4899];
  const nodes = nodePalette.map((hex, i) => {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 16, 12),
      new THREE.MeshBasicMaterial({ color: hex })
    );
    root.add(m);
    return {
      mesh: m,
      rad: i % 2 === 0 ? 1.52 : 1.76,
      speed: i % 2 === 0 ? 0.72 : -0.58,
      phase: (i / nodePalette.length) * Math.PI * 2,
      tiltX: i % 2 === 0 ? 0.65 : -0.55
    };
  });

  /* ── Pointer Parallax Interaction ── */
  let px = 0, py = 0;
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect();
    px = ((e.clientX - r.left) / r.width - 0.5) * 2;
    py = ((e.clientY - r.top) / r.height - 0.5) * 2;
  }, { passive: true });
  box.addEventListener('pointerleave', () => { px = 0; py = 0; });

  /* ── Theme Sync ── */
  window.__updateSkills3DTheme = darkMode => {
    isDark = darkMode;
    coreMat.color.setHex(darkMode ? 0x818cf8 : 0x6366f1);
    coreMat.opacity = darkMode ? 0.36 : 0.24;
    wireMat.color.setHex(darkMode ? 0xa5b4fc : 0x4f46e5);
    wireMat.opacity = darkMode ? 0.56 : 0.42;
    ringMat1.color.setHex(darkMode ? 0x22d3ee : 0x0ea5e9);
    ringMat2.color.setHex(darkMode ? 0xc084fc : 0x7c3aed);
  };

  /* ── Pause Offscreen ── */
  let visible = true;
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      if (visible) resize();
    }, { threshold: 0.02 });
    io.observe(box);
  }

  let lastT = performance.now();
  let elapsed = 0;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastT) * 0.001, 0.05);
    lastT = now;

    if (document.documentElement.classList.contains('hero-locked') || !visible) return;

    elapsed += dt;
    root.rotation.y += (px * 0.65 - root.rotation.y) * 0.05;
    root.rotation.x += (py * 0.45 - root.rotation.x) * 0.05;

    if (!prefersReduced) {
      wireMesh.rotation.y = elapsed * 0.35;
      wireMesh.rotation.x = elapsed * 0.18;
      coreMesh.rotation.y = -elapsed * 0.48;
      ring1.rotation.z = elapsed * 0.42;
      ring2.rotation.z = -elapsed * 0.34;
    }

    nodes.forEach(n => {
      const a = n.phase + elapsed * n.speed;
      n.mesh.position.set(
        Math.cos(a) * n.rad,
        Math.sin(a) * n.rad * Math.sin(n.tiltX),
        Math.sin(a) * n.rad * Math.cos(n.tiltX)
      );
    });

    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
