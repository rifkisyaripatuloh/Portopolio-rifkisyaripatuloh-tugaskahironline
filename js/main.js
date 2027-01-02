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

  /* ── ONE-TIME INITIAL LOADING SCREEN CONTROLLER (Pure Visual) ── */
  window.__setLoaderProgress = function (pct) {
    if (skipLoader) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const bar = document.getElementById('loader-bar-fill');
    if (bar) bar.style.width = clamped + '%';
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
    window.__setLoaderProgress(100);
    setTimeout(() => {
      loader.classList.add('is-leaving');
      setTimeout(() => { loader.classList.add('is-done'); }, 720);
    }, 180);
  };

  if (skipLoader) {
    document.documentElement.classList.remove('loader-active');
    document.body.classList.remove('is-loading');
  } else {
    window.__setLoaderProgress(18);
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
    const thumbHero = document.getElementById('togThumbHero');
    [thumb, thumbHero].forEach(el => {
      if (!el) return;
      el.textContent = d ? '🌙' : '☀️';
      el.classList.toggle('on', d);
    });
    const mobInner = document.getElementById('mob-inner');
    if (mobInner) mobInner.style.background = d ? 'rgba(15,23,42,.95)' : 'rgba(255,255,255,.95)';
    localStorage.setItem('theme', d ? 'dark' : 'light');
    if (typeof window.__updatePlanetTheme === 'function') window.__updatePlanetTheme(d);
    if (typeof window.__updateCosmicTheme === 'function') window.__updateCosmicTheme(d);
    if (typeof window.__updatePortfolioPlanetsTheme === 'function') window.__updatePortfolioPlanetsTheme(d);
    if (typeof window.__updateScrollPlanetTheme === 'function') window.__updateScrollPlanetTheme(d);
    if (typeof window.__updateSkills3DTheme === 'function') window.__updateSkills3DTheme(d);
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
      { name: 'Next.js', icon: 'fa-solid fa-n', color: 'slate' },
      { name: 'Express.js', icon: 'fa-solid fa-server', color: 'emerald' },
      { name: 'React', icon: 'fab fa-react', color: 'cyan' },
      { name: 'Laravel', icon: 'fab fa-laravel', color: 'red' },
      { name: 'Angular', icon: 'fab fa-angular', color: 'red' },
      { name: 'Tailwind CSS', icon: 'fa-solid fa-wind', color: 'sky' },
      { name: 'REST API', icon: 'fa-solid fa-plug', color: 'indigo' },
      { name: 'MySQL', icon: 'fa-solid fa-database', color: 'blue' },
      { name: 'PHP', icon: 'fab fa-php', color: 'violet' },
      { name: 'JavaScript', icon: 'fab fa-js', color: 'yellow' },
      { name: 'Kotlin', icon: 'fa-solid fa-mobile-screen', color: 'purple' },
      { name: 'Git', icon: 'fab fa-git-alt', color: 'orange' },
      { name: 'CodeIgniter', icon: 'fa-solid fa-fire', color: 'red' },
      { name: 'HTML & CSS', icon: 'fa-solid fa-code', color: 'pink' },
      { name: 'Linux', icon: 'fab fa-linux', color: 'emerald' },
      { name: 'Postman', icon: 'fa-solid fa-paper-plane', color: 'orange' },
      { name: 'VSCode', icon: 'fa-solid fa-terminal', color: 'blue' },
      { name: 'Figma', icon: 'fab fa-figma', color: 'purple' },
      { name: 'Excel', icon: 'fa-solid fa-file-excel', color: 'emerald' },
      { name: 'Word', icon: 'fa-solid fa-file-word', color: 'blue' },
      { name: 'PowerPoint', icon: 'fa-solid fa-file-powerpoint', color: 'orange' },
      { name: 'IT Support', icon: 'fa-solid fa-screwdriver-wrench', color: 'sky' },
      { name: 'Helpdesk IT', icon: 'fa-solid fa-headset', color: 'emerald' },
      { name: 'Troubleshooting', icon: 'fa-solid fa-microchip', color: 'indigo' },
      { name: 'Hardware & OS', icon: 'fa-solid fa-desktop', color: 'cyan' }
    ];

    let html = '';
    for (let loop = 0; loop < 2; loop++) {
      marqueeSkills.forEach((s, idx) => {
        const waveClass = idx % 2 === 0 ? 'mq-node-up' : 'mq-node-down';
        html += `
          <div class="mq-orbit-node ${waveClass} group">
            <span class="mq-orbit-dot" aria-hidden="true"></span>
            <span class="mq-pill-glow bg-${s.color}-500/20" aria-hidden="true"></span>
            <span class="mq-pill-icon bg-${s.color}-500/12 border-${s.color}-400/30">
              <i class="${s.icon} text-${s.color}-500 dark:text-${s.color}-400 text-xs sm:text-sm"></i>
            </span>
            <span class="mq-pill-label">${s.name}</span>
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
  const orbitTimeline = document.getElementById('resume-orbit');
  const orbitFill = document.querySelector('.orbit-spine-fill');
  const orbitProbe = document.querySelector('.orbit-probe');
  const resumeSec = document.getElementById('resume');
  const navSecs = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const orbitalArcs = document.querySelectorAll('.orbital-arc');
  const driftItems = document.querySelectorAll('.orbital-drift');

  /* ── SCROLL-LINKED TEXT REVEAL (#about-bio) ── */
  const scrollRevealEls = Array.from(document.querySelectorAll('.scroll-text-reveal'));
  const scrollRevealGroups = scrollRevealEls.map(el => {
    const words = [];
    const walk = (node, flags) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const parts = node.textContent.split(/(\s+)/);
        const frag = document.createDocumentFragment();
        parts.forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.appendChild(document.createTextNode(' '));
            return;
          }
          const span = document.createElement('span');
          span.className = 'str-word' +
            (flags.accent ? ' is-accent' : '') +
            (flags.strong && !flags.accent ? ' is-strong' : '');
          span.textContent = part;
          span.style.setProperty('--str-delay', `${Math.min(words.length * 16, 640)}ms`);
          words.push(span);
          frag.appendChild(span);
        });
        return frag;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        const nextFlags = {
          accent: flags.accent || node.classList.contains('text-indigo-500'),
          strong: flags.strong || node.tagName === 'STRONG'
        };
        const frag = document.createDocumentFragment();
        Array.from(node.childNodes).forEach(child => {
          const built = walk(child, nextFlags);
          if (built) frag.appendChild(built);
        });
        return frag;
      }
      return null;
    };

    const rebuilt = walk(el, { accent: false, strong: false });
    el.innerHTML = '';
    if (rebuilt) el.appendChild(rebuilt);
    return { el, words };
  });

  function updateScrollTextReveal() {
    if (!scrollRevealGroups.length) return;
    const wh = window.innerHeight;
    const locked = document.documentElement.classList.contains('hero-locked');

    scrollRevealGroups.forEach(({ el, words }) => {
      if (!words.length) return;
      if (prefersReduced) {
        words.forEach(w => w.classList.add('is-lit'));
        el.style.setProperty('--str-drift', '0px');
        return;
      }
      if (locked) {
        words.forEach(w => w.classList.remove('is-lit'));
        el.style.setProperty('--str-drift', '0px');
        return;
      }

      const r = el.getBoundingClientRect();
      // Continuous subtle vertical scroll drift synced with orbital theme
      const centerNorm = Math.max(-1.2, Math.min(1.2, (r.top + r.height * 0.5 - wh * 0.45) / wh));
      el.style.setProperty('--str-drift', `${(centerNorm * 14).toFixed(1)}px`);

      // Smoothly illuminate words when in view; gently dim again if scrolled far away
      const inView = r.bottom > wh * 0.06 && r.top < wh * 0.92;
      for (let i = 0; i < words.length; i++) {
        words[i].classList.toggle('is-lit', inView);
      }
    });
  }

  let scrollY = window.scrollY;
  function handleScrollUI() {
    scrollY = window.scrollY;
    const maxScroll = Math.max(1, document.body.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, scrollY / maxScroll));

    if (scrollRail) scrollRail.style.width = (pct * 100).toFixed(2) + '%';
    document.body.style.setProperty('--scroll-hue', Math.round(220 + pct * 60));

    // Resume orbital trajectory progress & traveling probe orb
    if (orbitTimeline && (orbitFill || orbitProbe)) {
      const r = orbitTimeline.getBoundingClientRect();
      const wh = window.innerHeight;
      const startLine = wh * 0.72;
      const raw = (startLine - r.top) / Math.max(1, r.height);
      const progPct = Math.max(0, Math.min(1, raw)) * 100;
      if (orbitFill) orbitFill.style.height = progPct.toFixed(2) + '%';
      if (orbitProbe) orbitProbe.style.top = progPct.toFixed(2) + '%';
    } else if (tlProgress && resumeSec) {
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

    // Update scroll-linked word reveal in #about
    updateScrollTextReveal();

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

  /* ── 3D IDE SKILLS WORKSPACE TAB & EXPLORER SWITCHER ── */
  const ideTriggers = Array.from(document.querySelectorAll('[data-ide-tab]'));
  const ideCards = Array.from(document.querySelectorAll('.ide-mod-card[data-ide-cat]'));
  const ideSoftWrap = document.getElementById('ide-soft-section');
  const ideActivePath = document.getElementById('ide-active-path');
  const ideCountEl = document.getElementById('ide-module-count');
  const ideTechGrid = document.getElementById('ide-tech-grid');

  if (ideTriggers.length && ideCards.length) {
    function activateIdeTab(tabKey, fileName) {
      ideTriggers.forEach(btn => {
        const active = btn.dataset.ideTab === tabKey;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      if (ideActivePath && fileName) ideActivePath.textContent = fileName;

      let visibleCount = 0;
      let techVisible = 0;
      let softVisible = 0;

      ideCards.forEach(card => {
        const cat = card.dataset.ideCat;
        const match = tabKey === 'all' || cat === tabKey;
        card.classList.toggle('is-hidden', !match);
        if (match) {
          visibleCount++;
          if (cat === 'soft') softVisible++;
          else techVisible++;
          card.classList.remove('is-entering-3d');
          void card.offsetWidth;
          card.classList.add('is-entering-3d');
        }
      });

      if (ideTechGrid) ideTechGrid.classList.toggle('hidden', techVisible === 0);
      if (ideSoftWrap) ideSoftWrap.classList.toggle('is-hidden', softVisible === 0);
      if (ideCountEl) ideCountEl.textContent = `${visibleCount} module${visibleCount > 1 ? 's' : ''} active`;

      if (typeof AOS !== 'undefined' && AOS.refresh) AOS.refresh();
    }

    ideTriggers.forEach(btn => {
      btn.addEventListener('click', () => {
        activateIdeTab(btn.dataset.ideTab, btn.dataset.ideName);
      });
    });
  }

  /* ── UNIFIED 3D CARD TILT (Skills + Roles + Resume Orbit + Portfolio Projects) ── */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const tiltTargets = document.querySelectorAll('.skill-card, .role-card-3d, .orbit-card, .project-card, .sector-ready-card');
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

  /* ── RESUME PLANETARY ORBIT FILTER & SCROLL-ACTIVE NODES ── */
  const orbitFilterBtns = Array.from(document.querySelectorAll('.orbit-filter-btn[data-orbit-filter]'));
  const orbitStations = Array.from(document.querySelectorAll('.orbit-station[data-orbit-cat]'));

  if (orbitStations.length && 'IntersectionObserver' in window) {
    const stationIO = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in-orbit');
        }
      });
    }, { threshold: 0.25, rootMargin: '0px 0px -10% 0px' });
    orbitStations.forEach(st => stationIO.observe(st));
  }

  if (orbitFilterBtns.length && orbitStations.length) {
    orbitFilterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const filter = btn.dataset.orbitFilter;
        orbitFilterBtns.forEach(b => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', active ? 'true' : 'false');
        });

        let visibleIdx = 0;
        orbitStations.forEach(st => {
          const match = filter === 'all' || st.dataset.orbitCat === filter;
          st.classList.toggle('is-hidden', !match);
          if (match) {
            // Re-alternate sides cleanly when filtered
            const isLeft = visibleIdx % 2 === 0;
            st.classList.toggle('orbit-left', isLeft);
            st.classList.toggle('orbit-right', !isLeft);
            visibleIdx++;
            st.classList.add('aos-animate', 'is-in-orbit');
            st.classList.remove('is-entering-3d');
            void st.offsetWidth;
            st.classList.add('is-entering-3d');
          }
        });

        handleScrollUI();
        if (typeof AOS !== 'undefined' && AOS.refresh) AOS.refresh();
      });
    });
  }

  /* ── 3D Project Planets Carousel handled by js/portfolio-planets.js ── */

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

  /* ── REALISTIC 3D SPRING-PENDULUM LANYARD & 2-SIDED ID CARD PHYSICS ── */
  const idCard = document.getElementById('idCard');
  const idLanyard = document.getElementById('idLanyard');
  const strapL = document.getElementById('lanyard-left');
  const strapLS = document.getElementById('lanyard-left-sheen');
  const strapLSt = document.getElementById('lanyard-left-stitch');
  const strapR = document.getElementById('lanyard-right');
  const strapRS = document.getElementById('lanyard-right-sheen');
  const strapRSt = document.getElementById('lanyard-right-stitch');
  const claspEl = document.getElementById('lanyard-clasp');
  const cardSheen = document.getElementById('cardSheen');
  const cardHolo = document.getElementById('cardHologram');
  const cardHoloBack = document.getElementById('cardHoloBack');
  const groundShadow = document.getElementById('groundShadow');

  if (idCard) {
    const scene = idCard.closest('.id-scene') || idCard.parentElement;

    // Linear spring-pendulum position & velocity relative to rest hang point (px)
    let x = 0, y = 0, vx = 0, vy = 0;
    // 3D rotation angles (deg) & angular velocities
    let rx = 0, ry = 0, rz = 0;
    let vrx = 0, vry = 0, vrz = 0;
    let flipTarget = 0, flipAngle = 0, flipVel = 0;

    // Interaction state
    let isHover = false;
    let isDragging = false;
    let dragStartX = 0, dragStartY = 0;
    let pointerOffsetX = 0, pointerOffsetY = 0;
    let dragDist = 0;
    let hoverNormX = 0, hoverNormY = 0;
    let lastScrollForCard = window.scrollY;
    let lastFrameTime = performance.now();
    let breezeTime = 0;

    // Subtle scroll-kick impulse makes the hanging badge sway realistically while scrolling
    window.addEventListener('scroll', () => {
      if (prefersReduced || isDragging) return;
      const sy = window.scrollY;
      const delta = Math.max(-60, Math.min(60, sy - lastScrollForCard));
      lastScrollForCard = sy;
      vx += -delta * 0.085;
      vy += Math.abs(delta) * 0.04;
      vrx += delta * 0.14;
      vry += delta * 0.08;
    }, { passive: true });

    scene.addEventListener('pointerenter', () => { isHover = true; });
    scene.addEventListener('pointerleave', () => {
      isHover = false;
      hoverNormX = 0;
      hoverNormY = 0;
    });

    scene.addEventListener('pointermove', e => {
      const r = idCard.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        hoverNormX = Math.max(-1.2, Math.min(1.2, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
        hoverNormY = Math.max(-1.2, Math.min(1.2, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      }
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      dragDist = Math.max(dragDist, Math.hypot(dx, dy));
      // Soft elastic clamp so strap stretches realistically without breaking off-screen
      const targetX = Math.max(-125, Math.min(125, pointerOffsetX + dx));
      const targetY = Math.max(-55, Math.min(105, pointerOffsetY + dy));
      vx = (targetX - x) * 18;
      vy = (targetY - y) * 18;
      x += (targetX - x) * 0.42;
      y += (targetY - y) * 0.42;
    });

    const flipBtn = document.getElementById('idFlipBtn');
    const flipBtnLabel = document.getElementById('idFlipBtnLabel');
    let isFlipped = false;

    const syncFlipState = () => {
      idCard.classList.toggle('is-flipped', isFlipped);
      idCard.setAttribute('aria-pressed', String(isFlipped));
      if (flipBtn) flipBtn.setAttribute('aria-pressed', String(isFlipped));
      if (flipBtnLabel) {
        flipBtnLabel.textContent = isFlipped ? 'Tampilkan Depan' : 'Tampilkan Belakang';
      }
    };

    const toggleFlip = (kickUp = true) => {
      isFlipped = !isFlipped;
      flipTarget = isFlipped ? 180 : 0;
      if (prefersReduced) {
        flipAngle = flipTarget;
        flipVel = 0;
      } else {
        flipVel += isFlipped ? 420 : -420;
        if (kickUp) vy -= 65;
      }
      syncFlipState();
    };

    syncFlipState();

    if (flipBtn) {
      flipBtn.addEventListener('click', () => toggleFlip(true));
    }
    idCard.querySelectorAll('[data-id-flip]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        toggleFlip(true);
      });
    });

    idCard.addEventListener('pointerdown', e => {
      if (e.target.closest('a, button')) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      isDragging = true;
      idCard.classList.add('is-dragging');
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      pointerOffsetX = x;
      pointerOffsetY = y;
      dragDist = 0;
      try { idCard.setPointerCapture(e.pointerId); } catch (_) {}
    });

    const releaseCard = () => {
      if (!isDragging) return;
      isDragging = false;
      idCard.classList.remove('is-dragging');
      // Short click flips the 2-sided badge cleanly in 3D
      if (dragDist < 7) {
        toggleFlip(true);
      }
    };
    window.addEventListener('pointerup', releaseCard);
    window.addEventListener('pointercancel', releaseCard);

    // Keyboard accessibility (Enter / Space flips the badge, skip when focused on a link/button)
    idCard.addEventListener('keydown', e => {
      if (e.target.closest('a, button')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleFlip(true);
      }
    });

    function updateLanyardGeometry(offsetX, offsetY, tiltDeg) {
      if (!idLanyard || !strapL || !strapR) return;
      // Convert px card movement cleanly into SVG viewBox coordinates (306x266)
      const svgRect = idLanyard.getBoundingClientRect();
      const scale = svgRect.width > 0 ? 306 / svgRect.width : 1;
      const dx = offsetX * scale * 0.96;
      const dy = offsetY * scale * 0.92;

      const ax = 153 + dx;
      const ay = 210 + dy;

      // Natural fabric slack bows outward slightly when hanging, straightens when stretched down
      const stretch = Math.max(0, Math.min(1, dy / 95));
      const slackOut = (1 - stretch * 0.55);
      const swayLag = dx * 0.36;

      const dLeft = `M 84 -14 C ${78 + swayLag * 0.3} ${56 + dy * 0.16} ${56 + swayLag * 0.65 + (1 - slackOut) * 28} ${112 + dy * 0.45} ${ax - 8} ${ay - 4}`;
      const dRight = `M 222 -14 C ${228 + swayLag * 0.3} ${56 + dy * 0.16} ${250 + swayLag * 0.65 - (1 - slackOut) * 28} ${112 + dy * 0.45} ${ax + 8} ${ay - 4}`;

      strapL.setAttribute('d', dLeft);
      if (strapLS) strapLS.setAttribute('d', dLeft);
      if (strapLSt) strapLSt.setAttribute('d', dLeft);

      strapR.setAttribute('d', dRight);
      if (strapRS) strapRS.setAttribute('d', dRight);
      if (strapRSt) strapRSt.setAttribute('d', dRight);

      if (claspEl) {
        const claspRot = Math.max(-28, Math.min(28, tiltDeg * 0.72 - dx * 0.16));
        claspEl.setAttribute('transform', `translate(${ax.toFixed(1)}, ${ay.toFixed(1)}) rotate(${claspRot.toFixed(2)})`);
      }
    }

    (function cardLoop(now) {
      requestAnimationFrame(cardLoop);
      const dt = Math.min((now - lastFrameTime) * 0.001, 0.04);
      lastFrameTime = now;
      breezeTime += dt;

      if (!prefersReduced) {
        if (!isDragging) {
          // Ambient gentle breeze target keeps badge alive
          const breezeX = Math.sin(breezeTime * 0.95) * 4.5 + Math.sin(breezeTime * 0.42) * 2.5;
          const breezeY = Math.cos(breezeTime * 1.15) * 2.2;

          // Linear spring-pendulum restoring force + air damping
          const kPos = 54;
          const dampPos = 5.4;
          const axF = (breezeX - x) * kPos - vx * dampPos;
          const ayF = (breezeY - y) * (kPos * 1.35) - vy * (dampPos * 1.1);
          vx += axF * dt;
          vy += ayF * dt;
          x += vx * dt;
          y += vy * dt;
        }

        // Flip spring
        const flipAcc = (flipTarget - flipAngle) * 78 - flipVel * 9.5;
        flipVel += flipAcc * dt;
        flipAngle += flipVel * dt;

        // 3D angular target combines hover gaze + realistic velocity inertia
        const targetRx = isHover && !isDragging
          ? -hoverNormY * 14 + vy * 0.08
          : Math.sin(breezeTime * 0.65) * 2.6 + vy * 0.11;
        const targetRy = isHover && !isDragging
          ? hoverNormX * 18 + vx * 0.12
          : Math.sin(breezeTime * 0.82) * 4.2 + vx * 0.14;
        const targetRz = Math.max(-24, Math.min(24, -x * 0.16 - vx * 0.025));

        vrx += ((targetRx - rx) * 65 - vrx * 8.5) * dt;
        vry += ((targetRy - ry) * 65 - vry * 8.5) * dt;
        vrz += ((targetRz - rz) * 72 - vrz * 8.2) * dt;
        rx += vrx * dt;
        ry += vry * dt;
        rz += vrz * dt;
      } else {
        flipAngle = flipTarget;
      }

      // Sync SVG flexible woven straps + articulated titanium clasp
      updateLanyardGeometry(x, y, rz);

      // Apply full 3D rigid-body transform to 2-sided badge
      const liftZ = isDragging ? 26 : (isHover ? 14 : 0);
      const totalRy = ry + flipAngle;
      idCard.style.transform = `perspective(1150px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, ${liftZ}px) rotateX(${rx.toFixed(2)}deg) rotateY(${totalRy.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;

      // Dynamic moving specular light & holographic rainbow foil sheen
      const normAngleY = (((totalRy + 180) % 360) + 360) % 360 - 180;
      const sx = 50 + normAngleY * 0.85;
      const sy = 50 - rx * 2.4;
      if (cardSheen) {
        cardSheen.style.background = `radial-gradient(ellipse at ${sx.toFixed(1)}% ${sy.toFixed(1)}%, rgba(255,255,255,.22) 0%, rgba(255,255,255,.04) 36%, transparent 68%)`;
      }
      const holoAng = 112 + ry * 4.2 + rx * 2.2 + x * 0.35;
      const holoPos = 50 + ry * 2.8 + x * 0.28;
      const holoGrad = `linear-gradient(${holoAng.toFixed(1)}deg, transparent 14%, rgba(99,102,241,.22) ${(holoPos - 14).toFixed(1)}%, rgba(56,189,248,.26) ${holoPos.toFixed(1)}%, rgba(236,72,153,.20) ${(holoPos + 14).toFixed(1)}%, transparent 86%)`;
      const holoOp = isDragging ? '0.96' : (isHover ? '0.88' : '0.45');
      if (cardHolo) { cardHolo.style.background = holoGrad; cardHolo.style.opacity = holoOp; }
      if (cardHoloBack) { cardHoloBack.style.background = holoGrad; cardHoloBack.style.opacity = holoOp; }

      // Projected ground shadow shifts, stretches & softens with card height & swing
      if (groundShadow) {
        const stretchRatio = Math.max(0.65, Math.min(1.45, 1 + y * 0.004 + (isHover || isDragging ? 0.14 : 0)));
        const opacity = Math.max(0.12, Math.min(0.46, 0.24 - y * 0.001 + (isDragging ? 0.16 : isHover ? 0.08 : 0)));
        groundShadow.style.opacity = opacity.toFixed(3);
        groundShadow.style.transform = `translateX(${(x * 0.72).toFixed(1)}px) scaleX(${stretchRatio.toFixed(2)})`;
      }
    })(performance.now());
  }
})();
