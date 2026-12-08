document.addEventListener('DOMContentLoaded', async () => {
  // =========================================================
  // LÓGICA DA PÁGINA 1 (index.html)
  // =========================================================
  if (document.getElementById('pagina-1')) {
    const btnMontarBolo = document.getElementById('btn-montar-bolo');
    const btnBolosCasa = document.getElementById('btn-bolos-casa');
    const modalBolosCasa = document.getElementById('modal-bolos-casa');
    const btnFecharModal = document.getElementById('btn-fechar-modal');
    const btnModalMontar = document.getElementById('btn-modal-montar');

    function iniciarNovaMontagem() {
      PedidoStorage.limpar();
      window.location.href = 'tamanho.html';
    }

    btnMontarBolo.addEventListener('click', iniciarNovaMontagem);
    btnModalMontar.addEventListener('click', iniciarNovaMontagem);

    btnBolosCasa.addEventListener('click', () => {
      modalBolosCasa.hidden = false;
    });

    btnFecharModal.addEventListener('click', () => {
      modalBolosCasa.hidden = true;
    });

    modalBolosCasa.addEventListener('click', (e) => {
      if (e.target === modalBolosCasa) {
        modalBolosCasa.hidden = true;
      }
    });
  }

  // =========================================================
  // LÓGICA DA PÁGINA 2 (tamanho.html — Etapa 1 de 7)
  // =========================================================
  if (document.getElementById('pagina-2')) {
    let pedido = PedidoStorage.carregar();

    const typeButtons = document.querySelectorAll('.type-btn');
    const gridTamanhos = document.getElementById('grid-tamanhos');
    const btnP2Avancar = document.getElementById('btn-p2-avancar');
    const p2PrecoDisplay = document.getElementById('p2-preco-display');
    const p2ResumoTitulo = document.getElementById('p2-resumo-titulo');
    const p2ResumoSub = document.getElementById('p2-resumo-sub');

    function aplicarSelecaoTamanho(formato, item) {
      pedido.formato = formato;
      pedido.tamanhoObj = item;
      pedido.valorBase = item.preco;
      PedidoStorage.salvar(pedido);

      p2ResumoTitulo.textContent = item.nome;
      p2ResumoSub.textContent = `Serve aproximadamente ${item.fatias}`;
      p2PrecoDisplay.textContent = formatarMoeda(PedidoStorage.calcularTotal(pedido));

      renderizarBoloNoSuporte(pedido);

      btnP2Avancar.disabled = false;
      btnP2Avancar.classList.add('ready');
      btnP2Avancar.textContent = 'Escolha a massa';
    }

    function renderizarTamanhos(formato) {
      const lista = CATALOGO_TAMANHOS[formato] || [];
      gridTamanhos.innerHTML = '';

      lista.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'size-card';

        if (pedido.tamanhoObj && pedido.tamanhoObj.id === item.id) {
          btn.classList.add('selected');
        }

        btn.innerHTML = `
          <span class="size-code">${item.sigla}</span>
          <span class="size-slices">${item.fatias}</span>
          <span class="size-price">${formatarMoeda(item.preco)}</span>
        `;

        btn.addEventListener('click', () => {
          document.querySelectorAll('.size-card').forEach((c) => c.classList.remove('selected'));
          btn.classList.add('selected');
          aplicarSelecaoTamanho(formato, item);
        });

        gridTamanhos.appendChild(btn);
      });
    }

    typeButtons.forEach((btn) => {
      if (btn.dataset.formato === pedido.formato) {
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
      } else {
        btn.classList.remove('active');
        btn.setAttribute('aria-selected', 'false');
      }

      btn.addEventListener('click', () => {
        typeButtons.forEach((b) => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');

        const novoFormato = btn.dataset.formato;
        pedido.formato = novoFormato;
        pedido.tamanhoObj = null;
        pedido.valorBase = 0;
        PedidoStorage.salvar(pedido);

        renderizarBoloNoSuporte(pedido);
        p2ResumoTitulo.textContent = 'Monte o seu bolo';
        p2ResumoSub.textContent = 'Preço somando';
        p2PrecoDisplay.textContent = 'R$ 0,00';

        btnP2Avancar.disabled = true;
        btnP2Avancar.classList.remove('ready');
        btnP2Avancar.textContent = 'Escolha o tamanho';

        renderizarTamanhos(novoFormato);
      });
    });

    renderizarTamanhos(pedido.formato);
    if (pedido.tamanhoObj) {
      aplicarSelecaoTamanho(pedido.formato, pedido.tamanhoObj);
    }

    btnP2Avancar.addEventListener('click', () => {
      if (!pedido.tamanhoObj) return;
      window.location.href = 'massa.html';
    });
  }

  // =========================================================
  // LÓGICA DA PÁGINA 3 (massa.html — Etapa 2 de 7)
  // =========================================================
  if (document.getElementById('pagina-3')) {
    let pedido = PedidoStorage.carregar();

    if (!pedido.tamanhoObj) {
      window.location.href = 'tamanho.html';
      return;
    }

    const p3ResumoTitulo = document.getElementById('p3-resumo-titulo');
    const p3ResumoSub = document.getElementById('p3-resumo-sub');
    const p3PrecoDisplay = document.getElementById('p3-preco-display');
    const massaCards = document.querySelectorAll('#grid-massas .option-card');
    const btnP3Avancar = document.getElementById('btn-p3-avancar');

    p3ResumoTitulo.textContent = pedido.tamanhoObj.nome;
    p3ResumoSub.textContent = `Serve ${pedido.tamanhoObj.pessoas} pessoas`;
    p3PrecoDisplay.textContent = formatarMoeda(PedidoStorage.calcularTotal(pedido));

    renderizarBoloNoSuporte(pedido);

    function selecionarMassa(tipoMassa) {
      pedido.massa = tipoMassa;
      PedidoStorage.salvar(pedido);

      massaCards.forEach((card) => {
        card.classList.toggle('selected', card.dataset.massa === tipoMassa);
      });

      renderizarBoloNoSuporte(pedido);

      btnP3Avancar.disabled = false;
      btnP3Avancar.classList.add('ready');
      btnP3Avancar.textContent = 'Escolha o recheio';
    }

    massaCards.forEach((card) => {
      card.addEventListener('click', () => {
        selecionarMassa(card.dataset.massa);
      });
    });

    if (pedido.massa) {
      selecionarMassa(pedido.massa);
    }

    btnP3Avancar.addEventListener('click', () => {
      if (!pedido.massa) return;
      window.location.href = 'recheio.html';
    });
  }

  // =========================================================
  // LÓGICA DA PÁGINA 4 (recheio.html — Etapa 3 de 7)
  // =========================================================
  if (document.getElementById('pagina-4')) {
    let pedido = PedidoStorage.carregar();

    if (!pedido.tamanhoObj || !pedido.massa) {
      window.location.href = !pedido.tamanhoObj ? 'tamanho.html' : 'massa.html';
      return;
    }

    const p4ResumoTitulo = document.getElementById('p4-resumo-titulo');
    const p4ResumoMassa = document.getElementById('p4-resumo-massa');
    const p4ResumoAdicionais = document.getElementById('p4-resumo-adicionais');
    const p4PrecoDisplay = document.getElementById('p4-preco-display');
    const gridRecheios = document.getElementById('grid-recheios');
    const gridAdicionais = document.getElementById('grid-adicionais');
    const btnP4Avancar = document.getElementById('btn-p4-avancar');

    const faixaTamanho = pedido.tamanhoObj.faixa || 'P';

    function atualizarResumoP4() {
      p4ResumoTitulo.textContent = pedido.tamanhoObj.nome;
      p4ResumoMassa.textContent = `Massa ${pedido.massa}`;

      if (pedido.adicionaisIds.length > 0) {
        const nomesAdd = pedido.adicionaisIds
          .map((id) => CATALOGO_ADICIONAIS.find((a) => a.id === id)?.nome)
          .filter(Boolean);
        p4ResumoAdicionais.textContent = `+ ${nomesAdd.join(', ')}`;
      } else {
        p4ResumoAdicionais.textContent = '';
      }

      p4PrecoDisplay.textContent = formatarMoeda(PedidoStorage.calcularTotal(pedido));
      renderizarBoloNoSuporte(pedido);

      if (pedido.recheioObj) {
        btnP4Avancar.disabled = false;
        btnP4Avancar.classList.add('ready');
        btnP4Avancar.textContent = 'Escolha a cobertura';
      }
    }

    CATALOGO_RECHEIOS.forEach((recheio) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filling-card';
      if (pedido.recheioObj && pedido.recheioObj.id === recheio.id) {
        btn.classList.add('selected');
      }

      btn.innerHTML = `
        <span class="filling-dot" style="background-color: ${recheio.cor};"></span>
        <span class="filling-name">${recheio.nome}</span>
      `;

      btn.addEventListener('click', () => {
        document.querySelectorAll('.filling-card').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');

        pedido.recheioObj = recheio;
        PedidoStorage.salvar(pedido);
        atualizarResumoP4();
      });

      gridRecheios.appendChild(btn);
    });

    CATALOGO_ADICIONAIS.forEach((add) => {
      const valorParaTamanho = add.precos[faixaTamanho] || 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'addon-chip';

      if (pedido.adicionaisIds.includes(add.id)) {
        btn.classList.add('selected');
      }

      btn.innerHTML = `
        <span class="addon-left">
          <span class="addon-check" aria-hidden="true">✓</span>
          <span class="addon-name">${add.nome}</span>
        </span>
        <span class="addon-price">+ ${formatarMoeda(valorParaTamanho)}</span>
      `;

      btn.addEventListener('click', () => {
        const idx = pedido.adicionaisIds.indexOf(add.id);
        if (idx >= 0) {
          pedido.adicionaisIds.splice(idx, 1);
          btn.classList.remove('selected');
        } else {
          pedido.adicionaisIds.push(add.id);
          btn.classList.add('selected');
        }

        PedidoStorage.salvar(pedido);
        atualizarResumoP4();
      });

      gridAdicionais.appendChild(btn);
    });

    atualizarResumoP4();

    btnP4Avancar.addEventListener('click', () => {
      if (!pedido.recheioObj) return;
      window.location.href = 'cobertura.html';
    });
  }

  // =========================================================
  // LÓGICA DA PÁGINA 5 (cobertura.html — Etapa 4 de 7)
  // =========================================================
  if (document.getElementById('pagina-5')) {
    let pedido = PedidoStorage.carregar();

    if (!pedido.tamanhoObj || !pedido.massa || !pedido.recheioObj) {
      window.location.href = 'recheio.html';
      return;
    }

    const p5ResumoTitulo = document.getElementById('p5-resumo-titulo');
    const p5ResumoDetalhes = document.getElementById('p5-resumo-detalhes');
    const p5ResumoCobertura = document.getElementById('p5-resumo-cobertura');
    const p5PrecoDisplay = document.getElementById('p5-preco-display');

    const coberturaCards = document.querySelectorAll('#grid-coberturas .option-card');
    const tagPrecoGanache = document.getElementById('tag-preco-ganache');
    const previewSwatchChantilly = document.getElementById('preview-swatch-chantilly');

    const painelCoresChantilly = document.getElementById('painel-cores-chantilly');
    const nomeCorSelecionada = document.getElementById('nome-cor-selecionada');
    const colorDotButtons = document.querySelectorAll('.color-dot-btn');
    const btnDiscoCor = document.getElementById('btn-disco-cor');
    const inputCorLivre = document.getElementById('input-cor-livre');

    const btnP5Avancar = document.getElementById('btn-p5-avancar');

    const valorGanache = PedidoStorage.precoGanacheParaTamanho(pedido.tamanhoObj);
    tagPrecoGanache.textContent = `+ ${formatarMoeda(valorGanache)}`;

    function atualizarTelaP5() {
      p5ResumoTitulo.textContent = pedido.tamanhoObj.nome;
      p5ResumoDetalhes.textContent = `Massa ${pedido.massa} • ${pedido.recheioObj.nome}`;

      if (pedido.cobertura === 'Chantilly') {
        p5ResumoCobertura.textContent = `Cobertura: Chantilly (${pedido.corChantillyNome})`;
      } else if (pedido.cobertura) {
        p5ResumoCobertura.textContent = `Cobertura: ${pedido.cobertura}`;
      } else {
        p5ResumoCobertura.textContent = '';
      }

      p5PrecoDisplay.textContent = formatarMoeda(PedidoStorage.calcularTotal(pedido));
      previewSwatchChantilly.style.background = pedido.corChantillyHex || '#FFFDF9';

      renderizarBoloNoSuporte(pedido);

      if (pedido.cobertura) {
        btnP5Avancar.disabled = false;
        btnP5Avancar.classList.add('ready');
        btnP5Avancar.textContent = 'Escolha a decoração';
      }
    }

    function aplicarCorChantilly(hex, nome, isDiscoLivre = false) {
      pedido.corChantillyHex = hex;
      pedido.corChantillyNome = nome;
      PedidoStorage.salvar(pedido);

      nomeCorSelecionada.textContent = nome;

      colorDotButtons.forEach((btn) => {
        btn.classList.toggle('active', !isDiscoLivre && btn.dataset.corHex.toUpperCase() === hex.toUpperCase());
      });
      btnDiscoCor.classList.toggle('active', isDiscoLivre);

      atualizarTelaP5();
    }

    function selecionarCobertura(tipoCobertura) {
      pedido.cobertura = tipoCobertura;
      PedidoStorage.salvar(pedido);

      coberturaCards.forEach((card) => {
        card.classList.toggle('selected', card.dataset.cobertura === tipoCobertura);
      });

      painelCoresChantilly.hidden = tipoCobertura !== 'Chantilly';

      atualizarTelaP5();
    }

    coberturaCards.forEach((card) => {
      card.addEventListener('click', () => {
        selecionarCobertura(card.dataset.cobertura);
      });
    });

    colorDotButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        aplicarCorChantilly(btn.dataset.corHex, btn.dataset.corNome, false);
      });
    });

    inputCorLivre.addEventListener('input', (e) => {
      const hexEscolhido = e.target.value;
      aplicarCorChantilly(hexEscolhido, `Personalizada (${hexEscolhido.toUpperCase()})`, true);
    });

    const presetSalvo = Array.from(colorDotButtons).find(
      (b) => b.dataset.corHex.toUpperCase() === (pedido.corChantillyHex || '').toUpperCase()
    );
    if (presetSalvo) {
      aplicarCorChantilly(presetSalvo.dataset.corHex, presetSalvo.dataset.corNome, false);
    } else if (pedido.corChantillyHex) {
      inputCorLivre.value = pedido.corChantillyHex;
      aplicarCorChantilly(pedido.corChantillyHex, pedido.corChantillyNome || 'Personalizada', true);
    }

    if (pedido.cobertura) {
      selecionarCobertura(pedido.cobertura);
    } else {
      atualizarTelaP5();
    }

    btnP5Avancar.addEventListener('click', () => {
      if (!pedido.cobertura) return;
      window.location.href = 'decoracao.html';
    });
  }

  // =========================================================
  // LÓGICA DA PÁGINA 6 (decoracao.html — Etapa 5 de 7)
  // =========================================================
  if (document.getElementById('pagina-6')) {
    let pedido = PedidoStorage.carregar();

    if (!pedido.tamanhoObj || !pedido.massa || !pedido.recheioObj || !pedido.cobertura) {
      window.location.href = 'cobertura.html';
      return;
    }

    if (pedido.decoracaoObj && !CATALOGO_DECORACOES.some((d) => d.id === pedido.decoracaoObj.id)) {
      pedido.decoracaoObj = null;
      PedidoStorage.salvar(pedido);
    }

    const p6ResumoTitulo = document.getElementById('p6-resumo-titulo');
    const p6ResumoDetalhes = document.getElementById('p6-resumo-detalhes');
    const p6ResumoDecoracao = document.getElementById('p6-resumo-decoracao');
    const p6PrecoDisplay = document.getElementById('p6-preco-display');

    const gridDecoracoes = document.getElementById('grid-decoracoes');
    const avisoPersonalizada = document.getElementById('aviso-decoracao-personalizada');
    const inputDecoracaoObs = document.getElementById('input-decoracao-obs');
    const btnP6Avancar = document.getElementById('btn-p6-avancar');

    inputDecoracaoObs.value = pedido.decoracaoObs || '';

    function atualizarTelaP6() {
      p6ResumoTitulo.textContent = pedido.tamanhoObj.nome;

      const infoCob =
        pedido.cobertura === 'Chantilly'
          ? `Chantilly (${pedido.corChantillyNome})`
          : pedido.cobertura;
      p6ResumoDetalhes.textContent = `Massa ${pedido.massa} • ${pedido.recheioObj.nome} • ${infoCob}`;

      if (pedido.decoracaoObj) {
        p6ResumoDecoracao.textContent = `Decoração: ${pedido.decoracaoObj.nome}`;
        avisoPersonalizada.classList.toggle('highlighted', Boolean(pedido.decoracaoObj.personalizada));

        btnP6Avancar.disabled = false;
        btnP6Avancar.classList.add('ready');
        btnP6Avancar.textContent = 'Escolher data de retirada';
      } else {
        p6ResumoDecoracao.textContent = '';
        avisoPersonalizada.classList.remove('highlighted');
      }

      p6PrecoDisplay.textContent = formatarMoeda(PedidoStorage.calcularTotal(pedido));
      renderizarBoloNoSuporte(pedido);
    }

    CATALOGO_DECORACOES.forEach((dec) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'option-card';

      if (pedido.decoracaoObj && pedido.decoracaoObj.id === dec.id) {
        btn.classList.add('selected');
      }

      btn.innerHTML = `
        <span class="option-swatch ${dec.swatchClass}" aria-hidden="true"></span>
        <div class="option-info">
          <span class="option-name">${dec.nome}</span>
          <span class="option-desc">${dec.desc}</span>
        </div>
        <span class="option-tag">${dec.tag}</span>
      `;

      btn.addEventListener('click', () => {
        document.querySelectorAll('#grid-decoracoes .option-card').forEach((c) => c.classList.remove('selected'));
        btn.classList.add('selected');

        pedido.decoracaoObj = dec;
        PedidoStorage.salvar(pedido);
        atualizarTelaP6();
      });

      gridDecoracoes.appendChild(btn);
    });

    inputDecoracaoObs.addEventListener('input', (e) => {
      pedido.decoracaoObs = e.target.value;
      PedidoStorage.salvar(pedido);
    });

    atualizarTelaP6();

    btnP6Avancar.addEventListener('click', () => {
      if (!pedido.decoracaoObj) return;
      pedido.decoracaoObs = inputDecoracaoObs.value.trim();
      PedidoStorage.salvar(pedido);
      window.location.href = 'retirada.html';
    });
  }

  // =========================================================
  // LÓGICA DA PÁGINA 7 (retirada.html — Etapa 6 de 7)
  // =========================================================
  if (document.getElementById('pagina-7')) {
    let pedido = PedidoStorage.carregar();

    if (!pedido.tamanhoObj || !pedido.massa || !pedido.recheioObj || !pedido.cobertura || !pedido.decoracaoObj) {
      window.location.href = 'decoracao.html';
      return;
    }

    const p7ResumoTitulo = document.getElementById('p7-resumo-titulo');
    const p7ResumoDetalhes = document.getElementById('p7-resumo-detalhes');
    const p7ResumoRetirada = document.getElementById('p7-resumo-retirada');
    const p7PrecoDisplay = document.getElementById('p7-preco-display');

    const calMesAno = document.getElementById('cal-mes-ano');
    const btnMesAnterior = document.getElementById('btn-mes-anterior');
    const btnMesProximo = document.getElementById('btn-mes-proximo');
    const calendarDaysGrid = document.getElementById('calendar-days-grid');
    const gridHorarios = document.getElementById('grid-horarios');
    const btnP7Avancar = document.getElementById('btn-p7-avancar');

    // Sincroniza com o Supabase antes de calcular vagas disponíveis
    await PedidosBanco.sincronizar();

    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    // Antecedência mínima: libera sempre a partir do 3º dia
    const dataMinimaRetirada = new Date(hoje);
    dataMinimaRetirada.setDate(hoje.getDate() + ANTECEDENCIA_MINIMA_DIAS);

    if (pedido.dataRetirada) {
      const [anoSalvo, mesSalvo, diaSalvo] = pedido.dataRetirada.split('-').map(Number);
      const dataSalvaObj = new Date(anoSalvo, mesSalvo - 1, diaSalvo);
      dataSalvaObj.setHours(0, 0, 0, 0);

      const diaLotadoOuBloqueado =
        PedidosBanco.contarPorData(pedido.dataRetirada) >= LIMITE_BOLOS_POR_DIA;

      if (dataSalvaObj < dataMinimaRetirada || diaLotadoOuBloqueado) {
        pedido.dataRetirada = null;
        pedido.horarioRetirada = null;
        PedidoStorage.salvar(pedido);
      }
    }

    let mesExibido = dataMinimaRetirada.getMonth();
    let anoExibido = dataMinimaRetirada.getFullYear();

    if (pedido.dataRetirada) {
      const [anoSalvo, mesSalvo] = pedido.dataRetirada.split('-').map(Number);
      anoExibido = anoSalvo;
      mesExibido = mesSalvo - 1;
    }

    function atualizarResumoP7() {
      p7ResumoTitulo.textContent = pedido.tamanhoObj.nome;
      p7ResumoDetalhes.textContent = `Massa ${pedido.massa} • ${pedido.recheioObj.nome} • ${pedido.decoracaoObj.nome}`;
      p7PrecoDisplay.textContent = formatarMoeda(PedidoStorage.calcularTotal(pedido));

      if (pedido.dataRetirada && pedido.horarioRetirada) {
        p7ResumoRetirada.textContent = `Retirada: ${PedidosBanco.formatarDataBR(pedido.dataRetirada)} às ${pedido.horarioRetirada}`;
        btnP7Avancar.disabled = false;
        btnP7Avancar.classList.add('ready');
        btnP7Avancar.textContent = 'Ir para finalização';
      } else if (pedido.dataRetirada) {
        p7ResumoRetirada.textContent = `Dia ${PedidosBanco.formatarDataBR(pedido.dataRetirada)} — escolha o horário`;
        btnP7Avancar.disabled = true;
        btnP7Avancar.classList.remove('ready');
        btnP7Avancar.textContent = 'Escolha o horário de retirada';
      } else {
        p7ResumoRetirada.textContent = 'Selecione a data e horário de retirada';
        btnP7Avancar.disabled = true;
        btnP7Avancar.classList.remove('ready');
        btnP7Avancar.textContent = 'Escolha a data e horário';
      }

      renderizarBoloNoSuporte(pedido);
    }

    function renderizarCalendario() {
      const dataTitulo = new Date(anoExibido, mesExibido, 1);
      calMesAno.textContent = dataTitulo.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric'
      });

      const isMesAtual = anoExibido === hoje.getFullYear() && mesExibido === hoje.getMonth();
      btnMesAnterior.disabled = isMesAtual;

      calendarDaysGrid.innerHTML = '';

      const primeiroDiaSemana = new Date(anoExibido, mesExibido, 1).getDay();
      const totalDiasMes = new Date(anoExibido, mesExibido + 1, 0).getDate();

      for (let i = 0; i < primeiroDiaSemana; i++) {
        const vazio = document.createElement('div');
        vazio.className = 'cal-day empty';
        calendarDaysGrid.appendChild(vazio);
      }

      for (let dia = 1; dia <= totalDiasMes; dia++) {
        const dataCelula = new Date(anoExibido, mesExibido, dia);
        dataCelula.setHours(0, 0, 0, 0);

        const diaSemana = dataCelula.getDay();
        const dataISO = PedidosBanco.formatarDataISO(dataCelula);
        const agendadosNoDia = PedidosBanco.contarPorData(dataISO);

        const isAntesDoPrazo = dataCelula < dataMinimaRetirada;
        const isDiaFechado = diaSemana === 0 || diaSemana === 1;
        const isLotado = agendadosNoDia >= LIMITE_BOLOS_POR_DIA;

        const btnDia = document.createElement('button');
        btnDia.type = 'button';
        btnDia.className = 'cal-day';

        if (isAntesDoPrazo || isDiaFechado) {
          btnDia.classList.add('disabled');
          btnDia.disabled = true;
          btnDia.textContent = dia;
          btnDia.title = isDiaFechado
            ? 'Fechado (retiradas apenas de terça a sábado)'
            : 'Disponível apenas a partir do 3º dia de antecedência';
        } else if (isLotado) {
          btnDia.classList.add('full');
          btnDia.disabled = true;
          btnDia.innerHTML = `<span>${dia}</span><span class="cal-day-tag">Lotado</span>`;
          btnDia.title = 'Agenda cheia (4/4 bolos agendados para este dia)';
        } else {
          btnDia.classList.add('available');
          const vagasRestantes = LIMITE_BOLOS_POR_DIA - agendadosNoDia;
          btnDia.innerHTML = `<span>${dia}</span><span class="cal-day-tag">${vagasRestantes} vag.</span>`;
          btnDia.title = `${vagasRestantes} vaga(s) disponível(is) para retirada`;

          if (pedido.dataRetirada === dataISO) {
            btnDia.classList.add('selected');
          }

          btnDia.addEventListener('click', () => {
            pedido.dataRetirada = dataISO;
            PedidoStorage.salvar(pedido);
            renderizarCalendario();
            renderizarHorarios();
            atualizarResumoP7();
          });
        }

        calendarDaysGrid.appendChild(btnDia);
      }
    }

    function renderizarHorarios() {
      gridHorarios.innerHTML = '';

      HORARIOS_RETIRADA.forEach((hora) => {
        const btnHora = document.createElement('button');
        btnHora.type = 'button';
        btnHora.className = 'time-slot-btn';
        btnHora.textContent = hora;
        btnHora.disabled = !pedido.dataRetirada;

        if (pedido.horarioRetirada === hora && pedido.dataRetirada) {
          btnHora.classList.add('selected');
        }

        btnHora.addEventListener('click', () => {
          if (!pedido.dataRetirada) return;
          pedido.horarioRetirada = hora;
          PedidoStorage.salvar(pedido);
          renderizarHorarios();
          atualizarResumoP7();
        });

        gridHorarios.appendChild(btnHora);
      });
    }

    btnMesAnterior.addEventListener('click', () => {
      if (anoExibido === hoje.getFullYear() && mesExibido === hoje.getMonth()) return;
      mesExibido--;
      if (mesExibido < 0) {
        mesExibido = 11;
        anoExibido--;
      }
      renderizarCalendario();
    });

    btnMesProximo.addEventListener('click', () => {
      mesExibido++;
      if (mesExibido > 11) {
        mesExibido = 0;
        anoExibido++;
      }
      renderizarCalendario();
    });

    renderizarCalendario();
    renderizarHorarios();
    atualizarResumoP7();

    btnP7Avancar.addEventListener('click', () => {
      if (!pedido.dataRetirada || !pedido.horarioRetirada) return;
      window.location.href = 'finalizar.html';
    });
  }

  // =========================================================
  // LÓGICA DA PÁGINA 8 (finalizar.html — Etapa 7 de 7)
  // =========================================================
  if (document.getElementById('pagina-8')) {
    let pedido = PedidoStorage.carregar();

    if (
      !pedido.tamanhoObj ||
      !pedido.massa ||
      !pedido.recheioObj ||
      !pedido.cobertura ||
      !pedido.decoracaoObj ||
      !pedido.dataRetirada ||
      !pedido.horarioRetirada
    ) {
      window.location.href = 'retirada.html';
      return;
    }

    const p8ListaItens = document.getElementById('p8-lista-itens');
    const p8RetiradaBadge = document.getElementById('p8-retirada-badge');
    const p8PrecoTotal = document.getElementById('p8-preco-total');

    const inputClienteNome = document.getElementById('input-cliente-nome');
    const inputClienteWhatsapp = document.getElementById('input-cliente-whatsapp');

    const payMethodButtons = document.querySelectorAll('.pay-method-btn');
    const painelPix = document.getElementById('painel-pix');
    const painelCartao = document.getElementById('painel-cartao');

    const pixModeButtons = document.querySelectorAll('.pix-mode-btn');
    const valorPix50El = document.getElementById('valor-pix-50');
    const valorPix100El = document.getElementById('valor-pix-100');
    const pixValorAtivoEl = document.getElementById('pix-valor-ativo');
    const pixChaveTextoEl = document.getElementById('pix-chave-texto');
    const pixQrCanvasEl = document.getElementById('pix-qrcode-canvas');
    const btnCopiarPix = document.getElementById('btn-copiar-pix');

    const boxPedidoConfirmado = document.getElementById('box-pedido-confirmado');
    const tituloPedidoConfirmado = document.getElementById('titulo-pedido-confirmado');
    const btnP8Finalizar = document.getElementById('btn-p8-finalizar');

    const totalGeral = PedidoStorage.calcularTotal(pedido);
    const valorSinal50 = Number((totalGeral / 2).toFixed(2));
    let payloadPixAtual = '';

    inputClienteNome.value = pedido.clienteNome || '';
    inputClienteWhatsapp.value = pedido.clienteWhatsapp || '';
    pixChaveTextoEl.textContent = `Chave Pix (Celular): ${PIX_CONFIG.chaveExibicao}`;

    function renderizarComanda() {
      const dataBR = PedidosBanco.formatarDataBR(pedido.dataRetirada);
      p8RetiradaBadge.textContent = `${dataBR} • ${pedido.horarioRetirada}`;
      p8PrecoTotal.textContent = formatarMoeda(totalGeral);

      const nomesAdd = (pedido.adicionaisIds || [])
        .map((id) => CATALOGO_ADICIONAIS.find((a) => a.id === id)?.nome)
        .filter(Boolean);

      const descCobertura =
        pedido.cobertura === 'Chantilly'
          ? `Chantilly (${pedido.corChantillyNome})`
          : pedido.cobertura;

      const linhas = [
        { label: 'Tamanho', valor: `${pedido.tamanhoObj.nome} (${pedido.tamanhoObj.fatias})` },
        { label: 'Massa', valor: pedido.massa },
        { label: 'Recheio', valor: pedido.recheioObj.nome },
        {
          label: 'Adicionais',
          valor: nomesAdd.length > 0 ? `${nomesAdd.join(', ')} (+ ${formatarMoeda(PedidoStorage.calcularAcrescimoAdicionais(pedido))})` : 'Nenhum'
        },
        {
          label: 'Cobertura',
          valor: pedido.cobertura === 'Ganache'
            ? `${descCobertura} (+ ${formatarMoeda(PedidoStorage.calcularAcrescimoCobertura(pedido))})`
            : descCobertura
        },
        { label: 'Decoração', valor: pedido.decoracaoObj.nome }
      ];

      if (pedido.decoracaoObs) {
        linhas.push({ label: 'Obs. Topo/Tema', valor: pedido.decoracaoObs });
      }

      linhas.push({ label: 'Retirada no local', valor: `${dataBR} às ${pedido.horarioRetirada}` });

      p8ListaItens.innerHTML = linhas
        .map((l) => `<li><span>${l.label}</span><strong>${l.valor}</strong></li>`)
        .join('');

      renderizarBoloNoSuporte(pedido);
    }

    function atualizarPix() {
      valorPix50El.textContent = formatarMoeda(valorSinal50);
      valorPix100El.textContent = formatarMoeda(totalGeral);

      const valorCobrar = pedido.pixModo === '100' ? totalGeral : valorSinal50;
      pixValorAtivoEl.textContent = formatarMoeda(valorCobrar);

      const idRef = pedido.pedidoIdConfirmado || 'BIGUIDOCES';
      payloadPixAtual = PixBrCode.gerarPayload(valorCobrar, idRef);

      pixQrCanvasEl.innerHTML = '';
      if (typeof QRCode !== 'undefined') {
        new QRCode(pixQrCanvasEl, {
          text: payloadPixAtual,
          width: 112,
          height: 112,
          colorDark: '#3D231A',
          colorLight: '#FFFFFF',
          correctLevel: QRCode.CorrectLevel.M
        });
      } else {
        pixQrCanvasEl.innerHTML = '<span style="font-size:0.72rem;color:#7A5E52;text-align:center;">Use o botão Copia e Cola ao lado</span>';
      }
    }

    function atualizarFormaPagamento(metodo) {
      pedido.formaPagamento = metodo;
      PedidoStorage.salvar(pedido);

      payMethodButtons.forEach((btn) => {
        btn.classList.toggle('selected', btn.dataset.metodo === metodo);
      });

      const isPix = metodo === 'Pix';
      painelPix.hidden = !isPix;
      painelCartao.hidden = isPix;

      if (isPix) {
        atualizarPix();
      }
    }

    function atualizarModoPix(modo) {
      pedido.pixModo = modo;
      PedidoStorage.salvar(pedido);

      pixModeButtons.forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.pixModo === modo);
      });

      atualizarPix();
    }

    payMethodButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        atualizarFormaPagamento(btn.dataset.metodo);
      });
    });

    pixModeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        atualizarModoPix(btn.dataset.pixModo);
      });
    });

    btnCopiarPix.addEventListener('click', async () => {
      if (!payloadPixAtual) return;
      try {
        await navigator.clipboard.writeText(payloadPixAtual);
      } catch {
        const tempInput = document.createElement('textarea');
        tempInput.value = payloadPixAtual;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }

      btnCopiarPix.classList.add('copied');
      btnCopiarPix.textContent = '✓ Código Pix copiado!';
      setTimeout(() => {
        btnCopiarPix.classList.remove('copied');
        btnCopiarPix.textContent = 'Copiar código Pix (Copia e Cola)';
      }, 2600);
    });

    inputClienteNome.addEventListener('input', (e) => {
      pedido.clienteNome = e.target.value;
      PedidoStorage.salvar(pedido);
    });

    inputClienteWhatsapp.addEventListener('input', (e) => {
      pedido.clienteWhatsapp = e.target.value;
      PedidoStorage.salvar(pedido);
    });

    renderizarComanda();
    atualizarModoPix(pedido.pixModo || '50');
    atualizarFormaPagamento(pedido.formaPagamento || 'Pix');

    if (pedido.pedidoIdConfirmado) {
      tituloPedidoConfirmado.textContent = `Pedido #${pedido.pedidoIdConfirmado} já registrado!`;
      boxPedidoConfirmado.hidden = false;
    }

    btnP8Finalizar.addEventListener('click', async () => {
      const nome = inputClienteNome.value.trim();
      const telefone = inputClienteWhatsapp.value.trim();

      if (!nome) {
        inputClienteNome.focus();
        alert('Por favor, informe o seu nome completo para registrarmos a encomenda.');
        return;
      }

      if (telefone.replace(/\D/g, '').length < 10) {
        inputClienteWhatsapp.focus();
        alert('Por favor, informe um número de WhatsApp válido com DDD.');
        return;
      }

      btnP8Finalizar.disabled = true;
      btnP8Finalizar.textContent = 'Registrando pedido...';

      // Confere vagas no banco em tempo real caso outro cliente tenha finalizado antes
      await PedidosBanco.sincronizar();
      const jaRegistrado = PedidosBanco.listarTodos().some(
        (item) => item.id === pedido.pedidoIdConfirmado
      );

      if (!jaRegistrado && PedidosBanco.contarPorData(pedido.dataRetirada) >= LIMITE_BOLOS_POR_DIA) {
        btnP8Finalizar.disabled = false;
        btnP8Finalizar.textContent = 'Confirmar e enviar no WhatsApp';
        alert('Ops! A última vaga para esta data acabou de ser preenchida. Vamos voltar ao calendário para você escolher outro dia.');
        window.location.href = 'retirada.html';
        return;
      }

      if (!pedido.pedidoIdConfirmado) {
        const numeroAleatorio = Math.floor(1000 + Math.random() * 9000);
        pedido.pedidoIdConfirmado = `PED${numeroAleatorio}`;
      }

      pedido.clienteNome = nome;
      pedido.clienteWhatsapp = telefone;
      PedidoStorage.salvar(pedido);

      const nomesAdd = (pedido.adicionaisIds || [])
        .map((id) => CATALOGO_ADICIONAIS.find((a) => a.id === id)?.nome)
        .filter(Boolean);

      const descCobertura =
        pedido.cobertura === 'Chantilly'
          ? `Chantilly (${pedido.corChantillyNome})`
          : pedido.cobertura;

      const valorPixEscolhido = pedido.pixModo === '100' ? totalGeral : valorSinal50;
      const textoPagamento =
        pedido.formaPagamento === 'Pix'
          ? `Pix (${pedido.pixModo === '100' ? 'Valor Total 100%' : 'Sinal de 50%'} — ${formatarMoeda(valorPixEscolhido)})`
          : 'Cartão de Crédito (Solicitando link de pagamento)';

      const salvou = await PedidosBanco.registrarNovo({
        id: pedido.pedidoIdConfirmado,
        criadoEm: new Date().toISOString(),
        cliente: nome,
        whatsapp: telefone,
        dataRetirada: pedido.dataRetirada,
        horarioRetirada: pedido.horarioRetirada,
        bolo: pedido.tamanhoObj.nome,
        fatias: pedido.tamanhoObj.fatias,
        massa: pedido.massa,
        recheio: pedido.recheioObj.nome,
        adicionais: nomesAdd,
        cobertura: descCobertura,
        decoracao: pedido.decoracaoObj.nome,
        decoracaoObs: pedido.decoracaoObs || '',
        pagamento: textoPagamento,
        total: totalGeral,
        status: 'Aguardando Comprovante'
      });

      btnP8Finalizar.disabled = false;
      btnP8Finalizar.textContent = 'Confirmar e enviar no WhatsApp';

      if (!salvou) return;

      tituloPedidoConfirmado.textContent = `Pedido #${pedido.pedidoIdConfirmado} registrado!`;
      boxPedidoConfirmado.hidden = false;

      const linhasWpp = [
        `Olá, *Bigui Doces*! Acabei de montar meu bolo pelo site:`,
        ``,
        `*Pedido:* #${pedido.pedidoIdConfirmado}`,
        `*Cliente:* ${nome} (${telefone})`,
        `*Retirada:* ${PedidosBanco.formatarDataBR(pedido.dataRetirada)} às ${pedido.horarioRetirada}`,
        ``,
        `*Detalhes do Bolo:*`,
        `• *Tamanho:* ${pedido.tamanhoObj.nome} (${pedido.tamanhoObj.fatias})`,
        `• *Massa:* ${pedido.massa}`,
        `• *Recheio:* ${pedido.recheioObj.nome}`,
        `• *Adicionais:* ${nomesAdd.length > 0 ? nomesAdd.join(', ') : 'Nenhum'}`,
        `• *Cobertura:* ${descCobertura}`,
        `• *Decoração:* ${pedido.decoracaoObj.nome}`
      ];

      if (pedido.decoracaoObs) {
        linhasWpp.push(`• *Obs. Topo/Tema:* ${pedido.decoracaoObs}`);
      }

      linhasWpp.push(
        ``,
        `*Valor Total:* ${formatarMoeda(totalGeral)}`,
        `*Pagamento:* ${textoPagamento}`
      );

      if (pedido.formaPagamento === 'Pix') {
        linhasWpp.push(`_(Vou enviar o comprovante do Pix logo abaixo!)_`);
      }

      const urlWhatsApp = `https://wa.me/${PIX_CONFIG.whatsappLoja}?text=${encodeURIComponent(linhasWpp.join('\n'))}`;
      window.open(urlWhatsApp, '_blank', 'noopener');
    });
  }
});