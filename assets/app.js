(() => {
  'use strict';
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const group = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const numFmt = (n, dec = 0) => dec ? n.toFixed(dec).replace('.', ',') : group(n);
  const moneyFmt = (n) => group(n) + ' ₽';

  const boot = () => {
    document.body.classList.add('loaded');
    initHeader();
    initReveal();
    initCounters();
    initMenu();
    initCookie();
    initLightbox();
    initCalculator();
  };

  function animateNumber(el, from, to, dec = 0, suffix = '') {
    if (!el) return;
    if (reduce || document.visibilityState === 'hidden') {
      el.textContent = numFmt(to, dec) + suffix;
      return;
    }
    const duration = 1300;
    const start = performance.now();
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = numFmt(from + (to - from) * eased, dec) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = numFmt(to, dec) + suffix;
    };
    requestAnimationFrame(tick);
  }

  function initHeader() {
    const header = $('#header');
    if (!header) return;
    let queued = false;
    const update = () => {
      header.classList.toggle('is-scrolled', (window.scrollY || 0) > 30);
      queued = false;
    };
    window.addEventListener('scroll', () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  function initReveal() {
    const els = $$('.reveal');
    if (!els.length) return;
    if (!('IntersectionObserver' in window)) {
      els.forEach(el => el.classList.add('is-in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    els.forEach(el => io.observe(el));
  }

  function initCounters() {
    const els = $$('[data-count]');
    if (!els.length) return;
    const run = (el) => {
      const target = parseFloat(el.dataset.count);
      const dec = parseInt(el.dataset.decimals || '0', 10);
      animateNumber(el, 0, target, dec);
    };
    if (!('IntersectionObserver' in window)) {
      els.forEach(run);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          run(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    els.forEach(el => io.observe(el));
  }

  function initMenu() {
    const burger = $('#burger');
    const nav = $('#nav');
    if (!burger || !nav) return;
    const close = () => {
      document.body.classList.remove('menu-open');
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Открыть меню');
    };
    burger.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    });
    $$('a', nav).forEach(a => a.addEventListener('click', close));
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.body.classList.contains('menu-open')) close();
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) close();
    });
  }

  function initCookie() {
    const key = 'anya-cookie-choice-v2';
    const banner = $('#cookie');
    if (!banner) return;
    const read = () => {
      try { return localStorage.getItem(key); } catch (e) { return null; }
    };
    const write = (choice) => {
      try {
        localStorage.setItem(key, JSON.stringify({ choice, savedAt: new Date().toISOString() }));
      } catch (e) { /* storage may be unavailable */ }
    };
    const hide = () => {
      banner.classList.remove('is-visible');
      window.setTimeout(() => { banner.hidden = true; }, 480);
    };
    const show = () => {
      banner.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => banner.classList.add('is-visible')));
    };
    if (!read()) window.setTimeout(show, 1000);
    $$('[data-cookie]', banner).forEach((btn) => {
      btn.addEventListener('click', () => {
        write(btn.dataset.cookie);
        hide();
      });
    });
    const opener = $('#cookieOpen');
    if (opener) opener.addEventListener('click', show);
  }

  function initLightbox() {
    const shots = $$('[data-full]');
    const dlg = $('#lightbox');
    if (!shots.length || !dlg) return;
    const img = $('#lbImg');
    const stage = $('#lbStage');
    const cap = $('#lbCap');
    const counter = $('#lbCount');
    const prev = $('#lbPrev');
    const next = $('#lbNext');
    const zoomIn = $('#lbIn');
    const zoomOut = $('#lbOut');
    const closeBtn = $('#lbClose');
    let index = 0;
    let scale = 1;
    let tx = 0;
    let ty = 0;
    let dragging = false;
    let startX = 0;
    let startY = 0;

    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

    const apply = () => {
      img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      img.classList.toggle('is-zoomed', scale > 1);
    };

    const reset = () => {
      scale = 1;
      tx = 0;
      ty = 0;
      apply();
    };

    const show = (i) => {
      index = (i + shots.length) % shots.length;
      const shot = shots[index];
      const thumb = $('img', shot);
      img.src = shot.dataset.full;
      img.alt = thumb ? thumb.alt : '';
      cap.textContent = shot.dataset.caption || '';
      counter.textContent = `${index + 1} / ${shots.length}`;
      reset();
    };

    const open = (i) => {
      show(i);
      if (!dlg.open) dlg.showModal();
      document.body.classList.add('lb-open');
      const shot = shots[index];
      const thumbRect = shot.getBoundingClientRect();
      const targetRect = img.getBoundingClientRect();
      if (targetRect.width && targetRect.height && thumbRect.width) {
        const dx = (thumbRect.left + thumbRect.width / 2) - (targetRect.left + targetRect.width / 2);
        const dy = (thumbRect.top + thumbRect.height / 2) - (targetRect.top + targetRect.height / 2);
        const sc = Math.min(thumbRect.width / targetRect.width, thumbRect.height / targetRect.height);
        img.style.transition = 'none';
        img.style.transform = `translate(${dx}px, ${dy}px) scale(${sc})`;
        img.style.opacity = '0.35';
        requestAnimationFrame(() => {
          img.style.transition = '';
          img.style.transform = 'translate(0px, 0px) scale(1)';
          img.style.opacity = '1';
        });
      }
    };

    const close = () => {
      document.body.classList.remove('lb-open');
      reset();
      img.style.opacity = '';
      img.style.transform = '';
      if (dlg.open) dlg.close();
    };

    shots.forEach((shot, i) => {
      shot.addEventListener('click', () => open(i));
    });

    closeBtn.addEventListener('click', close);
    prev.addEventListener('click', () => show(index - 1));
    next.addEventListener('click', () => show(index + 1));

    dlg.addEventListener('close', () => {
      document.body.classList.remove('lb-open');
      reset();
      img.style.opacity = '';
      img.style.transform = '';
    });

    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      close();
    });

    dlg.addEventListener('click', (e) => {
      if (e.target === dlg) close();
    });

    const zoomAt = (factor, clientX, clientY) => {
      const nextScale = clamp(scale * factor, 1, 4);
      if (scale === 1 && nextScale === 1) return;
      const r = stage.getBoundingClientRect();
      const cx = clientX == null ? 0 : clientX - r.left - r.width / 2;
      const cy = clientY == null ? 0 : clientY - r.top - r.height / 2;
      const k = nextScale / scale;
      tx = cx - (cx - tx) * k;
      ty = cy - (cy - ty) * k;
      scale = nextScale;
      if (scale === 1) { tx = 0; ty = 0; }
      apply();
    };

    zoomIn.addEventListener('click', () => zoomAt(1.35));
    zoomOut.addEventListener('click', () => zoomAt(1 / 1.35));

    stage.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoomAt(factor, e.clientX, e.clientY);
    }, { passive: false });

    img.addEventListener('dblclick', (e) => {
      if (scale > 1) reset();
      else zoomAt(2.2, e.clientX, e.clientY);
    });

    img.addEventListener('pointerdown', (e) => {
      if (scale <= 1) return;
      dragging = true;
      startX = e.clientX - tx;
      startY = e.clientY - ty;
      img.classList.add('is-dragging');
      if (img.setPointerCapture) img.setPointerCapture(e.pointerId);
    });
    img.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      tx = e.clientX - startX;
      ty = e.clientY - startY;
      apply();
    });
    const stopDrag = () => {
      dragging = false;
      img.classList.remove('is-dragging');
    };
    img.addEventListener('pointerup', stopDrag);
    img.addEventListener('pointercancel', stopDrag);

    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
      if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(1.3); }
      if (e.key === '-') { e.preventDefault(); zoomAt(1 / 1.3); }
    });
  }

  function initCalculator() {
    const root = $('#calculator');
    const range = $('#calcRange');
    const minutesOut = $('#calcMinutes');
    const summary = $('#calcSummary');
    const totalNum = $('#calcTotalNum');
    const hint = $('#calcHint');
    const card = $('.calc-card');
    if (!root || !range || !summary || !totalNum) return;

    const scenarios = {
      relax: {
        name: 'Массаж с маслом всего тела',
        fixed: false,
        price: (m) => {
          const p = m <= 30 ? 800 + (m - 20) * 20 : 1000 + (m - 30) * (500 / 30);
          return Math.round(p / 50) * 50;
        }
      },
      back: { name: 'Перекрёстный массаж', fixed: true, minutes: 30, price: () => 800 },
      face: { name: 'Массаж лица и шеи', fixed: true, minutes: 40, price: () => 1200 }
    };
    const addons = {
      feet: { name: 'Стопы', price: 800 },
      head: { name: 'Голова', price: 800 }
    };
    let scenario = 'relax';
    let current = 1500;
    let seen = false;

    totalNum.setAttribute('aria-live', 'polite');

    const minutes = () => {
      const s = scenarios[scenario];
      return s.fixed ? s.minutes : +range.value;
    };

    const total = () => {
      let sum = scenarios[scenario].price(minutes());
      $$('[data-addon]').forEach((cb) => {
        if (cb.checked) sum += addons[cb.dataset.addon].price;
      });
      return sum;
    };

    const render = (animate) => {
      const s = scenarios[scenario];
      const m = minutes();
      minutesOut.textContent = m + ' мин';
      range.setAttribute('aria-valuetext', m + ' минут');
      const pct = ((m - 20) / 40) * 100;
      range.style.setProperty('--p', Math.max(0, Math.min(100, pct)) + '%');

      const items = [`<li><span>${s.name}</span><b>${m} мин</b></li>`];
      $$('[data-addon]').forEach((cb) => {
        if (cb.checked) {
          const a = addons[cb.dataset.addon];
          items.push(`<li><span>${a.name}</span><b>+${a.price} ₽</b></li>`);
        }
      });
      summary.innerHTML = items.join('');

      const next = total();
      if (animate && !reduce) animateNumber(totalNum, current, next, 0, '');
      else totalNum.textContent = group(next);
      current = next;
      range.disabled = s.fixed;
      hint.textContent = s.fixed
        ? `${s.name} — ${m} минут, ${moneyFmt(next)}. Точную стоимость подтвердим по телефону.`
        : 'Для массажа с маслом длительность можно выбрать от 20 до 60 минут.';
    };

    const setScenario = (key) => {
      scenario = key;
      const s = scenarios[key];
      if (s.fixed) range.value = s.minutes;
      $$('.scenario').forEach((b) => {
        const on = b.dataset.scenario === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      render(true);
    };

    $$('.scenario').forEach(b => b.addEventListener('click', () => setScenario(b.dataset.scenario)));
    range.addEventListener('input', () => {
      if (!scenarios[scenario].fixed) render(true);
    });
    $$('[data-addon]').forEach(cb => cb.addEventListener('change', () => render(true)));

    render(false);

    if (card && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            if (!seen) {
              seen = true;
              animateNumber(totalNum, 0, current, 0, '');
            }
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.4 });
      io.observe(card);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
