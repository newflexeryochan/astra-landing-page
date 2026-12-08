// ASTRA landing — self-developed enhancements (new file, original script untouched)
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 1) Document titles per view (shareable, back-button friendly)
  const titles = {
    service: 'ASTRA · 수능 수학 콘텐츠 제작',
    recruit: 'Recruit · ASTRA',
    notice: 'Notice · ASTRA'
  };

  const syncTitle = () => {
    const active = document.querySelector('.view.is-active');
    if (active && titles[active.dataset.view]) document.title = titles[active.dataset.view];
  };

  const viewObserver = new MutationObserver(syncTitle);
  document.querySelectorAll('.view').forEach((view) => {
    viewObserver.observe(view, { attributes: true, attributeFilter: ['class', 'hidden'] });
  });
  syncTitle();

  // 2) Logo / brand always returns to the Our Service view
  const brand = document.querySelector('.brand');
  if (brand) {
    brand.addEventListener('click', (event) => {
      event.preventDefault();
      const serviceLink = document.querySelector('[data-view-link="service"]');
      if (serviceLink) serviceLink.click();
      else {
        window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      }
    });
  }

  // 3) "제작 문의" always reaches Contact: if another view is active, switch back first
  const goToContact = (event) => {
    const serviceViews = document.querySelectorAll('[data-view="service"]');
    const anyVisible = [...serviceViews].some((v) => !v.hidden);
    if (!anyVisible) {
      // fall through to switching below
    } else {
      return; // already on Our Service: default anchor works
    }
    event.preventDefault();
    const serviceLink = document.querySelector('[data-view-link="service"]');
    if (serviceLink) serviceLink.click();
    window.setTimeout(() => {
      const contact = document.getElementById('contact');
      if (contact) contact.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }, 60);
  };
  document.querySelectorAll('a[href="#contact"]').forEach((link) => {
    link.addEventListener('click', goToContact);
  });

  // 4) Notice filter: announce the visible count to assistive tech and sighted users
  const noticeResult = document.querySelector('.notice-result');
  const noticeTabs = [...document.querySelectorAll('.notice-tab')];
  const noticeRows = [...document.querySelectorAll('.notice-row')];
  const syncNoticeResult = () => {
    if (!noticeResult) return;
    const activeTab = document.querySelector('.notice-tab.is-active');
    const label = activeTab ? activeTab.textContent.replace(/\s*\d+\s*$/, '').trim() : '전체';
    const panel = document.getElementById('notice-panel');
    const counts = {};
    noticeRows.forEach((row) => {
      const cat = row.dataset.category || 'all';
      counts[cat] = (counts[cat] || 0) + 1;
    });
    const activeCat = activeTab ? activeTab.dataset.notice : 'all';
    const total = noticeRows.length;
    const visible = activeCat && activeCat !== 'all' ? (counts[activeCat] || 0) : total;
    noticeResult.textContent = label + ' 공지 ' + visible + '건';
    // Keep the label in sync when the underlying filter changes rows.
    if (panel && !panel.dataset.countBound) {
      panel.dataset.countBound = '1';
      new MutationObserver(syncNoticeResult).observe(panel, { attributes: true, subtree: true, attributeFilter: ['class'] });
    }
  };
  noticeTabs.forEach((tab) => tab.addEventListener('click', () => window.setTimeout(syncNoticeResult, 0)));
  syncNoticeResult();

  // 5) Back-to-top button (appears after scrolling in any view)
  const backToTop = document.querySelector('.back-to-top');
  if (backToTop) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const show = window.scrollY > 560;
      backToTop.hidden = !show;
      backToTop.classList.toggle('is-visible', show);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
    update();
  }

  // 6) Notice rows expand in place (each row is now a toggle button)
  const noticeToggles = [...document.querySelectorAll('button.notice-row')];
  noticeToggles.forEach((btn) => {
    btn.addEventListener('click', () => {
      const detailId = btn.getAttribute('aria-controls');
      const detail = detailId ? document.getElementById(detailId) : null;
      if (!detail) return;
      const willOpen = detail.hidden;
      // Close the others so at most one notice is open at a time.
      noticeToggles.forEach((other) => {
        const otherId = other.getAttribute('aria-controls');
        const otherDetail = otherId ? document.getElementById(otherId) : null;
        if (otherDetail && other !== btn) {
          otherDetail.hidden = true;
          other.setAttribute('aria-expanded', 'false');
        }
      });
      detail.hidden = !willOpen;
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  });

  // 7) Contact form: validate, then hand off to the visitor's mail app
  //    (no backend — the form's mailto action already works without JS;
  //     this layer adds inline errors and a readable mail body).
  const form = document.getElementById('contact-form');
  const formStatus = document.getElementById('form-status');
  if (form) {
    const emailInput = document.getElementById('field-email');
    const messageInput = document.getElementById('field-message');
    const nameInput = document.getElementById('field-name');
    const emailError = document.getElementById('email-error');
    const messageError = document.getElementById('message-error');
    const emailOk = () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim());

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      let firstInvalid = null;
      const checks = [
        { ok: nameInput.value.trim().length > 0, input: nameInput },
        { ok: emailOk(), input: emailInput, error: emailError },
        { ok: messageInput.value.trim().length > 0, input: messageInput, error: messageError },
      ];
      checks.forEach(({ ok, input, error }) => {
        input.setAttribute('aria-invalid', String(!ok));
        if (error) error.hidden = ok;
        if (!ok && !firstInvalid) firstInvalid = input;
      });
      if (firstInvalid) {
        formStatus.hidden = false;
        formStatus.textContent = '입력 내용을 확인해 주세요. 필수 항목이 비어 있거나 이메일 형식이 맞지 않습니다.';
        firstInvalid.focus();
        return;
      }
      const subject = encodeURIComponent('ASTRA 제작 문의 — ' + form.querySelector('#field-type')?.value || 'ASTRA 제작 문의');
      const lines = [];
      ['field-name', 'field-org', 'field-email', 'field-type', 'field-message'].forEach((id) => {
        const el = document.getElementById(id);
        if (el && el.value.trim()) lines.push(el.previousElementSibling?.textContent.replace(' *', '').trim() + ': ' + el.value.trim());
      });
      const mailto = form.getAttribute('action') + '?subject=' + subject + '&body=' + encodeURIComponent(lines.join('\n\n'));
      if (formStatus) {
        formStatus.hidden = false;
        formStatus.textContent = '메일 앱을 여는 중입니다. 메일이 열리지 않으면 contact@astra.example로 직접 보내 주세요.';
      }
      window.location.href = mailto;
    });

    [emailInput, messageInput, nameInput].forEach((input) => {
      if (!input) return;
      input.addEventListener('input', () => {
        input.setAttribute('aria-invalid', 'false');
        const errId = input.getAttribute('aria-describedby');
        const err = errId ? document.getElementById(errId) : null;
        if (err) err.hidden = true;
      });
    });
  }

  // 8) Footer year stays current
  const yearEl = document.getElementById('footer-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
