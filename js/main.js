/* ══════════════════════════════════════════════════════════════
   PORTFOLIO MAIN LOGIC & UNIFIED ORBITAL MOTION
   - One-time initial loading screen control (sessionStorage)
   - Global ambient stardust & orbital parallax synced across sections
   - Top scroll progress rail, active nav & timeline progress
   - Dark mode sync, mobile menu, marquee, barcode, 3D tilts
   ══════════════════════════════════════════════════════════════ */

(() => {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const skipLoader = document.documentElement.classList.contains('skip-loader');

  /* ── ONE-TIME INITIAL LOADING SCREEN CONTROLLER ── */
  window.__setLoaderProgress = function (pct, text) {
    if (skipLoader) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const bar = document.getElementById('loader-bar-fill');
    const pctEl = document.getElementById('loader-pct');
    const statusEl = document.getElementById('loader-status');
    if (bar) bar.style.width = clamped + '%';
    if (pctEl) pctEl.textContent = clamped + '%';
    if (statusEl && text) statusEl.textContent = text;
  };

  window.__finishLoader = function () {
    const loader = document.getElementById('app-loader');
    try { sessionStorage.setItem('portfolio_intro_seen', '1'); } catch (_) {}
    document.documentElement.classList.remove('loader-active');
    document.body.classList.remove('is-loading');

    if (skipLoader || !loader || loader.dataset.done === '1') {
      if (loader) loader.classList.add('is-done');
      return;
    }

    loader.dataset.done = '1';
    window.__setLoaderProgress(100, 'Siap dijelajahi');
    setTimeout(() => {
      loader.classList.add('is-leaving');
      setTimeout(() => { loader.classList.add('is-done'); }, 680);
    }, 180);
  };

  if (skipLoader) {
    document.documentElement.classList.remove('loader-active');
    document.body.classList.remove('is-loading');
  } else {
    window.__setLoaderProgress(14, 'Menginisialisasi ruang 3D...');
    // Quick failsafe so user is never scroll-locked if CDN/file:// blocks module
    setTimeout(() => window.__finishLoader(), 3200);
    // Also immediately dismiss loader if module script fails (e.g. file:// CORS)
    window.addEventListener('error', () => {
      if (!document.getElementById('planet-canvas')?.classList.contains('ready')) {
        window.__finishLoader();
      }
    });
  }

  /* ── AOS (HARMONIZED TO ORBITAL EASING) ── */
  if (typeof AOS !== 'undefined') {
    AOS.init({
      once: true,
      duration: 760,
      offset: 48,
      easing: 'ease-out-cubic',
      disable: prefersReduced
    });
  }

  /* ── DARK MODE ── */
  let dark = localStorage.getItem('theme') === 'dark';
  function applyDark(d) {
    dark = d;
    document.documentElement.classList.toggle('dark', d);
    const thumb = document.getElementById('togThumb');
    if (thumb) {
      thumb.textContent = d ? '🌙' : '☀️';
      thumb.classList.toggle('on', d);
    }
    const mobInner = document.getElementById('mob-inner');
    if (mobInner) mobInner.style.background = d ? 'rgba(15,23,42,.95)' : 'rgba(255,255,255,.95)';
    localStorage.setItem('theme', d ? 'dark' : 'light');
    if (typeof window.__updatePlanetTheme === 'function') window.__updatePlanetTheme(d);
    if (typeof window.__updateCosmicTheme === 'function') window.__updateCosmicTheme(d);
  }
  applyDark(dark);
  window.toggleDark = () => applyDark(!dark);

  /* ── HAMBURGER / MOBILE MENU ── */
  const menuBtn = document.getElementById('menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  let menuOpen = false;
  function closeMenu() {
    menuOpen = false;
    if (menuBtn) menuBtn.classList.remove('open');
    if (mobileMenu) mobileMenu.classList.remove('open');
  }
  window.closeMenu = closeMenu;
  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener('click', () => {
      menuOpen = !menuOpen;
      menuBtn.classList.toggle('open', menuOpen);
      mobileMenu.classList.toggle('open', menuOpen);
    });
    document.querySelectorAll('#mobile-menu a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('click', e => {
      if (menuOpen && !menuBtn.contains(e.target) && !mobileMenu.contains(e.target)) closeMenu();
    });
  }

  /* ── SKILL MARQUEE (clean DOM creation, no document.write) ── */
  const marqueeTrack = document.getElementById('skill-marquee-track');
  if (marqueeTrack) {
    const marqueeSkills = [
      { name: 'Laravel', icon: 'fab fa-laravel', color: 'red' },
      { name: 'React', icon: 'fab fa-react', color: 'cyan' },
      { name: 'Angular', icon: 'fab fa-angular', color: 'red' },
      { name: 'Tailwind CSS', icon: 'fa-solid fa-wind', color: 'sky' },
      { name: 'REST API', icon: 'fa-solid fa-plug', color: 'indigo' },
      { name: 'MySQL', icon: 'fa-solid fa-database', color: 'blue' },
      { name: 'PHP', icon: 'fab fa-php', color: 'violet' },
      { name: 'Kotlin', icon: 'fa-solid fa-mobile-screen', color: 'purple' },
      { name: 'Git', icon: 'fab fa-git-alt', color: 'orange' },
      { name: 'CodeIgniter', icon: 'fa-solid fa-fire', color: 'red' },
      { name: 'JavaScript', icon: 'fab fa-js', color: 'yellow' },
      { name: 'HTML & CSS', icon: 'fa-solid fa-code', color: 'pink' },
      { name: 'Linux', icon: 'fab fa-linux', color: 'emerald' },
      { name: 'Postman', icon: 'fa-solid fa-paper-plane', color: 'orange' },
      { name: 'VSCode', icon: 'fa-solid fa-terminal', color: 'blue' },
      { name: 'Figma', icon: 'fab fa-figma', color: 'purple' },
      { name: 'Excel', icon: 'fa-solid fa-file-excel', color: 'emerald' },
      { name: 'Word', icon: 'fa-solid fa-file-word', color: 'blue' },
      { name: 'PowerPoint', icon: 'fa-solid fa-file-powerpoint', color: 'orange' }
    ];

    let html = '';
    for (let loop = 0; loop < 2; loop++) {
      marqueeSkills.forEach(s => {
        html += `
          <div class="group relative overflow-hidden flex items-center gap-2 px-4 sm:px-5 py-2 rounded-2xl whitespace-nowrap bg-white/70 dark:bg-slate-800/70 border border-white/20 dark:border-slate-700/40 backdrop-blur-md hover:-translate-y-1 hover:scale-105 transition-all duration-300 shadow-lg shadow-black/5">
            <div class="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-300 bg-gradient-to-r from-${s.color}-500/10 to-transparent"></div>
            <div class="relative z-10 w-7 h-7 sm:w-8 sm:h-8 rounded-xl flex items-center justify-center bg-${s.color}-500/10 border border-${s.color}-400/20">
              <i class="${s.icon} text-${s.color}-400 text-xs sm:text-sm"></i>
            </div>
            <span class="relative z-10 text-[10px] sm:text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-200">${s.name}</span>
          </div>`;
      });
    }
    marqueeTrack.innerHTML = html;
  }

  /* ── MOUSE GLOW ── */
  const glow = document.getElementById('mglow');
  let mx = window.innerWidth * 0.5;
  let my = window.innerHeight * 0.5;
  let mxNorm = 0;
  let myNorm = 0;
  document.addEventListener('mousemove', e => {
    mx = e.clientX;
    my = e.clientY;
    mxNorm = (mx / Math.max(1, window.innerWidth) - 0.5) * 2;
    myNorm = (my / Math.max(1, window.innerHeight) - 0.5) * 2;
  }, { passive: true });

  if (glow) {
    (function updateGlow() {
      const d = document.documentElement.classList.contains('dark');
      glow.style.background = `radial-gradient(620px circle at ${mx}px ${my}px, ${d ? 'rgba(99,102,241,0.08)' : 'rgba(99,102,241,0.055)'} 0%, transparent 70%)`;
      requestAnimationFrame(updateGlow);
    })();
  }

  /* ── GLOBAL SCROLL PROGRESS RAIL, TIMELINE, ACTIVE NAV & ORBITAL PARALLAX ── */
  const scrollRail = document.getElementById('scroll-rail');
  const tlProgress = document.querySelector('.tl-progress');
  const resumeSec = document.getElementById('resume');
  const navSecs = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const orbitalArcs = document.querySelectorAll('.orbital-arc');
  const driftItems = document.querySelectorAll('.orbital-drift');

  let scrollY = window.scrollY;
  function handleScrollUI() {
    scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, scrollY / maxScroll));

    if (scrollRail) scrollRail.style.width = (pct * 100).toFixed(2) + '%';
    document.body.style.setProperty('--scroll-hue', Math.round(220 + pct * 60));

    // Resume timeline progress
    if (tlProgress && resumeSec) {
      const r = resumeSec.getBoundingClientRect();
      const wh = window.innerHeight;
      tlProgress.style.height = Math.max(0, Math.min(1, (wh - r.top) / (r.height + wh))) * 100 + '%';
    }

    // Active navigation link
    if (document.documentElement.classList.contains('hero-locked')) {
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#home'));
    } else {
      let cur = 'about';
      navSecs.forEach(s => {
        if (s.id === 'home') return;
        if (scrollY >= s.offsetTop - 120) cur = s.id;
      });
      navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + cur));
    }

    // Harmonized planetary orbital arc parallax across all sections
    if (!prefersReduced) {
      const wh = window.innerHeight;
      orbitalArcs.forEach(arc => {
        const parent = arc.parentElement;
        if (!parent) return;
        const r = parent.getBoundingClientRect();
        const progress = (r.top + r.height * 0.5 - wh * 0.5) / wh;
        const speed = parseFloat(arc.dataset.speed || '42');
        const rotBase = parseFloat(arc.dataset.rot || '-16');
        arc.style.setProperty('--orb-shift', `${(progress * speed).toFixed(1)}px`);
        arc.style.setProperty('--orb-rot', `${(rotBase + progress * 10).toFixed(1)}deg`);
      });

      driftItems.forEach(el => {
        const r = el.getBoundingClientRect();
        const progress = Math.max(-1.2, Math.min(1.2, (r.top + r.height * 0.5 - wh * 0.5) / wh));
        const amp = parseFloat(el.dataset.drift || '16');
        el.style.setProperty('--drift-y', `${(progress * amp).toFixed(1)}px`);
      });
    }
  }
  handleScrollUI();
  window.addEventListener('scroll', handleScrollUI, { passive: true });
  window.addEventListener('resize', handleScrollUI, { passive: true });

  /* ── GLOBAL AMBIENT STARDUST & ORBITAL CANVAS (SYNCED ACROSS ALL SECTIONS) ── */
  const cosmicCanvas = document.getElementById('cosmic-canvas');
  if (cosmicCanvas && !prefersReduced) {
    const ctx = cosmicCanvas.getContext('2d');
    let cw = 0, ch = 0, dpr = 1;
    let isDarkTheme = dark;
    let smoothScroll = scrollY;
    let smoothMx = 0, smoothMy = 0;

    const particles = [];
    const COUNT = 86;
    for (let i = 0; i < COUNT; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        r: 0.7 + Math.pow(Math.random(), 2.2) * 2.1,
        depth: 0.25 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.00007,
        vy: -0.00003 - Math.random() * 0.00007,
        phase: Math.random() * Math.PI * 2,
        hue: i % 3 === 0 ? 'indigo' : i % 3 === 1 ? 'cyan' : 'violet'
      });
    }

    function resizeCosmic() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.8);
      cw = window.innerWidth;
      ch = window.innerHeight;
      cosmicCanvas.width = Math.round(cw * dpr);
      cosmicCanvas.height = Math.round(ch * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resizeCosmic();
    window.addEventListener('resize', resizeCosmic, { passive: true });

    window.__updateCosmicTheme = d => { isDarkTheme = d; };

    let lastT = performance.now();
    function renderCosmic(now) {
      requestAnimationFrame(renderCosmic);
      const dt = Math.min(now - lastT, 50);
      lastT = now;

      smoothScroll += (scrollY - smoothScroll) * 0.08;
      smoothMx += (mxNorm - smoothMx) * 0.05;
      smoothMy += (myNorm - smoothMy) * 0.05;

      // Keep ambient stardust smoothly visible across ALL portfolio sections after entering planet
      const entered = document.documentElement.classList.contains('planet-entered');
      const heroBlend = entered ? 1 : 0;
      ctx.clearRect(0, 0, cw, ch);
      if (heroBlend <= 0.01) return;

      const t = now * 0.0012;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x = (p.x + p.vx * dt + 1) % 1;
        p.y = (p.y + p.vy * dt + 1) % 1;

        const px = p.x * cw - smoothMx * 22 * p.depth;
        const scrollShift = (smoothScroll * 0.09 * p.depth) % ch;
        let py = p.y * ch - scrollShift - smoothMy * 16 * p.depth;
        py = ((py % ch) + ch) % ch;

        const twinkle = 0.5 + 0.5 * Math.sin(t + p.phase);
        const alpha = (isDarkTheme ? 0.58 : 0.34) * twinkle * heroBlend * (0.45 + 0.55 * p.depth);

        let fill;
        if (isDarkTheme) {
          fill = p.hue === 'cyan'
            ? `rgba(125,211,252,${alpha.toFixed(3)})`
            : p.hue === 'violet'
              ? `rgba(196,181,253,${alpha.toFixed(3)})`
              : `rgba(226,232,240,${alpha.toFixed(3)})`;
        } else {
          fill = p.hue === 'cyan'
            ? `rgba(14,165,233,${alpha.toFixed(3)})`
            : p.hue === 'violet'
              ? `rgba(124,58,237,${alpha.toFixed(3)})`
              : `rgba(79,70,229,${alpha.toFixed(3)})`;
        }

        ctx.beginPath();
        ctx.arc(px, py, p.r, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      }
    }
    requestAnimationFrame(renderCosmic);
  }

  /* ── BARCODE ── */
  const bc = document.getElementById('bc');
  if (bc) {
    [3, 1, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 3, 1, 2, 4, 1].forEach(w => {
      const bar = document.createElement('div');
      bar.style.cssText = `width:${w}px;height:100%;background:rgba(255,255,255,.5);border-radius:1px;`;
      bc.appendChild(bar);
    });
  }

  /* ── UNIFIED 3D CARD TILT (Skills + Portfolio Projects + Sector Ready Card) ── */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const tiltTargets = document.querySelectorAll('.skill-card, .project-card, .sector-ready-card');
    tiltTargets.forEach(card => {
      const sheenLayer = card.classList.contains('skill-card') ? card.querySelector('.gb-inner') : card;
      if (!sheenLayer) return;
      card.style.transformStyle = 'preserve-3d';
      card.style.transition = 'transform .24s cubic-bezier(.22,1,.36,1), box-shadow .28s ease, border-color .28s ease';

      const maxAngle = card.classList.contains('skill-card') ? 9 : 4.2;
      card.addEventListener('pointermove', event => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        const rotateY = (x - 0.5) * maxAngle;
        const rotateX = (0.5 - y) * maxAngle;
        card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
        const d = document.documentElement.classList.contains('dark');
        const glare = d ? 'rgba(129,140,248,.12)' : 'rgba(255,255,255,.42)';
        sheenLayer.style.backgroundImage = `radial-gradient(circle at ${x * 100}% ${y * 100}%, ${glare}, transparent 48%)`;
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = 'perspective(900px) rotateX(0) rotateY(0) translateY(0)';
        sheenLayer.style.backgroundImage = '';
      });
    });
  }

  /* ── INTERACTIVE 3D PLANETARY SYSTEM SELECTOR (#portfolio) ── */
  const planetBtns = Array.from(document.querySelectorAll('.sys-planet-btn[data-sector]'));
  const showAllBtn = document.getElementById('planet-show-all');
  const prevBtn = document.getElementById('planet-prev');
  const nextBtn = document.getElementById('planet-next');
  const readoutEl = document.getElementById('planet-active-readout');
  const sectorGroups = document.querySelectorAll('.sector-group[data-sector-group]');

  const PLANET_META = {
    erp:     { code: 'Planet 01 / 05', label: 'ERP & Dashboard Operasional' },
    lms:     { code: 'Planet 02 / 05', label: 'LMS & Sistem Informasi Web' },
    spk:     { code: 'Planet 03 / 05', label: 'SPK & Decision Support' },
    landing: { code: 'Planet 04 / 05', label: 'Landing Page & Client Area' },
    pos:     { code: 'Planet 05 / 05', label: 'POS & Sistem Kasir (Ready Slot)' },
    all:     { code: 'All Sectors',    label: 'Menampilkan Semua 6 Proyek + Slot POS' }
  };

  const planetOrder = ['erp', 'lms', 'spk', 'landing', 'pos'];
  let activeSector = 'erp';

  function selectPlanetSector(sectorKey, animate = true) {
    activeSector = sectorKey;

    planetBtns.forEach(btn => {
      const selected = btn.dataset.sector === sectorKey;
      btn.classList.toggle('is-selected', selected);
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');
      if (selected && animate && window.innerWidth < 768) {
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    });

    if (showAllBtn) {
      const isAll = sectorKey === 'all';
      showAllBtn.classList.toggle('is-active', isAll);
      showAllBtn.setAttribute('aria-selected', isAll ? 'true' : 'false');
    }

    if (readoutEl && PLANET_META[sectorKey]) {
      readoutEl.innerHTML = `<span>${PLANET_META[sectorKey].code}</span> — ${PLANET_META[sectorKey].label}`;
    }

    sectorGroups.forEach(group => {
      const match = sectorKey === 'all' || group.dataset.sectorGroup === sectorKey;
      group.classList.toggle('is-hidden', !match);
      if (match) {
        group.classList.add('aos-animate');
        if (animate) {
          group.classList.remove('is-entering-3d');
          void group.offsetWidth;
          group.classList.add('is-entering-3d');
        }
      }
    });

    if (typeof AOS !== 'undefined' && AOS.refresh) AOS.refresh();
    window.dispatchEvent(new Event('scroll'));
  }

  if (planetBtns.length && sectorGroups.length) {
    // Default view focuses cleanly on Planet 01 (ERP) so users experience the planet picker immediately
    selectPlanetSector('erp', false);

    planetBtns.forEach(btn => {
      btn.addEventListener('click', () => selectPlanetSector(btn.dataset.sector, true));
    });

    if (showAllBtn) {
      showAllBtn.addEventListener('click', () => {
        selectPlanetSector(activeSector === 'all' ? 'erp' : 'all', true);
      });
    }

    const cyclePlanet = delta => {
      const idx = planetOrder.indexOf(activeSector);
      const base = idx === -1 ? 0 : idx;
      const nextIdx = (base + delta + planetOrder.length) % planetOrder.length;
      selectPlanetSector(planetOrder[nextIdx], true);
    };
    if (prevBtn) prevBtn.addEventListener('click', () => cyclePlanet(-1));
    if (nextBtn) nextBtn.addEventListener('click', () => cyclePlanet(1));
  }

  /* ── SMART NAVBAR ROUTING (Enter Planet / Return to Planet) ── */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    if (link.hasAttribute('data-enter-target')) return;

    link.addEventListener('click', e => {
      const locked = document.documentElement.classList.contains('hero-locked');
      const entered = document.documentElement.classList.contains('planet-entered');

      // Return cleanly to the 3D Planet stage when clicking Home / logo / Planet 3D
      if (href === '#home') {
        if (typeof window.__returnToPlanet === 'function') {
          e.preventDefault();
          window.__returnToPlanet();
        }
        return;
      }

      // If still locked on opening 3D planet, play the dive transition to enter target section
      if (locked && !entered) {
        e.preventDefault();
        if (typeof window.__enterPortfolio === 'function') {
          window.__enterPortfolio(href);
        } else {
          document.documentElement.classList.remove('hero-locked');
          document.documentElement.classList.add('planet-entered');
          const dest = document.querySelector(href);
          if (dest) dest.scrollIntoView({ behavior: 'smooth' });
        }
      }
    });
  });

  /* ── 3D LANYARD ID CARD PHYSICS ── */
  const idCard = document.getElementById('idCard');
  const cardSheen = document.getElementById('cardSheen');
  const groundShadow = document.getElementById('groundShadow');
  if (idCard) {
    const scene = idCard.closest('.id-scene') || idCard.parentElement;
    let tx = -4, ty = 0, cx = -4, cy = 0, hv = false, ti = 0;
    scene.addEventListener('mouseenter', () => { hv = true; });
    scene.addEventListener('mouseleave', () => { hv = false; tx = -4; ty = 0; });
    scene.addEventListener('mousemove', e => {
      const r = idCard.getBoundingClientRect();
      tx = -4 + ((e.clientY - r.top - r.height / 2) / (r.height / 2)) * -12;
      ty = ((e.clientX - r.left - r.width / 2) / (r.width / 2)) * 12;
    });
    (function cardLoop() {
      if (!hv) { ti += 0.011; tx = -4 + Math.sin(ti * 0.55) * 2; ty = Math.sin(ti) * 2.5; }
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      idCard.style.transform = `perspective(900px) translateY(${hv ? -10 : 0}px) rotateX(${cx}deg) rotateY(${cy}deg)`;
      if (cardSheen) {
        const sx = 50 + cy * 2.5;
        const sy = 50 - cx * 2;
        cardSheen.style.background = `radial-gradient(ellipse at ${sx}% ${sy}%,rgba(255,255,255,.08) 0%,transparent 65%)`;
      }
      if (groundShadow) {
        groundShadow.style.opacity = hv ? 0.35 : 0.18;
        groundShadow.style.transform = `scaleX(${hv ? 1.3 : 1})`;
      }
      requestAnimationFrame(cardLoop);
    })();
  }
})();
