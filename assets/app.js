/* =========================================================
   CLARA — app.js
   Pure Vanilla JS · Accessible Modals · Conversion Helpers
========================================================= */

(function () {
  'use strict';

  /* =========================================================
     PURE VALIDATION & DIAGNOSTIC HELPERS (exported for unit testing)
  ========================================================= */
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function validateContactPayload(payload) {
    const mensagem = String(payload?.mensagem ?? '').trim();
    const email = String(payload?.email ?? '').trim();
    const requireConsent = Boolean(payload?.requireConsent);
    const consentimento = Boolean(payload?.consentimento);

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

    if (requireConsent && !consentimento) {
      return {
        valid: false,
        field: 'consentimento',
        message: 'Por favor, confirme que tomou conhecimento da Política de Privacidade antes de enviar.'
      };
    }

    return { valid: true, field: null, message: '' };
  }

  function parseFormspreeError(status, body) {
    const parts = [];
    if (body && typeof body === 'object') {
      if (typeof body.error === 'string' && body.error.trim()) {
        parts.push(body.error.trim());
      }
      if (Array.isArray(body.errors)) {
        body.errors.forEach(item => {
          if (typeof item === 'string' && item.trim()) {
            parts.push(item.trim());
          } else if (item && typeof item === 'object') {
            const msg = [item.field, item.message || item.code].filter(Boolean).join(': ');
            if (msg) parts.push(msg);
          }
        });
      }
    } else if (typeof body === 'string' && body.trim()) {
      parts.push(body.trim().slice(0, 200));
    }

    const detail = parts.join(' | ') || `HTTP ${status || 'desconhecido'}`;
    const isRecaptchaBlock = status === 403 && /recaptcha/i.test(detail);

    let userMessage =
      'Não foi possível enviar através do formulário neste momento. Por favor, escreva directamente para contacto@clarastudio.pt ou via WhatsApp.';

    if (status === 422) {
      userMessage =
        'Por favor, verifique o endereço de e-mail e os dados preenchidos antes de tentar novamente — ou escreva directamente para contacto@clarastudio.pt.';
    } else if (status === 429) {
      userMessage =
        'Demasiadas tentativas seguidas. Aguarde um momento ou escreva directamente para contacto@clarastudio.pt ou via WhatsApp.';
    } else if (isRecaptchaBlock || status === 404 || status === 403) {
      userMessage =
        'O envio automático do formulário está temporariamente indisponível. Por favor, escreva directamente para contacto@clarastudio.pt ou via WhatsApp.';
    }

    return {
      status,
      detail,
      isRecaptchaBlock,
      userMessage
    };
  }

  // Export pure helpers when loaded in Node test environment
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { validateContactPayload, parseFormspreeError };
    return;
  }

  const FOCUSABLE_SELECTOR =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([type="hidden"]):not([disabled]), [tabindex]:not([tabindex="-1"])';

  function trapFocusInContainer(container, event) {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      el => el.offsetParent !== null && !el.hasAttribute('aria-hidden')
    );
    if (!focusable.length) return;

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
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
     CONTACT MODAL & /contacto/ INLINE FOCUS
  ========================================================= */
  const contactModal = document.getElementById('contact-modal');
  const inlineContactForm = document.getElementById('contactForm');
  let lastContactTrigger = null;

  function openContactModal(trigger) {
    if (!contactModal) return false;
    closeMobileMenu();
    lastContactTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    contactModal.classList.add('is-open');
    contactModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    const firstField = contactModal.querySelector(
      'textarea, input:not([type="hidden"]):not([name="_gotcha"]), [data-contact-close]'
    );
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
      const href = trigger.getAttribute('href') || '';
      // On /contacto/, scroll smoothly to inline form and focus #mensagem instead of opening a duplicate modal
      if (inlineContactForm && (href === '#contacto' || href === '#contactForm')) {
        e.preventDefault();
        closeMobileMenu();
        const section = document.getElementById('contacto') || inlineContactForm;
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const messageField = document.getElementById('mensagem');
        if (messageField) {
          setTimeout(() => messageField.focus({ preventScroll: true }), 250);
        }
        return;
      }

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

    contactModal.addEventListener('keydown', e => {
      if (contactModal.classList.contains('is-open')) {
        trapFocusInContainer(contactModal, e);
      }
    });
  }

  /* =========================================================
     CONTACT FORM — Validation + Formspree AJAX + Diagnostics
  ========================================================= */
  document.querySelectorAll('form[data-contact-form]').forEach(form => {
    const statusEl = form.querySelector('[data-form-status]');
    const submitBtn = form.querySelector('button[type="submit"]');
    let isSubmitting = false;

    function setStatus(type, text) {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.className = `contact-form__status is-visible contact-form__status--${type}`;
    }

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (isSubmitting) return;

      const mensagemInput = form.querySelector('[name="mensagem"]');
      const emailInput = form.querySelector('[name="email"]');
      const nomeInput = form.querySelector('[name="nome"]');
      const consentInput = form.querySelector('[name="consentimento"]');
      const replyToInput = form.querySelector('[name="_replyto"]');
      const gotchaInput = form.querySelector('[name="_gotcha"]');

      const mensagem = String(mensagemInput?.value ?? '').trim();
      const email = String(emailInput?.value ?? '').trim();
      const nome = String(nomeInput?.value ?? '').trim();
      const requireConsent = Boolean(consentInput);
      const consentimento = Boolean(consentInput?.checked);

      const validation = validateContactPayload({
        mensagem,
        email,
        requireConsent,
        consentimento
      });

      if (!validation.valid) {
        setStatus('error', validation.message);
        if (validation.field === 'mensagem') mensagemInput?.focus();
        if (validation.field === 'email') emailInput?.focus();
        if (validation.field === 'consentimento') consentInput?.focus();
        return;
      }

      // Sync _replyto and ensure browser autofill on honeypot never silently drops human submissions
      if (replyToInput) replyToInput.value = email;
      if (gotchaInput && gotchaInput.value) {
        gotchaInput.value = '';
      }

      const formData = new FormData(form);
      formData.set('mensagem', mensagem);
      formData.set('email', email);
      formData.set('_replyto', email);
      if (nome) {
        formData.set('nome', nome);
      } else {
        formData.delete('nome');
      }
      if (requireConsent) {
        formData.set('consentimento', 'aceite');
      }
      formData.set('_gotcha', '');
      formData.set('pagina', window.location.pathname || '/');

      const originalLabel = submitBtn ? submitBtn.textContent.trim() : 'enviar pedido';
      isSubmitting = true;
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'a enviar…';
      }

      const controller = typeof AbortController === 'function' ? new AbortController() : null;
      const timeoutId = controller ? setTimeout(() => controller.abort(), 15000) : null;

      try {
        const response = await fetch(form.action, {
          method: 'POST',
          body: formData,
          headers: { Accept: 'application/json' },
          signal: controller ? controller.signal : undefined
        });

        let payload = null;
        const contentType = response.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          payload = await response.json().catch(() => null);
        } else {
          const textBody = await response.text().catch(() => '');
          if (textBody) {
            try {
              payload = JSON.parse(textBody);
            } catch (_parseErr) {
              payload = textBody;
            }
          }
        }

        if (response.ok) {
          form.reset();
          if (replyToInput) replyToInput.value = '';
          setStatus(
            'success',
            'Mensagem recebida. Responderemos com uma proposta inicial em menos de 24 horas úteis.'
          );
        } else {
          const parsedError = parseFormspreeError(response.status, payload);
          console.error('[Clara Contact Form] Erro Formspree:', {
            status: response.status,
            endpoint: form.action,
            detail: parsedError.detail,
            raw: payload
          });
          setStatus('error', parsedError.userMessage);
        }
      } catch (err) {
        const isTimeout = err && err.name === 'AbortError';
        console.error('[Clara Contact Form] Falha de ligação ao enviar:', {
          endpoint: form.action,
          timeout: Boolean(isTimeout),
          error: err
        });
        setStatus(
          'error',
          isTimeout
            ? 'O envio demorou demasiado tempo. Por favor, escreva directamente para contacto@clarastudio.pt ou via WhatsApp.'
            : 'Falha de ligação ao enviar. Por favor, escreva directamente para contacto@clarastudio.pt ou via WhatsApp.'
        );
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        isSubmitting = false;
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
     STATIC MEDIA GRACEFUL FALLBACK (for upcoming screenshots)
  ========================================================= */
  document.querySelectorAll('[data-media-img]').forEach(img => {
    const frame = img.closest('.media-frame');
    if (!frame) return;

    const markFallback = () => {
      frame.classList.add('is-fallback');
    };

    img.addEventListener('error', markFallback);
    if (img.complete && img.naturalWidth === 0) {
      markFallback();
    }
  });

  /* =========================================================
     MEDIA / IMAGE MODAL WITH ZOOM — Leak-free single listeners
  ========================================================= */
  const modal = document.querySelector('.image-modal');
  const modalContent = modal?.querySelector('.image-modal__content');
  let currentZoom = 1;
  let maxZoom = 2.5;
  let currentNaturalWidth = 0;
  let currentNaturalHeight = 0;
  let lastModalTrigger = null;
  let isDragging = false;
  let startX = 0;
  let startY = 0;
  let scrollLeft = 0;
  let scrollTop = 0;

  // Bind pan/drag listeners ONCE outside openModal() to prevent memory leaks
  if (modalContent) {
    modalContent.addEventListener('mousedown', e => {
      if (currentZoom <= 1) return;
      isDragging = true;
      startX = e.pageX - modalContent.offsetLeft;
      startY = e.pageY - modalContent.offsetTop;
      scrollLeft = modalContent.scrollLeft;
      scrollTop = modalContent.scrollTop;
      modalContent.style.cursor = 'grabbing';
    });

    modalContent.addEventListener('mousemove', e => {
      if (!isDragging || currentZoom <= 1) return;
      e.preventDefault();
      const x = e.pageX - modalContent.offsetLeft;
      const y = e.pageY - modalContent.offsetTop;
      modalContent.scrollLeft = scrollLeft - (x - startX) * 1.5;
      modalContent.scrollTop = scrollTop - (y - startY) * 1.5;
    });

    const stopDragging = () => {
      if (!isDragging) return;
      isDragging = false;
      modalContent.style.cursor = currentZoom > 1 ? 'grab' : 'default';
    };

    modalContent.addEventListener('mouseup', stopDragging);
    modalContent.addEventListener('mouseleave', stopDragging);
  }

  function updateModalControlsState() {
    if (!modal) return;
    const zoomInBtn = modal.querySelector('[data-zoom="in"]');
    const zoomOutBtn = modal.querySelector('[data-zoom="out"]');
    const metaEl = modal.querySelector('.image-modal__meta');

    if (zoomInBtn) zoomInBtn.disabled = currentZoom >= maxZoom - 0.01;
    if (zoomOutBtn) zoomOutBtn.disabled = currentZoom <= 0.75 + 0.01;

    if (metaEl && currentNaturalWidth > 0 && currentNaturalHeight > 0) {
      const dims = `${currentNaturalWidth} × ${currentNaturalHeight} px`;
      const pct = `${Math.round(currentZoom * 100)}%`;
      if (currentNaturalHeight > currentNaturalWidth * 1.8) {
        metaEl.textContent = `${dims} · deslocar para ver completo (${pct})`;
      } else if (currentNaturalWidth <= 1280) {
        metaEl.textContent = `${dims} · resolução nativa (${pct})`;
      } else {
        metaEl.textContent = `${dims} · ${pct}`;
      }
    }
  }

  function applyZoom(img, zoomValue) {
    const clamped = Math.max(0.75, Math.min(maxZoom, zoomValue));
    currentZoom = Number(clamped.toFixed(2));
    const isTall = Boolean(modalContent?.classList.contains('is-tall-scroll'));
    const baseW = img.offsetWidth || currentNaturalWidth;
    const baseH = img.offsetHeight || currentNaturalHeight;
    const overflowsViewport = Boolean(
      modalContent &&
      currentZoom > 1 &&
      !isTall &&
      (baseW * currentZoom > modalContent.clientWidth - 32 ||
       baseH * currentZoom > modalContent.clientHeight - 32)
    );
    img.style.transform = currentZoom === 1 ? '' : `scale(${currentZoom})`;
    img.style.transformOrigin = overflowsViewport
      ? 'top left'
      : (isTall ? 'top center' : 'center center');
    img.classList.toggle('zoomed', currentZoom > 1);
    img.style.cursor = currentZoom > 1 ? 'zoom-out' : (maxZoom > 1 ? 'zoom-in' : 'default');
    if (modalContent) {
      modalContent.classList.toggle('is-zoomed', overflowsViewport);
      modalContent.style.overflow = currentZoom > 1 || isTall ? 'auto' : 'hidden';
      modalContent.style.cursor = overflowsViewport || (isTall && currentZoom > 1) ? 'grab' : 'default';
    }
    updateModalControlsState();
  }

  function createZoomControls() {
    if (!modal || !modalContent) return;
    const existingControls = modal.querySelector('.image-modal__controls');
    if (existingControls) existingControls.remove();

    const controls = document.createElement('div');
    controls.className = 'image-modal__controls';
    controls.innerHTML = `
      <button type="button" data-zoom="in" aria-label="Ampliar">+</button>
      <button type="button" data-zoom="reset" aria-label="Repor ampliação">1:1</button>
      <button type="button" data-zoom="out" aria-label="Reduzir">−</button>
      <span class="image-modal__meta" aria-live="polite">100%</span>
    `;
    modal.appendChild(controls);

    controls.addEventListener('click', e => {
      const target = e.target;
      if (!(target instanceof HTMLElement)) return;
      const action = target.dataset.zoom;
      const img = modalContent.querySelector('img');
      if (!img) return;

      const step = maxZoom <= 1.25 ? 0.25 : 0.5;
      if (action === 'in' && currentZoom < maxZoom) {
        applyZoom(img, currentZoom + step);
      } else if (action === 'out' && currentZoom > 0.75) {
        applyZoom(img, currentZoom - step);
      } else if (action === 'reset') {
        applyZoom(img, 1);
      }
    });
  }

  function configureModalImageBounds(img) {
    if (!modalContent) return;
    const natW = img.naturalWidth || 0;
    const natH = img.naturalHeight || 0;
    currentNaturalWidth = natW;
    currentNaturalHeight = natH;

    const isTallPage = natW > 0 && natH > natW * 1.8;
    modalContent.classList.toggle('is-tall-scroll', isTallPage);

    if (natW > 0 && natH > 0) {
      if (isTallPage) {
        maxZoom = natW <= 1280 ? 1.25 : 1.5;
        img.style.maxWidth = `min(100%, ${natW}px)`;
        img.style.maxHeight = 'none';
        modalContent.style.overflow = 'auto';
        modalContent.scrollTop = 0;
        modalContent.scrollLeft = 0;
      } else if (natW <= 1280) {
        // Never upscale <=1280px screenshots beyond native dimensions at 1:1; keep max zoom tightly capped
        maxZoom = 1.25;
        img.style.maxWidth = `min(100%, ${natW}px)`;
        img.style.maxHeight = `min(100%, ${natH}px)`;
      } else {
        maxZoom = 2;
        img.style.maxWidth = `min(100%, ${natW}px)`;
        img.style.maxHeight = `min(100%, ${natH}px)`;
      }
    } else {
      maxZoom = 1.5;
    }

    applyZoom(img, 1);
  }

  function openModal(html, hasZoom = false, trigger = document.activeElement) {
    if (!modal || !modalContent) return;
    lastModalTrigger = trigger instanceof HTMLElement ? trigger : document.activeElement;
    modalContent.innerHTML = html;
    modalContent.classList.remove('is-tall-scroll', 'is-zoomed');
    modalContent.style.overflow = 'hidden';
    modalContent.style.cursor = 'default';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    currentZoom = 1;
    maxZoom = 2;
    currentNaturalWidth = 0;
    currentNaturalHeight = 0;
    isDragging = false;
    modal.querySelector('[data-modal-close]')?.focus();

    if (hasZoom) {
      createZoomControls();
      const img = modalContent.querySelector('img');
      if (img) {
        if (img.complete && img.naturalWidth > 0) {
          configureModalImageBounds(img);
        } else {
          img.addEventListener('load', () => configureModalImageBounds(img), { once: true });
        }
        img.addEventListener('click', () => {
          const targetZoom = currentZoom === 1 ? Math.min(maxZoom, 1.5) : 1;
          applyZoom(img, targetZoom);
        });
      }
    } else {
      const existingControls = modal.querySelector('.image-modal__controls');
      if (existingControls) existingControls.remove();
    }
  }

  function closeModal() {
    if (!modal || !modalContent || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');

    const existingControls = modal.querySelector('.image-modal__controls');
    if (existingControls) existingControls.remove();

    isDragging = false;
    currentZoom = 1;
    currentNaturalWidth = 0;
    currentNaturalHeight = 0;
    modalContent.classList.remove('is-tall-scroll', 'is-zoomed');
    modalContent.style.overflow = 'hidden';
    modalContent.style.cursor = 'default';

    setTimeout(() => {
      modalContent.innerHTML = '';
    }, 180);

    document.body.style.overflow = '';
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus({ preventScroll: true });
    }
  }

  if (modal) {
    modal.addEventListener('keydown', e => {
      if (modal.classList.contains('is-open')) {
        trapFocusInContainer(modal, e);
      }
    });

    modal.querySelectorAll('[data-modal-close]').forEach(btn => {
      btn.addEventListener('click', closeModal);
    });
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

  document.querySelectorAll('[data-modal]').forEach(img => {
    img.addEventListener('click', e => {
      if (img.closest('.media-frame.is-fallback')) return;
      e.preventDefault();
      e.stopPropagation();

      const avif = img.dataset.fullAvif;
      const webp = img.dataset.fullWebp;
      const jpg = img.dataset.fullJpg || img.getAttribute('src');
      const alt = img.alt || '';
      if (!jpg) return;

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

      const src = link.dataset.modalHtml;
      if (!src) return;

      openModal(`
        <iframe
          src="${src}"
          title="${link.getAttribute('data-modal-title') || 'Pré-visualização interactiva'}"
          loading="lazy">
        </iframe>
      `, false, link);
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
     THEME TOGGLE — Modo claro / escuro
  ========================================================= */
  const themeToggle = document.querySelector('.theme-toggle');
  const html = document.documentElement;

  function readSavedTheme() {
    try {
      return localStorage.getItem('clara-theme');
    } catch (_err) {
      return null;
    }
  }

  function writeSavedTheme(theme) {
    try {
      localStorage.setItem('clara-theme', theme);
    } catch (_err) {
      // Ignore storage restrictions
    }
  }

  const savedTheme = readSavedTheme();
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
      themeToggle.textContent = currentTheme === 'dark' ? 'claro' : 'escuro';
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
      writeSavedTheme(newTheme);
      updateToggleText();
    });
  }

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    if (!readSavedTheme()) {
      if (e.matches) {
        html.setAttribute('data-theme', 'dark');
      } else {
        html.removeAttribute('data-theme');
      }
      updateToggleText();
    }
  });

  /* =========================================================
     SUBTLE EDITORIAL REVEAL — Fail-safe, reduced-motion aware
  ========================================================= */
  const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (revealNodes.length && !prefersReducedMotion && 'IntersectionObserver' in window) {
    const pendingNodes = revealNodes.filter(el => el.getBoundingClientRect().top > window.innerHeight * 0.96);

    if (pendingNodes.length) {
      html.classList.add('js-reveal');
      pendingNodes.forEach(el => el.classList.add('reveal-pending'));

      const revealElement = el => {
        el.classList.remove('reveal-pending');
        el.classList.add('is-revealed');
      };

      const observer = new IntersectionObserver(
        entries => {
          entries.forEach(entry => {
            if (entry.isIntersecting) {
              revealElement(entry.target);
              observer.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.05, rootMargin: '0px 0px -32px 0px' }
      );

      pendingNodes.forEach(el => observer.observe(el));

      // Safety fallback: reveal elements that pass above or near viewport on fast scroll / anchor jump
      const revealVisibleFallback = () => {
        pendingNodes.forEach(el => {
          if (!el.classList.contains('reveal-pending')) return;
          if (el.getBoundingClientRect().top <= window.innerHeight * 1.05) {
            revealElement(el);
            observer.unobserve(el);
          }
        });
      };

      window.addEventListener('scroll', revealVisibleFallback, { passive: true });
      window.addEventListener('hashchange', revealVisibleFallback);
      setTimeout(() => {
        pendingNodes.forEach(el => {
          if (el.classList.contains('reveal-pending') && el.getBoundingClientRect().top <= window.innerHeight * 1.1) {
            revealElement(el);
            observer.unobserve(el);
          }
        });
      }, 900);
    }
  }
})();
