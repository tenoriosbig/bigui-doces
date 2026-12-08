document.addEventListener('DOMContentLoaded', () => {
  const CHAVE_SESSAO_ADMIN = 'bigui_doces_admin_logado';

  const CONFIG_PAINEL = typeof ADMIN_CONFIG !== 'undefined' ? ADMIN_CONFIG : {
    senhaAcesso: 'bigui2026',
    statusDisponiveis: [
      'Aguardando Comprovante',
      'Confirmado',
      'Em Produção',
      'Pronto para Retirada',
      'Entregue',
      'Cancelado'
    ]
  };

  const loginScreen = document.getElementById('admin-login-screen');
  const dashboard = document.getElementById('admin-dashboard');
  const viewManual = document.getElementById('view-pedido-manual');
  const btnAdminSair = document.getElementById('btn-admin-sair');
  const formLogin = document.getElementById('form-admin-login');
  const inputSenha = document.getElementById('input-admin-senha');
  const loginErro = document.getElementById('admin-login-erro');

  async function mostrarPainel() {
    loginScreen.hidden = true;
    if (viewManual) viewManual.hidden = true;
    dashboard.hidden = false;
    btnAdminSair.hidden = false;

    await PedidosBanco.sincronizar();
    iniciarPainelAdmin();
  }

  if (sessionStorage.getItem(CHAVE_SESSAO_ADMIN) === '1') {
    mostrarPainel();
  }

  formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    if (inputSenha.value.trim() === CONFIG_PAINEL.senhaAcesso) {
      sessionStorage.setItem(CHAVE_SESSAO_ADMIN, '1');
      loginErro.hidden = true;
      mostrarPainel();
    } else {
      loginErro.hidden = false;
      inputSenha.focus();
    }
  });

  btnAdminSair.addEventListener('click', () => {
    sessionStorage.removeItem(CHAVE_SESSAO_ADMIN);
    location.reload();
  });

  function iniciarPainelAdmin() {
    const kpiTotalAtivos = document.getElementById('kpi-total-ativos');
    const kpiAguardando = document.getElementById('kpi-aguardando');
    const kpiProducao = document.getElementById('kpi-producao');
    const kpiFaturamento = document.getElementById('kpi-faturamento');

    const tabButtons = document.querySelectorAll('.admin-tab-btn');
    const tabPedidos = document.getElementById('tab-pedidos');
    const tabAgenda = document.getElementById('tab-agenda');

    const filtroBusca = document.getElementById('filtro-busca');
    const filtroStatus = document.getElementById('filtro-status');
    const filtroDataRetirada = document.getElementById('filtro-data-retirada');
    const btnLimparFiltros = document.getElementById('btn-limpar-filtros');
    const listaPedidosEl = document.getElementById('lista-pedidos-admin');

    const btnExportarBackup = document.getElementById('btn-exportar-backup');
    const btnAbrirTelaManual = document.getElementById('btn-abrir-pedido-manual');
    const btnVoltarPainelManual = document.getElementById('btn-voltar-painel-manual');
    const btnCancelarPedidoManual = document.getElementById('btn-cancelar-pedido-manual');
    const formManual = document.getElementById('form-pedido-manual');

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    let mesAdmin = hoje.getMonth();
    let anoAdmin = hoje.getFullYear();
    let dataInspecionadaISO = null;

    function abrirTelaPedidoManual() {
      dashboard.hidden = true;
      viewManual.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const campoCliente = document.getElementById('man-cliente');
      if (campoCliente) campoCliente.focus();
    }

    function voltarParaPainel() {
      viewManual.hidden = true;
      dashboard.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function atualizarKPIs() {
      const todos = PedidosBanco.listarTodos();
      const ativos = todos.filter((p) => p.status !== 'Cancelado');
      const aguardando = ativos.filter((p) => p.status === 'Aguardando Comprovante');
      const producao = ativos.filter((p) => p.status === 'Em Produção' || p.status === 'Pronto para Retirada');
      const faturamento = ativos.reduce((acc, p) => acc + (Number(p.total) || 0), 0);

      kpiTotalAtivos.textContent = ativos.length;
      kpiAguardando.textContent = aguardando.length;
      kpiProducao.textContent = producao.length;
      kpiFaturamento.textContent = formatarMoeda(faturamento);
    }

    function classeBadgeStatus(status) {
      if (status === 'Cancelado') return 'status-cancelado';
      if (status === 'Aguardando Comprovante') return 'status-aguardando';
      if (status === 'Em Produção') return 'status-producao';
      if (status === 'Pronto para Retirada' || status === 'Entregue') return 'status-pronto';
      return 'status-confirmado';
    }

    function renderizarPedidos() {
      const termo = filtroBusca.value.trim().toLowerCase();
      const statusSelecionado = filtroStatus.value;
      const dataFiltro = filtroDataRetirada.value;

      let pedidos = [...PedidosBanco.listarTodos()];

      pedidos.sort((a, b) => {
        const chaveA = `${a.dataRetirada || '9999-99-99'} ${a.horarioRetirada || '00:00'}`;
        const chaveB = `${b.dataRetirada || '9999-99-99'} ${b.horarioRetirada || '00:00'}`;
        return chaveA.localeCompare(chaveB);
      });

      if (termo) {
        pedidos = pedidos.filter(
          (p) =>
            (p.cliente || '').toLowerCase().includes(termo) ||
            (p.whatsapp || '').toLowerCase().includes(termo) ||
            (p.id || '').toLowerCase().includes(termo)
        );
      }

      if (statusSelecionado !== 'TODOS') {
        pedidos = pedidos.filter((p) => p.status === statusSelecionado);
      }

      if (dataFiltro) {
        pedidos = pedidos.filter((p) => p.dataRetirada === dataFiltro);
      }

      if (pedidos.length === 0) {
        listaPedidosEl.innerHTML = `
          <div class="admin-empty-state">
            <strong>Nenhuma encomenda encontrada</strong>
            <p>Quando um cliente finalizar um pedido no site ou você lançar manualmente, ele aparecerá aqui.</p>
          </div>
        `;
        return;
      }

      listaPedidosEl.innerHTML = '';

      pedidos.forEach((p) => {
        const card = document.createElement('article');
        card.className = 'admin-order-card';

        const adicionaisTxt = Array.isArray(p.adicionais) && p.adicionais.length > 0
          ? p.adicionais.join(', ')
          : 'Nenhum';

        const telLimpo = (p.whatsapp || '').replace(/\D/g, '');
        const linkWppCliente = telLimpo
          ? `https://wa.me/55${telLimpo.replace(/^55/, '')}?text=${encodeURIComponent(`Olá, ${p.cliente}! Aqui é da Bigui Doces sobre o seu pedido #${p.id}.`)}`
          : '#';

        const optionsStatus = CONFIG_PAINEL.statusDisponiveis
          .map((st) => `<option value="${st}" ${p.status === st ? 'selected' : ''}>${st}</option>`)
          .join('');

        card.innerHTML = `
          <div class="order-card-top">
            <div class="order-id-group">
              <span class="order-code">#${p.id}</span>
              <span class="order-status-pill ${classeBadgeStatus(p.status)}">${p.status}</span>
              <span class="order-bought-at">Comprado em: ${PedidosBanco.formatarDataHoraBR(p.criadoEm)}</span>
            </div>

            <div class="order-pickup-pill">
              Retirada: <strong>${PedidosBanco.formatarDataBR(p.dataRetirada)} às ${p.horarioRetirada}</strong>
            </div>
          </div>

          <div class="order-card-body">
            <div class="order-col">
              <span class="order-col-title">Cliente</span>
              <strong>${p.cliente}</strong>
              <span class="order-muted">${p.whatsapp || 'Sem telefone'}</span>
              ${telLimpo ? `<a href="${linkWppCliente}" target="_blank" rel="noopener" class="order-wpp-link">Chamar no WhatsApp ↗</a>` : ''}
            </div>

            <div class="order-col order-col-wide">
              <span class="order-col-title">Ficha de Produção</span>
              <strong>${p.bolo} ${p.fatias ? `(${p.fatias})` : ''}</strong>
              <span>Massa: <b>${p.massa}</b> • Recheio: <b>${p.recheio}</b></span>
              <span>Adicionais: <b>${adicionaisTxt}</b> • Cobertura: <b>${p.cobertura}</b></span>
              <span>Decoração: <b>${p.decoracao || 'Acabamento Liso'}</b> ${p.decoracaoObs ? `— <i>"${p.decoracaoObs}"</i>` : ''}</span>
            </div>

            <div class="order-col order-col-right">
              <span class="order-col-title">Pagamento</span>
              <strong class="order-total-price">${formatarMoeda(Number(p.total) || 0)}</strong>
              <span class="order-muted">${p.pagamento || 'Pix'}</span>
            </div>
          </div>

          <div class="order-card-footer">
            <label class="order-status-control">
              <span>Alterar status:</span>
              <select class="text-input-field admin-select-sm" data-id="${p.id}">
                ${optionsStatus}
              </select>
            </label>

            <button type="button" class="btn-delete-order" data-id="${p.id}">
              Excluir registro
            </button>
          </div>
        `;

        card.querySelector('select').addEventListener('change', async (e) => {
          const selectEl = e.target;
          selectEl.disabled = true;
          await PedidosBanco.atualizarStatus(p.id, selectEl.value);
          selectEl.disabled = false;
          atualizarTudo();
        });

        card.querySelector('.btn-delete-order').addEventListener('click', async () => {
          if (confirm(`Deseja realmente excluir o pedido #${p.id} de ${p.cliente}?`)) {
            await PedidosBanco.excluir(p.id);
            atualizarTudo();
          }
        });

        listaPedidosEl.appendChild(card);
      });
    }

    const adminCalPrev = document.getElementById('admin-cal-prev');
    const adminCalNext = document.getElementById('admin-cal-next');
    const adminCalTitulo = document.getElementById('admin-cal-titulo');
    const adminCalGrid = document.getElementById('admin-cal-grid');

    const inspectorTitulo = document.getElementById('inspector-titulo');
    const inspectorSubtitulo = document.getElementById('inspector-subtitulo');
    const inspectorAcoes = document.getElementById('inspector-acoes');
    const btnToggleBloqueioDia = document.getElementById('btn-toggle-bloqueio-dia');
    const inspectorListaPedidos = document.getElementById('inspector-lista-pedidos');

    function inspecionarDia(dataISO) {
      dataInspecionadaISO = dataISO;
      const bloqueado = PedidosBanco.isDataBloqueada(dataISO);
      const pedidosDoDia = PedidosBanco.listarTodos().filter(
        (p) => p.dataRetirada === dataISO && p.status !== 'Cancelado'
      );

      inspectorTitulo.textContent = `Agenda de ${PedidosBanco.formatarDataBR(dataISO)}`;
      inspectorAcoes.hidden = false;

      if (bloqueado) {
        inspectorSubtitulo.textContent = 'Esta data está BLOQUEADA manualmente (clientes não conseguem selecioná-la).';
        btnToggleBloqueioDia.textContent = 'Desbloquear esta data no site';
      } else {
        inspectorSubtitulo.textContent = `${pedidosDoDia.length} de ${LIMITE_BOLOS_POR_DIA} vagas ocupadas neste dia.`;
        btnToggleBloqueioDia.textContent = 'Bloquear esta data (Folga / Feriado / Agenda Cheia)';
      }

      if (pedidosDoDia.length === 0) {
        inspectorListaPedidos.innerHTML = `<p class="admin-muted">Nenhum bolo agendado para esta data.</p>`;
      } else {
        inspectorListaPedidos.innerHTML = pedidosDoDia
          .map(
            (p) => `
            <div class="inspector-order-item">
              <div>
                <strong>${p.horarioRetirada} — ${p.cliente}</strong>
                <span>${p.bolo} (${p.massa} / ${p.recheio})</span>
              </div>
              <span class="order-status-pill ${classeBadgeStatus(p.status)}">${p.status}</span>
            </div>
          `
          )
          .join('');
      }
    }

    function renderizarCalendarioAdmin() {
      const dataTitulo = new Date(anoAdmin, mesAdmin, 1);
      adminCalTitulo.textContent = dataTitulo.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric'
      });

      adminCalGrid.innerHTML = '';

      const primeiroDiaSemana = new Date(anoAdmin, mesAdmin, 1).getDay();
      const totalDiasMes = new Date(anoAdmin, mesAdmin + 1, 0).getDate();

      for (let i = 0; i < primeiroDiaSemana; i++) {
        const vazio = document.createElement('div');
        vazio.className = 'cal-day empty';
        adminCalGrid.appendChild(vazio);
      }

      for (let dia = 1; dia <= totalDiasMes; dia++) {
        const dataCelula = new Date(anoAdmin, mesAdmin, dia);
        const diaSemana = dataCelula.getDay();
        const dataISO = PedidosBanco.formatarDataISO(dataCelula);

        const isDiaFechadoPadrao = diaSemana === 0 || diaSemana === 1;
        const isBloqueadoManual = PedidosBanco.isDataBloqueada(dataISO);
        const qtdAtivos = PedidosBanco.listarTodos().filter(
          (p) => p.dataRetirada === dataISO && p.status !== 'Cancelado'
        ).length;

        const btnDia = document.createElement('button');
        btnDia.type = 'button';
        btnDia.className = 'cal-day';

        if (isDiaFechadoPadrao) {
          btnDia.classList.add('disabled');
          btnDia.disabled = true;
          btnDia.textContent = dia;
        } else if (isBloqueadoManual) {
          btnDia.classList.add('full');
          btnDia.innerHTML = `<span>${dia}</span><span class="cal-day-tag">Bloq.</span>`;
        } else if (qtdAtivos >= LIMITE_BOLOS_POR_DIA) {
          btnDia.classList.add('full');
          btnDia.innerHTML = `<span>${dia}</span><span class="cal-day-tag">4/4</span>`;
        } else {
          btnDia.classList.add('available');
          btnDia.innerHTML = `<span>${dia}</span><span class="cal-day-tag">${qtdAtivos}/4</span>`;
        }

        if (dataInspecionadaISO === dataISO) {
          btnDia.classList.add('selected');
        }

        if (!isDiaFechadoPadrao) {
          btnDia.addEventListener('click', () => {
            inspecionarDia(dataISO);
            renderizarCalendarioAdmin();
          });
        }

        adminCalGrid.appendChild(btnDia);
      }
    }

    btnToggleBloqueioDia.addEventListener('click', async () => {
      if (!dataInspecionadaISO) return;
      btnToggleBloqueioDia.disabled = true;
      await PedidosBanco.alternarBloqueioData(dataInspecionadaISO);
      btnToggleBloqueioDia.disabled = false;
      inspecionarDia(dataInspecionadaISO);
      renderizarCalendarioAdmin();
    });

    adminCalPrev.addEventListener('click', () => {
      mesAdmin--;
      if (mesAdmin < 0) {
        mesAdmin = 11;
        anoAdmin--;
      }
      renderizarCalendarioAdmin();
    });

    adminCalNext.addEventListener('click', () => {
      mesAdmin++;
      if (mesAdmin > 11) {
        mesAdmin = 0;
        anoAdmin++;
      }
      renderizarCalendarioAdmin();
    });

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        tabButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        const alvo = btn.dataset.tab;
        tabPedidos.hidden = alvo !== 'pedidos';
        tabAgenda.hidden = alvo !== 'agenda';

        if (alvo === 'agenda') {
          renderizarCalendarioAdmin();
        }
      });
    });

    filtroBusca.addEventListener('input', renderizarPedidos);
    filtroStatus.addEventListener('change', renderizarPedidos);
    filtroDataRetirada.addEventListener('change', renderizarPedidos);
    btnLimparFiltros.addEventListener('click', () => {
      filtroBusca.value = '';
      filtroStatus.value = 'TODOS';
      filtroDataRetirada.value = '';
      renderizarPedidos();
    });

    btnExportarBackup.addEventListener('click', () => {
      const dadosBackup = {
        exportadoEm: new Date().toISOString(),
        pedidos: PedidosBanco.listarTodos(),
        datasBloqueadas: PedidosBanco.listarDatasBloqueadas()
      };
      const blob = new Blob([JSON.stringify(dadosBackup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `backup-bigui-doces-${PedidosBanco.formatarDataISO(new Date())}.json`;
      link.click();
      URL.revokeObjectURL(url);
    });

    btnAbrirTelaManual.addEventListener('click', abrirTelaPedidoManual);
    btnVoltarPainelManual.addEventListener('click', voltarParaPainel);
    btnCancelarPedidoManual.addEventListener('click', voltarParaPainel);

    formManual.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btnSubmitManual = formManual.querySelector('button[type="submit"]');
      btnSubmitManual.disabled = true;
      btnSubmitManual.textContent = 'Salvando no banco...';

      const novoId = `MAN${Math.floor(1000 + Math.random() * 9000)}`;

      const salvou = await PedidosBanco.registrarNovo({
        id: novoId,
        criadoEm: new Date().toISOString(),
        cliente: document.getElementById('man-cliente').value.trim(),
        whatsapp: document.getElementById('man-whatsapp').value.trim(),
        dataRetirada: document.getElementById('man-data').value,
        horarioRetirada: document.getElementById('man-horario').value,
        bolo: document.getElementById('man-bolo').value.trim(),
        fatias: '',
        massa: document.getElementById('man-massa').value.trim(),
        recheio: document.getElementById('man-recheio').value.trim(),
        adicionais: [],
        cobertura: document.getElementById('man-cobertura').value.trim(),
        decoracao: 'Conforme combinado',
        decoracaoObs: document.getElementById('man-obs').value.trim(),
        pagamento: document.getElementById('man-pagamento').value,
        total: Number(document.getElementById('man-total').value) || 0,
        status: 'Confirmado'
      });

      btnSubmitManual.disabled = false;
      btnSubmitManual.textContent = 'Salvar Pedido e Reservar Vaga';

      if (!salvou) return;

      formManual.reset();
      voltarParaPainel();
      atualizarTudo();
    });

    function atualizarTudo() {
      atualizarKPIs();
      renderizarPedidos();
      renderizarCalendarioAdmin();
      if (dataInspecionadaISO) {
        inspecionarDia(dataInspecionadaISO);
      }
    }

    async function sincronizarEAtualizar() {
      await PedidosBanco.sincronizar();
      atualizarTudo();
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !dashboard.hidden) {
        sincronizarEAtualizar();
      }
    });

    setInterval(() => {
      if (!document.hidden && !dashboard.hidden) {
        sincronizarEAtualizar();
      }
    }, 15000);

    atualizarTudo();
  }
});