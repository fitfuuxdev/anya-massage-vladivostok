(() => {
  'use strict';
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const boot = () => {
    requestAnimationFrame(() => document.body.classList.add('loaded'));
    initHeader();
    initReveal();
    initCounters();
    initTilt();
    initMenu();
    initHeroGlow();
    initCookie();
    initLightbox();
  };

  function initHeader() {
    const header = $('#header');
    const bar = $('#progressBar');
    const heroImg = $('.arch img');
    let queued = false;

    const update = () => {
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      if (header) header.classList.toggle('is-scrolled', y > 30);
      if (bar) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      }
      if (heroImg && !reduce && y < window.innerHeight * 1.4) {
        const shift = Math.max(-46, Math.min(46, -y * 0.045));
        heroImg.style.transform = `translate3d(0, ${shift}px, 0) scale(2.02)`;
      }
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
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    els.forEach(el => io.observe(el));
  }

  function initCounters() {
    const counters = $$('[data-count]');
    if (!counters.length) return;
    const animate = (el) => {
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const format = (v) => v.toFixed(decimals).replace('.', ',');
      if (reduce) {
        el.textContent = format(target);
        return;
      }
      const duration = 1500;
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = format(target * eased);
        if (p < 1) requestAnimationFrame(tick);
        else el.textContent = format(target);
      };
      requestAnimationFrame(tick);
    };
    if (!('IntersectionObserver' in window)) {
      counters.forEach(animate);
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.6 });
    counters.forEach(c => io.observe(c));
  }

  function initTilt() {
    if (reduce || !window.matchMedia('(pointer: fine)').matches) return;
    $$('[data-tilt]').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--ry', (x * 3.5).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-y * 3.5).toFixed(2) + 'deg');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--rx', '0deg');
      });
    });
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

  function initHeroGlow() {
    const hero = $('.hero');
    if (!hero || reduce || !window.matchMedia('(pointer: fine)').matches) return;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      hero.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }

  function initCookie() {
    const key = 'anya-cookie-choice-v1';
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
    if (!read()) window.setTimeout(show, 1100);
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
    const shots = $$('.shot');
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
      dlg.showModal();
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

    const close = () => dlg.close();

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

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
