/* =========================================================
   CLARA — app.js
   Pure Vanilla JS · Accessible Modals · Conversion Helpers
========================================================= */

(function () {
  'use strict';

  /* =========================================================
     PURE VALIDATION HELPERS (exposed for unit testing)
  ========================================================= */
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateContactPayload(payload) {
    const mensagem = String(payload?.mensagem ?? '').trim();
    const email = String(payload?.email ?? '').trim();

    if (mensagem.length < 10) {
      return {
        valid: false,
        field: 'mensagem',
        message: 'Por favor, descreva brevemente o projecto (mínimo 10 caracteres).'
      };
    }

    if (!EMAIL_REGEX.test(email)) {
      return {
        valid: false,
        field: 'email',
        message: 'Por favor, indique um endereço de e-mail válido.'
      };
    }

    return { valid: true, field: null, message: '' };
  }

  // Export pure helper when loaded in Node test environment
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { validateContactPayload };
    return;
  }

  /* =========================================================
     MENU MOBILE — with focus management
  ========================================================= */
  const toggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');

  function closeMobileMenu() {
    if (!navLinks) return;
    navLinks.classList.remove('is-open');
    document.body.style.overflow = '';
    toggle?.setAttribute('aria-expanded', 'false');
  }

  if (toggle && navLinks) {
    toggle.addEventListener('click', () => {
      const open = navLinks.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';

      if (open) {
        const firstLink = navLinks.querySelector('a, button');
        if (firstLink) firstLink.focus();
      } else {
        toggle.focus();
      }
    });
  }

  document.querySelectorAll('.nav-links a, .nav-links button').forEach(item => {
    item.addEventListener('click', () => {
      closeMobileMenu();
    });
  });

  if (navLinks) {
    navLinks.addEventListener('click', e => {
      if (e.target === navLinks) {
        closeMobileMenu();
      }
    });
  }

  /* =========================================================
     CONTACT MODAL — Accessible dialog with focus return
  ========================================================= */
  const contactModal = document.getElementById('contact-modal');
  let lastContactTrigger = null;

  function openContactModal(trigger) {
    if (!contactModal) return false;
    closeMobileMenu();
    lastContactTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    contactModal.classList.add('is-open');
    contactModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const firstField = contactModal.querySelector('textarea, input:not([type="hidden"]), [data-contact-close]');
    if (firstField) {
      firstField.focus();
    }
    return true;
  }

  function closeContactModal() {
    if (!contactModal || !contactModal.classList.contains('is-open')) return;
    contactModal.classList.remove('is-open');
    contactModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';

    if (lastContactTrigger && typeof lastContactTrigger.focus === 'function') {
      lastContactTrigger.focus({ preventScroll: true });
    }
  }

  document.querySelectorAll('[data-open-contact]').forEach(trigger => {
    trigger.addEventListener('click', e => {
      if (contactModal) {
        e.preventDefault();
        openContactModal(trigger);
      }
    });
  });

  if (contactModal) {
    contactModal.querySelectorAll('[data-contact-close]').forEach(el => {
      el.addEventListener('click', closeContactModal);
    });

    // Basic Tab focus trap inside open contact modal
    contactModal.addEventListener('keydown', e => {
      if (e.key !== 'Tab' || !contactModal.classList.contains('is-open')) return;
      const focusable = contactModal.querySelectorAll(
        'a[href], button:not([disabled]), textarea:not([disabled]), input:not([type="hidden"]):not([disabled])'
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    });
  }

  /* =========================================================
     CONTACT FORM — Validation + Progressive Enhancement
  ========================================================= */
  document.querySelectorAll('form[data-contact-form]').forEach(form => {
    const statusEl = form.querySelector('[data-form-status]');
    const submitBtn = form.querySelector('button[type="submit"]');

    function setStatus(type, text) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = `contact-form__status is-visible contact-form__status--${type}`;
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();

      const mensagemInput = form.querySelector('[name="mensagem"]');
      const emailInput = form.querySelector('[name="email"]');
      const validation = validateContactPayload({
        mensagem: mensagemInput?.value,
        email: emailInput?.value
      });

      if (!validation.valid) {
        setStatus('error', validation.message);
        if (validation.field === 'mensagem') mensagemInput?.focus();
        if (validation.field === 'email') emailInput?.focus();
        return;
      }

      const originalLabel = submitBtn ? submitBtn.textContent : 'enviar';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'a enviar…';
      }

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form),
          headers: { Accept: 'application/json' }
        });

        if (response.ok) {
          form.reset();
          setStatus(
            'success',
            'Mensagem recebida. Responderemos com uma proposta inicial em menos de 24 horas úteis.'
          );
        } else {
          setStatus(
            'error',
            'Não foi possível enviar através do formulário. Pode escrever directamente para contacto@clarastudio.pt.'
          );
        }
      } catch (_err) {
        setStatus(
          'error',
          'Falha de ligação ao enviar. Escreva directamente para contacto@clarastudio.pt ou via WhatsApp.'
        );
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalLabel;
        }
      }
    });
  });

  /* =========================================================
     COPY E-MAIL BUTTON — Zero-friction direct contact
  ========================================================= */
  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_err) {
        // Fallback below
      }
    }

    const previousFocus = document.activeElement;
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.top = '0';
    helper.style.left = '-9999px';
    helper.style.opacity = '0';
    document.body.appendChild(helper);
    helper.focus({ preventScroll: true });
    helper.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (_err) {
      ok = false;
    }
    document.body.removeChild(helper);
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus({ preventScroll: true });
    }
    return ok;
  }

  document.querySelectorAll('[data-copy-email]').forEach(btn => {
    let resetTimer = null;
    const defaultText = btn.textContent.trim();

    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-copy-email');
      if (!email) return;

      const copied = await copyText(email);
      btn.setAttribute('data-copied', copied ? 'true' : 'false');
      btn.textContent = copied ? 'e-mail copiado' : email;

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        btn.removeAttribute('data-copied');
        btn.textContent = defaultText;
      }, 2500);
    });
  });

  /* =========================================================
     LAZY LOAD VIDEOS — Play on hover instead of autoplay
  ========================================================= */
  const videos = document.querySelectorAll('video.work-video');

  videos.forEach(video => {
    video.addEventListener('mouseenter', () => {
      video.play().catch(() => {});
    });

    video.addEventListener('mouseleave', () => {
      video.pause();
    });

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting && 'ontouchstart' in window) {
          video.play().catch(() => {});
        } else if (!entry.isIntersecting) {
          video.pause();
        }
      });
    }, { threshold: 0.5 });

    observer.observe(video);
  });

  /* =========================================================
     MEDIA / IMAGE MODAL WITH ZOOM
  ========================================================= */
  const modal = document.querySelector('.image-modal');
  const modalContent = modal?.querySelector('.image-modal__content');
  let currentZoom = 1;
  let lastModalTrigger = null;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let scrollLeft = 0;
  let scrollTop = 0;

  function createZoomControls() {
    const existingControls = document.querySelector('.image-modal__controls');
    if (existingControls) existingControls.remove();

    const controls = document.createElement('div');
    controls.className = 'image-modal__controls';
    controls.innerHTML = `
      <button type="button" data-zoom="in" aria-label="Ampliar">+</button>
      <button type="button" data-zoom="reset" aria-label="Repor ampliação">1:1</button>
      <button type="button" data-zoom="out" aria-label="Reduzir">−</button>
    `;
    modal.appendChild(controls);

    controls.addEventListener('click', e => {
      const action = e.target.dataset.zoom;
      const img = modalContent.querySelector('img');
      if (!img) return;

      if (action === 'in' && currentZoom < 3) {
        currentZoom += 0.5;
      } else if (action === 'out' && currentZoom > 0.5) {
        currentZoom -= 0.5;
      } else if (action === 'reset') {
        currentZoom = 1;
      }

      img.style.transform = `scale(${currentZoom})`;
      img.classList.toggle('zoomed', currentZoom > 1);
      modalContent.style.overflow = currentZoom > 1 ? 'auto' : 'hidden';
    });
  }

  function openModal(html, hasZoom = false, trigger = document.activeElement) {
    if (!modal || !modalContent) return;
    lastModalTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    modalContent.innerHTML = html;
    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    currentZoom = 1;
    modal.querySelector('[data-modal-close]')?.focus();

    if (hasZoom) {
      createZoomControls();
      const img = modalContent.querySelector('img');
      if (img) {
        img.style.cursor = 'zoom-in';
        img.addEventListener('click', () => {
          if (currentZoom === 1) {
            currentZoom = 2;
            img.style.transform = `scale(${currentZoom})`;
            img.classList.add('zoomed');
            img.style.cursor = 'zoom-out';
            modalContent.style.overflow = 'auto';
          } else {
            currentZoom = 1;
            img.style.transform = 'scale(1)';
            img.classList.remove('zoomed');
            img.style.cursor = 'zoom-in';
            modalContent.style.overflow = 'hidden';
          }
        });

        modalContent.addEventListener('mousedown', e => {
          if (currentZoom > 1) {
            isDragging = true;
            startX = e.pageX - modalContent.offsetLeft;
            startY = e.pageY - modalContent.offsetTop;
            scrollLeft = modalContent.scrollLeft;
            scrollTop = modalContent.scrollTop;
            modalContent.style.cursor = 'grabbing';
          }
        });

        modalContent.addEventListener('mousemove', e => {
          if (!isDragging) return;
          e.preventDefault();
          const x = e.pageX - modalContent.offsetLeft;
          const y = e.pageY - modalContent.offsetTop;
          modalContent.scrollLeft = scrollLeft - (x - startX) * 1.5;
          modalContent.scrollTop = scrollTop - (y - startY) * 1.5;
        });

        modalContent.addEventListener('mouseup', () => {
          isDragging = false;
          modalContent.style.cursor = currentZoom > 1 ? 'grab' : 'default';
        });

        modalContent.addEventListener('mouseleave', () => {
          isDragging = false;
        });
      }
    } else {
      const existingControls = document.querySelector('.image-modal__controls');
      if (existingControls) existingControls.remove();
    }
  }

  function closeModal() {
    if (!modal || !modalContent) return;
    modal.classList.remove('is-open');

    const video = modalContent.querySelector('video');
    if (video) video.pause();

    const existingControls = document.querySelector('.image-modal__controls');
    if (existingControls) existingControls.remove();

    setTimeout(() => {
      modalContent.innerHTML = '';
      currentZoom = 1;
    }, 180);

    document.body.style.overflow = '';
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus({ preventScroll: true });
    }
  }

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (contactModal?.classList.contains('is-open')) {
      closeContactModal();
    } else if (modal?.classList.contains('is-open')) {
      closeModal();
    } else if (navLinks?.classList.contains('is-open')) {
      closeMobileMenu();
      toggle?.focus();
    }
  });

  document.querySelectorAll('[data-modal-close]').forEach(btn => {
    btn.addEventListener('click', closeModal);
  });

  modal?.querySelector('.image-modal__overlay')?.addEventListener('click', closeModal);

  document.querySelectorAll('[data-modal]').forEach(img => {
    img.style.cursor = 'zoom-in';

    img.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();

      const avif = img.dataset.fullAvif;
      const webp = img.dataset.fullWebp;
      const jpg = img.dataset.fullJpg;
      const alt = img.alt || '';

      openModal(`
        <picture>
          ${avif ? `<source type="image/avif" srcset="${avif}">` : ''}
          ${webp ? `<source type="image/webp" srcset="${webp}">` : ''}
          <img src="${jpg}" alt="${alt}" loading="eager" draggable="false">
        </picture>
      `, true, img);
    });
  });

  document.querySelectorAll('[data-modal-html]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();

      openModal(`
        <iframe
          src="${link.dataset.modalHtml}"
          style="width: 100%; height: 100%; border: none; background: #fff;"
          loading="lazy">
        </iframe>
      `, false, link);
    });
  });

  document.querySelectorAll('[data-video-modal]').forEach(video => {
    video.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();

      const src = video.dataset.videoSrc;
      if (!src) return;

      openModal(`
        <video
          src="${src}"
          controls
          autoplay
          style="max-width: 100%; max-height: 100%;">
        </video>
      `, false, video);
    });
  });

  /* =========================================================
     SMOOTH ANCHOR LINKS (ignore modal triggers)
  ========================================================= */
  document.querySelectorAll('a[href^="#"]:not([data-open-contact])').forEach(anchor => {
    anchor.addEventListener('click', e => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  /* =========================================================
     CURRENT YEAR FOR FOOTER
  ========================================================= */
  document.querySelectorAll('[data-year]').forEach(yearEl => {
    yearEl.textContent = String(new Date().getFullYear());
  });

  /* =========================================================
     THEME TOGGLE — Dark/Light Mode
  ========================================================= */
  const themeToggle = document.querySelector('.theme-toggle');
  const html = document.documentElement;

  const savedTheme = localStorage.getItem('clara-theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

  if (savedTheme === 'dark') {
    html.setAttribute('data-theme', 'dark');
  } else if (savedTheme === 'light') {
    html.removeAttribute('data-theme');
  } else if (systemPrefersDark) {
    html.setAttribute('data-theme', 'dark');
  }

  function updateToggleText() {
    const currentTheme = html.getAttribute('data-theme');
    if (themeToggle) {
      themeToggle.textContent = currentTheme === 'dark' ? 'light' : 'dark';
    }
  }
  updateToggleText();

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = html.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

      if (newTheme === 'light') {
        html.removeAttribute('data-theme');
      } else {
        html.setAttribute('data-theme', 'dark');
      }
      localStorage.setItem('clara-theme', newTheme);
      updateToggleText();
    });
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!localStorage.getItem('clara-theme')) {
      if (e.matches) {
        html.setAttribute('data-theme', 'dark');
      } else {
        html.removeAttribute('data-theme');
      }
      updateToggleText();
    }
  });
})();
