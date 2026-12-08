(() => {
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

  const isReducedMotion = () => reducedMotionQuery.matches;
  const isFinePointer = () => finePointerQuery.matches;

  const syncAnimClass = () => {
    document.documentElement.classList.toggle('js-anim', !isReducedMotion());
  };
  syncAnimClass();
  if (typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', syncAnimClass);
  }

  /* ========================================================================
     1. Adaptive Header Theme + Scroll Progress Meter
     ======================================================================== */
  const header = document.getElementById('site-header');
  const scrollProgress = document.getElementById('scroll-progress');
  const themedSections = [...document.querySelectorAll('[data-theme]')];

  let scrollTicking = false;
  const updateScrollUI = () => {
    scrollTicking = false;
    const y = window.scrollY;
    if (header) {
      header.classList.toggle('is-scrolled', y > 24);

      const probeY = 56;
      let onDark = true;
      for (const sec of themedSections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          onDark = sec.dataset.theme === 'dark';
          break;
        }
      }
      header.classList.toggle('is-on-dark', onDark);
    }

    if (scrollProgress) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, y / maxScroll));
      scrollProgress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  };

  const onScroll = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  };

  updateScrollUI();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  /* ========================================================================
     2. Mobile Navigation Menu
     ======================================================================== */
  const menuToggle = document.querySelector('.menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  if (menuToggle && mobileMenu) {
    const closeMenu = (restoreFocus = false) => {
      if (mobileMenu.hidden) return;
      mobileMenu.hidden = true;
      menuToggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus) menuToggle.focus();
    };

    menuToggle.addEventListener('click', () => {
      const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
      menuToggle.setAttribute('aria-expanded', String(!isOpen));
      mobileMenu.hidden = isOpen;
      if (!isOpen) mobileMenu.querySelector('a')?.focus();
    });

    mobileMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => closeMenu(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mobileMenu.hidden) {
        closeMenu(true);
      }
    });

    document.addEventListener('click', (event) => {
      if (!mobileMenu.hidden && !mobileMenu.contains(event.target) && !menuToggle.contains(event.target)) {
        closeMenu(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 820) closeMenu(false);
    });
  }

  /* ========================================================================
     3. Hero Ambient Spotlight & Subtle Orb Parallax (Fine Pointer Only)
     ======================================================================== */
  const hero = document.getElementById('hero');
  const heroOrb = document.getElementById('hero-orb');

  if (hero) {
    let heroRaf = 0;
    let pointerX = 50;
    let pointerY = 45;
    let orbX = 0;
    let orbY = 0;

    const applyHeroPointer = () => {
      heroRaf = 0;
      hero.style.setProperty('--hero-x', `${pointerX.toFixed(1)}%`);
      hero.style.setProperty('--hero-y', `${pointerY.toFixed(1)}%`);
      if (heroOrb) {
        heroOrb.style.setProperty('--orb-x', `${orbX.toFixed(1)}px`);
        heroOrb.style.setProperty('--orb-y', `${orbY.toFixed(1)}px`);
      }
    };

    hero.addEventListener('pointermove', (event) => {
      if (!isFinePointer() || isReducedMotion()) return;
      const rect = hero.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const rx = (event.clientX - rect.left) / rect.width;
      const ry = (event.clientY - rect.top) / rect.height;
      pointerX = rx * 100;
      pointerY = ry * 100;
      orbX = (rx - 0.5) * -22;
      orbY = (ry - 0.5) * -18;
      hero.classList.add('has-pointer');
      if (!heroRaf) heroRaf = window.requestAnimationFrame(applyHeroPointer);
    });

    hero.addEventListener('pointerleave', () => {
      hero.classList.remove('has-pointer');
      orbX = 0;
      orbY = 0;
      if (!heroRaf) heroRaf = window.requestAnimationFrame(applyHeroPointer);
    });
  }

  /* ========================================================================
     4. Surface Pointer Spotlight for Cards & Banners
     ======================================================================== */
  const spotlightEls = [...document.querySelectorAll('[data-spotlight]')];
  spotlightEls.forEach((el) => {
    let raf = 0;
    let sx = 0;
    let sy = 0;

    el.addEventListener('pointermove', (event) => {
      if (!isFinePointer() || isReducedMotion()) return;
      const rect = el.getBoundingClientRect();
      sx = event.clientX - rect.left;
      sy = event.clientY - rect.top;
      el.classList.add('has-spot');
      if (!raf) {
        raf = window.requestAnimationFrame(() => {
          raf = 0;
          el.style.setProperty('--spot-x', `${sx.toFixed(1)}px`);
          el.style.setProperty('--spot-y', `${sy.toFixed(1)}px`);
        });
      }
    });

    el.addEventListener('pointerleave', () => {
      el.classList.remove('has-spot');
    });
  });

  /* ========================================================================
     5. Our Vision — Interactive Causal Flow (From Human → By AI → To ASTRA)
     ======================================================================== */
  const visionCanvas = document.getElementById('vision-canvas');
  const visionStages = [...document.querySelectorAll('[data-vision-step]')];
  const visionBtns = [...document.querySelectorAll('[data-vision-btn]')];
  const visionCrumbs = [...document.querySelectorAll('[data-crumb]')];
  const visionCrumbArrows = [...document.querySelectorAll('[data-crumb-arrow]')];

  let visionUserInteracted = false;
  let visionTimers = [];

  const clearVisionTimers = () => {
    visionTimers.forEach((id) => window.clearTimeout(id));
    visionTimers = [];
  };

  const setVisionStep = (stepIndex) => {
    const clamped = Math.max(0, Math.min(2, stepIndex));
    if (visionCanvas) visionCanvas.dataset.activeStep = String(clamped);

    visionStages.forEach((stage, i) => {
      stage.classList.toggle('is-reached', i <= clamped);
      stage.classList.toggle('is-bridged', i < clamped);
      stage.classList.toggle('is-current', i === clamped);
    });

    visionBtns.forEach((btn, i) => {
      btn.setAttribute('aria-pressed', String(i === clamped));
    });

    visionCrumbs.forEach((crumb, i) => {
      crumb.classList.toggle('is-lit', i <= clamped);
    });

    visionCrumbArrows.forEach((arrow, i) => {
      arrow.classList.toggle('is-lit', i < clamped);
    });
  };

  if (visionStages.length === 3) {
    setVisionStep(2);

    visionBtns.forEach((btn, index) => {
      btn.addEventListener('click', () => {
        visionUserInteracted = true;
        clearVisionTimers();
        setVisionStep(index);
      });

      btn.addEventListener('mouseenter', () => {
        if (!isFinePointer()) return;
        visionUserInteracted = true;
        clearVisionTimers();
        setVisionStep(index);
      });

      btn.addEventListener('keydown', (event) => {
        const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
        if (!keys.includes(event.key)) return;
        event.preventDefault();
        visionUserInteracted = true;
        clearVisionTimers();
        let next = index;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % visionBtns.length;
        if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + visionBtns.length) % visionBtns.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = visionBtns.length - 1;
        visionBtns[next].focus();
        setVisionStep(next);
      });
    });

    if (visionCanvas) {
      visionCanvas.addEventListener('mouseleave', () => {
        if (!isFinePointer()) return;
        setVisionStep(2);
      });

      if ('IntersectionObserver' in window && !isReducedMotion()) {
        let playedCascade = false;
        const visionObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting && !playedCascade && !visionUserInteracted) {
                playedCascade = true;
                setVisionStep(0);
                visionTimers.push(window.setTimeout(() => { if (!visionUserInteracted) setVisionStep(1); }, 360));
                visionTimers.push(window.setTimeout(() => { if (!visionUserInteracted) setVisionStep(2); }, 760));
                visionObserver.disconnect();
              }
            });
          },
          { threshold: 0.35 }
        );
        visionObserver.observe(visionCanvas);
      }
    }
  }

  /* ========================================================================
     6. Scroll Reveal Observer
     ======================================================================== */
  const revealEls = [...document.querySelectorAll('[data-reveal]')];
  if (revealEls.length) {
    if (!('IntersectionObserver' in window) || isReducedMotion()) {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    } else {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -36px 0px' }
      );

      revealEls.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.92) {
          el.classList.add('is-visible');
        } else {
          revealObserver.observe(el);
        }
      });
    }
  }

  /* ========================================================================
     7. Our Service / Process 4-Step Interactive Tabs
     ======================================================================== */
  const steps = [
    {
      label: 'CONSULT',
      title: '제작 방향 협의',
      desc: '',
      accent: '#2F5BFF',
      soft: '#E8EFFF',
      aura: 'rgba(47, 91, 255, 0.28)',
      checks: 2,
    },
    {
      label: 'CRAFT',
      title: '개별 문항 출제 및 콘텐츠 구성',
      desc: '콘텐츠 제작 목적 · 목표 난이도 반영',
      accent: '#624BD0',
      soft: '#EDE9FA',
      aura: 'rgba(98, 75, 208, 0.3)',
      checks: 2,
    },
    {
      label: 'REVIEW',
      title: '개별 문항 단위, 전체 콘텐츠 단위',
      desc: 'ASTRA의 전담 검수진이 집중 검수',
      accent: '#277D6D',
      soft: '#E8F3F0',
      aura: 'rgba(39, 125, 109, 0.28)',
      checks: 3,
    },
    {
      label: 'DELIVER',
      title: '한글 파일 및 PDF 조판 완성',
      desc: '저작권 · 문항 라이선스 이전',
      accent: '#2452B0',
      soft: '#E8EFFF',
      aura: 'rgba(56, 132, 255, 0.3)',
      checks: 4,
    },
  ];

  const processSection = document.getElementById('process');
  const processPanel = document.getElementById('process-panel');
  const processCopy = document.getElementById('process-copy');
  const tabs = [...document.querySelectorAll('.process-tab')];
  const label = document.getElementById('process-label');
  const heading = document.getElementById('process-heading');
  const desc = document.getElementById('process-desc');
  const visual = document.getElementById('process-visual');
  const progress = document.getElementById('process-progress');
  const checks = [...document.querySelectorAll('.p-check')];

  let activeStepIndex = -1;
  let switchTimer = 0;

  const applyStepContent = (index, step) => {
    if (label) label.textContent = step.label;
    if (heading) heading.textContent = step.title;
    if (desc) {
      desc.textContent = step.desc;
      desc.hidden = !step.desc;
    }
    if (processPanel && tabs[index]?.id) {
      processPanel.setAttribute('aria-labelledby', tabs[index].id);
    }
    if (processSection) {
      processSection.style.setProperty('--step-aura', step.aura);
      processSection.style.setProperty('--step-accent', step.accent);
    }
    if (visual) {
      visual.dataset.step = String(index);
      visual.style.setProperty('--accent', step.accent);
      visual.style.setProperty('--accent-soft', step.soft);
    }
    if (progress) progress.style.width = `${(index + 1) * 25}%`;
    checks.forEach((row, i) => row.classList.toggle('is-checked', i < step.checks));
  };

  const selectStep = (index, animate = true) => {
    const step = steps[index];
    if (!step) return;
    const isSame = index === activeStepIndex;
    activeStepIndex = index;

    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    if (switchTimer) {
      window.clearTimeout(switchTimer);
      switchTimer = 0;
    }

    if (!animate || isSame || isReducedMotion() || !processCopy) {
      if (processCopy) processCopy.classList.remove('is-switching');
      applyStepContent(index, step);
      return;
    }

    processCopy.classList.add('is-switching');
    switchTimer = window.setTimeout(() => {
      switchTimer = 0;
      applyStepContent(index, step);
      processCopy.classList.remove('is-switching');
    }, 110);
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectStep(index, true));
    tab.addEventListener('keydown', (event) => {
      const navKeys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
      if (!navKeys.includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      tabs[next].focus();
      selectStep(next, true);
    });
  });

  selectStep(0, false);
})();

// Notice category filter (appended — mirrors the Process tab interaction pattern)
(() => {
  const tabs = [...document.querySelectorAll('.notice-tab')];
  const rows = [...document.querySelectorAll('.notice-row')];
  const emptyMsg = document.querySelector('.notice-empty');
  const panel = document.getElementById('notice-panel');
  if (!tabs.length || !rows.length) return;

  const selectCategory = (index) => {
    const filter = tabs[index].dataset.notice || 'all';
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    if (panel) panel.setAttribute('aria-labelledby', tabs[index].id);

    let visibleCount = 0;
    rows.forEach((row) => {
      const match = filter === 'all' || row.dataset.category === filter;
      const item = row.closest('li');
      if (item) item.classList.toggle('is-filtered-out', !match);
      if (match) visibleCount += 1;
    });
    if (emptyMsg) emptyMsg.hidden = visibleCount !== 0;
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectCategory(index));
    tab.addEventListener('keydown', (event) => {
      const navKeys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'];
      if (!navKeys.includes(event.key)) return;
      event.preventDefault();
      let next = index;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      tabs[next].focus();
      selectCategory(next);
    });
  });

  selectCategory(0);
})();


// View switching (appended — keeps the three sections fully separate)
(() => {
  const views = [...document.querySelectorAll('.view[data-view]')];
  const viewLinks = [...document.querySelectorAll('[data-view-link]')];
  if (!views.length || !viewLinks.length) return;

  const viewByName = (name) => views.filter((v) => v.dataset.view === name);
  const validNames = views.map((v) => v.dataset.view);

  const resolveTargets = (name) => {
    let targets = viewByName(name);
    if (name === 'service') {
      // Contact lives in its own service-grouped wrapper so the three
      // menu views stay separate; showing Service shows both parts.
      targets = targets.concat(viewByName('service-contact'));
    }
    return targets.length ? targets : viewByName('service').concat(viewByName('service-contact'));
  };

  const applyView = (name, { updateHash = true, focusMain = false } = {}) => {
    const targets = resolveTargets(name);
    const targetName = name === 'service' ? 'service' : (targets.length ? targets[0].dataset.view : 'service');
    views.forEach((view) => {
      const active = targets.includes(view);
      view.hidden = !active;
      view.classList.toggle('is-active', active);
    });
    viewLinks.forEach((link) => {
      const active = link.dataset.viewLink === targetName;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    // Reveal anything inside the newly shown view that was waiting off-screen.
    targets.forEach((target) => {
      target.querySelectorAll('[data-reveal]:not(.is-visible)').forEach((el) => {
        el.classList.add('is-visible');
      });
    });
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    if (updateHash) {
      const hash = targetName === 'service' ? '#hero' : '#' + targetName;
      if (window.location.hash !== hash) history.pushState(null, '', hash);
    }
    if (typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(new Event('resize'));
    }
    if (focusMain) {
      const main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
    }
    return targetName;
  };

  const viewFromHash = () => {
    const hash = (window.location.hash || '').replace('#', '');
    if (validNames.includes(hash)) return hash;
    if (hash === 'hero') return 'service';
    return 'service';
  };

  viewLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      applyView(link.dataset.viewLink, { focusMain: true });
    });
  });

  window.addEventListener('popstate', () => {
    // Back/forward: silently sync without pushing a new entry.
    const prevPush = history.pushState;
    history.pushState = () => {};
    applyView(viewFromHash(), { updateHash: false });
    history.pushState = prevPush;
  });

  applyView(viewFromHash(), { updateHash: false });
})();

