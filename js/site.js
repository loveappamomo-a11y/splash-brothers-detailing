(() => {
  'use strict';
  const EMAIL = 'sbdetailing9697@gmail.com';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- headlight intro: plays on open, a click or key skips it ---------- */
  const intro = $('#intro');
  if (intro && document.documentElement.classList.contains('intro-on')) {
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      intro.classList.add('is-done');
      document.documentElement.classList.remove('intro-on');
      setTimeout(() => intro.remove(), 600);
      removeEventListener('keydown', end);
    };
    intro.addEventListener('click', end);
    addEventListener('keydown', end);
    setTimeout(end, 2700);
  } else if (intro) {
    intro.remove();
  }

  /* ---------- nav: solid on scroll, active link, mobile menu ---------- */
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 24);
  onScroll();
  addEventListener('scroll', onScroll, { passive: true });

  const toggle = $('.nav__toggle');
  const menu = $('#mobile-menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.hidden = !open;
    nav.classList.toggle('is-scrolled', open || scrollY > 24);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { setMenu(false); toggle.focus(); } });
  matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  const links = $$('.nav__links a');
  const sections = links.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = () => {
    const mid = innerHeight * 0.45;
    const cur = sections.find((s) => { const r = s.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
    links.forEach((a) => a.classList.toggle('is-active', !!cur && a.getAttribute('href') === '#' + cur.id));
  };
  spy();
  addEventListener('scroll', spy, { passive: true });

  /* ---------- reveal on scroll (staggered inside a group) ---------- */
  const revealEls = $$('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-in'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add('is-in');
        io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    revealEls.forEach((el) => {
      const sibs = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
      el.style.setProperty('--d', `${Math.min(sibs.indexOf(el), 5) * 0.08}s`);
      io.observe(el);
    });
  }

  /* ---------- in-page links: show the target's content before the scroll ends ---------- */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href').length < 2) return;
    const target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target) return;
    const scope = target.closest('section, footer') || target;
    scope.querySelectorAll('[data-reveal]').forEach((el) => { el.style.transition = 'none'; el.classList.add('is-in'); });
    void scope.offsetHeight;
  });

  /* ---------- before / after slider ---------- */
  const cmp = $('#compare');
  if (cmp) {
    const range = $('.compare__range', cmp);
    const after = $('.compare__after', cmp);
    const before = $('.compare__before img', cmp);
    const label = $('#compare-label');
    const set = (v) => { v = Math.max(0, Math.min(100, v)); cmp.style.setProperty('--pos', v + '%'); range.value = v; };
    range.addEventListener('input', () => set(+range.value));

    let dragging = false;
    const fromEvent = (e) => { const r = cmp.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
    cmp.addEventListener('pointerdown', (e) => { dragging = true; cmp.classList.add('is-drag'); cmp.setPointerCapture(e.pointerId); fromEvent(e); });
    cmp.addEventListener('pointermove', (e) => { if (dragging) fromEvent(e); });
    const stop = () => { dragging = false; cmp.classList.remove('is-drag'); };
    cmp.addEventListener('pointerup', stop);
    cmp.addEventListener('pointercancel', stop);

    // a short hint sweep the first time the slider scrolls into view
    if (!reduce) {
      const hint = new IntersectionObserver(([en]) => {
        if (!en.isIntersecting) return;
        hint.disconnect();
        const t0 = performance.now();
        const frame = (t) => {
          if (dragging) return;
          const p = Math.min((t - t0) / 1600, 1);
          set(50 + Math.sin(p * Math.PI * 2) * 18 * (1 - p));
          if (p < 1) requestAnimationFrame(frame);
        };
        setTimeout(() => requestAnimationFrame(frame), 500);
      }, { threshold: 0.6 });
      hint.observe(cmp);
    }

    const tabs = $$('.tabs [role="tab"]');
    const load = (src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = res; i.src = src; });
    const select = async (tab) => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });
      cmp.classList.add('is-loading');
      await Promise.all([load(tab.dataset.before), load(tab.dataset.after)]);
      before.src = tab.dataset.before; before.alt = tab.dataset.altBefore;
      after.src = tab.dataset.after; after.alt = tab.dataset.altAfter;
      label.textContent = tab.dataset.label;
      range.setAttribute('aria-label', 'Before and after slider: ' + tab.dataset.label);
      cmp.classList.remove('is-loading');
      set(50);
    };
    tabs.forEach((t, i) => {
      t.tabIndex = i === 0 ? 0 : -1;
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const n = tabs[(i + d + tabs.length) % tabs.length];
        n.focus(); select(n);
      });
    });
    // warm the cache for the other pairs once the page is idle
    (window.requestIdleCallback || setTimeout)(() => tabs.slice(1).forEach((t) => { load(t.dataset.before); load(t.dataset.after); }));
  }

  /* ---------- pricing cards: cursor glow ---------- */
  $$('.plan').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  /* ---------- process: 1, 2, 3 light up one after another ---------- */
  const steps = $('#steps');
  if (steps) {
    const items = $$('.step', steps);
    const lightAll = () => { steps.style.setProperty('--progress', 1); items.forEach((it) => it.classList.add('is-lit')); };
    if (reduce || !('IntersectionObserver' in window)) {
      lightAll();
    } else {
      const STEP = 1400; // ms the line takes from one number to the next
      const run = () => {
        items.forEach((it, i) => {
          setTimeout(() => {
            it.classList.add('is-lit');
            if (i < items.length - 1) steps.style.setProperty('--progress', (i + 1) / (items.length - 1));
          }, 300 + i * (STEP + 250));
        });
      };
      const seen = new IntersectionObserver(([en]) => { if (en.isIntersecting) { seen.disconnect(); run(); } }, { threshold: 0.45 });
      seen.observe(steps);
    }
  }

  /* ---------- quote builder ---------- */
  const form = $('#qb');
  if (form) {
    const sum = (k) => $(`[data-sum="${k}"]`, form);
    const bar = $('#qb-bar');
    const status = $('#qb-status');
    const fields = { name: $('#q-name'), email: $('#q-email'), vehicle: $('#q-vehicle'), notes: $('#q-notes') };
    const pkg = () => $('input[name="pkg"]:checked', form);
    const addons = () => $$('input[name="addon"]:checked', form);
    const money = (n) => '$' + n.toLocaleString('en-US');

    const round5 = (n) => Math.round(n / 5) * 5;
    // size and condition scale the package; add-ons stay flat
    const estimate = () => {
      const p = pkg();
      if (!p) return null;
      const base = Number(p.dataset.price || 0);
      const sizeM = Number($('input[name="type"]:checked', form)?.dataset.mult || 1);
      const condM = Number($('input[name="cond"]:checked', form)?.dataset.mult || 1);
      const size = round5(base * (sizeM - 1));
      const cond = round5((base + size) * (condM - 1));
      const add = addons().reduce((t, i) => t + Number(i.dataset.price || 0), 0);
      const total = base + size + cond + add;
      const plus = [p, ...addons()].some((i) => i.hasAttribute('data-plus'));
      return { base, size, cond, add, total, plus };
    };

    const update = () => {
      const type = $('input[name="type"]:checked', form)?.value || '';
      const cond = ($('input[name="cond"]:checked', form)?.value || '').split(':')[0];
      const p = pkg();
      const a = addons().map((i) => i.value);
      const est = estimate();
      sum('vehicle').textContent = fields.vehicle.value.trim() || 'Your vehicle';
      sum('type').textContent = type;
      sum('svc').textContent = p ? p.value : 'None picked yet';
      sum('addons').textContent = a.length ? a.join(', ') : 'None';
      sum('cond').textContent = cond;
      sum('est').textContent = est ? money(est.total) + (est.plus ? '+' : '') : '$0';
      sum('b-pkg').textContent = est ? money(est.base) : '$0';
      sum('b-size').textContent = est ? '+' + money(est.size) : '+$0';
      sum('b-cond').textContent = est ? '+' + money(est.cond) : '+$0';
      sum('b-add').textContent = est ? '+' + money(est.add) : '+$0';
      const done = [!!p, !!fields.name.value.trim(), /\S+@\S+\.\S+/.test(fields.email.value), !!fields.vehicle.value.trim()];
      bar.style.setProperty('--p', `${20 + (done.filter(Boolean).length / done.length) * 80}%`);
    };
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    update();

    // a package link or button elsewhere on the page preselects it
    $$('[data-pkg]').forEach((a) => a.addEventListener('click', () => {
      const r = $(`input[name="pkg"][value="${a.dataset.pkg}"]`, form);
      if (r) { r.checked = true; update(); $('#err-svc').hidden = true; }
    }));

    const showError = (input, errId, bad) => {
      const err = $('#' + errId);
      err.hidden = !bad;
      if (input) input.setAttribute('aria-invalid', bad ? 'true' : 'false');
      return bad;
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const errors = [];
      if (showError(null, 'err-svc', !pkg())) errors.push($('input[name="pkg"]', form));
      if (showError(fields.name, 'err-name', !fields.name.value.trim())) errors.push(fields.name);
      if (showError(fields.email, 'err-email', !/^\S+@\S+\.\S+$/.test(fields.email.value.trim()))) errors.push(fields.email);
      if (showError(fields.vehicle, 'err-vehicle', !fields.vehicle.value.trim())) errors.push(fields.vehicle);
      if (errors.length) {
        status.textContent = errors.length === 1 ? 'One thing to fix above.' : `${errors.length} things to fix above.`;
        errors[0].focus();
        return;
      }
      const type = $('input[name="type"]:checked', form).value;
      const cond = $('input[name="cond"]:checked', form).value;
      const est = estimate();
      const a = addons().map((i) => i.value);
      const subject = `Quote request: ${fields.vehicle.value.trim()} (${pkg().value})`;
      const body = [
        `Name: ${fields.name.value.trim()}`,
        `Email: ${fields.email.value.trim()}`,
        `Vehicle: ${fields.vehicle.value.trim()} (${type})`,
        `Package: ${pkg().value}`,
        `Add-ons: ${a.length ? a.join(', ') : 'None'}`,
        `Condition: ${cond}`,
        `Website estimate: from ${money(est.total)}${est.plus ? '+' : ''} (package ${money(est.base)}, size +${money(est.size)}, condition +${money(est.cond)}, add-ons +${money(est.add)})`,
        fields.notes.value.trim() ? `Notes: ${fields.notes.value.trim()}` : '',
        '',
        'Sent from the Splash Brothers Detailing website.'
      ].filter((l, i, arr) => l !== '' || arr[i - 1] !== '').join('\n');
      status.textContent = 'Opening your email app with the request filled in. Press send there to finish.';
      location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }

  /* ---------- footer: a BMW drives through the wordmark ---------- */
  const drive = $('.drive');
  if (drive && !reduce && 'IntersectionObserver' in window) {
    const car = $('.drive__car', drive);
    let visible = false, running = false;
    const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const run = () => {
      running = true;
      const W = drive.clientWidth;
      const cw = car.getBoundingClientRect().width;
      const D = 3000;
      const t0 = performance.now();
      drive.classList.remove('is-fading');
      drive.classList.add('is-driving');
      const step = (t) => {
        const p = Math.min((t - t0) / D, 1);
        const x = -cw + (W + cw * 1.15) * ease(p);
        car.style.transform = 'translateX(' + x + 'px)';
        // gold follows just behind the car's front bumper (the body sits right of the viewBox's lead-in)
        const front = x + cw * 0.79;
        drive.style.setProperty('--lit', Math.max(0, Math.min(100, (front / W) * 100)) + '%');
        if (p < 1) { requestAnimationFrame(step); return; }
        drive.classList.remove('is-driving');
        setTimeout(() => drive.classList.add('is-fading'), 1400);
        setTimeout(() => {
          drive.style.setProperty('--lit', '0%');
          car.style.transform = 'translateX(-120%)';
          if (visible) run(); else running = false;
        }, 1400 + 1100 + 2600);
      };
      requestAnimationFrame(step);
    };
    new IntersectionObserver(([en]) => {
      visible = en.isIntersecting;
      if (visible && !running) setTimeout(run, 400);
    }, { threshold: 0.6 }).observe(drive);
  }

  const y = $('#year');
  if (y) y.textContent = new Date().getFullYear();
})();
