// Configurações de Pix e WhatsApp da Bigui Doces
const PIX_CONFIG = {
  chavePix: '+5511998706988',
  chaveExibicao: '(11) 99870-6988',
  nomeRecebedor: 'BIGUI DOCES',
  cidadeRecebedor: 'SAO PAULO',
  whatsappLoja: '5511998706988'
};

// Regras de agenda e retirada
const HORARIOS_RETIRADA = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const LIMITE_BOLOS_POR_DIA = 4;
const ANTECEDENCIA_MINIMA_DIAS = 2; // 2 = libera sempre a partir do 3º dia (ex.: hoje dia 07 -> dia 09 em diante)

// Tabela oficial de formatos, tamanhos, fatias, faixas de adicional e preços
const CATALOGO_TAMANHOS = {
  Redondo: [
    { id: 'bento', nome: 'Bento Cake', sigla: 'Bento', faixa: 'PP', fatias: '4 fatias', pessoas: 4, preco: 35, largura: 105, altura: 58 },
    { id: 'red-pp', nome: 'Bolo Redondo PP', sigla: 'PP', faixa: 'PP', fatias: '10 fatias', pessoas: 10, preco: 75, largura: 125, altura: 72 },
    { id: 'red-p', nome: 'Bolo Redondo P', sigla: 'P', faixa: 'P', fatias: '15 fatias', pessoas: 15, preco: 125, largura: 150, altura: 85 },
    { id: 'red-m', nome: 'Bolo Redondo M', sigla: 'M', faixa: 'M', fatias: '30 fatias', pessoas: 30, preco: 180, largura: 180, altura: 94 },
    { id: 'red-g', nome: 'Bolo Redondo G', sigla: 'G', faixa: 'G', fatias: '45 fatias', pessoas: 45, preco: 270, largura: 215, altura: 104 }
  ],
  Retangular: [
    { id: 'ret-p', nome: 'Bolo Retangular P', sigla: 'P', faixa: 'P', fatias: '25 fatias', pessoas: 25, preco: 180, largura: 175, altura: 74 },
    { id: 'ret-m', nome: 'Bolo Retangular M', sigla: 'M', faixa: 'M', fatias: '40 fatias', pessoas: 40, preco: 240, largura: 205, altura: 82 },
    { id: 'ret-g', nome: 'Bolo Retangular G', sigla: 'G', faixa: 'G', fatias: '55 fatias', pessoas: 55, preco: 310, largura: 232, altura: 88 },
    { id: 'long', nome: 'Bolo Long Cake', sigla: 'Long', faixa: 'G', fatias: '55 fatias', pessoas: 55, preco: 310, largura: 246, altura: 76 }
  ]
};

// Paleta de cores das massas para o desenho SVG
const CORES_MASSA = {
  padrao: { base: '#F7E6C4', topo: '#FFF4DD', linha: '#D8B88E' },
  Branca: { base: '#F6E2B8', topo: '#FFF3D6', linha: '#D4B07A' },
  Chocolate: { base: '#5E3626', topo: '#734431', linha: '#3B1F14' }
};

// Sabores de recheio base (inclusos no valor do bolo)
const CATALOGO_RECHEIOS = [
  { id: 'prestigio', nome: 'Prestígio', cor: '#F9F6EE' },
  { id: 'brigadeiro', nome: 'Brigadeiro', cor: '#3E2015' },
  { id: 'ninho', nome: 'Ninho', cor: '#F6E8C8' },
  { id: 'doce-leite', nome: 'Doce de leite', cor: '#C68243' },
  { id: 'bicho-pe', nome: 'Bicho de pé', cor: '#F09CB0' },
  { id: 'brigadeiro-branco', nome: 'Brigadeiro branco', cor: '#FFF5DC' }
];

// Adicionais pagos replicados por faixa de tamanho (PP/Bento, P, M, G/Long)
const CATALOGO_ADICIONAIS = [
  { id: 'morango', nome: 'Morango', corDetalhe: '#C85A53', precos: { PP: 10, P: 15, M: 30, G: 60 } },
  { id: 'nutella', nome: 'Nutella', corDetalhe: '#4A2618', precos: { PP: 12, P: 18, M: 35, G: 65 } },
  { id: 'abacaxi', nome: 'Abacaxi', corDetalhe: '#E5B93B', precos: { PP: 8, P: 12, M: 22, G: 40 } },
  { id: 'maracuja', nome: 'Maracujá', corDetalhe: '#EAA928', precos: { PP: 8, P: 12, M: 22, G: 40 } },
  { id: 'ameixa', nome: 'Ameixa', corDetalhe: '#4D2C3D', precos: { PP: 8, P: 12, M: 22, G: 40 } }
];

// Opções de decoração: Acabamento Liso e Topo Personalizado
const CATALOGO_DECORACOES = [
  {
    id: 'liso',
    nome: 'Acabamento Liso (Sem decoração)',
    desc: 'Visual limpo e elegante sem itens no topo',
    swatchClass: 'swatch-dec-liso',
    preco: 0,
    tag: 'Incluso'
  },
  {
    id: 'topo-personalizado',
    nome: 'Topo de Bolo / Personalizada',
    desc: 'Tema especial, nome, idade ou modelo específico',
    swatchClass: 'swatch-dec-topo',
    preco: 0,
    tag: 'A combinar',
    personalizada: true
  }
];

// Configurações do Painel Administrativo
const ADMIN_CONFIG = {
  senhaAcesso: 'bigui2026', // Altere aqui a senha para entrar no admin.html
  statusDisponiveis: [
    'Aguardando Comprovante',
    'Confirmado',
    'Em Produção',
    'Pronto para Retirada',
    'Entregue',
    'Cancelado'
  ]
};

// Conexão com o Banco de Dados na Nuvem (Supabase)
const SUPABASE_CONFIG = {
  url: 'https://kbzxttzamsfoamjbameq.supabase.co/rest/v1/',
  anonKey: 'sb_publishable_1uVjMplEWaWkUVUmGY1QHQ_vLCONc_p'
};
