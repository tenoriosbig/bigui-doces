document.addEventListener('DOMContentLoaded', async () => {
  const CHAVE_SESSAO_ADMIN = 'bigui_doces_admin_logado';

  // Protege a rota: se não estiver logado no painel, redireciona para a tela de login
  if (sessionStorage.getItem(CHAVE_SESSAO_ADMIN) !== '1') {
    window.location.href = 'admin.html';
    return;
  }

  const btnAdminSair = document.getElementById('btn-admin-sair');
  const formManual = document.getElementById('form-pedido-manual');
  const btnSalvarManual = document.getElementById('btn-salvar-manual');
  const inputData = document.getElementById('man-data');
  const avisoVagas = document.getElementById('man-aviso-vagas');
  const inputBolo = document.getElementById('man-bolo');
  const inputTotal = document.getElementById('man-total');

  btnAdminSair.addEventListener('click', () => {
    sessionStorage.removeItem(CHAVE_SESSAO_ADMIN);
    window.location.href = 'admin.html';
  });

  // Preenche sugestões automáticas de tamanhos e recheios a partir do catálogo
  const mapaPrecosBolo = new Map();
  if (typeof CATALOGO_TAMANHOS !== 'undefined') {
    const datalistBolos = document.getElementById('sugestoes-bolos');
    Object.entries(CATALOGO_TAMANHOS).forEach(([formato, itens]) => {
      itens.forEach((item) => {
        const label = `${formato} — ${item.nome} (${item.fatias})`;
        mapaPrecosBolo.set(label, item.preco);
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

  // Ao escolher um tamanho da lista de sugestões, preenche o valor sugerido se estiver vazio
  inputBolo.addEventListener('change', () => {
    const precoSugerido = mapaPrecosBolo.get(inputBolo.value);
    if (precoSugerido && !inputTotal.value) {
      inputTotal.value = precoSugerido.toFixed(2);
    }
  });

  // Sincroniza com o Supabase para informar vagas disponíveis na data selecionada
  await PedidosBanco.sincronizar();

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
      avisoVagas.textContent = `⚠️ Atenção: esta data já possui ${ocupadas}/${limite} bolos agendados.`;
      avisoVagas.className = 'manual-field-hint hint-warning';
    } else {
      avisoVagas.textContent = `✓ Disponível: ${ocupadas} de ${limite} vagas ocupadas neste dia.`;
      avisoVagas.className = 'manual-field-hint hint-ok';
    }
  }

  inputData.addEventListener('change', atualizarAvisoVagas);

  formManual.addEventListener('submit', async (e) => {
    e.preventDefault();

    btnSalvarManual.disabled = true;
    btnSalvarManual.textContent = 'Salvando no banco...';

    const novoId = `MAN${Math.floor(1000 + Math.random() * 9000)}`;

    const salvou = await PedidosBanco.registrarNovo({
      id: novoId,
      criadoEm: new Date().toISOString(),
      cliente: document.getElementById('man-cliente').value.trim(),
      whatsapp: document.getElementById('man-whatsapp').value.trim(),
      dataRetirada: inputData.value,
      horarioRetirada: document.getElementById('man-horario').value,
      bolo: inputBolo.value.trim(),
      fatias: '',
      massa: document.getElementById('man-massa').value.trim(),
      recheio: document.getElementById('man-recheio').value.trim(),
      adicionais: [],
      cobertura: document.getElementById('man-cobertura').value.trim(),
      decoracao: 'Conforme combinado',
      decoracaoObs: document.getElementById('man-obs').value.trim(),
      pagamento: document.getElementById('man-pagamento').value,
      total: Number(inputTotal.value) || 0,
      status: document.getElementById('man-status').value
    });

    if (!salvou) {
      btnSalvarManual.disabled = false;
      btnSalvarManual.textContent = 'Salvar Pedido e Reservar Vaga';
      return;
    }

    window.location.href = 'admin.html?salvo=1';
  });
});