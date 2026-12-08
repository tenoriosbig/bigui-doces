document.addEventListener('DOMContentLoaded', async () => {
  const CHAVE_SESSAO_ADMIN = 'bigui_doces_admin_logado';

  if (sessionStorage.getItem(CHAVE_SESSAO_ADMIN) !== '1') {
    window.location.href = 'admin.html';
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const editId = params.get('edit');
  const isEdicao = Boolean(editId);

  const btnAdminSair = document.getElementById('btn-admin-sair');
  const formManual = document.getElementById('form-pedido-manual');
  const btnSalvarManual = document.getElementById('btn-salvar-manual');
  const inputData = document.getElementById('man-data');
  const avisoVagas = document.getElementById('man-aviso-vagas');
  const inputBolo = document.getElementById('man-bolo');
  const inputFatias = document.getElementById('man-fatias');
  const inputTotal = document.getElementById('man-total');

  btnAdminSair.addEventListener('click', () => {
    sessionStorage.removeItem(CHAVE_SESSAO_ADMIN);
    window.location.href = 'admin.html';
  });

  // Sugestões automáticas de tamanhos e recheios do catálogo
  const mapaInfoBolo = new Map();
  if (typeof CATALOGO_TAMANHOS !== 'undefined') {
    const datalistBolos = document.getElementById('sugestoes-bolos');
    Object.entries(CATALOGO_TAMANHOS).forEach(([formato, itens]) => {
      itens.forEach((item) => {
        const label = `${formato} — ${item.nome}`;
        mapaInfoBolo.set(label, { preco: item.preco, fatias: item.fatias });
        const opt = document.createElement('option');
        opt.value = label;
        datalistBolos.appendChild(opt);
      });
    });
  }

  if (typeof CATALOGO_RECHEIOS !== 'undefined') {
    const datalistRecheios = document.getElementById('sugestoes-recheios');
    CATALOGO_RECHEIOS.forEach((r) => {
      const opt = document.createElement('option');
      opt.value = r.nome;
      datalistRecheios.appendChild(opt);
    });
  }

  inputBolo.addEventListener('change', () => {
    const info = mapaInfoBolo.get(inputBolo.value);
    if (info) {
      if (!inputFatias.value) inputFatias.value = info.fatias;
      if (!inputTotal.value) inputTotal.value = info.preco.toFixed(2);
    }
  });

  // Sincroniza dados com o Supabase
  await PedidosBanco.sincronizar();

  // Se estiver em MODO EDIÇÃO, carrega os dados do pedido nos campos
  if (isEdicao) {
    const pedidoAlvo = PedidosBanco.listarTodos().find((p) => p.id === editId);
    if (!pedidoAlvo) {
      alert('Pedido não encontrado no banco de dados.');
      window.location.href = 'admin.html';
      return;
    }

    document.title = `Editar Pedido #${pedidoAlvo.id} — Bigui Doces`;
    document.getElementById('manual-badge').textContent = `Editando pedido #${pedidoAlvo.id}`;
    document.getElementById('manual-titulo').textContent = `Editar Pedido #${pedidoAlvo.id}`;
    document.getElementById('manual-subtitulo').textContent =
      'Altere qualquer informação abaixo. Ao salvar, o registro será atualizado automaticamente no banco de dados.';
    btnSalvarManual.textContent = 'Salvar Alterações no Banco';

    document.getElementById('man-cliente').value = pedidoAlvo.cliente || '';
    document.getElementById('man-whatsapp').value = pedidoAlvo.whatsapp || '';
    inputData.value = pedidoAlvo.dataRetirada || '';
    document.getElementById('man-horario').value = pedidoAlvo.horarioRetirada || '14:00';
    inputBolo.value = pedidoAlvo.bolo || '';
    inputFatias.value = pedidoAlvo.fatias || '';
    document.getElementById('man-massa').value = pedidoAlvo.massa || '';
    document.getElementById('man-recheio').value = pedidoAlvo.recheio || '';
    document.getElementById('man-adicionais').value = Array.isArray(pedidoAlvo.adicionais)
      ? pedidoAlvo.adicionais.join(', ')
      : '';
    document.getElementById('man-cobertura').value = pedidoAlvo.cobertura || '';
    document.getElementById('man-decoracao').value = pedidoAlvo.decoracao || '';
    inputTotal.value = Number(pedidoAlvo.total || 0).toFixed(2);
    document.getElementById('man-obs').value = pedidoAlvo.decoracaoObs || '';

    // Garante que a forma de pagamento vinda do site (ex: "Pix — Sinal 50% (R$ 90,00)") apareça selecionada
    const selectPagamento = document.getElementById('man-pagamento');
    if (pedidoAlvo.pagamento) {
      const existeOpcao = Array.from(selectPagamento.options).some(
        (opt) => opt.value === pedidoAlvo.pagamento
      );
      if (!existeOpcao) {
        const optCustom = document.createElement('option');
        optCustom.value = pedidoAlvo.pagamento;
        optCustom.textContent = pedidoAlvo.pagamento;
        selectPagamento.prepend(optCustom);
      }
      selectPagamento.value = pedidoAlvo.pagamento;
    }

    const selectStatus = document.getElementById('man-status');
    if (pedidoAlvo.status) {
      selectStatus.value = pedidoAlvo.status;
    }
  }

  function atualizarAvisoVagas() {
    const dataISO = inputData.value;
    if (!dataISO) {
      avisoVagas.textContent = 'Selecione a data para conferir as vagas.';
      avisoVagas.className = 'manual-field-hint';
      return;
    }

    if (PedidosBanco.isDataBloqueada(dataISO)) {
      avisoVagas.textContent = '⚠️ Atenção: esta data está bloqueada manualmente na agenda.';
      avisoVagas.className = 'manual-field-hint hint-warning';
      return;
    }

    const ocupadas = PedidosBanco.contarPorData(dataISO);
    const limite = typeof LIMITE_BOLOS_POR_DIA !== 'undefined' ? LIMITE_BOLOS_POR_DIA : 4;

    if (ocupadas >= limite) {
      avisoVagas.textContent = `⚠️ Atenção: esta data possui ${ocupadas}/${limite} bolos agendados.`;
      avisoVagas.className = 'manual-field-hint hint-warning';
    } else {
      avisoVagas.textContent = `✓ Disponível: ${ocupadas} de ${limite} vagas ocupadas neste dia.`;
      avisoVagas.className = 'manual-field-hint hint-ok';
    }
  }

  inputData.addEventListener('change', atualizarAvisoVagas);
  if (inputData.value) atualizarAvisoVagas();

  formManual.addEventListener('submit', async (e) => {
    e.preventDefault();

    btnSalvarManual.disabled = true;
    btnSalvarManual.textContent = isEdicao ? 'Atualizando no banco...' : 'Salvando no banco...';

    const adicionaisArray = document
      .getElementById('man-adicionais')
      .value.split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    const dadosFormulario = {
      cliente: document.getElementById('man-cliente').value.trim(),
      whatsapp: document.getElementById('man-whatsapp').value.trim(),
      dataRetirada: inputData.value,
      horarioRetirada: document.getElementById('man-horario').value,
      bolo: inputBolo.value.trim(),
      fatias: inputFatias.value.trim(),
      massa: document.getElementById('man-massa').value.trim(),
      recheio: document.getElementById('man-recheio').value.trim(),
      adicionais: adicionaisArray,
      cobertura: document.getElementById('man-cobertura').value.trim(),
      decoracao: document.getElementById('man-decoracao').value.trim() || 'Acabamento Liso',
      decoracaoObs: document.getElementById('man-obs').value.trim(),
      pagamento: document.getElementById('man-pagamento').value,
      total: Number(inputTotal.value) || 0,
      status: document.getElementById('man-status').value
    };

    if (isEdicao) {
      const atualizou = await PedidosBanco.atualizarPedido(editId, dadosFormulario);
      if (!atualizou) {
        btnSalvarManual.disabled = false;
        btnSalvarManual.textContent = 'Salvar Alterações no Banco';
        return;
      }
      window.location.href = 'admin.html?editado=1';
    } else {
      const novoId = `MAN${Math.floor(1000 + Math.random() * 9000)}`;
      const salvou = await PedidosBanco.registrarNovo({
        id: novoId,
        criadoEm: new Date().toISOString(),
        ...dadosFormulario
      });

      if (!salvou) {
        btnSalvarManual.disabled = false;
        btnSalvarManual.textContent = 'Salvar Pedido e Reservar Vaga';
        return;
      }
      window.location.href = 'admin.html?salvo=1';
    }
  });
});