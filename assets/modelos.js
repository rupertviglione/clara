/* =========================================================
   CLARA — modelos.js
   Internal Operational Kit (Proposta, Briefing, Checklist)
   100% Vanilla JS · LocalStorage only · A4 Print-Ready
========================================================= */

(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    window.ClaraModelos = api;
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => api.initKit());
    } else {
      api.initKit();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'clara_operational_kit_v1';

  /* ---------------------------------------------------------
     PURE HELPERS (Unit-testable without DOM)
  --------------------------------------------------------- */
  function formatDatePT(date) {
    const d = date instanceof Date ? date : new Date();
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
  }

  function buildProposalRef(date, seq) {
    const d = date instanceof Date ? date : new Date();
    const num = String(Number(seq) > 0 ? Math.floor(Number(seq)) : 1).padStart(3, '0');
    return `CL-${d.getFullYear()}-${num}`;
  }

  function formatEuroPT(value) {
    const num = Number.isFinite(Number(value)) ? Number(value) : 0;
    const fixed = num.toFixed(2);
    const [intPart, decPart] = fixed.split('.');
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${grouped},${decPart} €`;
  }

  function computeBudgetTotals(rows, options) {
    const safeRows = Array.isArray(rows) ? rows : [];
    let total = 0;
    const normalizedRows = safeRows.map(row => {
      const qty = Math.max(0, Number(row?.qty) || 0);
      const unitPrice = Math.max(0, Number(row?.unitPrice) || 0);
      const subtotal = Number((qty * unitPrice).toFixed(2));
      total += subtotal;
      return {
        desc: String(row?.desc ?? ''),
        qty,
        unitPrice,
        subtotal
      };
    });
    total = Number(total.toFixed(2));
    const halfAdjudicacao = Number((total / 2).toFixed(2));
    const halfEntrega = Number((total - halfAdjudicacao).toFixed(2));

    const opts = options || {};
    const retainerAmount = Math.max(0, Number(opts.retainerAmount) || 0);

    return {
      rows: normalizedRows,
      total,
      totalFormatted: formatEuroPT(total),
      halfAdjudicacao,
      halfEntrega,
      halfAdjudicacaoFormatted: formatEuroPT(halfAdjudicacao),
      halfEntregaFormatted: formatEuroPT(halfEntrega),
      retainerFormatted: formatEuroPT(retainerAmount)
    };
  }

  function computeChecklistStats(checksMap, totalCount) {
    const entries = checksMap && typeof checksMap === 'object' ? Object.values(checksMap) : [];
    const done = entries.filter(Boolean).length;
    const total = Math.max(done, Number(totalCount) || 0);
    return {
      done,
      total,
      label: `${done} / ${total} concluídos`
    };
  }

  function getProposalPresets() {
    return {
      website: {
        projectTitle: 'Website Institucional & Presença Digital',
        context:
          'Criação ou reestruturação do website institucional com foco em clareza de posicionamento, carregamento rápido em telemóvel e computador e percurso directo até ao contacto comercial.',
        scope:
          '— Diagnóstico de estrutura, mensagens principais e percurso do utilizador\n' +
          '— Design editorial à medida (telemóvel e computador) alinhado com a identidade da marca\n' +
          '— Desenvolvimento limpo e rápido sem templates nem plugins pesados\n' +
          '— Formulário de contacto com alertas directos, e-mail clicável e WhatsApp opcional\n' +
          '— SEO técnico de base (metadados, Open Graph, sitemap.xml, robots.txt e dados estruturados)\n' +
          '— Publicação em produção, configuração de domínio/HTTPS e testes finais',
        rows: [
          { desc: 'Diagnóstico, arquitectura de informação e design editorial responsivo', qty: 1, unitPrice: 350 },
          { desc: 'Desenvolvimento front-end à medida, formulários e SEO técnico de base', qty: 1, unitPrice: 500 },
          { desc: 'Configuração de domínio, HTTPS, testes reais e publicação em produção', qty: 1, unitPrice: 100 }
        ],
        retainerAmount: 65,
        retainerDesc: 'Alojamento, segurança, backups e pequenas actualizações de conteúdo',
        timeline: 'Entrega típica: 2 semanas após adjudicação e recepção dos conteúdos base.',
        notes:
          'Esta proposta é válida por 15 dias a contar da data de emissão. O código-fonte, o domínio e todos os acessos ficam integralmente em nome do cliente.'
      },
      ecommerce: {
        projectTitle: 'Loja Online à Medida & Backoffice Dedicado',
        context:
          'Desenvolvimento de loja online rápida e autónoma com painel de gestão privado, pensada para simplificar o catálogo, reduzir abandonos em telemóvel e eliminar a dependência de dezenas de plugins frágeis.',
        scope:
          '— Arquitectura de catálogo com variantes (tamanhos, medidas, personalizações e stock)\n' +
          '— Design editorial e experiência de compra optimizada para telemóvel e computador\n' +
          '— Integração de pagamentos (Stripe com Cartão/MB WAY) e transferência bancária\n' +
          '— Backoffice dedicado para gestão diária de produtos, encomendas, stock e modelos de e-mail\n' +
          '— SEO técnico de produto, desempenho optimizado e testes ponta-a-ponta\n' +
          '— Publicação em produção e sessão de formação directa para a equipa',
        rows: [
          { desc: 'Arquitectura de loja, UX de checkout e design editorial responsivo', qty: 1, unitPrice: 650 },
          { desc: 'Desenvolvimento da loja online, variantes e integração de pagamentos (Stripe/MB WAY)', qty: 1, unitPrice: 950 },
          { desc: 'Backoffice privado (produtos, stock, encomendas e e-mails) + lançamento e formação', qty: 1, unitPrice: 600 }
        ],
        retainerAmount: 95,
        retainerDesc: 'Alojamento, monitorização, segurança, backups e pequenas evoluções',
        timeline: 'Entrega típica: 3 a 4 semanas após adjudicação e validação da estrutura de catálogo.',
        notes:
          'Esta proposta é válida por 15 dias a contar da data de emissão. Os acessos, dados de clientes, contas de pagamento e código ficam integralmente em nome do cliente.'
      },
      ai: {
        projectTitle: 'Aplicação Web à Medida & Automação com IA',
        context:
          'Concepção e desenvolvimento de ferramenta web privada ou fluxo automatizado com inteligência artificial, desenhado à medida dos processos reais da equipa com foco em velocidade, fiabilidade e privacidade.',
        scope:
          '— Levantamento técnico de fluxos internos, permissões e requisitos de privacidade\n' +
          '— Arquitectura de dados, interface de operação limpa e protótipo funcional validado\n' +
          '— Integração de modelos de IA (voz, texto, pesquisa ou documentos) e APIs externas\n' +
          '— Exportação de relatórios estruturados e controlo de acessos por equipa\n' +
          '— Testes em ambiente real, publicação segura e acompanhamento de arranque',
        rows: [
          { desc: 'Fase 1 · Diagnóstico técnico, arquitectura de dados e protótipo validado', qty: 1, unitPrice: 800 },
          { desc: 'Fase 2 · Desenvolvimento da aplicação web, autenticação e integrações IA / APIs', qty: 1, unitPrice: 1800 },
          { desc: 'Fase 3 · Testes em produção, documentação técnica e sessão de entrega', qty: 1, unitPrice: 400 }
        ],
        retainerAmount: 140,
        retainerDesc: 'Infraestrutura, monitorização, segurança, backups e evolução contínua',
        timeline: 'Entregas semanais testáveis; calendário fechado após conclusão da Fase 1.',
        notes:
          'Proposta indicativa sujeita a fecho de âmbito técnico (validade de 15 dias). Custos variáveis de APIs externas de IA são facturados directamente na conta do cliente.'
      },
      clear: {
        projectTitle: '',
        context: '',
        scope: '',
        rows: [{ desc: '', qty: 1, unitPrice: 0 }],
        retainerAmount: 0,
        retainerDesc: '',
        timeline: '',
        notes: 'Esta proposta é válida por 15 dias a contar da data de emissão.'
      }
    };
  }

  function createDefaultState(now) {
    const today = formatDatePT(now || new Date());
    const preset = getProposalPresets().website;
    return {
      activeTab: 'proposta',
      activePreset: 'website',
      prop: {
        ref: buildProposalRef(now || new Date(), 1),
        date: today,
        validity: '15 dias',
        clientCompany: '',
        clientName: '',
        clientContact: '',
        projectTitle: preset.projectTitle,
        context: preset.context,
        scope: preset.scope,
        rows: preset.rows.map(r => ({ ...r })),
        taxNote: 'Valores em euros. Isento de IVA ao abrigo do art.º 53.º do CIVA (ou acresce IVA à taxa legal em vigor).',
        split5050: true,
        paymentCustom: '',
        includeRetainer: true,
        retainerAmount: preset.retainerAmount,
        retainerDesc: preset.retainerDesc,
        timeline: preset.timeline,
        notes: preset.notes
      },
      brief: {
        date: today,
        channel: 'Chamada / Reunião',
        company: '',
        person: '',
        contact: '',
        url: '',
        business: '',
        problem: '',
        audience: '',
        references: '',
        features: '',
        budgetTime: '',
        nextSteps: ''
      },
      check: {
        date: today,
        project: '',
        domain: '',
        owner: '',
        launchDate: '',
        items: {},
        notes: ''
      }
    };
  }

  /* ---------------------------------------------------------
     DOM CONTROLLER
  --------------------------------------------------------- */
  function initKit() {
    if (!document.body.classList.contains('modelos-body')) return;

    const statusEl = document.getElementById('kit-save-status');
    const confirmBar = document.getElementById('kit-reset-confirm');
    const budgetTbody = document.getElementById('budget-rows');
    const budgetTotalEl = document.getElementById('budget-total');
    const splitCheckbox = document.getElementById('prop-split-5050');
    const customPaymentWrap = document.getElementById('prop-custom-payment-wrap');
    const customPaymentInput = document.getElementById('prop-payment-custom');
    const paymentSummaryEl = document.getElementById('prop-payment-summary');
    const retainerCheckbox = document.getElementById('prop-include-retainer');
    const retainerFieldsWrap = document.getElementById('prop-retainer-fields');
    const retainerAmountInput = document.getElementById('prop-retainer-amount');
    const retainerDescInput = document.getElementById('prop-retainer-desc');
    const retainerSummaryRow = document.getElementById('prop-retainer-summary-row');
    const retainerSummaryEl = document.getElementById('prop-retainer-summary');
    const checkProgressEl = document.getElementById('check-progress');

    let state = loadState();
    let saveDebounce = null;

    function loadState() {
      const defaults = createDefaultState();
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return defaults;
        return {
          activeTab: ['proposta', 'briefing', 'checklist'].includes(parsed.activeTab)
            ? parsed.activeTab
            : defaults.activeTab,
          activePreset: typeof parsed.activePreset === 'string' ? parsed.activePreset : defaults.activePreset,
          prop: {
            ...defaults.prop,
            ...(parsed.prop || {}),
            rows: Array.isArray(parsed.prop?.rows) && parsed.prop.rows.length
              ? parsed.prop.rows
              : defaults.prop.rows
          },
          brief: { ...defaults.brief, ...(parsed.brief || {}) },
          check: {
            ...defaults.check,
            ...(parsed.check || {}),
            items: parsed.check?.items && typeof parsed.check.items === 'object' ? parsed.check.items : {}
          }
        };
      } catch (_err) {
        return defaults;
      }
    }

    function persistState(explicitLabel) {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        if (statusEl) {
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, '0');
          const mm = String(now.getMinutes()).padStart(2, '0');
          statusEl.dataset.state = 'saved';
          statusEl.textContent = explicitLabel
            ? `${explicitLabel} · ${hh}:${mm}`
            : `Guardado localmente · ${hh}:${mm}`;
        }
      } catch (_err) {
        if (statusEl) {
          statusEl.dataset.state = 'error';
          statusEl.textContent = 'Não foi possível guardar no dispositivo';
        }
      }
    }

    function scheduleAutoSave() {
      clearTimeout(saveDebounce);
      saveDebounce = setTimeout(() => persistState(), 300);
    }

    function syncTextarea(ta) {
      if (!ta) return;
      ta.style.height = 'auto';
      ta.style.height = `${Math.max(ta.scrollHeight, 72)}px`;
      const mirrorId = ta.getAttribute('data-mirror');
      if (mirrorId) {
        const mirror = document.getElementById(mirrorId);
        if (mirror) {
          mirror.textContent = ta.value.trim() ? ta.value : '—';
        }
      }
    }

    function setByPath(obj, path, value) {
      const parts = path.split('.');
      if (parts.length !== 2) return;
      const [section, key] = parts;
      if (!obj[section]) obj[section] = {};
      obj[section][key] = value;
    }

    function getByPath(obj, path) {
      const parts = path.split('.');
      if (parts.length !== 2) return '';
      return obj[parts[0]]?.[parts[1]] ?? '';
    }

    function renderBudgetTable() {
      if (!budgetTbody) return;
      budgetTbody.innerHTML = '';

      state.prop.rows.forEach((row, index) => {
        const tr = document.createElement('tr');
        const subtotal = formatEuroPT((Number(row.qty) || 0) * (Number(row.unitPrice) || 0));

        const tdDesc = document.createElement('td');
        const inputDesc = document.createElement('textarea');
        inputDesc.rows = 1;
        inputDesc.className = 'budget-desc-input';
        inputDesc.value = row.desc || '';
        inputDesc.placeholder = 'Descrição do entregável ou fase';
        inputDesc.setAttribute('aria-label', `Descrição da linha ${index + 1}`);

        const mirrorDesc = document.createElement('div');
        mirrorDesc.className = 'print-mirror budget-desc-print';
        mirrorDesc.setAttribute('aria-hidden', 'true');
        mirrorDesc.textContent = row.desc || '—';

        const syncRowDesc = () => {
          inputDesc.style.height = 'auto';
          inputDesc.style.height = `${Math.max(inputDesc.scrollHeight, 28)}px`;
          mirrorDesc.textContent = inputDesc.value.trim() ? inputDesc.value : '—';
        };

        inputDesc.addEventListener('input', () => {
          state.prop.rows[index].desc = inputDesc.value;
          syncRowDesc();
          scheduleAutoSave();
        });
        tdDesc.append(inputDesc, mirrorDesc);
        requestAnimationFrame(syncRowDesc);

        const tdQty = document.createElement('td');
        tdQty.className = 'num';
        const inputQty = document.createElement('input');
        inputQty.type = 'number';
        inputQty.min = '0';
        inputQty.step = '1';
        inputQty.className = 'budget-num-input budget-num-input--qty';
        inputQty.value = String(row.qty ?? 1);
        inputQty.setAttribute('aria-label', `Quantidade da linha ${index + 1}`);
        tdQty.appendChild(inputQty);

        const tdUnit = document.createElement('td');
        tdUnit.className = 'num';
        const inputUnit = document.createElement('input');
        inputUnit.type = 'number';
        inputUnit.min = '0';
        inputUnit.step = '10';
        inputUnit.className = 'budget-num-input';
        inputUnit.value = String(row.unitPrice ?? 0);
        inputUnit.setAttribute('aria-label', `Valor unitário da linha ${index + 1}`);
        tdUnit.appendChild(inputUnit);

        const tdSub = document.createElement('td');
        tdSub.className = 'num budget-subtotal';
        tdSub.textContent = subtotal;

        const updateRowNumbers = () => {
          const q = Math.max(0, Number(inputQty.value) || 0);
          const u = Math.max(0, Number(inputUnit.value) || 0);
          state.prop.rows[index].qty = q;
          state.prop.rows[index].unitPrice = u;
          tdSub.textContent = formatEuroPT(q * u);
          updateTotalsUI();
          scheduleAutoSave();
        };

        inputQty.addEventListener('input', updateRowNumbers);
        inputUnit.addEventListener('input', updateRowNumbers);

        const tdAction = document.createElement('td');
        tdAction.className = 'budget-col-action no-print';
        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'budget-remove-btn';
        btnDel.textContent = '×';
        btnDel.setAttribute('aria-label', `Remover linha ${index + 1}`);
        btnDel.addEventListener('click', () => {
          if (state.prop.rows.length <= 1) {
            state.prop.rows = [{ desc: '', qty: 1, unitPrice: 0 }];
          } else {
            state.prop.rows.splice(index, 1);
          }
          renderBudgetTable();
          updateTotalsUI();
          scheduleAutoSave();
        });
        tdAction.appendChild(btnDel);

        tr.append(tdDesc, tdQty, tdUnit, tdSub, tdAction);
        budgetTbody.appendChild(tr);
      });

      updateTotalsUI();
    }

    function updateTotalsUI() {
      const calc = computeBudgetTotals(state.prop.rows, {
        retainerAmount: state.prop.retainerAmount
      });

      if (budgetTotalEl) {
        budgetTotalEl.textContent = calc.totalFormatted;
      }

      const is5050 = Boolean(state.prop.split5050);
      if (customPaymentWrap) customPaymentWrap.hidden = is5050;
      if (paymentSummaryEl) {
        if (is5050) {
          paymentSummaryEl.textContent =
            `50% na adjudicação (${calc.halfAdjudicacaoFormatted}) · 50% na entrega final (${calc.halfEntregaFormatted}).`;
        } else {
          const customText = (state.prop.paymentCustom || '').trim();
          paymentSummaryEl.textContent = customText || 'A acordar na adjudicação do projecto.';
        }
      }

      const hasRetainer = Boolean(state.prop.includeRetainer);
      if (retainerFieldsWrap) retainerFieldsWrap.hidden = !hasRetainer;
      if (retainerSummaryRow) retainerSummaryRow.hidden = !hasRetainer;
      if (retainerSummaryEl && hasRetainer) {
        const desc = (state.prop.retainerDesc || '').trim();
        retainerSummaryEl.textContent = desc
          ? `${calc.retainerFormatted} / mês (sem fidelização) — ${desc}.`
          : `${calc.retainerFormatted} / mês (sem fidelização).`;
      }
    }

    function updateChecklistUI() {
      const checkboxes = Array.from(document.querySelectorAll('[data-check]'));
      checkboxes.forEach(cb => {
        const key = cb.getAttribute('data-check');
        const checked = Boolean(state.check.items[key]);
        cb.checked = checked;
        cb.closest('.checklist-item')?.classList.toggle('is-checked', checked);
      });
      if (checkProgressEl) {
        const stats = computeChecklistStats(state.check.items, checkboxes.length);
        checkProgressEl.textContent = stats.label;
      }
    }

    function setActiveTab(tabName) {
      state.activeTab = tabName;
      document.querySelectorAll('[data-kit-tab]').forEach(btn => {
        const isCurrent = btn.getAttribute('data-kit-tab') === tabName;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
      });
      document.querySelectorAll('.kit-panel').forEach(panel => {
        const isCurrent = panel.id === `panel-${tabName}`;
        panel.classList.toggle('is-active', isCurrent);
        panel.hidden = !isCurrent;
      });
      // Re-measure textareas now visible in the active panel
      document.querySelectorAll(`#panel-${tabName} textarea.doc-textarea`).forEach(syncTextarea);
      if (confirmBar) confirmBar.hidden = true;
      scheduleAutoSave();
    }

    function syncPresetButtons() {
      document.querySelectorAll('[data-preset]').forEach(btn => {
        btn.classList.toggle('is-selected', btn.getAttribute('data-preset') === state.activePreset);
      });
    }

    function applyPreset(presetKey) {
      const presets = getProposalPresets();
      const chosen = presets[presetKey];
      if (!chosen) return;
      state.activePreset = presetKey;
      state.prop.projectTitle = chosen.projectTitle;
      state.prop.context = chosen.context;
      state.prop.scope = chosen.scope;
      state.prop.rows = chosen.rows.map(r => ({ ...r }));
      state.prop.retainerAmount = chosen.retainerAmount;
      state.prop.retainerDesc = chosen.retainerDesc;
      state.prop.includeRetainer = presetKey !== 'clear';
      state.prop.timeline = chosen.timeline;
      state.prop.notes = chosen.notes;
      hydrateUI();
      persistState('Modelo aplicado');
    }

    function hydrateUI() {
      document.querySelectorAll('[data-field]').forEach(el => {
        const path = el.getAttribute('data-field');
        el.value = getByPath(state, path);
        if (el.tagName === 'TEXTAREA') {
          syncTextarea(el);
        }
      });

      if (splitCheckbox) splitCheckbox.checked = Boolean(state.prop.split5050);
      if (retainerCheckbox) retainerCheckbox.checked = Boolean(state.prop.includeRetainer);
      if (retainerAmountInput) retainerAmountInput.value = String(state.prop.retainerAmount ?? 0);
      if (retainerDescInput) retainerDescInput.value = state.prop.retainerDesc || '';

      renderBudgetTable();
      updateChecklistUI();
      syncPresetButtons();
      setActiveTab(state.activeTab);
    }

    // Bind generic fields
    document.querySelectorAll('[data-field]').forEach(el => {
      const path = el.getAttribute('data-field');
      el.addEventListener('input', () => {
        setByPath(state, path, el.value);
        if (el.tagName === 'TEXTAREA') {
          syncTextarea(el);
        }
        if (path === 'prop.paymentCustom') {
          updateTotalsUI();
        }
        scheduleAutoSave();
      });
    });

    // Bind condition toggles
    if (splitCheckbox) {
      splitCheckbox.addEventListener('change', () => {
        state.prop.split5050 = splitCheckbox.checked;
        updateTotalsUI();
        scheduleAutoSave();
      });
    }

    if (retainerCheckbox) {
      retainerCheckbox.addEventListener('change', () => {
        state.prop.includeRetainer = retainerCheckbox.checked;
        updateTotalsUI();
        scheduleAutoSave();
      });
    }

    if (retainerAmountInput) {
      retainerAmountInput.addEventListener('input', () => {
        state.prop.retainerAmount = Math.max(0, Number(retainerAmountInput.value) || 0);
        updateTotalsUI();
        scheduleAutoSave();
      });
    }

    if (retainerDescInput) {
      retainerDescInput.addEventListener('input', () => {
        state.prop.retainerDesc = retainerDescInput.value;
        updateTotalsUI();
        scheduleAutoSave();
      });
    }

    if (customPaymentInput) {
      customPaymentInput.addEventListener('input', () => {
        state.prop.paymentCustom = customPaymentInput.value;
        updateTotalsUI();
        scheduleAutoSave();
      });
    }

    // Bind Add Row
    document.getElementById('btn-add-row')?.addEventListener('click', () => {
      state.prop.rows.push({ desc: '', qty: 1, unitPrice: 0 });
      renderBudgetTable();
      const lastInput = budgetTbody?.querySelector('tr:last-child .budget-desc-input');
      lastInput?.focus();
      scheduleAutoSave();
    });

    // Bind Tabs
    document.querySelectorAll('[data-kit-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-kit-tab');
        if (target) setActiveTab(target);
      });
    });

    // Bind Presets
    document.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-preset');
        if (key) applyPreset(key);
      });
    });

    // Bind Checklist items
    document.querySelectorAll('[data-check]').forEach(cb => {
      cb.addEventListener('change', () => {
        const key = cb.getAttribute('data-check');
        if (!key) return;
        state.check.items[key] = cb.checked;
        updateChecklistUI();
        scheduleAutoSave();
      });
    });

    // Bind Topbar actions
    document.getElementById('btn-save-draft')?.addEventListener('click', () => {
      persistState('Rascunho guardado');
    });

    document.getElementById('btn-print-pdf')?.addEventListener('click', () => {
      document.querySelectorAll('textarea.doc-textarea').forEach(syncTextarea);
      window.print();
    });

    document.getElementById('btn-reset-model')?.addEventListener('click', () => {
      if (confirmBar) {
        confirmBar.hidden = false;
        document.getElementById('btn-confirm-reset')?.focus();
      }
    });

    document.getElementById('btn-cancel-reset')?.addEventListener('click', () => {
      if (confirmBar) confirmBar.hidden = true;
    });

    document.getElementById('btn-confirm-reset')?.addEventListener('click', () => {
      const fresh = createDefaultState();
      if (state.activeTab === 'proposta') {
        state.prop = fresh.prop;
        state.activePreset = 'website';
      } else if (state.activeTab === 'briefing') {
        state.brief = fresh.brief;
      } else if (state.activeTab === 'checklist') {
        state.check = fresh.check;
      }
      if (confirmBar) confirmBar.hidden = true;
      hydrateUI();
      persistState('Modelo reposto');
    });

    // Ensure print mirrors stay synced even if user invokes Cmd/Ctrl+P directly
    window.addEventListener('beforeprint', () => {
      document.querySelectorAll('textarea.doc-textarea').forEach(syncTextarea);
    });

    hydrateUI();
  }

  return {
    STORAGE_KEY,
    formatDatePT,
    buildProposalRef,
    formatEuroPT,
    computeBudgetTotals,
    computeChecklistStats,
    getProposalPresets,
    createDefaultState,
    initKit
  };
});
