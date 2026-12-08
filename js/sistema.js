// Gerador Oficial de Payload Pix (BR Code / EMVCo + CRC16-CCITT)
const PixBrCode = {
  campo(id, valor) {
    const tamanho = String(valor.length).padStart(2, '0');
    return `${id}${tamanho}${valor}`;
  },

  normalizarTexto(texto, maxLen) {
    return texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^A-Za-z0-9 ]/g, '')
      .toUpperCase()
      .trim()
      .slice(0, maxLen);
  },

  crc16(payload) {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
      crc ^= payload.charCodeAt(i) << 8;
      for (let j = 0; j < 8; j++) {
        if ((crc & 0x8000) !== 0) {
          crc = ((crc << 1) ^ 0x1021) & 0xffff;
        } else {
          crc = (crc << 1) & 0xffff;
        }
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  },

  gerarPayload(valorNumerico, txid = 'BIGUIDOCES') {
    const gui = this.campo('00', 'br.gov.bcb.pix');
    const chave = this.campo('01', PIX_CONFIG.chavePix.trim());
    const merchantAccount = this.campo('26', gui + chave);

    const nome = this.normalizarTexto(PIX_CONFIG.nomeRecebedor, 25) || 'BIGUI DOCES';
    const cidade = this.normalizarTexto(PIX_CONFIG.cidadeRecebedor, 15) || 'SAO PAULO';
    const valorFormatado = Number(valorNumerico).toFixed(2);
    const txidLimpo = txid.replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 25) || 'BIGUIDOCES';

    const additionalData = this.campo('62', this.campo('05', txidLimpo));

    const semCrc =
      this.campo('00', '01') +
      merchantAccount +
      this.campo('52', '0000') +
      this.campo('53', '986') +
      this.campo('54', valorFormatado) +
      this.campo('58', 'BR') +
      this.campo('59', nome) +
      this.campo('60', cidade) +
      additionalData +
      '6304';

    return semCrc + this.crc16(semCrc);
  }
};

// Banco de dados 100% na nuvem (Supabase)
const PedidosBanco = {
  _pedidos: [],
  _bloqueios: [],

  _isConfigurado() {
    return (
      typeof SUPABASE_CONFIG !== 'undefined' &&
      SUPABASE_CONFIG.url &&
      SUPABASE_CONFIG.url.trim().startsWith('http') &&
      SUPABASE_CONFIG.anonKey &&
      !SUPABASE_CONFIG.anonKey.includes('COLE_AQUI')
    );
  },

  _baseUrl() {
    return SUPABASE_CONFIG.url
      .trim()
      .replace(/\/rest\/v1\/?$/i, '')
      .replace(/\/$/, '');
  },

  _headers(prefer = '') {
    const key = SUPABASE_CONFIG.anonKey.trim();
    const h = {
      apikey: key,
      'Content-Type': 'application/json'
    };
    if (key.startsWith('eyJ')) {
      h.Authorization = `Bearer ${key}`;
    }
    if (prefer) h.Prefer = prefer;
    return h;
  },

  _paraBanco(p) {
    return {
      id: p.id,
      criado_em: p.criadoEm || new Date().toISOString(),
      cliente: p.cliente,
      whatsapp: p.whatsapp || '',
      data_retirada: p.dataRetirada,
      horario_retirada: p.horarioRetirada,
      bolo: p.bolo || '',
      fatias: p.fatias || '',
      massa: p.massa || '',
      recheio: p.recheio || '',
      adicionais: Array.isArray(p.adicionais) ? p.adicionais : [],
      cobertura: p.cobertura || '',
      decoracao: p.decoracao || '',
      decoracao_obs: p.decoracaoObs || '',
      pagamento: p.pagamento || '',
      total: Number(p.total) || 0,
      status: p.status || 'Aguardando Comprovante'
    };
  },

  _doBanco(row) {
    return {
      id: row.id,
      criadoEm: row.criado_em,
      cliente: row.cliente,
      whatsapp: row.whatsapp,
      dataRetirada: row.data_retirada,
      horarioRetirada: row.horario_retirada,
      bolo: row.bolo,
      fatias: row.fatias,
      massa: row.massa,
      recheio: row.recheio,
      adicionais: Array.isArray(row.adicionais) ? row.adicionais : [],
      cobertura: row.cobertura,
      decoracao: row.decoracao,
      decoracaoObs: row.decoracao_obs,
      pagamento: row.pagamento,
      total: Number(row.total) || 0,
      status: row.status
    };
  },

  async sincronizar() {
    if (!this._isConfigurado()) {
      console.error('SUPABASE_CONFIG não configurado em js/dados.js');
      return false;
    }

    const baseUrl = this._baseUrl();

    try {
      const [respPedidos, respBloqueios] = await Promise.all([
        fetch(`${baseUrl}/rest/v1/pedidos?select=*`, {
          headers: this._headers(),
          cache: 'no-store'
        }),
        fetch(`${baseUrl}/rest/v1/datas_bloqueadas?select=data_iso`, {
          headers: this._headers(),
          cache: 'no-store'
        })
      ]);

      if (!respPedidos.ok) {
        const erroTxt = await respPedidos.text();
        console.error('Erro Supabase GET pedidos:', respPedidos.status, erroTxt);
        return false;
      }

      const rows = await respPedidos.json();
      this._pedidos = rows.map((r) => this._doBanco(r));

      if (respBloqueios.ok) {
        const rowsBloq = await respBloqueios.json();
        this._bloqueios = rowsBloq.map((b) => b.data_iso);
      }

      return true;
    } catch (erro) {
      console.error('Falha de rede ao consultar o Supabase:', erro);
      return false;
    }
  },

  formatarDataISO(dateObj) {
    const ano = dateObj.getFullYear();
    const mes = String(dateObj.getMonth() + 1).padStart(2, '0');
    const dia = String(dateObj.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  },

  formatarDataBR(dataISO) {
    if (!dataISO) return '';
    const [ano, mes, dia] = dataISO.split('-');
    return `${dia}/${mes}/${ano}`;
  },

  formatarDataHoraBR(isoTimestamp) {
    if (!isoTimestamp) return 'Data não registrada';
    const d = new Date(isoTimestamp);
    if (Number.isNaN(d.getTime())) return 'Data não registrada';
    const data = d.toLocaleDateString('pt-BR');
    const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return `${data} às ${hora}`;
  },

  listarTodos() {
    return this._pedidos;
  },

  listarDatasBloqueadas() {
    return this._bloqueios;
  },

  isDataBloqueada(dataISO) {
    return this._bloqueios.includes(dataISO);
  },

  contarPorData(dataISO) {
    if (this.isDataBloqueada(dataISO)) {
      return LIMITE_BOLOS_POR_DIA;
    }
    return this._pedidos.filter(
      (p) => p.dataRetirada === dataISO && p.status !== 'Cancelado'
    ).length;
  },

  async alternarBloqueioData(dataISO) {
    if (!this._isConfigurado()) {
      alert('Banco de dados Supabase não configurado em js/dados.js.');
      return false;
    }

    const baseUrl = this._baseUrl();
    const vaiBloquear = !this.isDataBloqueada(dataISO);

    try {
      const resp = vaiBloquear
        ? await fetch(`${baseUrl}/rest/v1/datas_bloqueadas`, {
            method: 'POST',
            headers: this._headers('resolution=ignore-duplicates'),
            body: JSON.stringify({ data_iso: dataISO })
          })
        : await fetch(`${baseUrl}/rest/v1/datas_bloqueadas?data_iso=eq.${encodeURIComponent(dataISO)}`, {
            method: 'DELETE',
            headers: this._headers()
          });

      if (!resp.ok) {
        const erroTxt = await resp.text();
        alert(`Erro ao atualizar data no Supabase (${resp.status}): ${erroTxt}`);
        return false;
      }

      if (vaiBloquear) {
        this._bloqueios.push(dataISO);
      } else {
        this._bloqueios = this._bloqueios.filter((d) => d !== dataISO);
      }

      return true;
    } catch (erro) {
      alert(`Falha de rede (${erro.message}) ao atualizar data em: ${baseUrl}`);
      return false;
    }
  },

  async registrarNovo(pedidoConfirmado) {
    if (!this._isConfigurado()) {
      alert('Banco de dados Supabase não configurado em js/dados.js.');
      return false;
    }

    const baseUrl = this._baseUrl();
    const registroComTimestamp = {
      criadoEm: new Date().toISOString(),
      ...pedidoConfirmado
    };

    try {
      const resp = await fetch(`${baseUrl}/rest/v1/pedidos`, {
        method: 'POST',
        headers: this._headers('resolution=merge-duplicates,return=representation'),
        body: JSON.stringify(this._paraBanco(registroComTimestamp))
      });

      if (!resp.ok) {
        const erroTxt = await resp.text();
        console.error('Erro Supabase POST pedidos:', resp.status, erroTxt);
        alert(`Erro do Supabase (${resp.status}): ${erroTxt}`);
        return false;
      }

      const existenteIdx = this._pedidos.findIndex((item) => item.id === registroComTimestamp.id);
      if (existenteIdx >= 0) {
        this._pedidos[existenteIdx] = registroComTimestamp;
      } else {
        this._pedidos.push(registroComTimestamp);
      }

      return true;
    } catch (erro) {
      console.error('Falha de rede ao salvar pedido:', erro);
      alert(`Falha de rede (${erro.message}) ao tentar acessar: ${baseUrl}`);
      return false;
    }
  },

  async atualizarStatus(idPedido, novoStatus) {
    if (!this._isConfigurado()) return false;

    const baseUrl = this._baseUrl();
    try {
      const resp = await fetch(`${baseUrl}/rest/v1/pedidos?id=eq.${encodeURIComponent(idPedido)}`, {
        method: 'PATCH',
        headers: this._headers(),
        body: JSON.stringify({ status: novoStatus })
      });

      if (!resp.ok) {
        const erroTxt = await resp.text();
        alert(`Erro ao atualizar status no banco (${resp.status}): ${erroTxt}`);
        return false;
      }

      const alvo = this._pedidos.find((item) => item.id === idPedido);
      if (alvo) alvo.status = novoStatus;
      return true;
    } catch (erro) {
      alert(`Falha de rede (${erro.message}) ao atualizar o status.`);
      return false;
    }
  },

  async atualizarPedido(idPedido, dadosAtualizados) {
    if (!this._isConfigurado()) {
      alert('Banco de dados Supabase não configurado em js/dados.js.');
      return false;
    }

    const baseUrl = this._baseUrl();
    const payload = {
      cliente: dadosAtualizados.cliente,
      whatsapp: dadosAtualizados.whatsapp || '',
      data_retirada: dadosAtualizados.dataRetirada,
      horario_retirada: dadosAtualizados.horarioRetirada,
      bolo: dadosAtualizados.bolo || '',
      fatias: dadosAtualizados.fatias || '',
      massa: dadosAtualizados.massa || '',
      recheio: dadosAtualizados.recheio || '',
      adicionais: Array.isArray(dadosAtualizados.adicionais) ? dadosAtualizados.adicionais : [],
      cobertura: dadosAtualizados.cobertura || '',
      decoracao: dadosAtualizados.decoracao || '',
      decoracao_obs: dadosAtualizados.decoracaoObs || '',
      pagamento: dadosAtualizados.pagamento || '',
      total: Number(dadosAtualizados.total) || 0,
      status: dadosAtualizados.status || 'Confirmado'
    };

    try {
      const resp = await fetch(`${baseUrl}/rest/v1/pedidos?id=eq.${encodeURIComponent(idPedido)}`, {
        method: 'PATCH',
        headers: this._headers('return=representation'),
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        const erroTxt = await resp.text();
        alert(`Erro ao atualizar pedido no banco (${resp.status}): ${erroTxt}`);
        return false;
      }

      const linhasAtualizadas = await resp.json();
      if (Array.isArray(linhasAtualizadas) && linhasAtualizadas.length > 0) {
        const atualizado = this._doBanco(linhasAtualizadas[0]);
        const idx = this._pedidos.findIndex((item) => item.id === idPedido);
        if (idx >= 0) this._pedidos[idx] = atualizado;
      }

      return true;
    } catch (erro) {
      alert(`Falha de rede (${erro.message}) ao atualizar o pedido.`);
      return false;
    }
  },

  async excluir(idPedido) {
    if (!this._isConfigurado()) return false;

    const baseUrl = this._baseUrl();
    try {
      const resp = await fetch(`${baseUrl}/rest/v1/pedidos?id=eq.${encodeURIComponent(idPedido)}`, {
        method: 'DELETE',
        headers: this._headers()
      });

      if (!resp.ok) {
        const erroTxt = await resp.text();
        alert(`Erro ao excluir pedido no banco (${resp.status}): ${erroTxt}`);
        return false;
      }

      this._pedidos = this._pedidos.filter((item) => item.id !== idPedido);
      return true;
    } catch (erro) {
      alert(`Falha de rede (${erro.message}) ao excluir o pedido.`);
      return false;
    }
  }
};

// Persistência do rascunho atual durante as etapas do cliente (somente enquanto monta o bolo)
const PedidoStorage = {
  CHAVE: 'bigui_doces_pedido_v1',

  padrao() {
    return {
      pedidoIdConfirmado: null,
      formato: 'Redondo',
      tamanhoObj: null,
      massa: null,
      recheioObj: null,
      adicionaisIds: [],
      cobertura: null,
      corChantillyHex: '#FFFDF9',
      corChantillyNome: 'Branco Clássico',
      decoracaoObj: null,
      decoracaoObs: '',
      dataRetirada: null,
      horarioRetirada: null,
      clienteNome: '',
      clienteWhatsapp: '',
      formaPagamento: 'Pix',
      pixModo: '50',
      valorBase: 0,
      acrescimoAdicionais: 0,
      acrescimoCobertura: 0,
      acrescimoDecoracao: 0
    };
  },

  carregar() {
    try {
      const salvo = localStorage.getItem(this.CHAVE);
      return salvo ? { ...this.padrao(), ...JSON.parse(salvo) } : this.padrao();
    } catch {
      return this.padrao();
    }
  },

  salvar(pedido) {
    pedido.acrescimoAdicionais = this.calcularAcrescimoAdicionais(pedido);
    pedido.acrescimoCobertura = this.calcularAcrescimoCobertura(pedido);
    pedido.acrescimoDecoracao = this.calcularAcrescimoDecoracao(pedido);
    localStorage.setItem(this.CHAVE, JSON.stringify(pedido));
  },

  limpar() {
    const novo = this.padrao();
    this.salvar(novo);
    return novo;
  },

  calcularAcrescimoAdicionais(pedido) {
    if (!pedido.tamanhoObj || !Array.isArray(pedido.adicionaisIds)) return 0;
    const faixa = pedido.tamanhoObj.faixa || 'P';

    return pedido.adicionaisIds.reduce((soma, idAdd) => {
      const itemAdd = CATALOGO_ADICIONAIS.find((a) => a.id === idAdd);
      return soma + (itemAdd ? (itemAdd.precos[faixa] || 0) : 0);
    }, 0);
  },

  precoGanacheParaTamanho(tamanhoObj) {
    if (!tamanhoObj) return 10;
    return (tamanhoObj.faixa === 'PP' || tamanhoObj.faixa === 'P') ? 10 : 20;
  },

  calcularAcrescimoCobertura(pedido) {
    if (pedido.cobertura === 'Ganache') {
      return this.precoGanacheParaTamanho(pedido.tamanhoObj);
    }
    return 0;
  },

  calcularAcrescimoDecoracao(pedido) {
    return pedido.decoracaoObj ? (pedido.decoracaoObj.preco || 0) : 0;
  },

  calcularTotal(pedido) {
    const base = pedido.valorBase || 0;
    const add = this.calcularAcrescimoAdicionais(pedido);
    const cob = this.calcularAcrescimoCobertura(pedido);
    const dec = this.calcularAcrescimoDecoracao(pedido);
    return base + add + cob + dec;
  }
};

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function criarElementoSVG(tag, atributos) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(atributos).forEach(([chave, valor]) => {
    el.setAttribute(chave, valor);
  });
  return el;
}

// Função compartilhada que desenha o bolo no suporte em qualquer etapa
function renderizarBoloNoSuporte(pedido) {
  const svgBoloCorpo = document.getElementById('svg-bolo-corpo');
  const svgBoloBase = document.getElementById('svg-bolo-base');
  const svgBoloTopoElipse = document.getElementById('svg-bolo-topo-elipse');
  const svgLinha1 = document.getElementById('svg-linha-camada-1');
  const svgLinha2 = document.getElementById('svg-linha-camada-2');
  const svgRecheio1 = document.getElementById('svg-recheio-camada-1');
  const svgRecheio2 = document.getElementById('svg-recheio-camada-2');
  const svgAdicionaisGrupo = document.getElementById('svg-adicionais-detalhes');

  const svgCoberturaCorpo = document.getElementById('svg-cobertura-corpo');
  const svgCoberturaBase = document.getElementById('svg-cobertura-base');
  const svgCoberturaTopo = document.getElementById('svg-cobertura-topo-elipse');
  const svgCoberturaBrilho = document.getElementById('svg-cobertura-brilho');
  const svgDecoracaoCorpo = document.getElementById('svg-decoracao-corpo');

  if (!svgBoloCorpo || !svgBoloBase) return;

  const item = pedido.tamanhoObj;
  if (!item) {
    svgBoloCorpo.setAttribute('opacity', '0');
    if (svgCoberturaCorpo) svgCoberturaCorpo.setAttribute('opacity', '0');
    if (svgDecoracaoCorpo) svgDecoracaoCorpo.innerHTML = '';
    return;
  }

  const centroX = 210;
  const basePratoY = 285;
  const w = item.largura;
  const h = item.altura;
  const x = centroX - w / 2;
  const y = basePratoY - h;

  svgBoloBase.setAttribute('x', x);
  svgBoloBase.setAttribute('y', y);
  svgBoloBase.setAttribute('width', w);
  svgBoloBase.setAttribute('height', h);

  if (pedido.formato === 'Redondo') {
    svgBoloBase.setAttribute('rx', '16');
    svgBoloTopoElipse.setAttribute('opacity', '1');
    svgBoloTopoElipse.setAttribute('cx', centroX);
    svgBoloTopoElipse.setAttribute('cy', y + 2);
    svgBoloTopoElipse.setAttribute('rx', w / 2);
  } else {
    svgBoloBase.setAttribute('rx', '6');
    svgBoloTopoElipse.setAttribute('opacity', '0');
  }

  const paleta = CORES_MASSA[pedido.massa] || CORES_MASSA.padrao;
  svgBoloBase.setAttribute('fill', paleta.base);
  svgBoloTopoElipse.setAttribute('fill', paleta.topo);
  svgLinha1.setAttribute('stroke', paleta.linha);
  svgLinha2.setAttribute('stroke', paleta.linha);

  const yCamada1 = y + h * 0.34;
  const yCamada2 = y + h * 0.67;

  svgLinha1.setAttribute('x1', x + 4);
  svgLinha1.setAttribute('x2', x + w - 4);
  svgLinha1.setAttribute('y1', yCamada1);
  svgLinha1.setAttribute('y2', yCamada1);

  svgLinha2.setAttribute('x1', x + 4);
  svgLinha2.setAttribute('x2', x + w - 4);
  svgLinha2.setAttribute('y1', yCamada2);
  svgLinha2.setAttribute('y2', yCamada2);

  if (svgRecheio1 && svgRecheio2) {
    if (pedido.recheioObj) {
      const espessura = Math.max(6, Math.round(h * 0.095));
      svgRecheio1.setAttribute('x', x + 2);
      svgRecheio1.setAttribute('y', yCamada1 - espessura / 2);
      svgRecheio1.setAttribute('width', w - 4);
      svgRecheio1.setAttribute('height', espessura);
      svgRecheio1.setAttribute('fill', pedido.recheioObj.cor);
      svgRecheio1.setAttribute('opacity', '1');

      svgRecheio2.setAttribute('x', x + 2);
      svgRecheio2.setAttribute('y', yCamada2 - espessura / 2);
      svgRecheio2.setAttribute('width', w - 4);
      svgRecheio2.setAttribute('height', espessura);
      svgRecheio2.setAttribute('fill', pedido.recheioObj.cor);
      svgRecheio2.setAttribute('opacity', '1');
    } else {
      svgRecheio1.setAttribute('opacity', '0');
      svgRecheio2.setAttribute('opacity', '0');
    }
  }

  if (svgAdicionaisGrupo) {
    svgAdicionaisGrupo.innerHTML = '';
    if (pedido.recheioObj && Array.isArray(pedido.adicionaisIds) && pedido.adicionaisIds.length > 0) {
      const qtdPontos = Math.max(4, Math.floor(w / 24));
      const espaco = (w - 24) / qtdPontos;

      pedido.adicionaisIds.forEach((idAdd, idxAdd) => {
        const addInfo = CATALOGO_ADICIONAIS.find((a) => a.id === idAdd);
        if (!addInfo) return;

        for (let i = 0; i < qtdPontos; i++) {
          const cx = x + 14 + i * espaco + (idxAdd % 2 === 0 ? 0 : 6);
          if (cx > x + w - 10) continue;

          svgAdicionaisGrupo.appendChild(
            criarElementoSVG('circle', { cx, cy: yCamada1, r: '3.2', fill: addInfo.corDetalhe })
          );
          svgAdicionaisGrupo.appendChild(
            criarElementoSVG('circle', { cx, cy: yCamada2, r: '3.2', fill: addInfo.corDetalhe })
          );
        }
      });
    }
  }

  svgBoloCorpo.setAttribute('opacity', '1');

  const temCoberturaExterna = pedido.cobertura === 'Chantilly' || pedido.cobertura === 'Ganache';
  const topW = temCoberturaExterna ? w + 6 : w;
  const topX = centroX - topW / 2;
  const topY = temCoberturaExterna ? basePratoY - (h + 3) : y;

  if (svgCoberturaCorpo && svgCoberturaBase && svgCoberturaTopo) {
    if (temCoberturaExterna) {
      const ch = h + 3;
      svgCoberturaBase.setAttribute('x', topX);
      svgCoberturaBase.setAttribute('y', topY);
      svgCoberturaBase.setAttribute('width', topW);
      svgCoberturaBase.setAttribute('height', ch);

      if (pedido.formato === 'Redondo') {
        svgCoberturaBase.setAttribute('rx', '17');
        svgCoberturaTopo.setAttribute('opacity', '1');
        svgCoberturaTopo.setAttribute('cx', centroX);
        svgCoberturaTopo.setAttribute('cy', topY + 2);
        svgCoberturaTopo.setAttribute('rx', topW / 2);
      } else {
        svgCoberturaBase.setAttribute('rx', '7');
        svgCoberturaTopo.setAttribute('opacity', '0');
      }

      const corCobertura =
        pedido.cobertura === 'Ganache' ? '#4B281B' : (pedido.corChantillyHex || '#FFFDF9');

      svgCoberturaBase.setAttribute('fill', corCobertura);
      svgCoberturaTopo.setAttribute('fill', corCobertura);

      if (svgCoberturaBrilho) {
        svgCoberturaBrilho.setAttribute('x1', topX + 12);
        svgCoberturaBrilho.setAttribute('x2', topX + 12);
        svgCoberturaBrilho.setAttribute('y1', topY + 16);
        svgCoberturaBrilho.setAttribute('y2', basePratoY - 12);
        svgCoberturaBrilho.setAttribute(
          'stroke',
          pedido.cobertura === 'Ganache' ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.55)'
        );
      }

      svgCoberturaCorpo.setAttribute('opacity', '1');
    } else {
      svgCoberturaCorpo.setAttribute('opacity', '0');
    }
  }

  // Topo Especial no SVG
  if (svgDecoracaoCorpo) {
    svgDecoracaoCorpo.innerHTML = '';
    const decId = pedido.decoracaoObj?.id;

    if (decId === 'topo-personalizado') {
      const largPlaca = Math.min(118, topW * 0.78);
      const xPlaca = centroX - largPlaca / 2;
      const yPlaca = topY - 48;

      svgDecoracaoCorpo.appendChild(
        criarElementoSVG('line', {
          x1: centroX - 24,
          y1: topY + 2,
          x2: centroX - 24,
          y2: yPlaca + 24,
          stroke: '#3D231A',
          'stroke-width': '2.2'
        })
      );
      svgDecoracaoCorpo.appendChild(
        criarElementoSVG('line', {
          x1: centroX + 24,
          y1: topY + 2,
          x2: centroX + 24,
          y2: yPlaca + 24,
          stroke: '#3D231A',
          'stroke-width': '2.2'
        })
      );
      svgDecoracaoCorpo.appendChild(
        criarElementoSVG('rect', {
          x: xPlaca,
          y: yPlaca,
          width: largPlaca,
          height: '28',
          rx: '14',
          fill: '#F6D58E',
          stroke: '#3D231A',
          'stroke-width': '2.2'
        })
      );
      const textoTopo = criarElementoSVG('text', {
        x: centroX,
        y: yPlaca + 18,
        'text-anchor': 'middle',
        fill: '#3D231A',
        'font-size': '11',
        'font-weight': '700',
        'font-family': 'Plus Jakarta Sans, sans-serif'
      });
      textoTopo.textContent = '★ Topo Especial ★';
      svgDecoracaoCorpo.appendChild(textoTopo);
    }
  }
}