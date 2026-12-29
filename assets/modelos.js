/* =========================================================
   CLARA — modelos.js
   Internal Operational Kit (9 Editable & A4-Printable Models)
   Comercial: Proposta, Briefing, Acordo, Adenda, Nota de Pagamento
   Operação & Legal: Checklist, Guia de Acessos, Auto de Entrega, NDA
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

  const STORAGE_KEY = 'clara_modelos_v2';
  const VALID_TABS = [
    'proposta',
    'briefing',
    'acordo',
    'adenda',
    'pagamento',
    'checklist',
    'acessos',
    'auto',
    'nda'
  ];

  const OFFICIAL_ID = {
    brand: '– clara.',
    owner: 'Nuno Gonçalo Machado Ricardo Godinho Rodrigues',
    nif: '243911386',
    city: 'Lisboa, Portugal',
    email: 'contacto@clarastudio.pt',
    site: 'clarastudio.pt',
    phone: '+351 934 342 097'
  };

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

  function buildDocRef(prefix, date, seq) {
    const d = date instanceof Date ? date : new Date();
    const num = String(Number(seq) > 0 ? Math.floor(Number(seq)) : 1).padStart(3, '0');
    return `${prefix}-${d.getFullYear()}-${num}`;
  }

  function buildProposalRef(date, seq) {
    return buildDocRef('CL', date, seq);
  }

  function formatEuroPT(value) {
    const num = Number.isFinite(Number(value)) ? Number(value) : 0;
    const fixed = num.toFixed(2);
    const [intPart, decPart] = fixed.split('.');
    const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${grouped},${decPart} €`;
  }

  function computePaymentSchedule(totalValue, scheme, customText) {
    const total = Number((Math.max(0, Number(totalValue) || 0)).toFixed(2));
    const mode = scheme || '50_50';

    if (mode === '100') {
      return {
        scheme: '100',
        tranches: [total],
        summary: `100% na adjudicação (${formatEuroPT(total)}).`
      };
    }

    if (mode === '40_30_30') {
      const t1 = Number((total * 0.4).toFixed(2));
      const t2 = Number((total * 0.3).toFixed(2));
      const t3 = Number((total - t1 - t2).toFixed(2));
      return {
        scheme: '40_30_30',
        tranches: [t1, t2, t3],
        summary:
          `40% no arranque (${formatEuroPT(t1)}) · ` +
          `30% na validação intermédia (${formatEuroPT(t2)}) · ` +
          `30% na entrega final (${formatEuroPT(t3)}).`
      };
    }

    if (mode === 'mensal') {
      return {
        scheme: 'mensal',
        tranches: [total],
        summary: `Mensal adiantado (${formatEuroPT(total)} / mês, sem fidelização).`
      };
    }

    if (mode === 'custom') {
      const clean = String(customText || '').trim();
      return {
        scheme: 'custom',
        tranches: [],
        summary: clean || 'Condições de pagamento a acordar na adjudicação do projecto.'
      };
    }

    // Default: 50/50
    const halfA = Number((total / 2).toFixed(2));
    const halfB = Number((total - halfA).toFixed(2));
    return {
      scheme: '50_50',
      tranches: [halfA, halfB],
      summary: `50% na adjudicação (${formatEuroPT(halfA)}) · 50% na entrega final (${formatEuroPT(halfB)}).`
    };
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
    const schedule = computePaymentSchedule(total, opts.paymentScheme, opts.paymentCustom);

    return {
      rows: normalizedRows,
      total,
      totalFormatted: formatEuroPT(total),
      halfAdjudicacao,
      halfEntrega,
      halfAdjudicacaoFormatted: formatEuroPT(halfAdjudicacao),
      halfEntregaFormatted: formatEuroPT(halfEntrega),
      retainerFormatted: formatEuroPT(retainerAmount),
      schedule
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
        paymentScheme: '50_50',
        includeRetainer: true,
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
        paymentScheme: '50_50',
        includeRetainer: true,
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
        paymentScheme: '40_30_30',
        includeRetainer: true,
        retainerAmount: 140,
        retainerDesc: 'Infra-estrutura, monitorização, segurança, backups e evolução contínua',
        timeline: 'Entregas semanais testáveis; calendário fechado após conclusão da Fase 1.',
        notes:
          'Proposta indicativa sujeita a fecho de âmbito técnico (validade de 15 dias). Custos variáveis de APIs externas de IA são facturados directamente na conta do cliente.'
      },
      intervencao48h: {
        projectTitle: 'Intervenção Técnica Cirúrgica (48h)',
        context:
          'Correcção focada de 2 a 3 pontos críticos identificados no diagnóstico técnico — desempenho em telemóvel, cabeçalhos base de segurança, formulários ou metadados — sem reconstruir o website completo.',
        scope:
          '— Auditoria cirúrgica dos pontos seleccionados e validação do estado inicial\n' +
          '— Correcção técnica directa e optimização móvel em produção\n' +
          '— Validação em dispositivo real e relatório breve de encerramento\n' +
          '— Inclui 1 ronda de validação após publicação',
        rows: [
          { desc: 'Intervenção técnica fechada — correcção dos pontos prioritários validados', qty: 1, unitPrice: 350 }
        ],
        paymentScheme: '100',
        includeRetainer: false,
        retainerAmount: 0,
        retainerDesc: '',
        timeline: 'Entrega típica: 48 horas úteis após adjudicação e disponibilização de acessos.',
        notes:
          'Esta proposta é válida por 15 dias a contar da data de emissão. Novas necessidades fora dos pontos acordados serão orçamentadas em separado.'
      },
      presencaCompleta: {
        projectTitle: 'Presença Digital Completa & Direcção Criativa',
        context:
          'Construção integrada do ecossistema digital da marca — identidade visual e tipográfica, website ou loja online de alto desempenho e suportes coerentes para comunicação contínua.',
        scope:
          '— Diagnóstico e direcção criativa alinhada com o posicionamento\n' +
          '— Identidade visual, sistema tipográfico e cromático\n' +
          '— Desenho e programação de raiz do website ou loja online\n' +
          '— Modelos editáveis para redes sociais e orientação editorial\n' +
          '— SEO técnico, segurança base e publicação em produção',
        rows: [
          { desc: 'Direcção criativa, identidade e sistema tipográfico', qty: 1, unitPrice: 750 },
          { desc: 'Website / plataforma digital à medida', qty: 1, unitPrice: 1450 },
          { desc: 'Modelos para redes sociais, guia editorial e lançamento', qty: 1, unitPrice: 450 }
        ],
        paymentScheme: '50_50',
        includeRetainer: true,
        retainerAmount: 85,
        retainerDesc: 'Alojamento, segurança, backups e apoio editorial/técnico contínuo',
        timeline: 'Entrega típica: 4 a 6 semanas após adjudicação e recepção de materiais base.',
        notes:
          'Esta proposta é válida por 15 dias a contar da data de emissão. Todos os ficheiros finais, código-fonte, domínio e acessos ficam integralmente em nome do cliente.'
      },
      acompanhamento: {
        projectTitle: 'Acompanhamento Mensal & Evolução Técnica',
        context:
          'Suporte contínuo para manter o website ou aplicação seguro, actualizado e em evolução constante, sem fidelização nem custos inesperados.',
        scope:
          '— Monitorização de disponibilidade, certificados SSL e backups periódicos\n' +
          '— Actualizações técnicas e verificação regular de segurança\n' +
          '— Até 3 horas mensais de ajustes de conteúdo, melhorias UX ou suporte directo\n' +
          '— Horas adicionais ou novas funcionalidades orçamentadas previamente',
        rows: [
          { desc: 'Acompanhamento mensal — alojamento, segurança, backups e até 3h/mês', qty: 1, unitPrice: 120 }
        ],
        paymentScheme: 'mensal',
        includeRetainer: false,
        retainerAmount: 0,
        retainerDesc: '',
        timeline: 'Prestação mensal renovável sem fidelização (aviso prévio de 15 dias).',
        notes:
          'Facturação mensal adiantada no início de cada período. As horas incluídas não são cumuláveis entre meses e o cancelamento pode ser pedido a qualquer momento com 15 dias de aviso.'
      },
      clear: {
        projectTitle: '',
        context: '',
        scope: '',
        rows: [{ desc: '', qty: 1, unitPrice: 0 }],
        paymentScheme: '50_50',
        includeRetainer: false,
        retainerAmount: 0,
        retainerDesc: '',
        timeline: '',
        notes: 'Esta proposta é válida por 15 dias a contar da data de emissão.'
      }
    };
  }

  function getNdaConfig(type) {
    if (type === 'unilateral') {
      return {
        type: 'unilateral',
        title: 'Acordo de Confidencialidade (NDA Unilateral)',
        subtitle: 'Protecção de Informação Confidencial · Parte Receptora: – clara.',
        partyARole: 'Parte Receptora (Prestador)',
        partyBRole: 'Parte Divulgadora (Cliente / Contraparte)',
        clause02:
          'A Parte Receptora obriga-se a manter estrito sigilo sobre toda a Informação Confidencial recebida, a utilizá-la exclusivamente para avaliação ou execução do projecto acordado e a restringir o acesso apenas aos intervenientes indispensáveis e sujeitos a dever de sigilo equivalente.'
      };
    }
    return {
      type: 'mutuo',
      title: 'Acordo de Confidencialidade (NDA Mútuo)',
      subtitle: 'Protecção Recíproca de Informação Confidencial',
      partyARole: 'Primeira Outorgante (– clara.)',
      partyBRole: 'Segunda Outorgante (Contraparte)',
      clause02:
        'Ambas as Partes obrigam-se a manter estrito sigilo sobre toda a Informação Confidencial partilhada, a utilizá-la exclusivamente para avaliação ou execução da colaboração em curso e a limitar o acesso aos intervenientes estritamente necessários.'
    };
  }

  function createDefaultState(now) {
    const d = now || new Date();
    const today = formatDatePT(d);
    const preset = getProposalPresets().website;
    const refProp = buildProposalRef(d, 1);

    return {
      activeTab: 'proposta',
      activePreset: 'website',
      provider: {
        bankHolder: OFFICIAL_ID.owner,
        bankIban: '',
        bankName: '',
        bankDesc: `Adjudicação Ref. ${refProp}`
      },
      prop: {
        ref: refProp,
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
        paymentScheme: preset.paymentScheme,
        paymentCustom: '',
        includeRetainer: preset.includeRetainer,
        retainerAmount: preset.retainerAmount,
        retainerDesc: preset.retainerDesc,
        timeline: preset.timeline,
        availability: 'Próxima janela de arranque disponível: [data], para adjudicações confirmadas até [data].',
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
      acordo: {
        ref: buildDocRef('AC', d, 1),
        proposalRef: refProp,
        date: today,
        clientCompany: '',
        clientNif: '',
        clientAddress: '',
        clientRep: '',
        clientEmail: '',
        c01:
          'O presente acordo regula a prestação de serviços de design, engenharia web e consultoria digital descritos na proposta comercial indicada acima, que integra e complementa o âmbito acordado entre as partes.',
        c02:
          'O valor global corresponde ao indicado na proposta adjudicada, em euros. Isento de IVA ao abrigo do art.º 53.º do CIVA (ou acresce IVA à taxa legal em vigor). O pagamento de cada prestação deve ser efectuado por transferência bancária no prazo máximo de 5 dias úteis após emissão da nota respectiva.',
        c03:
          'Os prazos estimados contam a partir da recepção da adjudicação e de todos os materiais base necessários (textos, imagens, logótipos e acessos). Atrasos superiores a 10 dias úteis no envio de materiais ou aprovações implicam o ajuste proporcional do calendário de entrega.',
        c04:
          'Estão incluídas até 2 rondas de revisão em projectos completos (website, loja online ou plataforma) e 1 ronda de validação em intervenções cirúrgicas de 48 horas. Alterações de âmbito ou rondas adicionais serão objecto de adenda prévia por escrito.',
        c05:
          'Após a liquidação integral de todos os valores acordados, a titularidade do código-fonte desenvolvido à medida, acessos, domínio e materiais finais pertence integralmente ao Cliente. A – clara. reserva-se o direito de apresentar discretamente o projecto no seu portefólio, salvo acordo escrito em contrário.',
        c06:
          'O projecto beneficia de uma garantia técnica de 30 dias seguidos após a entrega final para correcção gratuita de erros imputáveis à programação original. Não estão abrangidas alterações efectuadas por terceiros, falhas de serviços externos ou novas funcionalidades.',
        c07:
          'Ambas as partes comprometem-se a tratar com confidencialidade toda a informação técnica, comercial e operacional partilhada, bem como a cumprir o Regulamento Geral sobre a Protecção de Dados (RGPD) no tratamento de dados pessoais.',
        c08:
          'O presente acordo rege-se pela lei portuguesa. Para a resolução de eventuais litígios de consumo, o Cliente pode recorrer às entidades de Resolução Alternativa de Litígios (RAL), nomeadamente o CACCL (centroarbitragemlisboa.pt) ou o CNIACC (cniacc.pt), sem prejuízo dos tribunais competentes de Lisboa.'
      },
      adenda: {
        ref: 'AD-01',
        originRef: refProp,
        date: today,
        clientCompany: '',
        projectTitle: '',
        requestDesc: '',
        scheduleImpact: 'Estimativa de dias úteis adicionais: [ex.: +4 dias úteis]. Nova data prevista de entrega: [DD/MM/AAAA].',
        rows: [
          { desc: 'Pedido adicional fora do âmbito original', qty: 1, unitPrice: 0 }
        ],
        taxNote: 'Valores em euros. Isento de IVA ao abrigo do art.º 53.º do CIVA (ou acresce IVA à taxa legal em vigor).',
        approvalNotes:
          'Esta adenda só produz efeitos após confirmação expressa por e-mail ou assinatura por ambas as partes, mantendo-se inalteradas as restantes condições da proposta original.'
      },
      pagamento: {
        ref: buildDocRef('NP', d, 1),
        proposalRef: refProp,
        date: today,
        dueDate: '',
        clientCompany: '',
        clientNif: '',
        clientContact: '',
        rows: [
          { desc: `Adjudicação (50%) — Ref. ${refProp}`, qty: 1, unitPrice: 475 }
        ],
        taxNote: 'Valores em euros. Isento de IVA ao abrigo do art.º 53.º do CIVA (ou acresce IVA à taxa legal em vigor).',
        legalNote:
          'Este documento é uma nota informativa de cobrança/adjudicação e não substitui factura. A factura-recibo oficial será emitida no Portal das Finanças (NIF 243911386) após boa cobrança.'
      },
      check: {
        date: today,
        project: '',
        domain: '',
        owner: '',
        launchDate: '',
        items: {},
        notes: ''
      },
      acessos: {
        date: today,
        clientCompany: '',
        projectTitle: '',
        domain: '',
        rows: [
          { service: 'Domínio & DNS', provider: '', account: '', notes: 'Renovação anual' },
          { service: 'Alojamento', provider: '', account: '', notes: 'Produção e SSL' },
          { service: 'Repositório de Código', provider: '', account: '', notes: 'GitHub / GitLab' },
          { service: 'Backoffice / CMS', provider: '', account: '', notes: 'Acesso administrativo' },
          { service: 'Pagamentos Stripe', provider: 'https://dashboard.stripe.com', account: '', notes: 'Se aplicável' },
          { service: 'Formulários / E-mail', provider: '', account: '', notes: 'Alertas e SMTP / Formspree' }
        ],
        securityNote:
          'Active a autenticação de dois factores (2FA) em todas as contas listadas acima. Por razões de segurança, nunca guarde palavras-passe em texto simples neste documento ou em ficheiros PDF partilhados por e-mail — utilize um gestor de palavras-passe.'
      },
      auto: {
        ref: buildDocRef('AE', d, 1),
        proposalRef: refProp,
        date: today,
        projectTitle: '',
        clientCompany: '',
        domain: '',
        items: {},
        warrantyNotes:
          'A partir da data de assinatura do presente auto inicia-se o período de garantia técnica de 30 dias seguidos para correcção de eventuais erros imputáveis à programação original. Novas funcionalidades, alterações editoriais ou evolução contínua serão orçamentadas à parte ou enquadradas no plano de acompanhamento mensal opcional.',
        declaration:
          'O Cliente declara que os entregáveis previstos na proposta de origem foram verificados e aceites em ambiente de produção, dando o projecto por formalmente concluído.'
      },
      nda: {
        ref: buildDocRef('NDA', d, 1),
        date: today,
        ndaType: 'mutuo',
        validity: '3 anos',
        counterpartyName: '',
        counterpartyNif: '',
        counterpartyAddress: '',
        counterpartyRep: '',
        counterpartyEmail: '',
        c01:
          'Considera-se Informação Confidencial toda a informação técnica, criativa, comercial ou estratégica divulgada no âmbito do projecto, incluindo guiões, bases de dados, documentos internos, dados de clientes, credenciais de acesso, especificações funcionais e código-fonte.',
        c02: getNdaConfig('mutuo').clause02,
        c03:
          'A Informação Confidencial disponibilizada pela contraparte — nomeadamente guiões, textos originais, documentos, áudios, ficheiros ou bases de dados — não poderá em circunstância alguma ser utilizada para treino, afinação (fine-tuning) ou melhoria de modelos públicos de inteligência artificial.',
        c04:
          'Excluem-se do dever de sigilo as informações que já sejam de domínio público sem violação deste acordo, que sejam legitimamente conhecidas antes da divulgação, ou cuja divulgação seja imposta por lei ou ordem judicial competente.',
        c05:
          'Mediante pedido escrito ou conclusão da colaboração, a parte receptora compromete-se a devolver ou eliminar de forma segura todas as cópias e ficheiros contendo Informação Confidencial no prazo de 10 dias úteis, salvo quando a conservação seja exigida por obrigação legal.',
        c06:
          'O presente acordo produz efeitos a partir da data da sua assinatura e mantém-se em vigor durante o prazo de 3 anos após o término do projecto ou das conversações entre as partes, regendo-se integralmente pela lei portuguesa (foro competente de Lisboa).'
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
    const confirmLabel = document.getElementById('kit-confirm-label');

    // Proposta controls
    const budgetTotalEl = document.getElementById('budget-total');
    const paymentSchemeSelect = document.getElementById('prop-payment-scheme');
    const customPaymentWrap = document.getElementById('prop-custom-payment-wrap');
    const paymentSummaryEl = document.getElementById('prop-payment-summary');
    const retainerCheckbox = document.getElementById('prop-include-retainer');
    const retainerFieldsWrap = document.getElementById('prop-retainer-fields');
    const retainerAmountInput = document.getElementById('prop-retainer-amount');
    const retainerDescInput = document.getElementById('prop-retainer-desc');
    const retainerSummaryRow = document.getElementById('prop-retainer-summary-row');
    const retainerSummaryEl = document.getElementById('prop-retainer-summary');

    // Adenda & Pagamento totals
    const adendaTotalEl = document.getElementById('adenda-total');
    const pagamentoTotalEl = document.getElementById('pagamento-total');

    // Checklists progress
    const checkProgressEl = document.getElementById('check-progress');
    const autoProgressEl = document.getElementById('auto-progress');

    // NDA controls
    const ndaTypeSelect = document.getElementById('nda-type-select');
    const ndaTitleEl = document.getElementById('nda-doc-title');
    const ndaSubtitleEl = document.getElementById('nda-doc-subtitle');
    const ndaPartyARoleEl = document.getElementById('nda-party-a-role');
    const ndaPartyBRoleEl = document.getElementById('nda-party-b-role');

    let state = loadState();
    let saveDebounce = null;

    function mergeRows(saved, fallback) {
      return Array.isArray(saved) && saved.length ? saved.map(r => ({ ...r })) : fallback.map(r => ({ ...r }));
    }

    function loadState() {
      const defaults = createDefaultState();
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return defaults;
        return {
          activeTab: VALID_TABS.includes(parsed.activeTab) ? parsed.activeTab : defaults.activeTab,
          activePreset: typeof parsed.activePreset === 'string' ? parsed.activePreset : defaults.activePreset,
          provider: { ...defaults.provider, ...(parsed.provider || {}) },
          prop: {
            ...defaults.prop,
            ...(parsed.prop || {}),
            rows: mergeRows(parsed.prop?.rows, defaults.prop.rows)
          },
          brief: { ...defaults.brief, ...(parsed.brief || {}) },
          acordo: { ...defaults.acordo, ...(parsed.acordo || {}) },
          adenda: {
            ...defaults.adenda,
            ...(parsed.adenda || {}),
            rows: mergeRows(parsed.adenda?.rows, defaults.adenda.rows)
          },
          pagamento: {
            ...defaults.pagamento,
            ...(parsed.pagamento || {}),
            rows: mergeRows(parsed.pagamento?.rows, defaults.pagamento.rows)
          },
          check: {
            ...defaults.check,
            ...(parsed.check || {}),
            items: parsed.check?.items && typeof parsed.check.items === 'object' ? parsed.check.items : {}
          },
          acessos: {
            ...defaults.acessos,
            ...(parsed.acessos || {}),
            rows: mergeRows(parsed.acessos?.rows, defaults.acessos.rows)
          },
          auto: {
            ...defaults.auto,
            ...(parsed.auto || {}),
            items: parsed.auto?.items && typeof parsed.auto.items === 'object' ? parsed.auto.items : {}
          },
          nda: { ...defaults.nda, ...(parsed.nda || {}) }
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

    function syncMirrorTextarea(ta, minHeight) {
      if (!ta) return;
      ta.style.height = 'auto';
      ta.style.height = `${Math.max(ta.scrollHeight, minHeight || 28)}px`;
      const mirrorId = ta.getAttribute('data-mirror');
      const mirror = mirrorId ? document.getElementById(mirrorId) : ta.nextElementSibling;
      if (mirror && mirror.classList.contains('print-mirror')) {
        mirror.textContent = ta.value.trim() ? ta.value : '—';
      }
    }

    function syncTextarea(ta) {
      syncMirrorTextarea(ta, 56);
    }

    function syncAllTextareas(scope) {
      const root = scope || document;
      root.querySelectorAll('textarea.doc-textarea').forEach(ta => syncMirrorTextarea(ta, 56));
      root.querySelectorAll('textarea.budget-desc-input').forEach(ta => syncMirrorTextarea(ta, 28));
      root.querySelectorAll('textarea.budget-tax-input').forEach(ta => syncMirrorTextarea(ta, 24));
      root.querySelectorAll('textarea.access-input').forEach(ta => syncMirrorTextarea(ta, 26));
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

    /* Generic Pricing Table Renderer (Proposta, Adenda, Pagamento) */
    function renderPricingTable(tbodyId, rowsArray, onChangeTotals) {
      const tbody = document.getElementById(tbodyId);
      if (!tbody) return;
      tbody.innerHTML = '';

      rowsArray.forEach((row, index) => {
        const tr = document.createElement('tr');
        const subtotal = formatEuroPT((Number(row.qty) || 0) * (Number(row.unitPrice) || 0));

        const tdDesc = document.createElement('td');
        const inputDesc = document.createElement('textarea');
        inputDesc.rows = 1;
        inputDesc.className = 'budget-desc-input';
        inputDesc.value = row.desc || '';
        inputDesc.placeholder = 'Descrição do item ou fase';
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
          rowsArray[index].desc = inputDesc.value;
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
          rowsArray[index].qty = q;
          rowsArray[index].unitPrice = u;
          tdSub.textContent = formatEuroPT(q * u);
          onChangeTotals();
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
          if (rowsArray.length <= 1) {
            rowsArray[0] = { desc: '', qty: 1, unitPrice: 0 };
          } else {
            rowsArray.splice(index, 1);
          }
          renderPricingTable(tbodyId, rowsArray, onChangeTotals);
          onChangeTotals();
          scheduleAutoSave();
        });
        tdAction.appendChild(btnDel);

        tr.append(tdDesc, tdQty, tdUnit, tdSub, tdAction);
        tbody.appendChild(tr);
      });

      onChangeTotals();
    }

    /* Access Table Renderer (Guia de Acessos) */
    function renderAccessTable() {
      const tbody = document.getElementById('acessos-rows');
      if (!tbody) return;
      tbody.innerHTML = '';

      state.acessos.rows.forEach((row, index) => {
        const tr = document.createElement('tr');
        const fields = [
          { key: 'service', placeholder: 'Serviço / Activo', mono: false, label: 'Serviço' },
          { key: 'provider', placeholder: 'Fornecedor / URL', mono: true, label: 'Fornecedor ou URL' },
          { key: 'account', placeholder: 'conta@cliente.pt', mono: true, label: 'Conta titular' },
          { key: 'notes', placeholder: 'Notas / Renovação', mono: false, label: 'Notas ou renovação' }
        ];

        fields.forEach(col => {
          const td = document.createElement('td');
          const input = document.createElement('textarea');
          input.rows = 1;
          input.className = col.mono ? 'access-input access-input--mono' : 'access-input';
          input.value = row[col.key] || '';
          input.placeholder = col.placeholder;
          input.setAttribute('aria-label', `${col.label} da linha ${index + 1}`);

          const mirror = document.createElement('div');
          mirror.className = col.mono ? 'print-mirror access-print access-print--mono' : 'print-mirror access-print';
          mirror.setAttribute('aria-hidden', 'true');
          mirror.textContent = row[col.key] ? row[col.key] : '—';

          input.addEventListener('input', () => {
            state.acessos.rows[index][col.key] = input.value;
            syncMirrorTextarea(input, 26);
            scheduleAutoSave();
          });
          td.append(input, mirror);
          requestAnimationFrame(() => syncMirrorTextarea(input, 26));
          tr.appendChild(td);
        });

        const tdAction = document.createElement('td');
        tdAction.className = 'budget-col-action no-print';
        const btnDel = document.createElement('button');
        btnDel.type = 'button';
        btnDel.className = 'budget-remove-btn';
        btnDel.textContent = '×';
        btnDel.setAttribute('aria-label', `Remover activo ${index + 1}`);
        btnDel.addEventListener('click', () => {
          if (state.acessos.rows.length <= 1) {
            state.acessos.rows[0] = { service: '', provider: '', account: '', notes: '' };
          } else {
            state.acessos.rows.splice(index, 1);
          }
          renderAccessTable();
          scheduleAutoSave();
        });
        tdAction.appendChild(btnDel);
        tr.appendChild(tdAction);
        tbody.appendChild(tr);
      });
    }

    function updatePropTotalsUI() {
      const calc = computeBudgetTotals(state.prop.rows, {
        retainerAmount: state.prop.retainerAmount,
        paymentScheme: state.prop.paymentScheme,
        paymentCustom: state.prop.paymentCustom
      });

      if (budgetTotalEl) budgetTotalEl.textContent = calc.totalFormatted;

      const isCustom = state.prop.paymentScheme === 'custom';
      if (customPaymentWrap) customPaymentWrap.hidden = !isCustom;
      if (paymentSummaryEl) paymentSummaryEl.textContent = calc.schedule.summary;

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

    function updateAdendaTotalsUI() {
      if (!adendaTotalEl) return;
      const calc = computeBudgetTotals(state.adenda.rows);
      adendaTotalEl.textContent = calc.totalFormatted;
    }

    function updatePagamentoTotalsUI() {
      if (!pagamentoTotalEl) return;
      const calc = computeBudgetTotals(state.pagamento.rows);
      pagamentoTotalEl.textContent = calc.totalFormatted;
    }

    function updateChecklistGroupUI(attrName, itemsMap, progressEl) {
      const checkboxes = Array.from(document.querySelectorAll(`[${attrName}]`));
      checkboxes.forEach(cb => {
        const key = cb.getAttribute(attrName);
        const checked = Boolean(itemsMap[key]);
        cb.checked = checked;
        cb.closest('.checklist-item')?.classList.toggle('is-checked', checked);
      });
      if (progressEl) {
        const stats = computeChecklistStats(itemsMap, checkboxes.length);
        progressEl.textContent = stats.label;
      }
    }

    function updateNdaTypeUI() {
      const cfg = getNdaConfig(state.nda.ndaType);
      if (ndaTypeSelect) ndaTypeSelect.value = cfg.type;
      if (ndaTitleEl) ndaTitleEl.textContent = cfg.title;
      if (ndaSubtitleEl) ndaSubtitleEl.textContent = cfg.subtitle;
      if (ndaPartyARoleEl) ndaPartyARoleEl.textContent = cfg.partyARole;
      if (ndaPartyBRoleEl) ndaPartyBRoleEl.textContent = cfg.partyBRole;
    }

    function getActiveTabLabel() {
      const btn = document.querySelector(`[data-kit-tab="${state.activeTab}"]`);
      return btn ? btn.textContent.trim() : state.activeTab;
    }

    function setActiveTab(tabName) {
      const target = VALID_TABS.includes(tabName) ? tabName : 'proposta';
      state.activeTab = target;
      document.querySelectorAll('[data-kit-tab]').forEach(btn => {
        const isCurrent = btn.getAttribute('data-kit-tab') === target;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-selected', String(isCurrent));
      });
      document.querySelectorAll('.kit-panel').forEach(panel => {
        const isCurrent = panel.id === `panel-${target}`;
        panel.classList.toggle('is-active', isCurrent);
        panel.hidden = !isCurrent;
      });
      const activePanel = document.getElementById(`panel-${target}`);
      if (activePanel) syncAllTextareas(activePanel);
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
      state.prop.paymentScheme = chosen.paymentScheme || '50_50';
      state.prop.paymentCustom = '';
      state.prop.includeRetainer = Boolean(chosen.includeRetainer);
      state.prop.retainerAmount = chosen.retainerAmount;
      state.prop.retainerDesc = chosen.retainerDesc;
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
          syncMirrorTextarea(el, el.classList.contains('budget-tax-input') ? 24 : 56);
        }
      });

      if (paymentSchemeSelect) paymentSchemeSelect.value = state.prop.paymentScheme || '50_50';
      if (retainerCheckbox) retainerCheckbox.checked = Boolean(state.prop.includeRetainer);
      if (retainerAmountInput) retainerAmountInput.value = String(state.prop.retainerAmount ?? 0);
      if (retainerDescInput) retainerDescInput.value = state.prop.retainerDesc || '';

      renderPricingTable('budget-rows', state.prop.rows, updatePropTotalsUI);
      renderPricingTable('adenda-rows', state.adenda.rows, updateAdendaTotalsUI);
      renderPricingTable('pagamento-rows', state.pagamento.rows, updatePagamentoTotalsUI);
      renderAccessTable();

      updateChecklistGroupUI('data-check', state.check.items, checkProgressEl);
      updateChecklistGroupUI('data-auto-check', state.auto.items, autoProgressEl);
      updateNdaTypeUI();
      syncPresetButtons();
      setActiveTab(state.activeTab);
    }

    // Bind generic fields
    document.querySelectorAll('[data-field]').forEach(el => {
      const path = el.getAttribute('data-field');
      el.addEventListener('input', () => {
        setByPath(state, path, el.value);
        if (el.tagName === 'TEXTAREA') {
          syncMirrorTextarea(el, el.classList.contains('budget-tax-input') ? 24 : 56);
        }
        if (path === 'prop.paymentCustom') {
          updatePropTotalsUI();
        }
        scheduleAutoSave();
      });
    });

    // Proposta scheme & retainer
    paymentSchemeSelect?.addEventListener('change', () => {
      state.prop.paymentScheme = paymentSchemeSelect.value;
      updatePropTotalsUI();
      scheduleAutoSave();
    });

    retainerCheckbox?.addEventListener('change', () => {
      state.prop.includeRetainer = retainerCheckbox.checked;
      updatePropTotalsUI();
      scheduleAutoSave();
    });

    retainerAmountInput?.addEventListener('input', () => {
      state.prop.retainerAmount = Math.max(0, Number(retainerAmountInput.value) || 0);
      updatePropTotalsUI();
      scheduleAutoSave();
    });

    retainerDescInput?.addEventListener('input', () => {
      state.prop.retainerDesc = retainerDescInput.value;
      updatePropTotalsUI();
      scheduleAutoSave();
    });

    // NDA type switcher
    ndaTypeSelect?.addEventListener('change', () => {
      const nextType = ndaTypeSelect.value === 'unilateral' ? 'unilateral' : 'mutuo';
      const cfg = getNdaConfig(nextType);
      state.nda.ndaType = nextType;
      state.nda.c02 = cfg.clause02;
      const c02El = document.getElementById('nda-c02');
      if (c02El) {
        c02El.value = cfg.clause02;
        syncTextarea(c02El);
      }
      updateNdaTypeUI();
      persistState('Tipo de NDA actualizado');
    });

    // Add Row buttons
    document.getElementById('btn-add-row')?.addEventListener('click', () => {
      state.prop.rows.push({ desc: '', qty: 1, unitPrice: 0 });
      renderPricingTable('budget-rows', state.prop.rows, updatePropTotalsUI);
      document.querySelector('#budget-rows tr:last-child .budget-desc-input')?.focus();
      scheduleAutoSave();
    });

    document.getElementById('btn-add-adenda-row')?.addEventListener('click', () => {
      state.adenda.rows.push({ desc: '', qty: 1, unitPrice: 0 });
      renderPricingTable('adenda-rows', state.adenda.rows, updateAdendaTotalsUI);
      document.querySelector('#adenda-rows tr:last-child .budget-desc-input')?.focus();
      scheduleAutoSave();
    });

    document.getElementById('btn-add-pagamento-row')?.addEventListener('click', () => {
      state.pagamento.rows.push({ desc: '', qty: 1, unitPrice: 0 });
      renderPricingTable('pagamento-rows', state.pagamento.rows, updatePagamentoTotalsUI);
      document.querySelector('#pagamento-rows tr:last-child .budget-desc-input')?.focus();
      scheduleAutoSave();
    });

    document.getElementById('btn-add-acesso-row')?.addEventListener('click', () => {
      state.acessos.rows.push({ service: '', provider: '', account: '', notes: '' });
      renderAccessTable();
      document.querySelector('#acessos-rows tr:last-child .access-input')?.focus();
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

    // Bind Internal Checklist
    document.querySelectorAll('[data-check]').forEach(cb => {
      cb.addEventListener('change', () => {
        const key = cb.getAttribute('data-check');
        if (!key) return;
        state.check.items[key] = cb.checked;
        updateChecklistGroupUI('data-check', state.check.items, checkProgressEl);
        scheduleAutoSave();
      });
    });

    // Bind Auto de Entrega Checklist
    document.querySelectorAll('[data-auto-check]').forEach(cb => {
      cb.addEventListener('change', () => {
        const key = cb.getAttribute('data-auto-check');
        if (!key) return;
        state.auto.items[key] = cb.checked;
        updateChecklistGroupUI('data-auto-check', state.auto.items, autoProgressEl);
        scheduleAutoSave();
      });
    });

    // Topbar actions
    document.getElementById('btn-save-draft')?.addEventListener('click', () => {
      persistState('Rascunho guardado');
    });

    document.getElementById('btn-print-pdf')?.addEventListener('click', () => {
      const activePanel = document.getElementById(`panel-${state.activeTab}`);
      syncAllTextareas(activePanel || document);
      window.print();
    });

    document.getElementById('btn-reset-model')?.addEventListener('click', () => {
      if (confirmBar) {
        if (confirmLabel) {
          confirmLabel.textContent = `Repor «${getActiveTabLabel()}» para o modelo base? Os restantes documentos não serão alterados.`;
        }
        confirmBar.hidden = false;
        document.getElementById('btn-confirm-reset')?.focus();
      }
    });

    document.getElementById('btn-cancel-reset')?.addEventListener('click', () => {
      if (confirmBar) confirmBar.hidden = true;
    });

    document.getElementById('btn-confirm-reset')?.addEventListener('click', () => {
      const fresh = createDefaultState();
      const map = {
        proposta: () => {
          state.prop = fresh.prop;
          state.activePreset = 'website';
        },
        briefing: () => { state.brief = fresh.brief; },
        acordo: () => { state.acordo = fresh.acordo; },
        adenda: () => { state.adenda = fresh.adenda; },
        pagamento: () => { state.pagamento = fresh.pagamento; },
        checklist: () => { state.check = fresh.check; },
        acessos: () => { state.acessos = fresh.acessos; },
        auto: () => { state.auto = fresh.auto; },
        nda: () => { state.nda = fresh.nda; }
      };
      if (map[state.activeTab]) {
        map[state.activeTab]();
      }
      if (confirmBar) confirmBar.hidden = true;
      hydrateUI();
      persistState('Modelo reposto');
    });

    window.addEventListener('beforeprint', () => {
      const activePanel = document.getElementById(`panel-${state.activeTab}`);
      syncAllTextareas(activePanel || document);
    });

    hydrateUI();
  }

  return {
    STORAGE_KEY,
    OFFICIAL_ID,
    VALID_TABS,
    formatDatePT,
    buildDocRef,
    buildProposalRef,
    formatEuroPT,
    computePaymentSchedule,
    computeBudgetTotals,
    computeChecklistStats,
    getProposalPresets,
    getNdaConfig,
    createDefaultState,
    initKit
  };
});
