(() => {
  const i18n = window.PortfolioI18n;
  const site = window.PortfolioSite || {
    base: () => '',
    url: (path) => path
  };
  let data = { profile: null, projects: [], certificates: [] };

  function siteUrl(path) {
    return site.url(path);
  }

  /** Extensionless demo paths work on Cloudflare; GitHub Pages needs .html */
  function demoPageUrl(path) {
    const raw = String(path || '');
    if (/\/demos\/qr-bares\/(mesa|encargado)\/?$/i.test(raw)) {
      return siteUrl(raw.replace(/\/?$/, '.html'));
    }
    return siteUrl(raw);
  }

  const els = {
    heroName: document.getElementById('heroName'),
    heroTagline: document.getElementById('heroTagline'),
    aboutText: document.getElementById('aboutText'),
    projectList: document.getElementById('projectList'),
    projectsEmpty: document.getElementById('projectsEmpty'),
    certList: document.getElementById('certList'),
    certsEmpty: document.getElementById('certsEmpty'),
    contactRow: document.getElementById('contactRow'),
    footerName: document.getElementById('footerName'),
    footerCopy: document.getElementById('footerCopy'),
    navToggle: document.getElementById('navToggle'),
    nav: document.querySelector('.nav')
  };

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function linkifyDocs(text) {
    const source = String(text || '');
    const re = /(https?:\/\/[^\s<]+)|(\/demos\/[^\s<]+)/g;
    let html = '';
    let last = 0;
    let match;
    while ((match = re.exec(source))) {
      html += escapeHtml(source.slice(last, match.index));
      const url = match[0];
      const resolved = url.startsWith('/demos/') ? demoPageUrl(url) : url;
      const href = escapeHtml(resolved);
      html += `<a href="${href}" target="_blank" rel="noopener">${escapeHtml(url)}</a>`;
      last = match.index + url.length;
    }
    html += escapeHtml(source.slice(last));
    return html.replace(/\n/g, '<br>');
  }

  function extractStaffPanelUrl(docs) {
    const match = String(docs || '').match(/https?:\/\/[^\s]*admin\.html[^\s]*/i);
    return match ? match[0] : '';
  }

  /* Familias: lang | framework | data | cloud | web (fallback muted) */
  const TECH_FAMILY = [
    ['react native', 'tech-framework'],
    ['cloudflare pages', 'tech-cloud'],
    ['cloudflare workers', 'tech-cloud'],
    ['cloudflare', 'tech-cloud'],
    ['typescript', 'tech-lang'],
    ['javascript', 'tech-lang'],
    ['fastapi', 'tech-framework'],
    ['mongodb', 'tech-data'],
    ['express', 'tech-framework'],
    ['android', 'tech-framework'],
    ['angular', 'tech-framework'],
    ['ionic', 'tech-framework'],
    ['kotlin', 'tech-lang'],
    ['python', 'tech-lang'],
    ['mysql', 'tech-data'],
    ['unity 3d', 'tech-framework'],
    ['unity', 'tech-framework'],
    ['odoo', 'tech-framework'],
    ['expo', 'tech-framework'],
    ['react', 'tech-framework'],
    ['java', 'tech-lang'],
    ['c#', 'tech-lang'],
    ['node', 'tech-framework'],
    ['vite', 'tech-framework'],
    ['html', 'tech-web'],
    ['css', 'tech-web'],
    ['pwa', 'tech-web'],
    ['d1', 'tech-data'],
    ['r2', 'tech-data'],
    ['pages', 'tech-cloud'],
    ['functions', 'tech-cloud'],
    ['workers', 'tech-cloud'],
    ['whatsapp', 'tech-cloud'],
    ['js', 'tech-lang'],
    ['ts', 'tech-lang'],
    ['git', 'tech-web'],
    ['github', 'tech-web'],
    ['sql', 'tech-data']
  ];

  function techFamilyClass(token) {
    const key = String(token || '').toLowerCase().trim();
    if (!key) return '';
    for (const [name, cls] of TECH_FAMILY) {
      if (key === name || key.startsWith(`${name} `) || key.endsWith(` ${name}`) || key.includes(` ${name} `)) {
        return cls;
      }
    }
    for (const [name, cls] of TECH_FAMILY) {
      if (name.length >= 3 && key.includes(name)) return cls;
    }
    return '';
  }

  function fillTechTokens(el, tech) {
    if (!el) return;
    el.textContent = '';
    String(tech || '')
      .split(/[,·|/]/)
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((token) => {
        const span = document.createElement('span');
        span.className = 'tech-token';
        span.dataset.tech = token.toLowerCase();
        span.textContent = token;
        el.appendChild(span);
      });
  }

  function isQrCartaProject(project) {
    if (Number(project.id) === 2) return true;
    const title = `${project.title_es || ''} ${project.title_en || ''}`;
    if (/carta\s*digital|qr\s*bares|qr\s*\/\s*carta/i.test(title)) return true;
    const url = String(project.live_url || '');
    if (/mi-carta|qr-bares/i.test(url)) return true;
    return false;
  }

  function isQrAssetUrl(url) {
    const s = String(url || '');
    // Logos de proyecto en /assets/projects/… no son capturas QR.
    if (/\/assets\/projects\//i.test(s)) return false;
    return /\/assets\/demos\/qr-bares\/|qr-mesa|qr-encargado/i.test(s);
  }

  function projectLogoClass(url) {
    if (/\/assets\/projects\/ovisoft\//i.test(String(url || ''))) {
      return 'project-logo--ovisoft';
    }
    if (/\/assets\/projects\/citaclara\//i.test(String(url || '')) || /klaro-logo/i.test(String(url || ''))) {
      return 'project-logo--klaro';
    }
    if (/\/assets\/projects\/controlatusfinanzas\//i.test(String(url || ''))) {
      return 'project-logo--ctf';
    }
    if (/\/assets\/projects\/naturaldev\//i.test(String(url || ''))) {
      return 'project-logo--naturaldev';
    }
    return '';
  }

  function projectThumbUrl(project, shots) {
    // Solo logo real (image_url). Nunca promocionar capturas QR como thumb.
    if (project.image_url && !isQrAssetUrl(project.image_url)) {
      return project.image_url;
    }
    if (isQrCartaProject(project)) return '';
    const shot = (shots || []).find((s) => {
      const label = (s.label || '').toLowerCase();
      if (label === 'logo') return false;
      if (/^qr\s/i.test(s.label || '')) return false;
      if (isQrAssetUrl(s.file_url)) return false;
      return true;
    });
    return shot ? shot.file_url : '';
  }

  function liveButtonLabel(project) {
    const url = String(project.live_url || '');
    if (/quedada-privacy|privacy/i.test(url)) return i18n.t('projects.privacy');
    if (/mi-carta|bar=/i.test(url)) return i18n.t('projects.carta');
    return i18n.t('projects.live');
  }

  function syncLangQuery(lang) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('lang', lang);
      window.history.replaceState({}, '', url);
    } catch {
      /* ignore */
    }
  }

  function applyDocumentMeta(profile) {
    const name = (profile && profile.name) || 'Iván Martín Molina';
    const suffix = i18n.t('meta.titleSuffix');
    const title = `${name} · ${suffix}`;
    const description = i18n.t('meta.description');
    document.title = title;

    const setMeta = (selector, attr, value) => {
      const el = document.querySelector(selector);
      if (el && value) el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[property="og:locale"]', 'content', i18n.lang === 'en' ? 'en_US' : 'es_ES');
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);
  }

  function renderSkills() {
    document.querySelectorAll('[data-skills]').forEach((el) => {
      const key = el.getAttribute('data-skills');
      fillTechTokens(el, i18n.t(key));
    });
  }

  function render() {
    const p = data.profile || {};
    applyDocumentMeta(p);
    els.heroName.textContent = p.name || 'Portfolio';
    els.heroTagline.textContent = i18n.pick(p.tagline_es, p.tagline_en);
    const aboutRaw = i18n.pick(p.about_es, p.about_en);
    els.aboutText.innerHTML = '';
    String(aboutRaw || '')
      .split(/\n\s*\n/)
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((part) => {
        const para = document.createElement('p');
        para.textContent = part;
        els.aboutText.appendChild(para);
      });
    if (!els.aboutText.childElementCount && aboutRaw) {
      const para = document.createElement('p');
      para.textContent = aboutRaw;
      els.aboutText.appendChild(para);
    }
    const aboutGrid = document.getElementById('aboutGrid') || document.querySelector('.about-grid');
    if (aboutGrid) {
      aboutGrid.classList.remove('has-video', 'has-panel');
    }

    applyStaticPaths();
    renderSkills();
    renderProjects();
    renderCerts();
    renderContact();
    updateScenes();
    if (els.footerName) els.footerName.textContent = p.name || 'Iván Martín Molina';
    if (els.footerCopy) {
      els.footerCopy.textContent = `© ${new Date().getFullYear()} ${p.name || 'Iván Martín Molina'}`.trim();
    }
    i18n.setLang(i18n.lang);
    syncLangQuery(i18n.lang);
    observeReveals();
  }

  function clamp01(value) {
    return Math.max(0, Math.min(1, value));
  }

  function updateScenes() {
    const scenes = document.querySelectorAll('[data-scene]');
    if (!scenes.length) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const vh = window.innerHeight || 1;
    let activeId = 'top';
    let best = -1;

    const hero = document.querySelector('.hero');
    if (hero) {
      const heroRect = hero.getBoundingClientRect();
      const walk = reduce ? 0 : clamp01(-heroRect.top / Math.max(vh * 0.72, 1));
      hero.style.setProperty('--hero-walk', walk.toFixed(3));
    }

    scenes.forEach((scene) => {
      const rect = scene.getBoundingClientRect();
      const enter = clamp01((vh - rect.top) / (vh * 0.55));
      const leave = clamp01(rect.bottom / (vh * 0.42));
      const vis = reduce ? 1 : Math.min(enter, leave);
      scene.style.setProperty('--scene-in', vis.toFixed(3));

      const visible = Math.min(rect.bottom, vh) - Math.max(rect.top, 0);
      if (visible > best) {
        best = visible;
        activeId = scene.getAttribute('data-scene') || 'top';
      }
    });

    scenes.forEach((scene) => {
      scene.classList.toggle('is-active', scene.getAttribute('data-scene') === activeId);
    });

    document.querySelectorAll('.nav a[href^="#"]').forEach((link) => {
      const id = (link.getAttribute('href') || '').slice(1);
      const on = activeId === 'top' ? false : id === activeId;
      link.classList.toggle('is-active', on);
    });
  }

  let motionIo = null;

  function observeReveals() {
    if (!motionIo) return;
    document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
      motionIo.observe(el);
    });
  }

  function applyStaticPaths() {
    document.querySelectorAll('[data-site-src]').forEach((el) => {
      const path = el.getAttribute('data-site-src');
      if (path) el.setAttribute('src', siteUrl(path));
    });
    document.querySelectorAll('[data-site-href]').forEach((el) => {
      const path = el.getAttribute('data-site-href');
      if (!path || path === 'icon' || path === 'apple') {
        const href = el.getAttribute('href');
        if (href && !href.startsWith('http')) el.setAttribute('href', siteUrl(href.startsWith('/') ? href : `/${href}`));
        return;
      }
      el.setAttribute('href', siteUrl(path));
    });
  }

  function prefersReduce() {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function startWalkIn() {
    const gate = document.getElementById('walkGate');
    const reduce = prefersReduce();
    const arrive = () => {
      document.body.classList.add('is-arrived', 'page-ready');
      document.body.classList.remove('is-walking');
      if (gate) gate.setAttribute('aria-hidden', 'true');
    };

    if (reduce || !gate) {
      arrive();
      return;
    }

    document.body.classList.add('is-walking');
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      arrive();
    };

    gate.addEventListener('click', finish, { once: true });
    window.addEventListener('keydown', finish, { once: true });
    window.setTimeout(finish, 1580);
  }

  function initCvCode() {
    const canvas = document.getElementById('cvCode');
    const section = document.getElementById('cv');
    if (!canvas || !section) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const glyphs = '01{}[]<>/=+*;:constlettfunctionreturn';
    const reduce = prefersReduce();
    let cols = [];
    let raf = 0;
    let running = false;

    const resize = () => {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const size = rect.width < 700 ? 13 : 15;
      const count = Math.max(8, Math.floor(rect.width / (size + 10)));
      cols = Array.from({ length: count }, (_, i) => ({
        x: 12 + i * ((rect.width - 24) / count),
        y: Math.random() * rect.height,
        speed: 0.35 + Math.random() * 0.55,
        size
      }));
    };

    const draw = (animate) => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      ctx.font = `${cols[0]?.size || 14}px ui-monospace, Consolas, monospace`;
      cols.forEach((col) => {
        for (let n = 0; n < 8; n += 1) {
          const ch = glyphs[(Math.floor(col.y / 16) + n) % glyphs.length];
          const alpha = 0.08 + (n === 0 ? 0.28 : 0.12 - n * 0.01);
          ctx.fillStyle = `rgba(63, 185, 80, ${Math.max(0.05, alpha)})`;
          ctx.fillText(ch, col.x, col.y - n * 16);
        }
        if (animate) {
          col.y += col.speed;
          if (col.y - 8 * 16 > h) col.y = -Math.random() * 80;
        }
      });
    };

    const loop = () => {
      if (!running) return;
      draw(true);
      raf = window.requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduce) {
        resize();
        draw(false);
        return;
      }
      if (running) return;
      running = true;
      loop();
    };

    const stop = () => {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    draw(false);
    if (!reduce) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) start();
            else stop();
          });
        },
        { threshold: 0.08 }
      );
      io.observe(section);
      const rect = section.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) start();
    }

    window.addEventListener('resize', () => {
      resize();
      if (reduce || !running) draw(false);
    });
  }

  function initContactSignal() {
    const canvas = document.getElementById('contactSignal');
    const section = document.getElementById('contact');
    if (!canvas || !section) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduce = prefersReduce();
    let lines = [];
    let raf = 0;
    let running = false;

    const resize = () => {
      const rect = section.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const mobile = rect.width < 700;
      const count = mobile ? 5 : 8;
      const pace = mobile ? 0.32 : 0.5;
      lines = Array.from({ length: count }, (_, i) => ({
        y: ((i + 1) / (count + 1)) * rect.height,
        phase: (i * 97) % Math.max(rect.width, 1),
        speed: (0.22 + (i % 3) * 0.06) * pace,
        span: mobile ? 64 : 96
      }));
    };

    const draw = (animate) => {
      const w = canvas.clientWidth;
      ctx.clearRect(0, 0, w, canvas.clientHeight);
      ctx.lineWidth = 1;
      lines.forEach((line) => {
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(63, 185, 80, 0.28)';
        ctx.moveTo(0, line.y);
        ctx.lineTo(w, line.y);
        ctx.stroke();

        const travel = w + line.span;
        const x = ((line.phase % travel) + travel) % travel - line.span;
        const from = Math.max(0, x);
        const to = Math.min(w, x + line.span);
        if (to > from) {
          const grad = ctx.createLinearGradient(x, 0, x + line.span, 0);
          grad.addColorStop(0, 'rgba(63, 185, 80, 0)');
          grad.addColorStop(0.5, 'rgba(63, 185, 80, 0.95)');
          grad.addColorStop(1, 'rgba(63, 185, 80, 0)');
          ctx.beginPath();
          ctx.strokeStyle = grad;
          ctx.moveTo(from, line.y);
          ctx.lineTo(to, line.y);
          ctx.stroke();
        }

        if (animate) line.phase += line.speed;
      });
    };

    const loop = () => {
      if (!running) return;
      draw(true);
      raf = window.requestAnimationFrame(loop);
    };

    const start = () => {
      if (reduce) {
        resize();
        draw(false);
        return;
      }
      if (running) return;
      running = true;
      loop();
    };

    const stop = () => {
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    };

    resize();
    draw(false);
    if (!reduce) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) start();
            else stop();
          });
        },
        { threshold: 0.08 }
      );
      io.observe(section);
      const rect = section.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) start();
    }

    window.addEventListener('resize', () => {
      resize();
      if (reduce || !running) draw(false);
    });
  }

  function initPointerGlow() {
    const scenes = [...document.querySelectorAll('[data-glow]')];
    if (!scenes.length) return;

    const fine = window.matchMedia('(pointer: fine)');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const reset = (scene) => {
      scene.style.setProperty('--mx', '50%');
      scene.style.setProperty('--my', '38%');
      scene.style.setProperty('--shift-x', '0px');
      scene.style.setProperty('--shift-y', '0px');
      scene.classList.remove('is-lit');
    };

    scenes.forEach(reset);

    if (!fine.matches || reduceMotion.matches) return;

    let raf = 0;
    let pending = null;

    const paint = () => {
      raf = 0;
      if (!pending) return;
      const { scene, x, y, w, h } = pending;
      scene.style.setProperty('--mx', `${x.toFixed(1)}px`);
      scene.style.setProperty('--my', `${y.toFixed(1)}px`);
      scene.style.setProperty('--shift-x', `${(((x / w) - 0.5) * 14).toFixed(2)}px`);
      scene.style.setProperty('--shift-y', `${(((y / h) - 0.5) * 10).toFixed(2)}px`);
      scene.classList.add('is-lit');
    };

    scenes.forEach((scene) => {
      scene.addEventListener('pointermove', (event) => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        const rect = scene.getBoundingClientRect();
        pending = {
          scene,
          x: event.clientX - rect.left,
          y: event.clientY - rect.top,
          w: Math.max(rect.width, 1),
          h: Math.max(rect.height, 1)
        };
        if (!raf) raf = window.requestAnimationFrame(paint);
      });
      scene.addEventListener('pointerleave', () => reset(scene));
    });

    document.querySelectorAll('.cv-btn').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        if (event.pointerType && event.pointerType !== 'mouse') return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--px', `${(event.clientX - rect.left).toFixed(1)}px`);
        card.style.setProperty('--py', `${(event.clientY - rect.top).toFixed(1)}px`);
      });
    });
  }

  function initMotion() {
    const header = document.querySelector('.site-header');
    const progressBar = document.getElementById('scrollProgressBar');
    const progressTrack = progressBar?.parentElement;
    let progressRaf = 0;
    const updateScrollChrome = () => {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 12);
      if (progressBar) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
        const p = y <= 0 ? 0 : Math.min(1, y / max);
        progressBar.style.transform = `scaleX(${p})`;
        // Start at 0 — only show once scroll has started.
        if (progressTrack) progressTrack.classList.toggle('is-active', p > 0);
      }
      updateScenes();
    };
    const onScroll = () => {
      if (progressRaf) return;
      progressRaf = window.requestAnimationFrame(() => {
        progressRaf = 0;
        updateScrollChrome();
      });
    };
    updateScrollChrome();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    initPointerGlow();
    initCvCode();
    initContactSignal();

    const reduce = prefersReduce();
    if (reduce) {
      document.querySelectorAll('.reveal').forEach((el) => el.classList.add('is-visible'));
      return;
    }

    motionIo = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          motionIo.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }
    );
    observeReveals();
  }

  let openProjectId = null;

  function renderProjects() {
    const items = data.projects || [];
    els.projectList.innerHTML = '';
    els.projectsEmpty.hidden = items.length > 0;

    items.forEach((project, index) => {
      const isOpen = openProjectId === project.id;
      const article = document.createElement('article');
      article.className = `project-item reveal is-visible${isOpen ? ' is-open' : ''}`;
      const delay = Math.min(index, 4);
      if (delay) article.classList.add(`reveal-delay-${delay}`);

      const title = i18n.pick(project.title_es, project.title_en);
      const desc = i18n.pick(project.description_es, project.description_en);
      const docs = i18n.pick(project.docs_es, project.docs_en);
      const assets = project.assets || [];
      const shots = assets.filter((a) => a.kind === 'screenshot');
      const files = assets.filter((a) => a.kind === 'file');

      const thumbUrl = projectThumbUrl(project, shots);
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = `project-toggle${thumbUrl ? ' project-toggle--with-thumb' : ''}`;
      toggle.setAttribute('aria-expanded', String(isOpen));
      toggle.innerHTML = `
        ${thumbUrl ? '<span class="project-thumb"><img alt="" loading="lazy" decoding="async"></span>' : ''}
        <div class="project-toggle-copy">
          <h3 class="project-title"></h3>
          <p class="project-desc"></p>
          <p class="project-tech"></p>
        </div>
        <span class="project-chevron" aria-hidden="true"></span>
      `;
      if (thumbUrl) {
        const thumbImg = toggle.querySelector('.project-thumb img');
        const thumbSrc = siteUrl(thumbUrl);
        thumbImg.src = `${thumbSrc}${thumbSrc.includes('?') ? '&' : '?'}v=5`;
        thumbImg.alt = title ? `Logo · ${title}` : '';
        const logoMod = projectLogoClass(thumbUrl);
        if (logoMod) thumbImg.classList.add(logoMod);
      }
      toggle.querySelector('.project-title').textContent = title;
      toggle.querySelector('.project-desc').textContent = desc;
      fillTechTokens(toggle.querySelector('.project-tech'), project.tech || '');
      toggle.addEventListener('click', () => {
        openProjectId = isOpen ? null : project.id;
        renderProjects();
        if (!isOpen) {
          article.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });

      const actions = document.createElement('div');
      actions.className = 'item-actions';
      if (project.live_url) {
        const a = document.createElement('a');
        a.className = 'btn btn-ghost';
        a.href = demoPageUrl(project.live_url);
        const isExternal = /^https?:\/\//i.test(project.live_url);
        if (isExternal) {
          a.target = '_blank';
          a.rel = 'noopener';
        }
        a.textContent = liveButtonLabel(project);
        a.addEventListener('click', (e) => e.stopPropagation());
        actions.appendChild(a);
      }
      const staffUrl = extractStaffPanelUrl(docs);
      if (staffUrl) {
        const a = document.createElement('a');
        a.className = 'btn btn-ghost';
        a.href = staffUrl;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = i18n.t('projects.panel');
        a.addEventListener('click', (e) => e.stopPropagation());
        actions.appendChild(a);
      }
      if (project.repo_url) {
        const a = document.createElement('a');
        a.className = 'btn btn-ghost';
        a.href = project.repo_url;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = i18n.t('projects.repo');
        a.addEventListener('click', (e) => e.stopPropagation());
        actions.appendChild(a);
      }

      article.appendChild(toggle);
      article.appendChild(actions);

      if (isOpen) {
        const detail = document.createElement('div');
        detail.className = thumbUrl ? 'project-detail project-detail--with-thumb' : 'project-detail';
        // Logo solo en la fila (thumb); no repetirlo en el detalle.
        const hasLogo = project.image_url && !isQrAssetUrl(project.image_url);
        const detailShots = hasLogo
          ? shots.filter((s) => (s.label || '').toLowerCase() !== 'logo')
          : shots;

        if (docs) {
          const docsBlock = document.createElement('div');
          docsBlock.className = 'project-detail-block';
          const h = document.createElement('h4');
          h.textContent = i18n.t('projects.docs');
          const wrap = document.createElement('div');
          wrap.className = 'project-docs';
          const parts = String(docs)
            .split(/\n\s*\n/)
            .map((part) => part.trim())
            .filter(Boolean);
          (parts.length ? parts : [String(docs).trim()]).forEach((part) => {
            const p = document.createElement('p');
            p.innerHTML = linkifyDocs(part);
            wrap.appendChild(p);
          });
          docsBlock.appendChild(h);
          docsBlock.appendChild(wrap);
          detail.appendChild(docsBlock);
        }

        const hasQrShots = detailShots.some((s) => /^QR\s/i.test(s.label || ''));
        if (hasQrShots) {
          const stickers = document.createElement('div');
          stickers.className = 'project-detail-block';
          const h = document.createElement('h4');
          h.textContent = i18n.t('projects.stickers');
          const row = document.createElement('div');
          row.className = 'project-files';
          const mesa = document.createElement('a');
          mesa.className = 'btn btn-ghost';
          mesa.href = demoPageUrl('/demos/qr-bares/mesa');
          mesa.target = '_blank';
          mesa.rel = 'noopener';
          mesa.textContent = i18n.t('projects.stickerTable');
          const enc = document.createElement('a');
          enc.className = 'btn btn-ghost';
          enc.href = demoPageUrl('/demos/qr-bares/encargado');
          enc.target = '_blank';
          enc.rel = 'noopener';
          enc.textContent = i18n.t('projects.stickerStaff');
          row.appendChild(mesa);
          row.appendChild(enc);
          stickers.appendChild(h);
          stickers.appendChild(row);
          detail.appendChild(stickers);
        }

        if (detailShots.length) {
          const shotsBlock = document.createElement('div');
          shotsBlock.className = 'project-detail-block';
          const h = document.createElement('h4');
          h.textContent = i18n.t('projects.shots');
          const qrCount = detailShots.filter((s) => /^QR\s/i.test(s.label || '')).length;
          const grid = document.createElement('div');
          grid.className = `project-shots${qrCount >= 2 ? ' project-shots--qr' : ''}`;
          detailShots.forEach((shot) => {
            const isQr = /^QR\s/i.test(shot.label || '');
            const link = document.createElement('a');
            link.href = siteUrl(shot.file_url);
            link.target = '_blank';
            link.rel = 'noopener';
            link.className = `project-shot${isQr ? ' project-shot--qr' : ''}`;
            const img = document.createElement('img');
            img.src = siteUrl(shot.file_url);
            img.alt = shot.label || title;
            img.loading = 'lazy';
            link.appendChild(img);
            if (shot.label) {
              const cap = document.createElement('span');
              cap.textContent = shot.label;
              link.appendChild(cap);
            }
            grid.appendChild(link);
          });
          shotsBlock.appendChild(h);
          shotsBlock.appendChild(grid);
          detail.appendChild(shotsBlock);
        }

        if (files.length) {
          const filesBlock = document.createElement('div');
          filesBlock.className = 'project-detail-block';
          const h = document.createElement('h4');
          h.textContent = i18n.t('projects.files');
          const list = document.createElement('div');
          list.className = 'project-files';
          files.forEach((file) => {
            const a = document.createElement('a');
            a.className = 'btn btn-ghost';
            a.href = siteUrl(file.file_url);
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = `${file.label || i18n.t('projects.download')}`;
            list.appendChild(a);
          });
          filesBlock.appendChild(h);
          filesBlock.appendChild(list);
          detail.appendChild(filesBlock);
        }

        if (!docs && !detailShots.length && !files.length) {
          const empty = document.createElement('p');
          empty.className = 'empty-state';
          empty.textContent = desc || title;
          detail.appendChild(empty);
        }

        article.appendChild(detail);
      }

      els.projectList.appendChild(article);
    });
    observeReveals();
  }

  function renderCerts() {
    const items = data.certificates || [];
    els.certList.innerHTML = '';
    els.certsEmpty.hidden = items.length > 0;

    items.forEach((cert, index) => {
      const article = document.createElement('article');
      article.className = 'cert-item reveal is-visible';
      const delay = Math.min(index, 4);
      if (delay) article.classList.add(`reveal-delay-${delay}`);

      const title = i18n.pick(cert.title_es, cert.title_en);
      const issuer = String(cert.issuer || '').trim();
      const hours = String(cert.issued_at || '').trim();

      const copy = document.createElement('div');
      copy.className = 'cert-copy';
      copy.innerHTML = '<h3 class="cert-title"></h3>';
      copy.querySelector('.cert-title').textContent = title;
      if (issuer) {
        const metaEl = document.createElement('p');
        metaEl.className = 'cert-meta';
        metaEl.textContent = issuer;
        copy.appendChild(metaEl);
      }

      const actions = document.createElement('div');
      actions.className = 'item-actions';
      if (hours) {
        const hoursEl = document.createElement('span');
        hoursEl.className = 'cert-hours';
        hoursEl.textContent = hours;
        actions.appendChild(hoursEl);
      }
      if (cert.file_url) {
        const a = document.createElement('a');
        a.className = 'btn btn-ghost';
        a.href = siteUrl(cert.file_url);
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = i18n.t('certificates.open');
        actions.appendChild(a);
      }

      article.appendChild(copy);
      article.appendChild(actions);
      els.certList.appendChild(article);
    });
    observeReveals();
  }

  function renderContact() {
    const p = data.profile || {};
    const contactVisible = els.contactRow.classList.contains('is-visible') || prefersReduce();
    els.contactRow.innerHTML = '';
    els.contactRow.className = `contact-panel reveal${contactVisible ? ' is-visible' : ''}`;

    const icons = {
      phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.5-1.1a2 2 0 0 1 2.1-.4c.8.3 1.7.5 2.6.6a2 2 0 0 1 1.7 2z"/></svg>',
      github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 22v-4a4.8 4.8 0 0 0-1-3.2c3.2-.4 6.5-1.6 6.5-7.2a5.6 5.6 0 0 0-1.5-3.9 5.2 5.2 0 0 0-.1-3.8S17.3-.2 14.8 1.7a12.6 12.6 0 0 0-6.6 0C5.7-.2 4.1 1 4.1 1a5.2 5.2 0 0 0-.1 3.8 5.6 5.6 0 0 0-1.5 3.9c0 5.6 3.3 6.8 6.5 7.2a4.8 4.8 0 0 0-1 3.2v4"/><path d="M9 18c-4 1.2-4-2-6-2"/></svg>',
      linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z"/><path d="M2 9h4v12H2z"/><circle cx="4" cy="4" r="2"/></svg>'
    };

    if (p.email) {
      const cta = document.createElement('a');
      cta.className = 'btn btn-primary contact-cta';
      cta.href = `mailto:${p.email}`;
      cta.setAttribute('aria-label', i18n.t('contact.cta'));
      cta.textContent = i18n.t('contact.cta');
      els.contactRow.appendChild(cta);
    }

    const channels = document.createElement('div');
    channels.className = 'contact-channels';

    function addChannel({ href, label, svg, external }) {
      const a = document.createElement('a');
      a.className = 'contact-channel';
      a.href = href;
      a.setAttribute('aria-label', label);
      if (external) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      a.innerHTML = `${svg}<span class="contact-channel__label"></span>`;
      a.querySelector('.contact-channel__label').textContent = label;
      channels.appendChild(a);
    }

    if (p.phone) {
      addChannel({
        href: `tel:${String(p.phone).replace(/[^\d+]/g, '')}`,
        label: i18n.t('contact.phone'),
        svg: icons.phone
      });
    }
    if (p.github) {
      addChannel({
        href: p.github,
        label: i18n.t('contact.github'),
        svg: icons.github,
        external: true
      });
    }
    if (p.linkedin) {
      addChannel({
        href: p.linkedin,
        label: i18n.t('contact.linkedin'),
        svg: icons.linkedin,
        external: true
      });
    }

    if (channels.childElementCount) {
      els.contactRow.appendChild(channels);
    }

    const location = i18n.pick(p.location_pref_es, p.location_pref_en);
    if (location) {
      const avail = document.createElement('p');
      avail.className = 'contact-availability';
      avail.innerHTML = `<span class="contact-availability__label"></span> <span class="contact-availability__text"></span>`;
      avail.querySelector('.contact-availability__label').textContent = `${i18n.t('contact.location')}:`;
      avail.querySelector('.contact-availability__text').textContent = location;
      els.contactRow.appendChild(avail);
    }
  }

  let langBusy = false;

  function swapLanguage(nextLang) {
    if (langBusy || i18n.lang === nextLang) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const surfaces = [document.querySelector('main'), document.querySelector('.site-footer')].filter(Boolean);
    const toggles = document.querySelectorAll('.lang-toggle');

    const apply = () => {
      i18n.setLang(nextLang);
      syncLangQuery(nextLang);
      render();
    };

    if (reduce) {
      apply();
      return;
    }

    langBusy = true;
    toggles.forEach((el) => el.classList.add('is-switching'));
    surfaces.forEach((el) => {
      el.classList.add('lang-swap', 'is-exiting');
      el.classList.remove('is-entering');
    });

    window.setTimeout(() => {
      apply();
      surfaces.forEach((el) => {
        el.classList.remove('is-exiting');
        el.classList.add('lang-swap', 'is-entering');
      });
      window.setTimeout(() => {
        surfaces.forEach((el) => el.classList.remove('is-entering'));
        toggles.forEach((el) => el.classList.remove('is-switching'));
        langBusy = false;
      }, 380);
    }, 180);
  }

  document.querySelectorAll('.lang-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      swapLanguage(btn.dataset.lang);
    });
  });

  els.navToggle?.addEventListener('click', () => {
    const open = els.nav.classList.toggle('is-open');
    els.navToggle.setAttribute('aria-expanded', String(open));
  });

  els.nav?.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      els.nav.classList.remove('is-open');
      els.navToggle?.setAttribute('aria-expanded', 'false');
    });
  });

  async function load() {
    async function fetchJson(path) {
      const res = await fetch(siteUrl(path), { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('Failed');
      return res.json();
    }

    try {
      // Fuente de verdad pública: JSON estático (GitHub Pages).
      data = await fetchJson('/data/portfolio.json');
    } catch {
      try {
        // Opcional en local con Wrangler + D1.
        data = await fetchJson('/api/portfolio');
      } catch {
      data = {
        profile: {
          name: 'Iván Martín Molina',
          tagline_es: 'Construyo apps, webs y productos propios. Busco prácticas y Erasmus+ en 2027.',
          tagline_en: 'I build apps, websites and own products. Looking for an internship and Erasmus+ in 2027.',
          about_es: 'Soy estudiante de Desarrollo de Aplicaciones Multiplataforma (DAM), apasionado por la tecnología y el desarrollo de software. Me considero una persona curiosa, ambiciosa y con muchas ganas de aprender, siempre buscando nuevos retos que me permitan mejorar mis habilidades y crecer tanto personal como profesionalmente.\n\nMe gusta transformar ideas en proyectos reales, experimentar con nuevas tecnologías y explorar diferentes áreas del desarrollo, desde aplicaciones web y móviles hasta programación backend, inteligencia artificial y automatización. Algunos de mis proyectos personales reflejan esa inquietud por crear, aprender y llevar mis propias ideas un paso más allá.\n\nTengo grandes aspiraciones dentro del sector tecnológico y estoy convencido de que el aprendizaje nunca termina. Mi objetivo es seguir creciendo como desarrollador, adquirir experiencia en entornos profesionales y participar en proyectos donde pueda aportar valor, asumir nuevos desafíos y construir cosas que realmente tengan utilidad.',
          about_en: 'I am a Multiplatform Application Development (DAM) student, passionate about technology and software development. I consider myself a curious and ambitious person, eager to learn, always looking for new challenges that let me improve my skills and grow both personally and professionally.\n\nI like turning ideas into real projects, experimenting with new technologies and exploring different areas of development, from web and mobile applications to backend programming, artificial intelligence and automation. Some of my personal projects reflect that drive to create, learn and take my own ideas a step further.\n\nI have great aspirations in the technology sector and I am convinced that learning never ends. My goal is to keep growing as a developer, gain experience in professional environments and take part in projects where I can add value, take on new challenges and build things that are genuinely useful.',
          location_pref_es: 'Prácticas y Erasmus+ 2027. Remoto y abierto a moverme fuera de España.',
          location_pref_en: 'Internship and Erasmus+ 2027. Remote-friendly and open to relocating outside Spain.',
          email: 'ivanmarrtin2703@gmail.com',
          github: 'https://github.com/ivanmarrtin27',
          linkedin: 'https://www.linkedin.com/in/iván-martín-molina-34b652432/'
        },
        projects: [
          {
            id: 'fallback-qr',
            title_es: 'Carta digital QR para bares',
            title_en: 'QR digital menu for bars',
            description_es:
              'Carta pública + panel del encargado con pegatinas QR. Ejemplo real: Bar Lo Güeno.',
            description_en:
              'Public menu + staff panel with QR stickers. Real example: Bar Lo Güeno.',
            docs_es:
              'Producto propio para locales: el cliente escanea el QR de mesa y ve la carta; el encargado gestiona platos y disponibilidad desde su panel.\n\nCarta del cliente: https://mi-carta.pages.dev/?bar=lo-gueno\nPanel del encargado: https://mi-carta.pages.dev/admin.html?bar=lo-gueno\nPIN de prueba del panel del encargado: 9999\n\nDemos de pegatinas QR en este portfolio:\nQR mesa: /demos/qr-bares/mesa\nQR encargado: /demos/qr-bares/encargado',
            docs_en:
              'Own product for venues: guests scan the table QR to open the menu; staff manage dishes and availability from their panel.\n\nCustomer menu: https://mi-carta.pages.dev/?bar=lo-gueno\nStaff panel: https://mi-carta.pages.dev/admin.html?bar=lo-gueno\nStaff panel demo PIN: 9999\n\nQR sticker demos on this portfolio:\nTable QR: /demos/qr-bares/mesa\nStaff QR: /demos/qr-bares/encargado',
            tech: 'Cloudflare Pages, Functions, D1, HTML, CSS, JavaScript',
            live_url: 'https://mi-carta.pages.dev/?bar=lo-gueno',
            repo_url: 'https://github.com/ivanmarrtin27/Gestor-Cartas-QR',
            image_url: '/assets/projects/qr-bares/logo.png',
            assets: [
              {
                id: 'fb-qr-mesa',
                kind: 'screenshot',
                label: 'QR mesa',
                file_url: '/assets/demos/qr-bares/qr-mesa.png',
                file_type: 'image',
                sort_order: 0
              },
              {
                id: 'fb-qr-encargado',
                kind: 'screenshot',
                label: 'QR encargado',
                file_url: '/assets/demos/qr-bares/qr-encargado.png',
                file_type: 'image',
                sort_order: 1
              }
            ],
            sort_order: 0
          },
          {
            id: 'fallback-klaro',
            title_es: 'Klaro-Chat Bot',
            title_en: 'Klaro-Chat Bot',
            description_es:
              'Proyecto a futuro. Recepcionista por WhatsApp para negocios con cita. Ahora me estoy informando sobre cómo usar Meta para el bot y estoy aprendiendo automatizaciones.',
            description_en:
              'Future project. WhatsApp receptionist for appointment businesses. I am currently looking into how to use Meta for the bot and learning automations.',
            docs_es:
              'Klaro queda como proyecto a futuro, no como producto acabado.\n\nLa idea sigue siendo un recepcionista que viva en WhatsApp para locales con cita. Ahora mismo me estoy informando sobre cómo usar Meta para el bot y estoy aprendiendo automatizaciones.\n\nNo hay una versión lista para usar ni una demo pública de producto.\nCódigo: https://github.com/ivanmarrtin2703/Klaro-Chat-Bot',
            docs_en:
              'Klaro is a future project, not a finished product.\n\nThe idea is still a receptionist that lives on WhatsApp for appointment businesses. Right now I am looking into how to use Meta for the bot and I am learning automations.\n\nThere is no ready-to-use version and no public product demo.\nCode: https://github.com/ivanmarrtin2703/Klaro-Chat-Bot',
            tech: 'Cloudflare Pages, Functions, D1, JavaScript, WhatsApp Cloud API',
            live_url: '',
            repo_url: 'https://github.com/ivanmarrtin2703/Klaro-Chat-Bot',
            image_url: '/assets/projects/citaclara/klaro-logo.png',
            assets: [],
            sort_order: 1
          },
          {
            id: 'fallback-ctf',
            title_es: 'ControlaTusFinanzas',
            title_en: 'ControlaTusFinanzas',
            description_es:
              'App web de finanzas personales: cuentas, movimientos, presupuestos, objetivos, informes Excel/PDF y copia de seguridad JSON. Vite + React + Supabase.',
            description_en:
              'Personal finance web app: accounts, transactions, budgets, goals, Excel/PDF reports and JSON backup. Vite + React + Supabase.',
            docs_es:
              'ControlaTusFinanzas es mi app de finanzas personales en español: sin paywalls ni hogares compartidos.\n\nIncluye cuentas y saldos derivados, ingresos/gastos, transferencias, presupuestos, recurrentes, objetivos, deudas, etiquetas, plantillas, tickets en Storage, calendario/recordatorios e informes exportables.\n\nStack: Vite, React, TypeScript, Supabase (Auth + Postgres RLS + Storage) y Vercel.\nDemo en vivo: https://controlatusfinanzas.vercel.app\nCódigo: https://github.com/ivanmarrtin27/ControlaTusFinanzas',
            docs_en:
              'ControlaTusFinanzas is my personal finance app in Spanish: no paywalls and no shared households.\n\nIt covers accounts with derived balances, income/expense, transfers, budgets, recurring rules, goals, debts, tags, templates, receipt Storage, calendar/reminders and exportable reports.\n\nStack: Vite, React, TypeScript, Supabase (Auth + Postgres RLS + Storage) and Vercel.\nLive demo: https://controlatusfinanzas.vercel.app\nCode: https://github.com/ivanmarrtin27/ControlaTusFinanzas',
            tech: 'Vite, React, TypeScript, Supabase, Vercel',
            live_url: 'https://controlatusfinanzas.vercel.app',
            repo_url: 'https://github.com/ivanmarrtin27/ControlaTusFinanzas',
            image_url: '/assets/projects/controlatusfinanzas/logo.png',
            assets: [],
            sort_order: 5
          },
          {
            id: 'fallback-houdini',
            title_es: 'Houdini Analytics v1.1',
            title_en: 'Houdini Analytics v1.1',
            description_es:
              'Predicciones de fútbol con modelo Poisson: partidos, tips/Top 10, Aciertos y Premium. Cloudflare Pages + Worker + D1.',
            description_en:
              'Football predictions with a Poisson model: matches, tips/Top 10, hit tracking and Premium. Cloudflare Pages + Worker + D1.',
            docs_es:
              'Houdini Analytics v1.1 es un producto usable en pages.dev, con autenticación y Premium activos. Predice partidos de fútbol con un modelo Poisson y cubre partidos de hoy y en directo, el Top 10 del día, aciertos y estadísticas, el explorador de ligas, registro o inicio de sesión con Google y Premium con Stripe. Está hecho con Cloudflare Pages, Worker y D1; la interfaz es HTML, CSS y JavaScript en PWA, con sincronización de partidos y cuotas.\n\nLos tips son orientativos y no garantizan acierto ni beneficio. La dirección actual en pages.dev es temporal; el siguiente paso es un dominio propio .es o .com.\n\nCLI: https://github.com/ivanmarrtin27/Houdini-Analytics-CMD',
            docs_en:
              'Houdini Analytics v1.1 is a usable product on pages.dev, with sign-in and Premium live. It predicts football matches with a Poisson model and covers today’s and live matches, the daily Top 10, hits and stats, the leagues explorer, sign-up or login with Google, and Premium with Stripe. It runs on Cloudflare Pages, Worker and D1; the interface is HTML, CSS and JavaScript as a PWA, with fixture and odds sync.\n\nTips are indicative and do not guarantee hits or profit. The current pages.dev address is temporary; the next step is a custom .es or .com domain.\n\nCLI: https://github.com/ivanmarrtin27/Houdini-Analytics-CMD',
            tech: 'Cloudflare Pages, Workers, D1, JavaScript, PWA',
            live_url: 'https://houdini-analytics.pages.dev',
            repo_url: 'https://github.com/ivanmarrtin27/Houdini-Analytics-v1.1',
            image_url: '/assets/projects/houdini-bet/logo.png',
            assets: [],
            sort_order: 10
          },
          {
            id: 'fallback-melodix',
            title_es: 'Melodix',
            title_en: 'Melodix',
            description_es:
              'En desarrollo. App de música personal creada a medida, sin depender de grandes suscripciones y con la meta de publicarla en Play Store.',
            description_en:
              'In development. A custom personal music app, independent from major subscriptions and intended for a future Play Store release.',
            docs_es:
              'Base funcional construida con React, Vite y PWA en el frontend, y FastAPI en el backend.\n\nDemo: /demos/melodix/\nCódigo: https://github.com/ivanmarrtin2703/Melodix-v1',
            docs_en:
              'Working foundation built with React, Vite and PWA on the frontend, and FastAPI on the backend.\n\nDemo: /demos/melodix/\nCode: https://github.com/ivanmarrtin2703/Melodix-v1',
            tech: 'React, Vite, PWA, FastAPI',
            live_url: '/demos/melodix/',
            repo_url: 'https://github.com/ivanmarrtin2703/Melodix-v1',
            image_url: '/assets/projects/melodix/logo.png',
            assets: [],
            sort_order: 20
          },
          {
            id: 'fallback-quedada',
            title_es: 'Quedada',
            title_en: 'Quedada',
            description_es:
              'En desarrollo. App móvil que reúne juegos de fiesta para amigos. Actualmente en testing de Play Console.',
            description_en:
              'In development. Mobile app bringing together party games for friends. Currently in Play Console testing.',
            docs_es:
              'Incluye cinco modos de juego, contenido por categorías, identidad propia y anuncios interstitial con cooldown.\n\nPolítica de privacidad: https://ivanmarrtin2703.github.io/quedada-privacy/',
            docs_en:
              'It includes five game modes, categorized content, custom branding and cooldown-based interstitial ads.\n\nPrivacy policy: https://ivanmarrtin2703.github.io/quedada-privacy/',
            tech: 'Expo, React Native, TypeScript',
            live_url: 'https://ivanmarrtin2703.github.io/quedada-privacy/',
            repo_url: 'https://github.com/ivanmarrtin2703/Quedada',
            image_url: '/assets/projects/quedada/logo.png',
            assets: [],
            sort_order: 40
          },
          {
            id: 'fallback-naturaldev',
            title_es: 'NaturalDev',
            title_en: 'NaturalDev',
            description_es:
              'En desarrollo. Primera versión aún no cerrada. Ingeniero de apoyo en Markdown: instrucciones y conocimiento para que un agente trabaje igual en cualquier IDE.',
            description_en:
              'In development. First version not closed yet. A Markdown support engineer: instructions and knowledge so an agent works the same way in any IDE.',
            docs_es:
              'NaturalDev guarda en archivos cómo quiero que trabaje un agente y lo aprendido de correcciones, para no repetir lo mismo en cada conversación nueva.\n\nCubre Java (PSP y Acceso a Datos), Python, JavaScript/TypeScript, C# y un archivo para cualquier otro lenguaje, además de informes. No es un programa que se instale: son instrucciones y conocimiento en Markdown.\n\nLa primera versión no está cerrada.\nCódigo: https://github.com/ivanmarrtin27/NaturalDev',
            docs_en:
              'NaturalDev stores in files how I want an agent to work and what I learned from corrections, so the same points are not repeated in every new conversation.\n\nIt covers Java (PSP and Data Access), Python, JavaScript/TypeScript, C# and a file for any other language, plus reports. It is not an installable program: it is instructions and knowledge in Markdown.\n\nThe first version is not closed.\nCode: https://github.com/ivanmarrtin27/NaturalDev',
            tech: 'Markdown',
            live_url: '',
            repo_url: 'https://github.com/ivanmarrtin27/NaturalDev',
            image_url: '/assets/projects/naturaldev/logo.svg',
            assets: [],
            sort_order: 50
          }
        ],
        certificates: [
          {
            id: 'fb-cert-ionic',
            title_es: 'Desarrollo de aplicaciones móviles con Ionic y Angular',
            title_en: 'Mobile application development with Ionic and Angular',
            issuer: 'Acciogest Digital, S.L.',
            issued_at: '40 h',
            file_url: '/assets/certificates/ionic-angular-curso-40h.pdf',
            file_type: 'pdf',
            sort_order: 10
          },
          {
            id: 'fb-cert-odoo',
            title_es: 'Configuración y administración de Odoo',
            title_en: 'Odoo configuration and administration',
            issuer: 'Ovisoft Telecom Center',
            issued_at: '40 h',
            file_url: '/assets/certificates/odoo-curso-40h.pdf',
            file_type: 'pdf',
            sort_order: 20
          },
          {
            id: 'fb-cert-rn',
            title_es: 'Desarrollo multiplataforma con React Native',
            title_en: 'Cross-platform development with React Native',
            issuer: 'I.E.S. La Puebla',
            issued_at: '40 h',
            file_url: '/assets/certificates/react-native-curso-40h.pdf',
            file_type: 'pdf',
            sort_order: 30
          },
          {
            id: 'fb-cert-unity',
            title_es: 'Desarrollo multiplataforma con Unity3D',
            title_en: 'Cross-platform development with Unity3D',
            issuer: 'I.E.S. La Puebla',
            issued_at: '40 h',
            file_url: '/assets/certificates/unity-curso-40h.pdf',
            file_type: 'pdf',
            sort_order: 40
          },
          {
            id: 'fb-cert-mongo',
            title_es: 'Curso de MongoDB: Creación y gestión de bases de datos NoSQL',
            title_en: 'MongoDB Course: Creating and managing NoSQL databases',
            issuer: 'OpenWebinars',
            issued_at: '8 h',
            file_url: '/assets/certificates/mongodb-nosql.pdf',
            file_type: 'pdf',
            sort_order: 50
          },
          {
            id: 'fb-cert-crud',
            title_es: 'Curso de Java y MySQL JDBC: Elaboración de un CRUD',
            title_en: 'Java and MySQL JDBC Course: Building a CRUD',
            issuer: 'OpenWebinars',
            issued_at: '5 h',
            file_url: '/assets/certificates/java-mysql-jdbc-crud.pdf',
            file_type: 'pdf',
            sort_order: 60
          },
          {
            id: 'fb-cert-ops',
            title_es: 'Curso de Java y MySQL JDBC: Operaciones básicas',
            title_en: 'Java and MySQL JDBC Course: Basic operations',
            issuer: 'OpenWebinars',
            issued_at: '4 h',
            file_url: '/assets/certificates/java-mysql-jdbc-operaciones.pdf',
            file_type: 'pdf',
            sort_order: 70
          },
          {
            id: 'fb-cert-tx',
            title_es: 'Curso de Java y MySQL JDBC: Procedimientos almacenados y transacciones ACID',
            title_en: 'Java and MySQL JDBC Course: Stored procedures and ACID transactions',
            issuer: 'OpenWebinars',
            issued_at: '4 h',
            file_url: '/assets/certificates/java-mysql-jdbc-transacciones.pdf',
            file_type: 'pdf',
            sort_order: 80
          },
          {
            id: 'fb-cert-ia',
            title_es: 'Curso de Iniciación al Desarrollo con IA',
            title_en: 'Introduction to AI Development Course',
            issuer: 'Big School',
            issued_at: '4 h',
            file_url: '/assets/certificates/big-school-desarrollo-ia.pdf',
            file_type: 'pdf',
            sort_order: 90
          }
        ]
      };
      }
    }
    render();
  }

  function initLanguageFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const q = params.get('lang');
      if (q === 'en' || q === 'es') {
        i18n.setLang(q);
        return;
      }
    } catch {
      /* ignore */
    }
    i18n.setLang(i18n.lang);
  }

  initLanguageFromUrl();
  applyStaticPaths();
  startWalkIn();
  initMotion();
  load();
})();
