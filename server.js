// =====================================================================================
// De Cheio — servidor completo num único ficheiro.
//
// Está organizado em blocos, cada um é um ficheiro "virtual" (igual ao que antes estava em
// models/, routes/, services/ e config/). Para procurar uma parte, pesquisa por:  ===== pasta/ficheiro
//   config/orcamentoBase    preços, textos e notas do catálogo De Cheio
//   models/*                esquemas da base de dados
//   routes/*                a API (/api/...)
//   services/*              emails (Resend) e fotos iniciais do catálogo
//   server                  arranque (no fim do ficheiro)
// =====================================================================================

const __caminho = require('path');
const __defs = {};
const __cache = {};

function __define(chave, fn) { __defs[chave] = fn; }

function __carregar(chave) {
  if (__cache[chave]) return __cache[chave].exports;
  const modulo = { exports: {} };
  __cache[chave] = modulo;
  const pasta = __caminho.posix.dirname(chave);
  const dir = pasta === '.' ? __dirname : __caminho.join(__dirname, pasta);
  const exigir = (pedido) => {
    if (pedido[0] !== '.') return require(pedido); // pacotes (express, mongoose, ...)
    return __carregar(__caminho.posix.normalize(__caminho.posix.join(pasta, pedido)).replace(/\.js$/, ''));
  };
  __defs[chave].call(modulo.exports, modulo, modulo.exports, exigir, dir, __caminho.join(dir, __caminho.posix.basename(chave) + '.js'));
  return modulo.exports;
}

// ===== config/orcamentoBase ============================================================
__define('config/orcamentoBase', function (module, exports, require, __dirname, __filename) {
// Base dos orçamentos De Cheio — tirada da "Proposta de Orçamento" (modelo Casamento).
// É a ÚNICA fonte de preços/textos: o servidor usa-a para preencher os orçamentos novos e
// o editor usa-a para o "Catálogo De Cheio" (GET /api/orcamentos/base).
// Para mudar um preço ou um texto, é só editar aqui.

// Texto -> "chave" segura (sem acentos, minúsculas, hífens). Cada item do catálogo tem uma
// chave estável que liga o item à sua foto (guardada na base de dados).
function slug(texto) {
  return String(texto)
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Cria uma lista de "opções" que só diferem no preço (as fotos do PDF mostram só o valor).
// Preços repetidos ficam com (A), (B)... para se distinguirem na lista.
function opcoes(nome, precos) {
  const contagem = {};
  precos.forEach((p) => { contagem[p] = (contagem[p] || 0) + 1; });
  const usados = {};
  return precos.map((preco) => {
    usados[preco] = (usados[preco] || 0) + 1;
    const letra = contagem[preco] > 1 ? ` (${String.fromCharCode(64 + usados[preco])})` : '';
    return {
      chave: `${slug(nome)}-${String(preco).replace('.', '-')}${letra ? letra.trim().replace(/[()]/g, '').toLowerCase() : ''}`,
      descricao: `${nome} — opção de ${String(preco).replace('.', ',')} €${letra}`,
      precoUnitario: preco,
    };
  });
}

// Item que entra automaticamente em todos os orçamentos novos
const valorBase = {
  secao: 'Valor base',
  descricao: 'Valor base — recursos humanos & deslocações (reunião, visitas técnicas, pré-montagem, montagem, desmontagem e deslocações da equipa)',
  quantidade: 1,
  precoUnitario: 590,
};

// Condições que aparecem em todos os orçamentos novos (editáveis em cada orçamento).
// NOTA: o IBAN não está aqui de propósito (o repositório é público). Acrescenta-o nas notas
// de cada orçamento, ou diz-me para o ler de uma variável de ambiente.
const notasPadrao = [
  '• A proposta de orçamento só poderá ser validada se respondida até 5 dias após o envio; a partir daí ficará sem efeito e a data voltará a ficar disponível na agenda.',
  '• O orçamento é discriminado para que possa escolher a(s) opção(ões)/elemento(s) que mais lhe convêm. Caso escolha apenas alguns dos elementos apresentados, o valor dos recursos humanos permanecerá.',
  '• Para adjudicação, 300 € deverão ser efetuados no ato da reserva do evento; o restante será pago na semana antecedente ao evento. O pagamento pode ser feito em numerário ou por transferência bancária.',
  '• Deverá partilhar os dados para faturação.',
  '• A ementa e o seating plan deverão ser partilhados impreterivelmente 15 dias antes do evento.',
  '• Caso haja desistência do cliente, o valor não poderá ser restituído/devolvido.',
  '• Todo o material utilizado na decoração é fornecido em regime de aluguer; qualquer dano verificado na recolha será cobrado pelo seu valor.',
].join('\n');

const secoes = [
  {
    nome: 'Spot boas-vindas',
    nota: 'Flores e design, na paleta escolhida. De 95 € a 130 €, conforme a opção.',
    itens: opcoes('Spot boas-vindas', [130, 125, 110, 95]),
  },
  {
    nome: 'Seating plan',
    nota: 'De 105 € a 140 €. Inclui flores e design na paleta escolhida, listagem de convidados + distribuição das mesas personalizada, apontamentos florais + adereços e design e impressões. A distribuição de mesas deve ser partilhada com a equipa 3 semanas antes do evento.',
    itens: opcoes('Seating plan', [105, 130, 130, 140]),
  },
  {
    nome: 'Cerimónia',
    itens: [
      { descricao: 'Arranjos florais de chão ou em cestos médios/grandes', precoUnitario: 45 },
      { descricao: 'Arranjo floral pequeno para consola do celebrante', precoUnitario: 27.5 },
      { descricao: 'Cadeiras sem flor', precoUnitario: 3.5 },
      { descricao: 'Cadeiras com flor e laço', precoUnitario: 8.5 },
      { descricao: 'Cadeiras com tecido + 1 verdura', precoUnitario: 6 },
      { descricao: 'Arranjo floral de chão para a banqueta dos noivos (avaliar necessidade)', precoUnitario: 60 },
      { descricao: 'Pétalas no corredor', precoUnitario: 60 },
      { descricao: 'Conjunto de 2 colunas com 3 arranjos florais (2 nas colunas e 1 no chão)', precoUnitario: 195 },
      { descricao: 'Estrutura retangular 2,20 m com 2 arranjos florais, colunas e tecidos drapeados', precoUnitario: 345 },
      { descricao: 'Velas ao longo do corredor em tubos de vidro, várias dimensões', precoUnitario: 85 },
      { descricao: 'Passadeira branca (1,5 m ou 2 m de largura x 15 m de comprimento)', precoUnitario: 170 },
    ],
  },
  {
    nome: 'Spot arroz e pétalas',
    nota: 'Mesas, flores, recipientes com arroz, pétalas e tecidos. De 65 € a 80 €.',
    itens: opcoes('Spot arroz e pétalas', [65, 75, 80]),
  },
  {
    nome: 'Mesa dos noivos',
    nota: 'De 140 € a 610 €, conforme a opção escolhida.',
    itens: opcoes('Mesa dos noivos', [140, 180, 180, 190, 350, 610]),
  },
  {
    nome: 'Mesa dos convidados',
    nota: 'Preço por mesa, máximo 10 pessoas por mesa. Inclui apontamentos florais, castiçais/copos com velas, bases de madeira + identificação de mesa e ementas individuais personalizadas (design e impressão).',
    itens: [
      ...opcoes('Mesa dos convidados (por mesa)', [40, 42.5, 42.5, 50, 52.5]),
      { descricao: 'Identificação individual por convidado', precoUnitario: 0.9 },
      { descricao: 'Copo azul (por pessoa)', precoUnitario: 1 },
    ],
  },
  {
    nome: 'Spot corte do bolo',
    nota: 'Sob orçamento após reunião; valor conforme a opção escolhida após partilha da inspiração. Tentamos sempre reaproveitar arranjos florais de outros spots.',
    itens: [
      { descricao: 'Spot corte do bolo (sob orçamento após reunião)', precoUnitario: 0 },
    ],
  },
  {
    nome: 'Bouquets e ramos',
    nota: 'Bouquet da noiva de 115 € a 130 €, conforme a inspiração partilhada.',
    itens: [
      ...opcoes('Bouquet da noiva', [115, 120, 125, 130]),
      { descricao: 'Lapela', precoUnitario: 17.5 },
      { descricao: '2.º ramo', precoUnitario: 45 },
      { descricao: 'Ramo das madrinhas', precoUnitario: 40 },
    ],
  },
  {
    nome: 'Extras',
    itens: [
      { descricao: 'Máquina de fogo de artifício até 6 m de altura', precoUnitario: 75 },
      { descricao: 'Repuxos de fogo de artifício de chão (conjunto de 2)', precoUnitario: 60 },
      { descricao: 'Sparklers de 70 cm', precoUnitario: 0.95 },
      { descricao: 'DJ — a partir de (várias opções disponíveis)', precoUnitario: 1000 },
      { descricao: 'Animação infantil — 3 h, modelagem de balões e pinturas faciais (85 € a 90 €, valor já com deslocações)', precoUnitario: 85 },
      { descricao: 'Insuflável — durante todo o evento, sem monitor (95 € a 130 €)', precoUnitario: 95 },
      { descricao: 'Fotografia — a partir de (valor já com deslocações)', precoUnitario: 1350 },
      { descricao: 'Vídeo (valor por definir, já com deslocações)', precoUnitario: 0 },
    ],
  },
];

// Todos os itens do catálogo ficam com quantidade 1, com o nome da secção e com a sua chave
secoes.forEach((secao) => {
  secao.itens = secao.itens.map((item) => ({
    quantidade: 1,
    ...item,
    secao: secao.nome,
    chave: item.chave || slug(`${secao.nome} ${item.descricao}`).slice(0, 70),
  }));
});

module.exports = { valorBase, notasPadrao, secoes };
});

// ===== config/checklistBase ============================================================
__define('config/checklistBase', function (module, exports, require, __dirname, __filename) {
// Listas de tarefas de arranque, por tipo de evento. É o que o botão "Criar lista base" põe na
// checklist de um pedido (painel de admin). É só um ponto de partida: depois cada pedido fica com
// a sua própria lista, que se edita à vontade. Para mudar uma tarefa, é só editar aqui.
// (Os prazos — sinal de 300 €, 15 dias, 3 semanas — vêm das condições em config/orcamentoBase.)

const contacto = [
  'Responder ao pedido de orçamento',
  'Reunião com o cliente (ideias e inspiração)',
  'Visita ao espaço do evento',
  'Enviar a proposta de orçamento',
];

const reserva = [
  'Proposta aprovada pelo cliente',
  'Sinal de 300 € recebido (data reservada)',
  'Dados de faturação recebidos',
  'Tema, paleta de cores e flores definidos',
  'Extras confirmados (animação, insuflável, fotografia...), se houver',
  'Flores e materiais encomendados',
];

const fim = [
  'Restante pagamento recebido (semana antes do evento)',
  'Pré-montagem feita',
  'Montagem no local',
  'Desmontagem e recolha do material',
  'Conversa fechada e avaliação pedida',
];

// Tarefas que só fazem sentido em certos tipos de evento (entram antes das do fim)
const extrasPorTipo = {
  Casamento: [
    'Bouquet da noiva, lapelas e ramos confirmados',
    'Distribuição das mesas recebida (3 semanas antes)',
    'Ementa e seating plan recebidos (15 dias antes)',
  ],
  'Evento corporativo': [
    'Horários de acesso e montagem combinados com a empresa',
  ],
};

function listaPara(tipoEvento) {
  return [...contacto, ...reserva, ...(extrasPorTipo[tipoEvento] || []), ...fim];
}

// Para um evento já marcado: o contacto e a reserva já passaram, por isso a lista começa nos preparativos.
function listaEvento(tipoEvento) {
  return [
    'Horários e acesso ao espaço confirmados',
    'Flores e materiais encomendados',
    'Material separado e carregado',
    ...(extrasPorTipo[tipoEvento] || []),
    ...fim,
  ];
}

module.exports = { listaPara, listaEvento };
});

// ===== config/modelosMensagem ==========================================================
__define('config/modelosMensagem', function (module, exports, require, __dirname, __filename) {
// Modelos de mensagem para responder a clientes. Os textos podem ter campos entre {{ }} que são
// trocados pelos dados do pedido quando o modelo é usado na conversa (ex: {{nome}} -> "Ana").
// Para acrescentar um campo novo, é só juntá-lo a CAMPOS e a valoresDoPedido().
// MODELOS_BASE são os exemplos que o botão "Criar modelos de exemplo" põe na lista; depois cada um
// edita-se à vontade na página "Modelos de mensagens" do painel.

// rotulo = como aparece, entre [ ], quando o pedido não tem esse dado (para a equipa ver o que falta)
const CAMPOS = [
  { chave: 'nome', rotulo: 'nome do cliente', descricao: 'Primeiro nome do cliente' },
  { chave: 'nomeCompleto', rotulo: 'nome completo do cliente', descricao: 'Nome completo do cliente' },
  { chave: 'tipoEvento', rotulo: 'tipo de evento', descricao: 'Tipo de evento, em minúsculas (ex: casamento)' },
  { chave: 'dataEvento', rotulo: 'data do evento', descricao: 'Data do evento (ex: 15 de maio de 2027)' },
  { chave: 'localEvento', rotulo: 'local do evento', descricao: 'Local do evento' },
  { chave: 'nomeFestejado', rotulo: 'nome dos festejados', descricao: 'Noivos, aniversariante, empresa...' },
  { chave: 'convidados', rotulo: 'número de convidados', descricao: 'Número de convidados' },
];

const MODELOS_BASE = [
  {
    titulo: 'Agradecer o pedido',
    texto: 'Olá {{nome}}, muito obrigado pelo seu pedido de orçamento para {{tipoEvento}}!\n\nVamos ver com todo o carinho a sua ideia e entramos em contacto consigo em breve com uma proposta. Entretanto, se tiver mais fotos de inspiração ou algum detalhe que queira partilhar, pode enviá-los aqui na conversa.\n\nEquipa De Cheio',
  },
  {
    titulo: 'Pedir mais detalhes',
    texto: 'Olá {{nome}}, para conseguirmos preparar o orçamento do seu {{tipoEvento}} gostávamos de saber mais alguns detalhes:\n\n- Data prevista e local do evento\n- Número aproximado de convidados\n- Estilo, cores ou flores que lhe agradam\n\nSe tiver fotos de inspiração, são muito bem-vindas.\n\nEquipa De Cheio',
  },
  {
    titulo: 'Proposta enviada',
    texto: 'Olá {{nome}}, enviámos-lhe a proposta de orçamento para o seu {{tipoEvento}} de {{dataEvento}}.\n\nFique à vontade para nos dizer o que acha e o que gostaria de ajustar. Estamos disponíveis para esclarecer qualquer dúvida.\n\nEquipa De Cheio',
  },
  {
    titulo: 'Reservar a data (sinal)',
    texto: 'Olá {{nome}}, que bom que a proposta lhe agradou!\n\nPara reservarmos a data ({{dataEvento}}), pedimos um sinal de 300 €, que pode ser pago em numerário ou por transferência bancária. O restante é pago na semana anterior ao evento.\n\nAssim que recebermos o sinal, a data fica reservada para si.\n\nEquipa De Cheio',
  },
  {
    titulo: 'Confirmar os detalhes do evento',
    texto: 'Olá {{nome}}, estamos a preparar o {{tipoEvento}} de {{nomeFestejado}} para {{dataEvento}}, em {{localEvento}}.\n\nPode confirmar-nos a hora a que podemos iniciar a montagem e como é o acesso ao espaço?\n\nEquipa De Cheio',
  },
  {
    titulo: 'Lembrete: ementa e seating plan',
    texto: 'Olá {{nome}}, falta pouco para o {{tipoEvento}}!\n\nLembramos que a ementa e o seating plan devem ser-nos enviados com 15 dias de antecedência em relação ao evento ({{dataEvento}}).\n\nEquipa De Cheio',
  },
  {
    titulo: 'Agradecer e pedir avaliação',
    texto: 'Olá {{nome}}, foi um prazer decorar o seu {{tipoEvento}}!\n\nSe puder, deixe-nos a sua avaliação no nosso site — ajuda-nos muito e conta-nos como correu.\n\nUm grande abraço,\nEquipa De Cheio',
  },
];

function primeiroNome(nome) {
  return String(nome || '').trim().split(/\s+/)[0] || '';
}

function dataExtenso(data) {
  if (!data) return '';
  const d = new Date(data);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

// Os valores de cada campo para um pedido (texto vazio quando o pedido não tem esse dado)
function valoresDoPedido(pedido) {
  const p = pedido || {};
  return {
    nome: primeiroNome(p.nome),
    nomeCompleto: String(p.nome || '').trim(),
    tipoEvento: p.tipoEvento ? String(p.tipoEvento).toLowerCase() : '',
    dataEvento: dataExtenso(p.dataEvento),
    localEvento: String(p.localEvento || '').trim(),
    nomeFestejado: String(p.nomeFestejado || '').trim(),
    convidados: p.numeroConvidados ? String(p.numeroConvidados) : '',
  };
}

// Troca os {{campos}} pelos valores. O que o pedido não tem fica como [rótulo] e vem em `emFalta`;
// campos que não existem ficam como estão (provavelmente um erro de escrita do modelo).
function preencher(texto, valores) {
  const emFalta = [];
  const resultado = String(texto || '').replace(/\{\{\s*([A-Za-z]+)\s*\}\}/g, (inteiro, chave) => {
    const campo = CAMPOS.find((c) => c.chave === chave);
    if (!campo) return inteiro;
    if (valores[chave]) return valores[chave];
    if (!emFalta.includes(campo.rotulo)) emFalta.push(campo.rotulo);
    return `[${campo.rotulo}]`;
  });
  return { texto: resultado, emFalta };
}

module.exports = { CAMPOS, MODELOS_BASE, valoresDoPedido, preencher };
});

// ===== models/AdminUser ================================================================
__define('models/AdminUser', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Cada pessoa da equipa que tem acesso ao painel de admin fica registada aqui.
// "owner" é o dono do site: só ele pode criar/remover outros utilizadores admin.
const adminUserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, unique: true },
    // Opcional: quando definido, também pode ser usado para entrar (mais fácil de
    // lembrar do que o nome de utilizador). Fica sempre em minúsculas para a
    // comparação no login não depender de maiúsculas/minúsculas.
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    senhaHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['owner', 'admin', 'funcionario'], default: 'admin' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminUser', adminUserSchema);
});

// ===== models/Calendario ===============================================================
__define('models/Calendario', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Cada entrada é um Google Calendar público (da dona, de um empregado, etc.) que
// vai aparecer embutido no painel admin, todos sobrepostos no mesmo calendário.
const calendarioSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    googleCalendarId: { type: String, required: true, trim: true },
    // Cor de fundo do Google Calendar para este calendário no embed (formato #RRGGBB).
    // Lista de cores aceites pelo Google: https://support.google.com/calendar/answer/37034
    cor: { type: String, trim: true, default: '#6B2A34' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Calendario', calendarioSchema);
});

// ===== models/CatalogoFoto =============================================================
__define('models/CatalogoFoto', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Foto de uma opção do catálogo De Cheio (ex: "Mesa dos noivos — opção de 350 €").
// A "chave" é a do item em config/orcamentoBase.js. Guardada como binário na base de dados
// (não como ficheiro) porque o disco do Render grátis é apagado a cada deploy.
const catalogoFotoSchema = new mongoose.Schema(
  {
    chave: { type: String, required: true, unique: true, trim: true },
    mime: { type: String, required: true },
    dados: { type: Buffer, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CatalogoFoto', catalogoFotoSchema);
});

// ===== models/Categoria ================================================================
__define('models/Categoria', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Cada categoria é um grupo de fotos para a secção "Os nossos eventos" da
// página principal (ex: "Casamentos", "Aniversários", "Capuchinho Vermelho").
// As fotos ficam guardadas como data URL (base64) diretamente no Mongo —
// mais simples e evita depender de armazenamento em disco no Render.
const categoriaSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true, unique: true },

    fotos: [
      {
        dataUrl: { type: String, required: true },
        legenda: { type: String, trim: true },
        criadoEm: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Categoria', categoriaSchema);
});

// ===== models/Decoracao ================================================================
__define('models/Decoracao', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Uma decoração da galeria interna (ex: "Arco de flores", "Mesa dos noivos"): fotos, descrição,
// preço indicativo e materiais necessários. É só para a equipa e serve para consultar e juntar
// rapidamente aos orçamentos. As fotos ficam em data URL, como as restantes imagens do site
// (o disco do Render grátis é apagado a cada deploy).
const decoracaoSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true, maxlength: 120 },
    categoria: { type: String, trim: true, maxlength: 60, default: 'Outras' },
    descricao: { type: String, trim: true, maxlength: 2000 },
    // Preço de referência em euros (a equipa pode ajustá-lo em cada orçamento). Vazio = sem preço.
    precoIndicativo: { type: Number, min: 0 },
    materiais: {
      type: [
        {
          nome: { type: String, required: true, trim: true, maxlength: 100 },
          quantidade: { type: Number, min: 0, default: 1 },
        },
      ],
      default: [],
    },
    fotos: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Decoracao', decoracaoSchema);
});

// ===== models/Orcamento ================================================================
__define('models/Orcamento', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// O "orçamento" formal — o documento com itens e preços que os admins criam e enviam
// ao cliente. É diferente do `QuoteRequest` (que é só o pedido/conversa inicial):
// este é o documento em si, o que costuma chamar-se "fazer um orçamento".
const itemOrcamentoSchema = new mongoose.Schema(
  {
    descricao: { type: String, required: true, trim: true },
    // Secção do catálogo De Cheio a que o item pertence (ex: "Cerimónia"). Opcional.
    secao: { type: String, trim: true },
    // Chave do item no catálogo (liga o item à foto do catálogo). Opcional.
    chave: { type: String, trim: true },
    quantidade: { type: Number, required: true, min: 0, default: 1 },
    precoUnitario: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

const orcamentoSchema = new mongoose.Schema(
  {
    // Opcional: liga este orçamento a um pedido existente. Quando presente, os dados do
    // cliente abaixo são copiados de lá no momento da criação (mas depois podem ser
    // editados aqui à parte, sem afetar o pedido original).
    quoteRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteRequest' },

    nome: { type: String, required: true, trim: true },
    nomeFestejado: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    telefone: { type: String, trim: true },
    tipoEvento: { type: String, trim: true },
    dataEvento: { type: Date },
    localEvento: { type: String, trim: true },
    numeroConvidados: { type: Number, min: 0 },

    // Versão da proposta (V00, V01...) — aparece na capa do documento
    versao: { type: String, trim: true, default: 'V00' },

    itens: {
      type: [itemOrcamentoSchema],
      default: [],
    },

    // Desconto em euros, aplicado ao subtotal (soma dos itens). Não é percentagem, para
    // manter simples — se precisares de percentagem, calculas o valor e pões aqui.
    desconto: { type: Number, min: 0, default: 0 },

    notas: { type: String, trim: true },
    validoAte: { type: Date },

    // Imagens de inspiração a incluir no documento — herdadas do pedido de origem (quando
    // existe) e/ou adicionadas à mão pelo admin. Guardadas como data URL, tal como as
    // imagens do pedido e do chat.
    imagens: [{ type: String }],

    // Página do evento no documento (moodboard = "imagens" acima) e página das flores
    tema: { type: String, trim: true },
    palavrasChave: { type: String, trim: true },
    paleta: [{ type: String }], // cores em hexadecimal, ex: "#2f4a5e"
    flores: { type: String, trim: true },
    imagensFlores: [{ type: String }],

    // Estado do orçamento. "rascunho" (estado antigo) passa a "novo" no arranque do servidor.
    status: {
      type: String,
      enum: ['novo', 'em_analise', 'enviado', 'aceite', 'recusado', 'concluido'],
      default: 'novo',
    },

    // Só para a equipa — nunca aparecem no documento nem no email ao cliente
    notasInternas: { type: String, trim: true, maxlength: 4000 },
    fotosInternas: [{ type: String }], // ex: fotos do local, medidas, referências privadas

    // Último envio por email ao cliente
    enviadoEm: { type: Date },
    enviadoPara: { type: String, trim: true },

    // Registo das mudanças de estado (quem mudou, quando)
    historico: {
      type: [
        {
          estado: { type: String },
          por: { type: String },
          em: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },

    // Evento criado a partir deste orçamento (quando aceite)
    eventoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Evento' },

    // Nome de utilizador do admin que criou o orçamento
    criadoPor: { type: String, trim: true },
  },
  { timestamps: true }
);

// Calcula o total sempre que o documento é convertido para JSON (ex: respostas da API),
// para o frontend nunca ter de repetir esta conta.
orcamentoSchema.methods.calcularTotal = function () {
  const subtotal = this.itens.reduce(
    (soma, item) => soma + item.quantidade * item.precoUnitario,
    0
  );
  return Math.max(0, subtotal - (this.desconto || 0));
};

orcamentoSchema.set('toJSON', {
  transform(doc, ret) {
    ret.total = doc.calcularTotal();
    return ret;
  },
});

module.exports = mongoose.model('Orcamento', orcamentoSchema);
});

// ===== models/Pagamento ================================================================
__define('models/Pagamento', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Dinheiro recebido de um cliente, sempre ligado a um orçamento (sinal ou pagamento do restante).
// Quando um orçamento tem pelo menos um pagamento, passa a contar como "contratado" no dashboard.
const pagamentoSchema = new mongoose.Schema(
  {
    orcamentoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Orcamento', required: true, index: true },
    valor: { type: Number, required: true, min: 0.01 },
    tipo: { type: String, enum: ['sinal', 'pagamento'], default: 'pagamento' },
    data: { type: Date, default: Date.now, index: true },
    metodo: { type: String, trim: true, maxlength: 30 },
    nota: { type: String, trim: true, maxlength: 300 },
    criadoPor: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Pagamento', pagamentoSchema);
});

// ===== models/Despesa ==================================================================
__define('models/Despesa', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Dinheiro gasto (flores, material, transporte, pessoal...). Pode estar ligado a um orçamento/evento.
const CATEGORIAS_DESPESA = ['Flores', 'Material', 'Transporte', 'Pessoal', 'Aluguer', 'Outro'];

const despesaSchema = new mongoose.Schema(
  {
    descricao: { type: String, required: true, trim: true, maxlength: 120 },
    valor: { type: Number, required: true, min: 0.01 },
    categoria: { type: String, enum: CATEGORIAS_DESPESA, default: 'Outro' },
    data: { type: Date, default: Date.now, index: true },
    orcamentoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Orcamento' },
    nota: { type: String, trim: true, maxlength: 300 },
    criadoPor: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Despesa', despesaSchema);
module.exports.CATEGORIAS_DESPESA = CATEGORIAS_DESPESA;
});

// ===== models/ModeloMensagem ===========================================================
__define('models/ModeloMensagem', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Um modelo de mensagem para responder a clientes (ver config/modelosMensagem).
const modeloMensagemSchema = new mongoose.Schema(
  {
    titulo: { type: String, required: true, trim: true, maxlength: 80 },
    texto: { type: String, required: true, trim: true, maxlength: 3000 },
    criadoPor: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ModeloMensagem', modeloMensagemSchema);
});

// ===== models/Tarefa ===================================================================
__define('models/Tarefa', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Uma tarefa da equipa (ex: "Encomendar as flores"), com prazo e prioridade.
// Pode estar ligada a um evento (para aparecer na ficha do evento) ou ser solta.
const PRIORIDADES = ['baixa', 'media', 'alta'];

const tarefaSchema = new mongoose.Schema(
  {
    titulo: { type: String, required: true, trim: true, maxlength: 200 },
    prazo: { type: Date, index: true }, // só o dia conta (guardado à meia-noite UTC, como a data dos eventos)
    prioridade: { type: String, enum: PRIORIDADES, default: 'media' },
    eventoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Evento', index: true },
    feita: { type: Boolean, default: false, index: true },
    feitaEm: { type: Date },
    feitaPor: { type: String, trim: true },
    criadoPor: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Tarefa', tarefaSchema);
module.exports.PRIORIDADES = PRIORIDADES;
});

// ===== routes/financas =================================================================
__define('routes/financas', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Orcamento = require('../models/Orcamento');
const QuoteRequest = require('../models/QuoteRequest');
const Pagamento = require('../models/Pagamento');
const Despesa = require('../models/Despesa');
const Evento = require('../models/Evento');
const Tarefa = require('../models/Tarefa');
const { calcularConflitos } = require('../services/conflitosEventos');
const { requireAdmin } = require('./adminAuth');

router.use(requireAdmin);

const DIA = 24 * 60 * 60 * 1000;
// Orçamentos nestes estados contam como "contratados" (e também os que já têm algum pagamento).
const ESTADOS_CONTRATADOS = ['aceite', 'concluido'];

const arredondar = (n) => Math.round(n * 100) / 100;
const fmt = (n) => n.toFixed(2).replace('.', ',');
const soma = (lista, fn) => arredondar(lista.reduce((t, x) => t + fn(x), 0));
const dias = (de, ate) => Math.floor((ate - de) / DIA);

function totalOrcamento(o) {
  const subtotal = (o.itens || []).reduce((t, i) => t + (i.quantidade || 0) * (i.precoUnitario || 0), 0);
  return Math.max(0, arredondar(subtotal - (o.desconto || 0)));
}

function valorValido(v) {
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) && n > 0 && n <= 10000000 ? arredondar(n) : null;
}

function dataValida(v) {
  if (!v) return new Date();
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

function inicioDoPeriodo(periodo, agora) {
  if (periodo === 'mes') return new Date(agora.getFullYear(), agora.getMonth(), 1);
  if (periodo === 'ano') return new Date(agora.getFullYear(), 0, 1);
  return null; // "tudo"
}

// Orçamentos com o que já foi pago e o que falta (só conta como "contratado" o que foi aceite/concluído
// ou já tem algum pagamento). "devido": faltam 7 dias ou menos para o evento (o restante paga-se na
// semana antes); "atrasado": o evento já passou e ainda falta receber.
function construirLista(orcamentos, pagamentos, agora, hoje) {
  const pagoPorOrcamento = {};
  pagamentos.forEach((p) => {
    const chave = String(p.orcamentoId);
    pagoPorOrcamento[chave] = (pagoPorOrcamento[chave] || 0) + p.valor;
  });
  return orcamentos.map((o) => {
    const total = totalOrcamento(o);
    const pago = arredondar(pagoPorOrcamento[String(o._id)] || 0);
    const contratado = ESTADOS_CONTRATADOS.includes(o.status) || pago > 0;
    const data = o.dataEvento ? new Date(o.dataEvento) : null;
    const falta = contratado ? Math.max(0, arredondar(total - pago)) : 0;
    const atrasado = falta > 0 && !!data && data < hoje;
    const devido = falta > 0 && !!data && data.getTime() - 7 * DIA <= agora.getTime();
    return {
      _id: o._id,
      nome: o.nome,
      tipoEvento: o.tipoEvento,
      status: o.status,
      dataEvento: o.dataEvento || null,
      total,
      pago,
      falta,
      contratado,
      convertido: Boolean(o.eventoId),
      atrasado,
      devido,
      situacao: falta <= 0 ? 'pago' : (atrasado ? 'atrasado' : (devido ? 'a_vencer' : 'em_dia')),
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    };
  });
}

// Intervalo de datas dos filtros (?de=AAAA-MM-DD&ate=AAAA-MM-DD, ambos inclusivos)
function lerIntervalo(query) {
  const de = /^\d{4}-\d{2}-\d{2}$/.test(query.de || '') ? new Date(`${query.de}T00:00:00.000Z`) : null;
  const ate = /^\d{4}-\d{2}-\d{2}$/.test(query.ate || '') ? new Date(`${query.ate}T23:59:59.999Z`) : null;
  return { de, ate };
}
const dentroDe = (data, { de, ate }) => (!de || new Date(data) >= de) && (!ate || new Date(data) <= ate);

// Avisos do negócio (pedidos à espera de resposta, pagamentos, orçamentos parados, conflitos de
// datas e eventos próximos), do mais urgente para o menos. Usado pelo resumo financeiro e pelo
// sino do menu (/avisos). Cada aviso tem um `id` estável, para o sino saber quais já foram vistos.
function construirAlertas({ agora, hoje, porResponder, lista, eventosFuturos }) {
  const alertas = [];
  porResponder
    .filter((p) => agora - new Date(p.createdAt) > 2 * DIA)
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    .slice(0, 4)
    .forEach((p) => alertas.push({
      nivel: 'urgente',
      id: `pedido-espera:${p._id}`,
      titulo: `${p.nome} espera resposta há ${dias(new Date(p.createdAt), agora)} dias`,
      detalhe: `Pedido de ${p.tipoEvento}`,
      href: `/admin/chat.html?id=${p._id}`,
    }));

  lista.filter((o) => o.atrasado).forEach((o) => alertas.push({
    nivel: 'urgente',
    id: `pagamento-atraso:${o._id}`,
    titulo: `Pagamento em atraso: ${o.nome}`,
    detalhe: `Falta receber ${fmt(o.falta)} € e o evento já passou`,
    href: `/admin/orcamento.html?id=${o._id}`,
  }));

  lista.filter((o) => o.devido && !o.atrasado).forEach((o) => alertas.push({
    nivel: 'aviso',
    id: `pagamento-restante:${o._id}`,
    titulo: `Falta receber o restante de ${o.nome}`,
    detalhe: `${fmt(o.falta)} € por receber · evento em ${Math.max(0, dias(hoje, new Date(o.dataEvento)))} dias`,
    href: `/admin/orcamento.html?id=${o._id}`,
  }));

  lista
    .filter((o) => o.status === 'enviado' && o.pago === 0 && agora - new Date(o.updatedAt) > 7 * DIA)
    .slice(0, 4)
    .forEach((o) => alertas.push({
      nivel: 'aviso',
      id: `orcamento-parado:${o._id}`,
      titulo: `Orçamento de ${o.nome} sem resposta`,
      detalhe: `Enviado há ${dias(new Date(o.updatedAt), agora)} dias`,
      href: `/admin/orcamento.html?id=${o._id}`,
    }));

  // Conflitos de datas entre eventos (cada par aparece uma só vez)
  const conflitosEventos = calcularConflitos(eventosFuturos);
  const vistos = new Set();
  eventosFuturos.forEach((e) => {
    (conflitosEventos.get(String(e._id)) || []).filter((c) => c.nivel === 'conflito').forEach((c) => {
      const par = [String(e._id), c.eventoId].sort().join('-');
      if (vistos.has(par)) return;
      vistos.add(par);
      alertas.push({
        nivel: 'urgente',
        id: `conflito:${par}`,
        titulo: `Conflito de datas: ${e.nome} e ${c.nome}`,
        detalhe: `${new Date(e.dataEvento).toLocaleDateString('pt-PT', { timeZone: 'UTC' })} · ${c.motivo}`,
        href: `/admin/evento.html?id=${e._id}`,
      });
    });
  });

  // Eventos nos próximos 7 dias (os já convertidos vêm da lista de eventos; os outros, dos orçamentos)
  eventosFuturos
    .filter((e) => e.estado === 'agendado' && new Date(e.dataEvento) - hoje <= 7 * DIA)
    .forEach((e) => alertas.push({
      nivel: 'info',
      id: `evento-proximo:${e._id}`,
      titulo: `Evento próximo: ${e.nome}`,
      detalhe: `Dentro de ${Math.max(0, dias(hoje, new Date(e.dataEvento)))} dias`,
      href: `/admin/evento.html?id=${e._id}`,
    }));
  lista
    .filter((o) => o.contratado && !o.convertido && o.dataEvento && new Date(o.dataEvento) >= hoje && new Date(o.dataEvento) - hoje <= 7 * DIA)
    .forEach((o) => alertas.push({
      nivel: 'info',
      id: `evento-proximo:${o._id}`,
      titulo: `Evento próximo: ${o.nome}`,
      detalhe: `Dentro de ${Math.max(0, dias(hoje, new Date(o.dataEvento)))} dias`,
      href: `/admin/orcamento.html?id=${o._id}`,
    }));

  const ordemNivel = { urgente: 0, aviso: 1, info: 2 };
  alertas.sort((a, b) => ordemNivel[a.nivel] - ordemNivel[b.nivel]);
  return alertas;
}

// GET /api/financas/avisos — o que o sino do menu do painel mostra: tudo o que pede atenção agora.
// Junta os avisos do resumo financeiro com os pedidos novos (ainda sem 2 dias) e as tarefas com prazo.
router.get('/avisos', async (req, res) => {
  try {
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const [orcamentos, pagamentos, porResponder, eventosFuturos, tarefas] = await Promise.all([
      Orcamento.find().select('-imagens -imagensFlores').lean(),
      Pagamento.find().lean(),
      QuoteRequest.find({ status: 'nao_respondido', fechado: false }).select('nome tipoEvento createdAt').lean(),
      Evento.find({ estado: { $ne: 'cancelado' }, dataEvento: { $gte: hoje } })
        .select('nome dataEvento horaMontagem horaInicio horaFim estado equipa tipoEvento localEvento').lean(),
      Tarefa.find({ feita: false, prazo: { $ne: null } }).select('titulo prazo prioridade').lean(),
    ]);

    const lista = construirLista(orcamentos, pagamentos, agora, hoje);
    const avisos = construirAlertas({ agora, hoje, porResponder, lista, eventosFuturos });

    // Pedidos novos (os que esperam há mais de 2 dias já vêm acima, como urgentes)
    porResponder
      .filter((p) => agora - new Date(p.createdAt) <= 2 * DIA)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .forEach((p) => avisos.push({
        id: `pedido-novo:${p._id}`,
        nivel: 'aviso',
        titulo: `Novo pedido de ${p.nome}`,
        detalhe: `Pedido de ${p.tipoEvento}`,
        href: `/admin/chat.html?id=${p._id}`,
      }));

    // Orçamentos: respostas dos clientes (aceites/recusados nos últimos 7 dias) e os que ainda faltam enviar
    lista
      .filter((o) => (o.status === 'aceite' || o.status === 'recusado') && agora - new Date(o.updatedAt) <= 7 * DIA)
      .forEach((o) => avisos.push({
        id: `orcamento-${o.status}:${o._id}:${new Date(o.updatedAt).getTime()}`,
        nivel: o.status === 'aceite' ? 'aviso' : 'info',
        titulo: `Orçamento ${o.status === 'aceite' ? 'aceite' : 'recusado'}: ${o.nome}`,
        detalhe: o.status === 'aceite' ? 'O cliente aceitou — falta marcar o sinal / evento' : 'O cliente recusou o orçamento',
        href: `/admin/orcamento.html?id=${o._id}`,
      }));
    lista
      .filter((o) => (o.status === 'novo' || o.status === 'em_analise'))
      .sort((a, b) => new Date(a.createdAt || a.updatedAt) - new Date(b.createdAt || b.updatedAt))
      .slice(0, 5)
      .forEach((o) => avisos.push({
        id: `orcamento-por-enviar:${o._id}`,
        nivel: 'info',
        titulo: `Orçamento por enviar: ${o.nome}`,
        detalhe: o.status === 'novo' ? 'Ainda não foi enviado ao cliente' : 'Em análise — ainda não foi enviado',
        href: `/admin/orcamento.html?id=${o._id}`,
      }));

    // Tarefas atrasadas ou para hoje (o prazo é um dia guardado à meia-noite UTC)
    const hojeUTC = Date.UTC(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
    tarefas.forEach((t) => {
      const prazo = new Date(t.prazo).getTime();
      if (prazo > hojeUTC) return;
      const data = new Date(t.prazo).toLocaleDateString('pt-PT', { timeZone: 'UTC' });
      avisos.push({
        id: `tarefa:${t._id}`,
        nivel: prazo < hojeUTC && t.prioridade === 'alta' ? 'urgente' : 'aviso',
        titulo: `${prazo < hojeUTC ? 'Tarefa atrasada' : 'Tarefa para hoje'}: ${t.titulo}`,
        detalhe: `Prazo ${data}`,
        href: '/admin/tarefas.html',
      });
    });

    const ordemNivel = { urgente: 0, aviso: 1, info: 2 };
    avisos.sort((a, b) => ordemNivel[a.nivel] - ordemNivel[b.nivel]);
    res.json({ total: avisos.length, urgentes: avisos.filter((a) => a.nivel === 'urgente').length, avisos: avisos.slice(0, 40) });
  } catch (erro) {
    console.error('Erro ao calcular avisos:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os avisos.' });
  }
});

// GET /api/financas/resumo?periodo=mes|ano|tudo — tudo o que o dashboard precisa, numa só resposta.
router.get('/resumo', async (req, res) => {
  try {
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const periodo = ['mes', 'ano', 'tudo'].includes(req.query.periodo) ? req.query.periodo : 'mes';
    const inicio = inicioDoPeriodo(periodo, agora);

    const [orcamentos, pagamentos, despesas, porResponder, eventosFuturos] = await Promise.all([
      Orcamento.find().select('-imagens -imagensFlores').lean(),
      Pagamento.find().sort({ data: -1 }).lean(),
      Despesa.find().sort({ data: -1 }).lean(),
      QuoteRequest.find({ status: 'nao_respondido', fechado: false }).select('nome tipoEvento createdAt').lean(),
      Evento.find({ estado: { $ne: 'cancelado' }, dataEvento: { $gte: new Date(agora.getFullYear(), agora.getMonth(), agora.getDate()) } })
        .select('nome dataEvento horaMontagem horaInicio horaFim estado equipa tipoEvento localEvento').lean(),
    ]);

    const lista = construirLista(orcamentos, pagamentos, agora, hoje);
    const porId = Object.fromEntries(lista.map((o) => [String(o._id), o]));

    // ----- Totais do período -----
    const dentro = (d) => !inicio || new Date(d) >= inicio;
    const recebido = soma(pagamentos.filter((p) => dentro(p.data)), (p) => p.valor);
    const gastos = soma(despesas.filter((d) => dentro(d.data)), (d) => d.valor);
    const emFalta = soma(lista, (o) => o.falta);
    const emAtraso = soma(lista.filter((o) => o.devido), (o) => o.falta);

    // ----- Últimos 6 meses: receitas vs despesas -----
    const meses = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(agora.getFullYear(), agora.getMonth() - i, 1);
      meses.push({ ano: d.getFullYear(), mes: d.getMonth(), receitas: 0, despesas: 0 });
    }
    const noMes = (data) => {
      const d = new Date(data);
      return meses.find((m) => m.ano === d.getFullYear() && m.mes === d.getMonth());
    };
    pagamentos.forEach((p) => { const m = noMes(p.data); if (m) m.receitas = arredondar(m.receitas + p.valor); });
    despesas.forEach((x) => { const m = noMes(x.data); if (m) m.despesas = arredondar(m.despesas + x.valor); });

    // ----- Orçamentos por estado (número e valor) -----
    const orcamentosPorEstado = {};
    lista.forEach((o) => {
      const e = orcamentosPorEstado[o.status] || (orcamentosPorEstado[o.status] = { n: 0, total: 0 });
      e.n += 1;
      e.total = arredondar(e.total + o.total);
    });

    // ----- Valores em falta (os mais urgentes primeiro) -----
    const emFaltaLista = lista
      .filter((o) => o.falta > 0)
      .sort((a, b) => {
        if (a.atrasado !== b.atrasado) return a.atrasado ? -1 : 1;
        const da = a.dataEvento ? new Date(a.dataEvento).getTime() : Infinity;
        const db = b.dataEvento ? new Date(b.dataEvento).getTime() : Infinity;
        return da - db;
      })
      .slice(0, 6);

    // ----- Alertas -----
    const alertas = construirAlertas({ agora, hoje, porResponder, lista, eventosFuturos });
    const conflitosEventos = calcularConflitos(eventosFuturos); // também usado mais abaixo, nos próximos eventos

    // ----- Últimos movimentos (pagamentos + despesas juntos) -----
    const movimentos = [
      ...pagamentos.slice(0, 12).map((p) => ({
        _id: p._id,
        kind: 'pagamento',
        data: p.data,
        valor: p.valor,
        titulo: porId[String(p.orcamentoId)] ? porId[String(p.orcamentoId)].nome : 'Orçamento apagado',
        detalhe: [p.tipo === 'sinal' ? 'Sinal' : 'Pagamento', p.metodo, p.nota].filter(Boolean).join(' · '),
      })),
      ...despesas.slice(0, 12).map((x) => ({
        _id: x._id,
        kind: 'despesa',
        data: x.data,
        valor: x.valor,
        titulo: x.descricao,
        detalhe: [x.categoria, x.orcamentoId && porId[String(x.orcamentoId)] ? porId[String(x.orcamentoId)].nome : null, x.nota].filter(Boolean).join(' · '),
      })),
    ].sort((a, b) => new Date(b.data) - new Date(a.data)).slice(0, 12);

    // Para o Painel: contagens rápidas e os próximos eventos agendados
    const agendados = eventosFuturos
      .filter((e) => e.estado === 'agendado')
      .sort((a, b) => new Date(a.dataEvento) - new Date(b.dataEvento));
    const proximosEventos = agendados.slice(0, 5).map((e) => ({
      _id: e._id, nome: e.nome, tipoEvento: e.tipoEvento, localEvento: e.localEvento,
      dataEvento: e.dataEvento, horaInicio: e.horaInicio,
      conflito: (conflitosEventos.get(String(e._id)) || []).some((c) => c.nivel === 'conflito'),
    }));
    const contagens = {
      pedidosPorResponder: porResponder.length,
      orcamentosEmAberto: lista.filter((o) => ['novo', 'em_analise', 'enviado'].includes(o.status)).length,
      eventosProximos30Dias: agendados.filter((e) => new Date(e.dataEvento) - hoje <= 30 * DIA).length,
    };

    res.json({
      periodo,
      contagens,
      proximosEventos,
      kpis: {
        recebido,
        emFalta,
        emAtraso,
        despesas: gastos,
        lucro: arredondar(recebido - gastos),
        lucroPrevisto: arredondar(recebido + emFalta - gastos),
      },
      meses,
      orcamentosPorEstado,
      emFaltaLista,
      alertas: alertas.slice(0, 12),
      movimentos,
      orcamentos: lista
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 200)
        .map(({ _id, nome, tipoEvento, total, pago, falta, status }) => ({ _id, nome, tipoEvento, total, pago, falta, status })),
      categoriasDespesa: Despesa.CATEGORIAS_DESPESA,
    });
  } catch (erro) {
    console.error('Erro ao calcular o resumo financeiro:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os dados financeiros.' });
  }
});

// POST /api/financas/pagamentos — regista dinheiro recebido de um orçamento
router.post('/pagamentos', async (req, res) => {
  try {
    const valor = valorValido(req.body.valor);
    const data = dataValida(req.body.data);
    if (!valor) return res.status(400).json({ erro: 'Indica um valor válido (maior que 0).' });
    if (!data) return res.status(400).json({ erro: 'A data não é válida.' });
    if (!mongoose.isValidObjectId(req.body.orcamentoId) || !(await Orcamento.exists({ _id: req.body.orcamentoId }))) {
      return res.status(400).json({ erro: 'Escolhe o orçamento a que este pagamento pertence.' });
    }
    const pagamento = await Pagamento.create({
      orcamentoId: req.body.orcamentoId,
      valor,
      data,
      tipo: req.body.tipo === 'sinal' ? 'sinal' : 'pagamento',
      metodo: String(req.body.metodo || '').trim().slice(0, 30) || undefined,
      nota: String(req.body.nota || '').trim().slice(0, 300) || undefined,
      criadoPor: req.admin.username,
    });
    res.status(201).json(pagamento);
  } catch (erro) {
    console.error('Erro ao registar pagamento:', erro);
    res.status(500).json({ erro: 'Não foi possível registar o pagamento.' });
  }
});

router.delete('/pagamentos/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Pagamento não encontrado.' });
    const apagado = await Pagamento.findByIdAndDelete(req.params.id);
    if (!apagado) return res.status(404).json({ erro: 'Pagamento não encontrado.' });
    res.json({ ok: true });
  } catch (erro) {
    console.error('Erro ao apagar pagamento:', erro);
    res.status(500).json({ erro: 'Não foi possível apagar o pagamento.' });
  }
});

// POST /api/financas/despesas — regista uma despesa (opcionalmente ligada a um orçamento/evento)
router.post('/despesas', async (req, res) => {
  try {
    const valor = valorValido(req.body.valor);
    const data = dataValida(req.body.data);
    const descricao = String(req.body.descricao || '').trim().slice(0, 120);
    if (!descricao) return res.status(400).json({ erro: 'Escreve uma descrição para a despesa.' });
    if (!valor) return res.status(400).json({ erro: 'Indica um valor válido (maior que 0).' });
    if (!data) return res.status(400).json({ erro: 'A data não é válida.' });

    let orcamentoId;
    if (req.body.orcamentoId) {
      if (!mongoose.isValidObjectId(req.body.orcamentoId) || !(await Orcamento.exists({ _id: req.body.orcamentoId }))) {
        return res.status(400).json({ erro: 'O orçamento escolhido não existe.' });
      }
      orcamentoId = req.body.orcamentoId;
    }

    const despesa = await Despesa.create({
      descricao,
      valor,
      data,
      orcamentoId,
      categoria: Despesa.CATEGORIAS_DESPESA.includes(req.body.categoria) ? req.body.categoria : 'Outro',
      nota: String(req.body.nota || '').trim().slice(0, 300) || undefined,
      criadoPor: req.admin.username,
    });
    res.status(201).json(despesa);
  } catch (erro) {
    console.error('Erro ao registar despesa:', erro);
    res.status(500).json({ erro: 'Não foi possível registar a despesa.' });
  }
});

// GET /api/financas/pagamentos?de=&ate=&tipo=&orcamentoId= — histórico de pagamentos + valores em falta
router.get('/pagamentos', async (req, res) => {
  try {
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const intervalo = lerIntervalo(req.query);
    const [orcamentos, pagamentos] = await Promise.all([
      Orcamento.find().select('-imagens -imagensFlores -fotosInternas').lean(),
      Pagamento.find().sort({ data: -1 }).lean(),
    ]);
    const lista = construirLista(orcamentos, pagamentos, agora, hoje);
    const porId = Object.fromEntries(lista.map((o) => [String(o._id), o]));

    let filtrados = pagamentos.filter((p) => dentroDe(p.data, intervalo));
    if (['sinal', 'pagamento'].includes(req.query.tipo)) filtrados = filtrados.filter((p) => p.tipo === req.query.tipo);
    if (req.query.orcamentoId && mongoose.isValidObjectId(req.query.orcamentoId)) {
      filtrados = filtrados.filter((p) => String(p.orcamentoId) === req.query.orcamentoId);
    }

    const emFalta = lista
      .filter((o) => o.falta > 0)
      .sort((a, b) => {
        const ordem = { atrasado: 0, a_vencer: 1, em_dia: 2 };
        if (ordem[a.situacao] !== ordem[b.situacao]) return ordem[a.situacao] - ordem[b.situacao];
        const da = a.dataEvento ? new Date(a.dataEvento).getTime() : Infinity;
        const db = b.dataEvento ? new Date(b.dataEvento).getTime() : Infinity;
        return da - db;
      });

    res.json({
      pagamentos: filtrados.map((p) => ({
        _id: p._id,
        data: p.data,
        valor: p.valor,
        tipo: p.tipo,
        metodo: p.metodo || '',
        nota: p.nota || '',
        criadoPor: p.criadoPor || '',
        orcamentoId: p.orcamentoId,
        orcamentoNome: porId[String(p.orcamentoId)] ? porId[String(p.orcamentoId)].nome : 'Orçamento apagado',
        tipoEvento: porId[String(p.orcamentoId)] ? porId[String(p.orcamentoId)].tipoEvento : '',
      })),
      totais: {
        recebido: soma(filtrados, (p) => p.valor),
        sinais: soma(filtrados.filter((p) => p.tipo === 'sinal'), (p) => p.valor),
        n: filtrados.length,
        emFalta: soma(emFalta, (o) => o.falta),
        emAtraso: soma(emFalta.filter((o) => o.situacao === 'atrasado'), (o) => o.falta),
        aVencer: soma(emFalta.filter((o) => o.situacao === 'a_vencer'), (o) => o.falta),
      },
      emFalta,
      orcamentos: lista
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 300)
        .map(({ _id, nome, tipoEvento, total, pago, falta, status }) => ({ _id, nome, tipoEvento, total, pago, falta, status })),
    });
  } catch (erro) {
    console.error('Erro ao listar pagamentos:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os pagamentos.' });
  }
});

// PATCH /api/financas/pagamentos/:id — corrige um pagamento
router.patch('/pagamentos/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Pagamento não encontrado.' });
    const tem = (c) => Object.prototype.hasOwnProperty.call(req.body, c);
    const set = {};
    if (tem('valor')) {
      set.valor = valorValido(req.body.valor);
      if (!set.valor) return res.status(400).json({ erro: 'Indica um valor válido (maior que 0).' });
    }
    if (tem('data')) {
      set.data = dataValida(req.body.data);
      if (!set.data) return res.status(400).json({ erro: 'A data não é válida.' });
    }
    if (tem('tipo')) set.tipo = req.body.tipo === 'sinal' ? 'sinal' : 'pagamento';
    if (tem('metodo')) set.metodo = String(req.body.metodo || '').trim().slice(0, 30);
    if (tem('nota')) set.nota = String(req.body.nota || '').trim().slice(0, 300);
    if (tem('orcamentoId')) {
      if (!mongoose.isValidObjectId(req.body.orcamentoId) || !(await Orcamento.exists({ _id: req.body.orcamentoId }))) {
        return res.status(400).json({ erro: 'O orçamento escolhido não existe.' });
      }
      set.orcamentoId = req.body.orcamentoId;
    }
    const pagamento = await Pagamento.findByIdAndUpdate(req.params.id, { $set: set }, { new: true, runValidators: true }).lean();
    if (!pagamento) return res.status(404).json({ erro: 'Pagamento não encontrado.' });
    res.json(pagamento);
  } catch (erro) {
    console.error('Erro ao editar pagamento:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar o pagamento.' });
  }
});

// GET /api/financas/despesas?de=&ate=&categoria=&orcamentoId= — despesas, por categoria e por evento
router.get('/despesas', async (req, res) => {
  try {
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const intervalo = lerIntervalo(req.query);
    const [orcamentos, pagamentos, despesas] = await Promise.all([
      Orcamento.find().select('-imagens -imagensFlores -fotosInternas').lean(),
      Pagamento.find().select('orcamentoId valor').lean(),
      Despesa.find().sort({ data: -1 }).lean(),
    ]);
    const lista = construirLista(orcamentos, pagamentos, agora, hoje);
    const porId = Object.fromEntries(lista.map((o) => [String(o._id), o]));

    let filtradas = despesas.filter((d) => dentroDe(d.data, intervalo));
    if (Despesa.CATEGORIAS_DESPESA.includes(req.query.categoria)) filtradas = filtradas.filter((d) => d.categoria === req.query.categoria);
    if (req.query.orcamentoId === 'sem') filtradas = filtradas.filter((d) => !d.orcamentoId);
    else if (req.query.orcamentoId && mongoose.isValidObjectId(req.query.orcamentoId)) {
      filtradas = filtradas.filter((d) => String(d.orcamentoId) === req.query.orcamentoId);
    }

    const porCategoria = Despesa.CATEGORIAS_DESPESA
      .map((categoria) => ({ categoria, total: soma(filtradas.filter((d) => d.categoria === categoria), (d) => d.valor) }))
      .filter((c) => c.total > 0)
      .sort((a, b) => b.total - a.total);

    const acumulado = {};
    filtradas.filter((d) => d.orcamentoId).forEach((d) => {
      const chave = String(d.orcamentoId);
      acumulado[chave] = (acumulado[chave] || 0) + d.valor;
    });
    const porEvento = Object.entries(acumulado)
      .map(([id, total]) => ({ orcamentoId: id, nome: porId[id] ? porId[id].nome : 'Orçamento apagado', tipoEvento: porId[id] ? porId[id].tipoEvento : '', total: arredondar(total) }))
      .sort((a, b) => b.total - a.total);

    res.json({
      despesas: filtradas.map((d) => ({
        _id: d._id,
        data: d.data,
        descricao: d.descricao,
        valor: d.valor,
        categoria: d.categoria,
        nota: d.nota || '',
        orcamentoId: d.orcamentoId || null,
        orcamentoNome: d.orcamentoId ? (porId[String(d.orcamentoId)] ? porId[String(d.orcamentoId)].nome : 'Orçamento apagado') : '',
        criadoPor: d.criadoPor || '',
      })),
      totais: {
        total: soma(filtradas, (d) => d.valor),
        n: filtradas.length,
        semEvento: soma(filtradas.filter((d) => !d.orcamentoId), (d) => d.valor),
      },
      porCategoria,
      porEvento,
      categorias: Despesa.CATEGORIAS_DESPESA,
      orcamentos: lista
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 300)
        .map(({ _id, nome, tipoEvento }) => ({ _id, nome, tipoEvento })),
    });
  } catch (erro) {
    console.error('Erro ao listar despesas:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar as despesas.' });
  }
});

// PATCH /api/financas/despesas/:id — corrige uma despesa
router.patch('/despesas/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Despesa não encontrada.' });
    const tem = (c) => Object.prototype.hasOwnProperty.call(req.body, c);
    const set = {};
    const unset = {};
    if (tem('descricao')) {
      set.descricao = String(req.body.descricao || '').trim().slice(0, 120);
      if (!set.descricao) return res.status(400).json({ erro: 'Escreve uma descrição para a despesa.' });
    }
    if (tem('valor')) {
      set.valor = valorValido(req.body.valor);
      if (!set.valor) return res.status(400).json({ erro: 'Indica um valor válido (maior que 0).' });
    }
    if (tem('data')) {
      set.data = dataValida(req.body.data);
      if (!set.data) return res.status(400).json({ erro: 'A data não é válida.' });
    }
    if (tem('categoria')) set.categoria = Despesa.CATEGORIAS_DESPESA.includes(req.body.categoria) ? req.body.categoria : 'Outro';
    if (tem('nota')) set.nota = String(req.body.nota || '').trim().slice(0, 300);
    if (tem('orcamentoId')) {
      if (!req.body.orcamentoId) unset.orcamentoId = 1;
      else if (!mongoose.isValidObjectId(req.body.orcamentoId) || !(await Orcamento.exists({ _id: req.body.orcamentoId }))) {
        return res.status(400).json({ erro: 'O orçamento escolhido não existe.' });
      } else set.orcamentoId = req.body.orcamentoId;
    }
    const update = { $set: set };
    if (Object.keys(unset).length) update.$unset = unset;
    const despesa = await Despesa.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).lean();
    if (!despesa) return res.status(404).json({ erro: 'Despesa não encontrada.' });
    res.json(despesa);
  } catch (erro) {
    console.error('Erro ao editar despesa:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar a despesa.' });
  }
});

// GET /api/financas/estatisticas?ano=AAAA — estatísticas mês a mês e lucro por evento
router.get('/estatisticas', async (req, res) => {
  try {
    const agora = new Date();
    const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
    const [orcamentos, pagamentos, despesas, eventos] = await Promise.all([
      Orcamento.find().select('-imagens -imagensFlores -fotosInternas').lean(),
      Pagamento.find().select('orcamentoId valor data').lean(),
      Despesa.find().select('orcamentoId valor data').lean(),
      Evento.find({ estado: { $ne: 'cancelado' } }).select('dataEvento valorTotal estado').lean(),
    ]);

    const anoAtual = agora.getUTCFullYear();
    const anosSet = new Set([anoAtual]);
    [...pagamentos, ...despesas].forEach((x) => anosSet.add(new Date(x.data).getUTCFullYear()));
    eventos.forEach((e) => { if (e.dataEvento) anosSet.add(new Date(e.dataEvento).getUTCFullYear()); });
    const anosDisponiveis = [...anosSet].sort((a, b) => b - a);
    const pedido = Number(req.query.ano);
    const ano = anosSet.has(pedido) ? pedido : anoAtual;

    const meses = Array.from({ length: 12 }, (_, i) => ({ mes: i + 1, receitas: 0, despesas: 0, lucro: 0, margem: null, pagamentos: 0, eventos: 0, realizados: 0, valorEventos: 0 }));
    pagamentos.filter((p) => new Date(p.data).getUTCFullYear() === ano).forEach((p) => {
      const m = meses[new Date(p.data).getUTCMonth()];
      m.receitas = arredondar(m.receitas + p.valor);
      m.pagamentos += 1;
    });
    despesas.filter((d) => new Date(d.data).getUTCFullYear() === ano).forEach((d) => {
      const m = meses[new Date(d.data).getUTCMonth()];
      m.despesas = arredondar(m.despesas + d.valor);
    });
    eventos.filter((e) => e.dataEvento && new Date(e.dataEvento).getUTCFullYear() === ano).forEach((e) => {
      const m = meses[new Date(e.dataEvento).getUTCMonth()];
      m.eventos += 1;
      if (e.estado === 'realizado') m.realizados += 1;
      m.valorEventos = arredondar(m.valorEventos + (e.valorTotal || 0));
    });
    meses.forEach((m) => {
      m.lucro = arredondar(m.receitas - m.despesas);
      m.margem = m.receitas > 0 ? Math.round((m.lucro / m.receitas) * 100) : null;
    });

    const receitas = soma(meses, (m) => m.receitas);
    const gastos = soma(meses, (m) => m.despesas);
    const comAtividade = meses.filter((m) => m.receitas > 0 || m.despesas > 0);
    const melhor = comAtividade.length ? comAtividade.reduce((a, b) => (b.lucro > a.lucro ? b : a)) : null;

    // Lucro por evento: orçamentos contratados cujo evento é neste ano (ou, sem data, criados neste ano)
    const lista = construirLista(orcamentos, pagamentos, agora, hoje);
    const gastoPorOrcamento = {};
    despesas.filter((d) => d.orcamentoId).forEach((d) => {
      const chave = String(d.orcamentoId);
      gastoPorOrcamento[chave] = (gastoPorOrcamento[chave] || 0) + d.valor;
    });
    const lucroPorEvento = lista
      .filter((o) => o.contratado && new Date(o.dataEvento || o.createdAt).getUTCFullYear() === ano)
      .map((o) => {
        const gasto = arredondar(gastoPorOrcamento[String(o._id)] || 0);
        const lucroPrevisto = arredondar(o.total - gasto);
        return {
          _id: o._id, nome: o.nome, tipoEvento: o.tipoEvento, dataEvento: o.dataEvento, total: o.total, pago: o.pago, falta: o.falta,
          despesas: gasto, lucro: arredondar(o.pago - gasto), lucroPrevisto,
          margem: o.total > 0 ? Math.round((lucroPrevisto / o.total) * 100) : null,
        };
      })
      .sort((a, b) => new Date(b.dataEvento || 0) - new Date(a.dataEvento || 0));

    // Eventos que já passaram mas continuam como "agendado" (ninguém os marcou como realizados)
    const passadosPorMarcar = eventos.filter((e) => e.estado === 'agendado' && e.dataEvento
      && new Date(e.dataEvento).getUTCFullYear() === ano && new Date(e.dataEvento) < hoje).length;
    const valorMedioEvento = lucroPorEvento.length ? arredondar(soma(lucroPorEvento, (e) => e.total) / lucroPorEvento.length) : null;

    // Funil dos orçamentos criados neste ano. Taxa de aceitação = aceites ÷ enviados ao cliente
    // (enviados + aceites + recusados); os que ainda estão "novo" ou "em análise" não contam.
    const doAno = orcamentos.filter((o) => new Date(o.createdAt).getUTCFullYear() === ano);
    const funil = { novo: 0, em_analise: 0, enviado: 0, aceite: 0, recusado: 0, concluido: 0 };
    doAno.forEach((o) => { if (funil[o.status] !== undefined) funil[o.status] += 1; });
    const aceites = funil.aceite + funil.concluido;
    const enviados = funil.enviado + funil.recusado + aceites;
    const orcamentosAno = {
      ...funil,
      total: doAno.length,
      aceites,
      enviados,
      taxaAceitacao: enviados > 0 ? Math.round((aceites / enviados) * 100) : null,
      valorAceite: arredondar(soma(doAno.filter((o) => o.status === 'aceite' || o.status === 'concluido'), totalOrcamento)),
    };

    res.json({
      ano,
      anosDisponiveis,
      meses,
      totais: {
        receitas,
        despesas: gastos,
        lucro: arredondar(receitas - gastos),
        margem: receitas > 0 ? Math.round(((receitas - gastos) / receitas) * 100) : null,
        eventos: soma(meses, (m) => m.eventos),
        realizados: soma(meses, (m) => m.realizados),
        agendados: soma(meses, (m) => m.eventos - m.realizados),
        passadosPorMarcar,
        valorMedioEvento,
        pagamentos: soma(meses, (m) => m.pagamentos),
      },
      orcamentos: orcamentosAno,
      melhorMes: melhor ? { mes: melhor.mes, lucro: melhor.lucro } : null,
      lucroPorEvento,
    });
  } catch (erro) {
    console.error('Erro ao calcular estatísticas:', erro);
    res.status(500).json({ erro: 'Não foi possível calcular as estatísticas.' });
  }
});

// GET /api/financas/comercial?ano=AAAA — estatísticas comerciais: o que procuram, quando, quem, de onde vêm e o que dá lucro
router.get('/comercial', async (req, res) => {
  try {
    const { sincronizar, carregarRegistos, agrupar } = require('../services/clientes');
    const Cliente = require('../models/Cliente');
    const agora = new Date();
    const pedidoAno = Number(req.query.ano);
    const ano = Number.isInteger(pedidoAno) && pedidoAno > 2000 && pedidoAno < 2200 ? pedidoAno : agora.getUTCFullYear();
    const doAno = (d) => d && new Date(d).getUTCFullYear() === ano;
    const CONTRATADOS = ['aceite', 'concluido'];
    const ORIGENS = { instagram: 'Instagram', google: 'Google', facebook: 'Facebook', tiktok: 'TikTok', recomendacao: 'Recomendação', outro: 'Outro', '': 'Sem indicação' };

    const [pedidos, orcamentos, despesas] = await Promise.all([
      QuoteRequest.find().select('tipoEvento dataEvento origem createdAt').lean(),
      Orcamento.find().select('-imagens -imagensFlores -fotosInternas'),
      Despesa.find().select('orcamentoId valor').lean(),
    ]);
    const gastoDe = {};
    despesas.filter((d) => d.orcamentoId).forEach((d) => { gastoDe[String(d.orcamentoId)] = (gastoDe[String(d.orcamentoId)] || 0) + d.valor; });

    // --- Quando pedem: pedidos recebidos por mês (neste ano) e meses dos eventos pedidos (todos os anos)
    const pedidosPorMes = Array(12).fill(0), eventoPedidoPorMes = Array(12).fill(0);
    pedidos.forEach((p) => {
      if (doAno(p.createdAt)) pedidosPorMes[new Date(p.createdAt).getUTCMonth()] += 1;
      if (p.dataEvento) eventoPedidoPorMes[new Date(p.dataEvento).getUTCMonth()] += 1;
    });

    // --- O que procuram: serviços (itens) nos orçamentos criados neste ano
    const orcAno = orcamentos.filter((o) => doAno(o.createdAt));
    const servicos = new Map(), seccoes = new Map();
    const inc = (mapa, chave, base, o, receita) => {
      if (!mapa.has(chave)) mapa.set(chave, { ...base, ids: new Set(), aceites: new Set(), receita: 0 });
      const x = mapa.get(chave); x.ids.add(String(o._id));
      if (CONTRATADOS.includes(o.status)) { x.aceites.add(String(o._id)); x.receita += receita; }
    };
    orcAno.forEach((o) => (o.itens || []).forEach((i) => {
      const receita = (i.quantidade || 0) * (i.precoUnitario || 0);
      inc(servicos, i.chave || i.descricao, { nome: i.descricao, secao: i.secao || '' }, o, receita);
      if (i.secao) inc(seccoes, i.secao, { nome: i.secao }, o, receita);
    }));
    const lista = (m, n) => [...m.values()].map((x) => ({ nome: x.nome, secao: x.secao, orcamentos: x.ids.size, aceites: x.aceites.size, receita: arredondar(x.receita) }))
      .sort((a, b) => b.orcamentos - a.orcamentos || b.receita - a.receita).slice(0, n);

    // --- Tipos de evento: procura (pedidos) e dinheiro (contratados)
    const tipos = new Map();
    const tipo = (t) => { const k = t || 'Outro'; if (!tipos.has(k)) tipos.set(k, { tipo: k, pedidos: 0, contratados: 0, receita: 0, despesas: 0 }); return tipos.get(k); };
    pedidos.filter((p) => doAno(p.createdAt)).forEach((p) => { tipo(p.tipoEvento).pedidos += 1; });

    // --- Lucro: contratados com evento (ou criação) neste ano. Despesas estão ligadas ao orçamento,
    // por isso o lucro de cada serviço é uma ESTIMATIVA: o lucro do orçamento repartido pelo peso de cada serviço.
    const lucroSecao = new Map();
    orcamentos.filter((o) => CONTRATADOS.includes(o.status) && doAno(o.dataEvento || o.createdAt)).forEach((o) => {
      const total = arredondar(o.calcularTotal()), gasto = gastoDe[String(o._id)] || 0, lucro = total - gasto;
      const t = tipo(o.tipoEvento); t.contratados += 1; t.receita += total; t.despesas += gasto;
      const subtotal = (o.itens || []).reduce((s, i) => s + (i.quantidade || 0) * (i.precoUnitario || 0), 0);
      if (subtotal <= 0) return;
      (o.itens || []).forEach((i) => {
        const r = (i.quantidade || 0) * (i.precoUnitario || 0); if (!r) return;
        const k = i.secao || 'Outros';
        if (!lucroSecao.has(k)) lucroSecao.set(k, { nome: k, receita: 0, lucro: 0 });
        const x = lucroSecao.get(k); x.receita += r * (total / subtotal); x.lucro += lucro * (r / subtotal);
      });
    });

    // --- Clientes novos vs recorrentes (ligados por email/telefone — ver ficha do cliente)
    await sincronizar();
    const [clientes, registos] = await Promise.all([Cliente.find().select('chaves').lean(), carregarRegistos()]);
    const { grupos } = agrupar(clientes, registos);
    let novos = 0, recorrentes = 0;
    grupos.forEach((g) => {
      const datas = [...g.pedidos, ...g.orcamentos, ...g.eventos].map((r) => new Date(r.createdAt || 0));
      if (!datas.length) return;
      const primeira = Math.min(...datas.map((d) => d.getTime()));
      if (!datas.some((d) => d.getUTCFullYear() === ano)) return;
      if (new Date(primeira).getUTCFullYear() === ano) novos += 1; else recorrentes += 1;
    });

    // --- Origem dos pedidos (e quantos viram orçamento aceite)
    const aceitePorPedido = new Set(orcamentos.filter((o) => CONTRATADOS.includes(o.status) && o.quoteRequestId).map((o) => String(o.quoteRequestId)));
    const pedidosAnoCompletos = await QuoteRequest.find().select('origem createdAt').lean();
    const porOrigem = {};
    pedidosAnoCompletos.filter((p) => doAno(p.createdAt)).forEach((p) => {
      const k = ORIGENS[p.origem] !== undefined ? (p.origem || '') : '';
      porOrigem[k] = porOrigem[k] || { origem: ORIGENS[k], pedidos: 0, aceites: 0 };
      porOrigem[k].pedidos += 1; if (aceitePorPedido.has(String(p._id))) porOrigem[k].aceites += 1;
    });

    res.json({
      ano,
      pedidosPorMes, eventoPedidoPorMes,
      servicos: lista(servicos, 10), seccoes: lista(seccoes, 8),
      tipos: [...tipos.values()].map((t) => ({ ...t, receita: arredondar(t.receita), despesas: arredondar(t.despesas), lucro: arredondar(t.receita - t.despesas) }))
        .sort((a, b) => b.pedidos - a.pedidos || b.lucro - a.lucro),
      lucroServicos: [...lucroSecao.values()].map((x) => ({ nome: x.nome, receita: arredondar(x.receita), lucro: arredondar(x.lucro) })).sort((a, b) => b.lucro - a.lucro),
      clientes: { novos, recorrentes },
      origens: Object.values(porOrigem).sort((a, b) => b.pedidos - a.pedidos),
    });
  } catch (erro) {
    console.error('Erro nas estatísticas comerciais:', erro);
    res.status(500).json({ erro: 'Não foi possível calcular as estatísticas comerciais.' });
  }
});

router.delete('/despesas/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Despesa não encontrada.' });
    const apagada = await Despesa.findByIdAndDelete(req.params.id);
    if (!apagada) return res.status(404).json({ erro: 'Despesa não encontrada.' });
    res.json({ ok: true });
  } catch (erro) {
    console.error('Erro ao apagar despesa:', erro);
    res.status(500).json({ erro: 'Não foi possível apagar a despesa.' });
  }
});

module.exports = router;
});

// ===== models/Evento ==================================================================
__define('models/Evento', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Um evento marcado: nasce quando um orçamento é aceite e convertido (ver routes/orcamentos).
// Guarda uma cópia dos dados do cliente e do evento, para continuar a fazer sentido mesmo que o
// orçamento seja editado ou apagado mais tarde.
const eventoSchema = new mongoose.Schema(
  {
    orcamentoId: { type: mongoose.Schema.Types.ObjectId, ref: 'Orcamento', index: true },
    quoteRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteRequest' },

    nome: { type: String, required: true, trim: true }, // cliente
    nomeFestejado: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true },
    telefone: { type: String, trim: true },

    tipoEvento: { type: String, trim: true },
    dataEvento: { type: Date, index: true },
    localEvento: { type: String, trim: true },
    numeroConvidados: { type: Number, min: 0 },
    valorTotal: { type: Number, min: 0, default: 0 },

    // Horários (formato "HH:MM") e localização
    horaMontagem: { type: String, trim: true },
    horaInicio: { type: String, trim: true },
    horaFim: { type: String, trim: true },
    morada: { type: String, trim: true, maxlength: 300 },
    linkMapa: { type: String, trim: true, maxlength: 500 },

    // Quem trabalha no evento
    equipa: {
      type: [{ nome: { type: String, required: true, trim: true }, funcao: { type: String, trim: true }, funcionarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' }, feito: { type: Boolean, default: false }, feitoEm: { type: Date } }],
      default: [],
    },

    // Materiais associados ao evento (texto livre por agora)
    materiais: {
      type: [{ nome: { type: String, required: true, trim: true }, quantidade: { type: Number, min: 0, default: 1 }, nota: { type: String, trim: true } }],
      default: [],
    },

    // Checklist de preparação — editável à vontade
    checklist: {
      type: [
        {
          texto: { type: String, required: true, trim: true },
          feito: { type: Boolean, default: false },
          feitoPor: { type: String },
          feitoEm: { type: Date },
        },
      ],
      default: [],
    },

    // Planta 2D do espaço (desenhada no editor da planta): medidas em metros, posição = centro do objeto
    planta: {
      largura: { type: Number, min: 1, max: 200 },
      comprimento: { type: Number, min: 1, max: 200 },
      itens: {
        type: [{
          _id: false,
          id: { type: String, maxlength: 40 },
          tipo: { type: String, maxlength: 30 },
          x: Number, y: Number, w: Number, h: Number, rot: Number,
          rotulo: { type: String, maxlength: 60 },
          lugares: Number,
        }],
        default: undefined,
      },
      atualizadaEm: Date,
    },

    estado: { type: String, enum: ['agendado', 'realizado', 'cancelado'], default: 'agendado' },
    notas: { type: String, trim: true, maxlength: 4000 },
    criadoPor: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Evento', eventoSchema);
});

// ===== services/conflitosEventos ======================================================
__define('services/conflitosEventos', function (module, exports, require, __dirname, __filename) {
// Descobre eventos que chocam. Dois eventos (não cancelados) no mesmo dia são um "conflito";
// se os dois têm horário definido e não se sobrepõem, é só um "aviso". Se a mesma pessoa da
// equipa está nos dois, isso fica escrito no motivo.

function diaDe(evento) {
  return evento.dataEvento ? new Date(evento.dataEvento).toISOString().slice(0, 10) : null;
}

function minutos(hora) {
  if (!/^\d{2}:\d{2}$/.test(hora || '')) return null;
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

// Intervalo ocupado: do início da montagem (ou do evento) até ao fim. Sem horas completas → null.
function intervaloDe(evento) {
  const inicios = [minutos(evento.horaMontagem), minutos(evento.horaInicio)].filter((x) => x !== null);
  const fim = minutos(evento.horaFim);
  if (!inicios.length || fim === null) return null;
  const inicio = Math.min(...inicios);
  return fim > inicio ? [inicio, fim] : null;
}

const nomesDaEquipa = (evento) => (evento.equipa || []).map((m) => String(m.nome || '').trim().toLowerCase()).filter(Boolean);

// Devolve um Map: id do evento -> [{ eventoId, nome, nivel, motivo }]
function calcularConflitos(eventos) {
  const ativos = eventos.filter((e) => e.estado !== 'cancelado' && diaDe(e));
  const porDia = {};
  ativos.forEach((e) => {
    const dia = diaDe(e);
    (porDia[dia] = porDia[dia] || []).push(e);
  });

  const resultado = new Map();
  const juntar = (id, entrada) => {
    const chave = String(id);
    if (!resultado.has(chave)) resultado.set(chave, []);
    resultado.get(chave).push(entrada);
  };

  Object.values(porDia).forEach((grupo) => {
    for (let i = 0; i < grupo.length; i++) {
      for (let j = i + 1; j < grupo.length; j++) {
        const a = grupo[i];
        const b = grupo[j];
        const ia = intervaloDe(a);
        const ib = intervaloDe(b);
        const compativeis = Boolean(ia && ib && !(ia[0] < ib[1] && ib[0] < ia[1]));
        const nivel = compativeis ? 'aviso' : 'conflito';

        const motivos = [
          compativeis
            ? 'Mesmo dia, mas os horários não se sobrepõem'
            : (ia && ib ? 'Horários sobrepostos no mesmo dia' : 'Dois eventos no mesmo dia (falta definir os horários)'),
        ];
        const nomesB = nomesDaEquipa(b);
        const comuns = nomesDaEquipa(a).filter((n) => nomesB.includes(n));
        if (comuns.length) motivos.push(`${comuns.join(', ')} ${comuns.length > 1 ? 'estão' : 'está'} nos dois eventos`);

        const motivo = motivos.join(' · ');
        juntar(a._id, { eventoId: String(b._id), nome: b.nome, nivel, motivo });
        juntar(b._id, { eventoId: String(a._id), nome: a.nome, nivel, motivo });
      }
    }
  });
  return resultado;
}

module.exports = { calcularConflitos };
});

// ===== routes/decoracoes ==============================================================
__define('routes/decoracoes', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const Decoracao = require('../models/Decoracao');
const { requireAdmin } = require('./adminAuth');

// A galeria é interna: tudo aqui é só para a equipa.
router.use(requireAdmin);

const MAX_FOTOS = 6;
const MAX_FOTO_CHARS = 1_500_000; // ~1,1 MB de imagem; o painel já reduz as fotos antes de enviar
const MAX_MATERIAIS = 40;
const FOTO_VALIDA = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

// Valida o que vem do painel. Devolve { erro } ou { dados } (só com os campos enviados).
function limparDados(corpo, { criar }) {
  const dados = {};

  if (criar || corpo.nome !== undefined) {
    const nome = String(corpo.nome || '').trim();
    if (!nome) return { erro: 'Indica o nome da decoração.' };
    if (nome.length > 120) return { erro: 'O nome é demasiado longo (máximo 120 letras).' };
    dados.nome = nome;
  }
  if (corpo.categoria !== undefined) {
    const categoria = String(corpo.categoria || '').trim() || 'Outras';
    if (categoria.length > 60) return { erro: 'A categoria é demasiado longa (máximo 60 letras).' };
    dados.categoria = categoria;
  }
  if (corpo.descricao !== undefined) {
    const descricao = String(corpo.descricao || '').trim();
    if (descricao.length > 2000) return { erro: 'A descrição é demasiado longa (máximo 2000 letras).' };
    dados.descricao = descricao;
  }
  if (corpo.precoIndicativo !== undefined) {
    if (corpo.precoIndicativo === null || corpo.precoIndicativo === '') {
      dados.precoIndicativo = null; // sem preço
    } else {
      const preco = Number(corpo.precoIndicativo);
      if (!Number.isFinite(preco) || preco < 0 || preco > 1_000_000) return { erro: 'O preço indicativo não é válido.' };
      dados.precoIndicativo = Math.round(preco * 100) / 100;
    }
  }
  if (corpo.materiais !== undefined) {
    if (!Array.isArray(corpo.materiais) || corpo.materiais.length > MAX_MATERIAIS) {
      return { erro: `Os materiais não são válidos (máximo ${MAX_MATERIAIS}).` };
    }
    const materiais = [];
    for (const m of corpo.materiais) {
      const nome = String((m && m.nome) || '').trim();
      if (!nome) continue; // linhas em branco ignoram-se
      if (nome.length > 100) return { erro: 'O nome de um material é demasiado longo (máximo 100 letras).' };
      const quantidade = m.quantidade === '' || m.quantidade === undefined ? 1 : Number(m.quantidade);
      if (!Number.isFinite(quantidade) || quantidade < 0 || quantidade > 100000) return { erro: `A quantidade de "${nome}" não é válida.` };
      materiais.push({ nome, quantidade });
    }
    dados.materiais = materiais;
  }
  if (corpo.fotos !== undefined) {
    if (!Array.isArray(corpo.fotos) || corpo.fotos.length > MAX_FOTOS) return { erro: `Podes ter até ${MAX_FOTOS} fotos.` };
    for (const f of corpo.fotos) {
      if (typeof f !== 'string' || f.length > MAX_FOTO_CHARS || !FOTO_VALIDA.test(f)) {
        return { erro: 'Uma das fotos não é válida (PNG, JPG ou WebP, e não muito pesada).' };
      }
    }
    dados.fotos = corpo.fotos;
  }
  return { dados };
}

// GET /api/decoracoes — lista para a galeria e para o editor de orçamentos. Só traz a 1.ª foto
// (a capa) de cada uma, para a lista não ficar pesada; as fotos todas vêm em GET /:id.
router.get('/', async (req, res) => {
  try {
    const decoracoes = await Decoracao.find().select({ fotos: { $slice: 1 } }).sort({ categoria: 1, nome: 1 });
    res.json(decoracoes);
  } catch (erro) {
    console.error('Erro ao listar decorações:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar a galeria.' });
  }
});

// GET /api/decoracoes/:id — uma decoração, com todas as fotos.
router.get('/:id', async (req, res) => {
  try {
    const decoracao = await Decoracao.findById(req.params.id);
    if (!decoracao) return res.status(404).json({ erro: 'Decoração não encontrada.' });
    res.json(decoracao);
  } catch (erro) {
    res.status(400).json({ erro: 'Decoração inválida.' });
  }
});

// POST /api/decoracoes — cria uma decoração.
router.post('/', async (req, res) => {
  try {
    const { erro, dados } = limparDados(req.body || {}, { criar: true });
    if (erro) return res.status(400).json({ erro });
    if (dados.precoIndicativo === null) delete dados.precoIndicativo;
    res.status(201).json(await Decoracao.create(dados));
  } catch (erro) {
    console.error('Erro ao criar decoração:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar a decoração.' });
  }
});

// PATCH /api/decoracoes/:id — altera os campos enviados (as fotos, se vierem, substituem as anteriores).
router.patch('/:id', async (req, res) => {
  try {
    const { erro, dados } = limparDados(req.body || {}, { criar: false });
    if (erro) return res.status(400).json({ erro });

    const alteracoes = { $set: {} };
    for (const [campo, valor] of Object.entries(dados)) {
      if (valor === null) (alteracoes.$unset = alteracoes.$unset || {})[campo] = ''; // limpar o preço
      else alteracoes.$set[campo] = valor;
    }
    const decoracao = await Decoracao.findByIdAndUpdate(req.params.id, alteracoes, { new: true, runValidators: true });
    if (!decoracao) return res.status(404).json({ erro: 'Decoração não encontrada.' });
    res.json(decoracao);
  } catch (erro) {
    console.error('Erro ao editar decoração:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar as alterações.' });
  }
});

// DELETE /api/decoracoes/:id — apaga uma decoração (os orçamentos já feitos não mudam: têm uma cópia da linha).
router.delete('/:id', async (req, res) => {
  try {
    const decoracao = await Decoracao.findByIdAndDelete(req.params.id);
    if (!decoracao) return res.status(404).json({ erro: 'Decoração não encontrada.' });
    res.json({ sucesso: true });
  } catch (erro) {
    res.status(400).json({ erro: 'Não foi possível apagar a decoração.' });
  }
});

module.exports = router;
});

// ===== routes/eventos ==================================================================
__define('routes/eventos', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Evento = require('../models/Evento');
const Orcamento = require('../models/Orcamento');
const checklistBase = require('../config/checklistBase');
const { calcularConflitos } = require('../services/conflitosEventos');
const { requireAdmin } = require('./adminAuth');

router.use(requireAdmin);

const ESTADOS = ['agendado', 'realizado', 'cancelado'];
const MAX_TAREFAS = 60;

const texto = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const limparHora = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '').trim()) ? String(v).trim() : '');
const limparLink = (v) => (/^https?:\/\//i.test(texto(v, 500)) ? texto(v, 500) : '');

function limparEquipa(lista) {
  if (!Array.isArray(lista)) return undefined;
  return lista
    .map((m) => ({ nome: texto(m && m.nome, 80), funcao: texto(m && m.funcao, 200), funcionarioId: m && mongoose.isValidObjectId(m.funcionarioId) ? m.funcionarioId : undefined }))
    .filter((m) => m.nome)
    .slice(0, 20);
}

function limparMateriais(lista) {
  if (!Array.isArray(lista)) return undefined;
  return lista
    .map((m) => ({ nome: texto(m && m.nome, 120), quantidade: Math.max(0, Number(m && m.quantidade) || 0), nota: texto(m && m.nota, 200) }))
    .filter((m) => m.nome)
    .slice(0, 100);
}

// Converte o corpo do pedido nos campos do evento (só os que vieram). Devolve { dados } ou { erro }.
function lerCampos(corpo) {
  const tem = (campo) => Object.prototype.hasOwnProperty.call(corpo, campo);
  const dados = {};

  if (tem('nome')) {
    dados.nome = texto(corpo.nome, 120);
    if (!dados.nome) return { erro: 'O nome do evento/cliente não pode ficar vazio.' };
  }
  [['nomeFestejado', 120], ['telefone', 40], ['tipoEvento', 60], ['localEvento', 200], ['morada', 300], ['notas', 4000]]
    .forEach(([campo, max]) => { if (tem(campo)) dados[campo] = texto(corpo[campo], max); });
  if (tem('email')) dados.email = texto(corpo.email, 120).toLowerCase();
  if (tem('linkMapa')) dados.linkMapa = limparLink(corpo.linkMapa);
  if (tem('orcamentoId') && mongoose.isValidObjectId(corpo.orcamentoId)) dados.orcamentoId = corpo.orcamentoId;
  ['horaMontagem', 'horaInicio', 'horaFim'].forEach((campo) => { if (tem(campo)) dados[campo] = limparHora(corpo[campo]); });

  if (tem('dataEvento')) {
    if (!corpo.dataEvento) dados.dataEvento = null;
    else {
      const d = new Date(corpo.dataEvento);
      if (Number.isNaN(d.getTime())) return { erro: 'A data do evento não é válida.' };
      dados.dataEvento = d;
    }
  }
  if (tem('numeroConvidados')) dados.numeroConvidados = corpo.numeroConvidados === '' || corpo.numeroConvidados == null ? null : Math.max(0, Number(corpo.numeroConvidados) || 0);
  if (tem('valorTotal')) dados.valorTotal = Math.max(0, Number(String(corpo.valorTotal).replace(',', '.')) || 0);
  if (tem('estado')) {
    if (!ESTADOS.includes(corpo.estado)) return { erro: 'Estado inválido.' };
    dados.estado = corpo.estado;
  }
  if (tem('equipa')) dados.equipa = limparEquipa(corpo.equipa);
  if (tem('materiais')) dados.materiais = limparMateriais(corpo.materiais);

  const inicio = dados.horaInicio, fim = dados.horaFim;
  if (inicio && fim && fim <= inicio) return { erro: 'A hora de fim tem de ser depois da hora de início.' };
  return { dados };
}

const camposParaConflitos = 'nome dataEvento horaMontagem horaInicio horaFim estado equipa';
async function conflitosDe(id) {
  const todos = await Evento.find({ estado: { $ne: 'cancelado' }, dataEvento: { $ne: null } }).select(camposParaConflitos).lean();
  return calcularConflitos(todos).get(String(id)) || [];
}

// GET /api/eventos — todos os eventos (o calendário filtra por vista no navegador), já com conflitos
router.get('/', async (req, res) => {
  try {
    const filtro = {};
    if (req.query.estado && ESTADOS.includes(req.query.estado)) filtro.estado = req.query.estado;
    const eventos = await Evento.find(filtro).select('-notas -materiais').sort({ dataEvento: 1, horaInicio: 1 }).lean();
    const todos = filtro.estado ? await Evento.find({ estado: { $ne: 'cancelado' } }).select(camposParaConflitos).lean() : eventos;
    const conflitos = calcularConflitos(todos);

    res.json(eventos.map((e) => {
      const lista = e.checklist || [];
      const { checklist, ...resto } = e;
      return {
        ...resto,
        checklistTotal: lista.length,
        checklistFeitas: lista.filter((t) => t.feito).length,
        conflitos: conflitos.get(String(e._id)) || [],
      };
    }));
  } catch (erro) {
    console.error('Erro ao listar eventos:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os eventos.' });
  }
});

// GET /api/eventos/pedidos — pedidos de orçamento para escolher ao criar um evento a partir de um pedido
router.get('/pedidos', async (req, res) => {
  try {
    const QuoteRequest = require('../models/QuoteRequest');
    const pedidos = await QuoteRequest.find().select('nome nomeFestejado tipoEvento dataEvento localEvento status fechado createdAt')
      .sort({ createdAt: -1 }).limit(100).lean();
    const ids = pedidos.map((p) => p._id);
    const orcs = await Orcamento.find({ pedidoId: { $in: ids } }).select('_id pedidoId').lean();
    const porOrc = new Map(orcs.map((o) => [String(o._id), String(o.pedidoId)]));
    const comEvento = new Set((await Evento.find({ orcamentoId: { $in: orcs.map((o) => o._id) } }).select('orcamentoId').lean())
      .map((e) => porOrc.get(String(e.orcamentoId))));
    res.json(pedidos.map((p) => ({ ...p, temEvento: comEvento.has(String(p._id)) })));
  } catch (erro) {
    console.error('Erro ao listar pedidos para evento:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os pedidos.' });
  }
});

// GET /api/eventos/de-pedido/:pedidoId — dados de um pedido já no formato da ficha do evento (para pré-preencher)
router.get('/de-pedido/:pedidoId', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.pedidoId)) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    const QuoteRequest = require('../models/QuoteRequest');
    const pedido = await QuoteRequest.findById(req.params.pedidoId)
      .select('nome nomeFestejado email telefone tipoEvento dataEvento localEvento numeroConvidados mensagem').lean();
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    // Se já houver um orçamento para este pedido, traz o valor dele (o mais recente)
    const orc = await Orcamento.findOne({ pedidoId: pedido._id }).sort({ updatedAt: -1 });
    res.json({
      nome: pedido.nome, nomeFestejado: pedido.nomeFestejado || '', email: pedido.email || '', telefone: pedido.telefone || '',
      tipoEvento: pedido.tipoEvento || '', dataEvento: pedido.dataEvento ? new Date(pedido.dataEvento).toISOString().slice(0, 10) : '',
      localEvento: pedido.localEvento || '', numeroConvidados: pedido.numeroConvidados || '',
      valorTotal: orc ? orc.calcularTotal() : '', orcamentoId: orc ? String(orc._id) : '',
      notas: pedido.mensagem ? `Pedido do cliente: ${pedido.mensagem}` : '',
    });
  } catch (erro) {
    console.error('Erro ao ler pedido para evento:', erro);
    res.status(500).json({ erro: 'Não foi possível ler o pedido.' });
  }
});

// GET /api/eventos/:id — a ficha completa
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Evento não encontrado.' });
    const evento = await Evento.findById(req.params.id).lean();
    if (!evento) return res.status(404).json({ erro: 'Evento não encontrado.' });
    res.json({ ...evento, conflitos: await conflitosDe(evento._id) });
  } catch (erro) {
    console.error('Erro ao abrir evento:', erro);
    res.status(500).json({ erro: 'Não foi possível abrir o evento.' });
  }
});

// POST /api/eventos — cria um evento à mão (os que vêm de orçamentos criam-se em /api/orcamentos/:id/converter-evento)
router.post('/', async (req, res) => {
  try {
    const { dados, erro } = lerCampos(req.body || {});
    if (erro) return res.status(400).json({ erro });
    if (!dados.nome) return res.status(400).json({ erro: 'Indica o nome do cliente ou do evento.' });
    const evento = await Evento.create({ ...dados, criadoPor: req.admin.username });
    res.status(201).json({ ...evento.toObject(), conflitos: await conflitosDe(evento._id) });
  } catch (erro) {
    console.error('Erro ao criar evento:', erro);
    res.status(400).json({ erro: 'Não foi possível criar o evento.' });
  }
});

// PATCH /api/eventos/:id — edita a ficha (dados, horários, local, equipa, materiais, estado)
// PUT /api/eventos/:id/planta — guarda a planta 2D do evento
const TIPOS_PLANTA = ['mesa_redonda', 'mesa_retangular', 'mesa_noivos', 'mesa_presentes', 'livro_honra', 'photobooth', 'dj', 'sofa', 'cadeira', 'buffet', 'bolo', 'arco', 'painel', 'baloes', 'palco', 'pista', 'bar', 'entrada', 'mesa_quadrada', 'mesa_oval', 'mesa_alta', 'passadeira', 'tenda', 'vaso', 'coluna', 'parede', 'retangulo', 'circulo', 'texto'];
router.put('/:id/planta', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Evento não encontrado.' });
    const num = (v, min, max, pad) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : pad; };
    const corpo = req.body || {};
    const largura = num(corpo.largura, 1, 200, 12);
    const comprimento = num(corpo.comprimento, 1, 200, 8);
    const itens = (Array.isArray(corpo.itens) ? corpo.itens : []).slice(0, 500)
      .filter((i) => i && TIPOS_PLANTA.includes(i.tipo))
      .map((i) => ({
        id: String(i.id || '').slice(0, 40) || Math.random().toString(36).slice(2, 10),
        tipo: i.tipo,
        x: num(i.x, 0, largura, 0), y: num(i.y, 0, comprimento, 0),
        w: num(i.w, 0.1, 100, 1), h: num(i.h, 0.1, 100, 1),
        rot: num(i.rot, -360, 360, 0),
        rotulo: String(i.rotulo || '').trim().slice(0, 60),
        lugares: Math.round(num(i.lugares, 0, 60, 0)),
      }));
    const evento = await Evento.findByIdAndUpdate(req.params.id,
      { $set: { planta: { largura, comprimento, itens, atualizadaEm: new Date() } } }, { new: true }).select('planta');
    if (!evento) return res.status(404).json({ erro: 'Evento não encontrado.' });
    res.json({ sucesso: true, atualizadaEm: evento.planta.atualizadaEm });
  } catch (erro) {
    console.error('Erro ao guardar a planta:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar a planta.' });
  }
});

router.patch('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Evento não encontrado.' });
    const { dados, erro } = lerCampos(req.body || {});
    if (erro) return res.status(400).json({ erro });

    // Validação das horas com os valores já guardados (ex: só mudaste a hora de fim)
    if (dados.horaInicio !== undefined || dados.horaFim !== undefined) {
      const atual = await Evento.findById(req.params.id).select('horaInicio horaFim').lean();
      if (!atual) return res.status(404).json({ erro: 'Evento não encontrado.' });
      const inicio = dados.horaInicio !== undefined ? dados.horaInicio : atual.horaInicio;
      const fim = dados.horaFim !== undefined ? dados.horaFim : atual.horaFim;
      if (inicio && fim && fim <= inicio) return res.status(400).json({ erro: 'A hora de fim tem de ser depois da hora de início.' });
    }

    // Ao guardar a ficha, as tarefas que já estavam feitas continuam feitas (e mantêm o mesmo _id)
    if (dados.equipa) {
      const ant = await Evento.findById(req.params.id).select('equipa').lean();
      const pool = [...((ant && ant.equipa) || [])];
      const chave = (x) => String(x.funcionarioId || x.nome).toLowerCase() + '|' + String(x.funcao || '').toLowerCase();
      dados.equipa = dados.equipa.map((m) => {
        const idx = pool.findIndex((o) => chave(o) === chave(m));
        if (idx < 0) return m;
        const o = pool.splice(idx, 1)[0];
        return { ...m, _id: o._id, feito: !!o.feito, feitoEm: o.feitoEm };
      });
    }

    const evento = await Evento.findByIdAndUpdate(req.params.id, { $set: dados }, { new: true, runValidators: true }).lean();
    if (!evento) return res.status(404).json({ erro: 'Evento não encontrado.' });
    res.json({ ...evento, conflitos: await conflitosDe(evento._id) });
  } catch (erro) {
    console.error('Erro ao editar evento:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar o evento.' });
  }
});

// DELETE /api/eventos/:id — apaga o evento (e liberta o orçamento, que pode ser convertido outra vez)
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Evento não encontrado.' });
    const apagado = await Evento.findByIdAndDelete(req.params.id);
    if (!apagado) return res.status(404).json({ erro: 'Evento não encontrado.' });
    await Orcamento.updateMany({ eventoId: apagado._id }, { $unset: { eventoId: 1 } });
    res.json({ ok: true });
  } catch (erro) {
    console.error('Erro ao apagar evento:', erro);
    res.status(500).json({ erro: 'Não foi possível apagar o evento.' });
  }
});

// ---------- Checklist de preparação ----------
router.post('/:id/checklist', async (req, res) => {
  try {
    const tarefa = texto(req.body.texto, 200);
    if (!tarefa) return res.status(400).json({ erro: 'Escreve a tarefa.' });
    const atual = await Evento.findById(req.params.id).select('checklist').lean();
    if (!atual) return res.status(404).json({ erro: 'Evento não encontrado.' });
    if ((atual.checklist || []).length >= MAX_TAREFAS) return res.status(400).json({ erro: `A checklist já tem o máximo de ${MAX_TAREFAS} tarefas.` });
    const evento = await Evento.findByIdAndUpdate(req.params.id, { $push: { checklist: { texto: tarefa } } }, { new: true }).select('checklist').lean();
    res.status(201).json({ checklist: evento.checklist });
  } catch (erro) {
    console.error('Erro ao adicionar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível adicionar a tarefa.' });
  }
});

router.post('/:id/checklist/base', async (req, res) => {
  try {
    const atual = await Evento.findById(req.params.id).select('checklist tipoEvento').lean();
    if (!atual) return res.status(404).json({ erro: 'Evento não encontrado.' });
    const existentes = atual.checklist || [];
    const jaTem = new Set(existentes.map((t) => t.texto.toLowerCase()));
    const novas = checklistBase.listaEvento(atual.tipoEvento)
      .filter((t) => !jaTem.has(t.toLowerCase()))
      .slice(0, MAX_TAREFAS - existentes.length);
    if (!novas.length) return res.json({ checklist: existentes });
    const evento = await Evento.findByIdAndUpdate(req.params.id, { $push: { checklist: { $each: novas.map((t) => ({ texto: t })) } } }, { new: true }).select('checklist').lean();
    res.status(201).json({ checklist: evento.checklist });
  } catch (erro) {
    console.error('Erro ao criar a lista base do evento:', erro);
    res.status(400).json({ erro: 'Não foi possível criar a lista base.' });
  }
});

router.patch('/:id/checklist/:itemId', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.itemId)) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    const set = {};
    const unset = {};
    if (typeof req.body.feito === 'boolean') {
      set['checklist.$.feito'] = req.body.feito;
      if (req.body.feito) {
        set['checklist.$.feitoPor'] = req.admin.username;
        set['checklist.$.feitoEm'] = new Date();
      } else {
        unset['checklist.$.feitoPor'] = 1;
        unset['checklist.$.feitoEm'] = 1;
      }
    }
    if (typeof req.body.texto === 'string') {
      const novo = texto(req.body.texto, 200);
      if (!novo) return res.status(400).json({ erro: 'A tarefa não pode ficar vazia.' });
      set['checklist.$.texto'] = novo;
    }
    if (!Object.keys(set).length) return res.status(400).json({ erro: 'Nada para alterar.' });

    const update = { $set: set };
    if (Object.keys(unset).length) update.$unset = unset;
    const evento = await Evento.findOneAndUpdate({ _id: req.params.id, 'checklist._id': req.params.itemId }, update, { new: true }).select('checklist').lean();
    if (!evento) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    res.json({ checklist: evento.checklist });
  } catch (erro) {
    console.error('Erro ao atualizar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível atualizar a tarefa.' });
  }
});

router.delete('/:id/checklist/:itemId', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.itemId)) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    const evento = await Evento.findByIdAndUpdate(req.params.id, { $pull: { checklist: { _id: req.params.itemId } } }, { new: true }).select('checklist').lean();
    if (!evento) return res.status(404).json({ erro: 'Evento não encontrado.' });
    res.json({ checklist: evento.checklist });
  } catch (erro) {
    console.error('Erro ao apagar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar a tarefa.' });
  }
});

module.exports = router;
});

// ===== models/Cliente ==================================================================
__define('models/Cliente', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Ficha de cliente. Os clientes "nascem" dos pedidos, orçamentos e eventos (agrupados por email ou
// telefone — ver services/clientes), mas também se podem criar à mão. As notas e fotografias são
// privadas: só a equipa as vê.
const clienteSchema = new mongoose.Schema(
  {
    // Identificadores que ligam os registos a este cliente: "e:<email>", "t:<telefone>" ou "n:<nome>"
    chaves: { type: [String], default: [], index: true },

    nome: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 120 },
    telefone: { type: String, trim: true, maxlength: 40 },
    morada: { type: String, trim: true, maxlength: 300 },

    notas: { type: String, trim: true, maxlength: 4000 },
    fotos: [{ type: String }],

    // Gostos do cliente
    estilos: { type: [String], default: [] }, // ex: Rústico, Boho, Clássico
    cores: { type: String, trim: true, maxlength: 300 },
    preferencias: { type: String, trim: true, maxlength: 2000 },

    origem: { type: String, enum: ['automatico', 'manual'], default: 'automatico' },
    criadoPor: { type: String, trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Cliente', clienteSchema);
});

// ===== services/clientes ===============================================================
__define('services/clientes', function (module, exports, require, __dirname, __filename) {
const Cliente = require('../models/Cliente');
const QuoteRequest = require('../models/QuoteRequest');
const Orcamento = require('../models/Orcamento');
const Evento = require('../models/Evento');
const Pagamento = require('../models/Pagamento');

const ESTADOS_CONTRATADOS = ['aceite', 'concluido'];
const arredondar = (n) => Math.round(n * 100) / 100;

// Telefones portugueses escritos de várias maneiras (+351 912 345 678, 00351912345678, 912345678)
// ficam todos iguais: só os 9 dígitos.
function digitos(telefone) {
  return String(telefone || '').replace(/\D/g, '').replace(/^(?:00)?351(?=\d{9}$)/, '');
}

function normalizarNome(nome) {
  return String(nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

// As chaves de um registo. Só se usa o nome quando não há email nem telefone.
function chavesDe(registo) {
  const chaves = [];
  const email = String(registo.email || '').trim().toLowerCase();
  if (email) chaves.push(`e:${email}`);
  const tel = digitos(registo.telefone);
  if (tel.length >= 7) chaves.push(`t:${tel}`);
  if (!chaves.length) {
    const nome = normalizarNome(registo.nome);
    if (nome) chaves.push(`n:${nome}`);
  }
  return chaves;
}

const CAMPOS_PEDIDO = 'nome email telefone tipoEvento status fechado dataEvento createdAt';
const CAMPOS_ORCAMENTO = 'nome email telefone tipoEvento status itens desconto dataEvento eventoId quoteRequestId createdAt';
const CAMPOS_EVENTO = 'nome email telefone tipoEvento estado dataEvento valorTotal orcamentoId createdAt';

async function carregarRegistos() {
  const [pedidos, orcamentos, eventos, pagamentos] = await Promise.all([
    QuoteRequest.find().select(CAMPOS_PEDIDO).lean(),
    Orcamento.find().select(CAMPOS_ORCAMENTO), // sem lean: precisamos de calcularTotal()
    Evento.find().select(CAMPOS_EVENTO).lean(),
    Pagamento.find().select('orcamentoId valor tipo metodo data').lean(),
  ]);
  return { pedidos, orcamentos, eventos, pagamentos };
}

// Cria as fichas que faltam e junta chaves novas às fichas que já existem.
let emCurso = null;
function sincronizar() {
  if (!emCurso) emCurso = fazerSincronizacao().finally(() => { emCurso = null; });
  return emCurso;
}

async function fazerSincronizacao() {
  const [pedidos, orcamentos, eventos, clientes] = await Promise.all([
    QuoteRequest.find().select('nome email telefone').lean(),
    Orcamento.find().select('nome email telefone').lean(),
    Evento.find().select('nome email telefone').lean(),
    Cliente.find().select('chaves').lean(),
  ]);

  const porChave = new Map(); // chave -> { id?, doc?, add: Set }
  const entradas = [];
  clientes.forEach((c) => {
    const entrada = { id: c._id, add: new Set() };
    entradas.push(entrada);
    (c.chaves || []).forEach((k) => porChave.set(k, entrada));
  });

  for (const registo of [...pedidos, ...orcamentos, ...eventos]) {
    const chaves = chavesDe(registo);
    if (!chaves.length) continue;
    const existente = chaves.map((k) => porChave.get(k)).find(Boolean);
    if (existente) {
      chaves.filter((k) => !porChave.has(k)).forEach((k) => {
        porChave.set(k, existente);
        if (existente.doc) existente.doc.chaves.push(k);
        else existente.add.add(k);
      });
      if (existente.doc) {
        if (!existente.doc.email && registo.email) existente.doc.email = String(registo.email).trim().toLowerCase();
        if (!existente.doc.telefone && registo.telefone) existente.doc.telefone = String(registo.telefone).trim();
      }
      continue;
    }
    const doc = {
      chaves: [...chaves],
      nome: String(registo.nome || 'Sem nome').trim().slice(0, 120) || 'Sem nome',
      email: registo.email ? String(registo.email).trim().toLowerCase() : undefined,
      telefone: registo.telefone ? String(registo.telefone).trim() : undefined,
      origem: 'automatico',
    };
    const entrada = { doc, add: new Set() };
    entradas.push(entrada);
    chaves.forEach((k) => porChave.set(k, entrada));
  }

  const novos = entradas.filter((e) => e.doc).map((e) => e.doc);
  if (novos.length) await Cliente.insertMany(novos);
  for (const entrada of entradas.filter((e) => e.id && e.add.size)) {
    await Cliente.updateOne({ _id: entrada.id }, { $addToSet: { chaves: { $each: [...entrada.add] } } });
  }
}

// Reparte todos os registos pelos clientes (mapa: id do cliente -> { pedidos, orcamentos, eventos })
function agrupar(clientes, registos) {
  const porChave = new Map();
  clientes.forEach((c) => (c.chaves || []).forEach((k) => porChave.set(k, String(c._id))));
  const grupos = new Map();
  const grupoDe = (id) => {
    if (!grupos.has(id)) grupos.set(id, { pedidos: [], orcamentos: [], eventos: [] });
    return grupos.get(id);
  };
  const colocar = (lista, tipo) => lista.forEach((r) => {
    const id = chavesDe(r).map((k) => porChave.get(k)).find(Boolean);
    if (id) grupoDe(id)[tipo].push(r);
  });
  colocar(registos.pedidos, 'pedidos');
  colocar(registos.orcamentos, 'orcamentos');
  colocar(registos.eventos, 'eventos');
  return { grupos, grupoDe };
}

// Totais e linhas de orçamento (com valor pago/em falta) de um grupo
function resumirGrupo(grupo, pagamentos) {
  const pagoPorOrcamento = {};
  pagamentos.forEach((p) => { pagoPorOrcamento[String(p.orcamentoId)] = (pagoPorOrcamento[String(p.orcamentoId)] || 0) + p.valor; });

  const orcamentos = grupo.orcamentos.map((o) => {
    const total = arredondar(o.calcularTotal());
    const pago = arredondar(pagoPorOrcamento[String(o._id)] || 0);
    const contratado = ESTADOS_CONTRATADOS.includes(o.status) || pago > 0;
    return {
      _id: o._id, tipoEvento: o.tipoEvento, status: o.status, dataEvento: o.dataEvento, createdAt: o.createdAt,
      total, pago, contratado, falta: contratado ? Math.max(0, arredondar(total - pago)) : 0,
    };
  });

  const contratados = orcamentos.filter((o) => o.contratado);
  const datas = [...grupo.pedidos, ...grupo.orcamentos, ...grupo.eventos].map((r) => new Date(r.createdAt || 0).getTime());
  return {
    orcamentos,
    totais: {
      pedidos: grupo.pedidos.length,
      orcamentos: orcamentos.length,
      eventos: grupo.eventos.length,
      faturado: arredondar(contratados.reduce((t, o) => t + o.total, 0)),
      pago: arredondar(orcamentos.reduce((t, o) => t + o.pago, 0)),
      falta: arredondar(orcamentos.reduce((t, o) => t + o.falta, 0)),
    },
    ultimaAtividade: datas.length ? new Date(Math.max(...datas)) : null,
  };
}

module.exports = { sincronizar, chavesDe, digitos, carregarRegistos, agrupar, resumirGrupo };
});

// ===== routes/clientes =================================================================
__define('routes/clientes', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Cliente = require('../models/Cliente');
const { sincronizar, chavesDe, digitos, carregarRegistos, agrupar, resumirGrupo } = require('../services/clientes');
const { requireAdmin } = require('./adminAuth');

router.use(requireAdmin);

const MAX_FOTOS = 8;
const MAX_TAMANHO_FOTO = 1.5 * 1024 * 1024; // por foto, já em base64 (o navegador comprime antes de enviar)

const texto = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const emailValido = (e) => !e || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

function limparFotos(lista) {
  if (!Array.isArray(lista) || lista.length > MAX_FOTOS) return undefined;
  if (!lista.every((f) => typeof f === 'string' && f.startsWith('data:image/') && f.length <= MAX_TAMANHO_FOTO)) return undefined;
  return lista;
}

// GET /api/clientes?q= — lista de clientes com totais (sem as fotografias, que pesam muito)
router.get('/', async (req, res) => {
  try {
    await sincronizar();
    const [clientes, registos] = await Promise.all([
      Cliente.find().select('-fotos -notas').lean(),
      carregarRegistos(),
    ]);
    const { grupos } = agrupar(clientes, registos);

    let lista = clientes.map((c) => {
      const grupo = grupos.get(String(c._id)) || { pedidos: [], orcamentos: [], eventos: [] };
      const pagamentosDoGrupo = registos.pagamentos.filter((p) => grupo.orcamentos.some((o) => String(o._id) === String(p.orcamentoId)));
      const { totais, ultimaAtividade } = resumirGrupo(grupo, pagamentosDoGrupo);
      const { chaves, ...resto } = c;
      return { ...resto, totais, ultimaAtividade };
    });

    const q = texto(req.query.q, 80).toLowerCase();
    if (q) {
      // O telefone também se procura só pelos dígitos (912345678 encontra "912 345 678" e "+351 912 345 678")
      const qDigitos = q.replace(/\D/g, '');
      lista = lista.filter((c) => [c.nome, c.email, c.telefone, c.morada].some((v) => String(v || '').toLowerCase().includes(q))
        || (qDigitos.length >= 3 && digitos(c.telefone).includes(qDigitos)));
    }
    lista.sort((a, b) => new Date(b.ultimaAtividade || b.createdAt) - new Date(a.ultimaAtividade || a.createdAt));
    res.json(lista);
  } catch (erro) {
    console.error('Erro ao listar clientes:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os clientes.' });
  }
});

// GET /api/clientes/:id — ficha completa com todo o histórico
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Cliente não encontrado.' });
    await sincronizar();
    const cliente = await Cliente.findById(req.params.id).lean();
    if (!cliente) return res.status(404).json({ erro: 'Cliente não encontrado.' });

    const registos = await carregarRegistos();
    const { grupos } = agrupar([cliente], registos);
    const grupo = grupos.get(String(cliente._id)) || { pedidos: [], orcamentos: [], eventos: [] };
    const idsOrcamentos = new Set(grupo.orcamentos.map((o) => String(o._id)));
    const pagamentosDoGrupo = registos.pagamentos.filter((p) => idsOrcamentos.has(String(p.orcamentoId)));
    const { orcamentos, totais, ultimaAtividade } = resumirGrupo(grupo, pagamentosDoGrupo);
    const nomeDoOrcamento = Object.fromEntries(grupo.orcamentos.map((o) => [String(o._id), o.tipoEvento || 'Orçamento']));

    const porData = (campo) => (a, b) => new Date(b[campo] || 0) - new Date(a[campo] || 0);
    res.json({
      cliente,
      totais,
      ultimaAtividade,
      pedidos: [...grupo.pedidos].sort(porData('createdAt')),
      orcamentos: orcamentos.sort(porData('createdAt')),
      eventos: [...grupo.eventos].sort(porData('dataEvento')),
      pagamentos: pagamentosDoGrupo
        .map((p) => ({ ...p, orcamento: nomeDoOrcamento[String(p.orcamentoId)] }))
        .sort(porData('data')),
    });
  } catch (erro) {
    console.error('Erro ao abrir cliente:', erro);
    res.status(500).json({ erro: 'Não foi possível abrir a ficha do cliente.' });
  }
});

// POST /api/clientes — cria um cliente à mão
router.post('/', async (req, res) => {
  try {
    const nome = texto(req.body.nome, 120);
    const email = texto(req.body.email, 120).toLowerCase();
    if (!nome) return res.status(400).json({ erro: 'Indica o nome do cliente.' });
    if (!emailValido(email)) return res.status(400).json({ erro: 'O email não é válido.' });

    const dados = { nome, email: email || undefined, telefone: texto(req.body.telefone, 40) || undefined, morada: texto(req.body.morada, 300) || undefined, origem: 'manual', criadoPor: req.admin.username };
    dados.chaves = chavesDe(dados);
    if (!dados.chaves.length) return res.status(400).json({ erro: 'Indica o nome, o email ou o telefone.' });

    const repetido = await Cliente.findOne({ chaves: { $in: dados.chaves } }).select('_id nome').lean();
    if (repetido) return res.status(409).json({ erro: `Já existe um cliente com estes dados (${repetido.nome}).`, id: repetido._id });

    const cliente = await Cliente.create(dados);
    res.status(201).json(cliente);
  } catch (erro) {
    console.error('Erro ao criar cliente:', erro);
    res.status(400).json({ erro: 'Não foi possível criar o cliente.' });
  }
});

// PATCH /api/clientes/:id — edita contactos, notas privadas, preferências e fotografias
router.patch('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Cliente não encontrado.' });
    const tem = (c) => Object.prototype.hasOwnProperty.call(req.body, c);
    const set = {};

    if (tem('nome')) {
      set.nome = texto(req.body.nome, 120);
      if (!set.nome) return res.status(400).json({ erro: 'O nome não pode ficar vazio.' });
    }
    if (tem('email')) {
      set.email = texto(req.body.email, 120).toLowerCase();
      if (!emailValido(set.email)) return res.status(400).json({ erro: 'O email não é válido.' });
    }
    if (tem('telefone')) set.telefone = texto(req.body.telefone, 40);
    if (tem('morada')) set.morada = texto(req.body.morada, 300);
    if (tem('notas')) set.notas = texto(req.body.notas, 4000);
    if (tem('cores')) set.cores = texto(req.body.cores, 300);
    if (tem('preferencias')) set.preferencias = texto(req.body.preferencias, 2000);
    if (tem('estilos')) {
      const lista = Array.isArray(req.body.estilos) ? req.body.estilos : [];
      set.estilos = [...new Set(lista.map((e) => texto(e, 40)).filter(Boolean))].slice(0, 20);
    }
    if (tem('fotos')) {
      const fotos = limparFotos(req.body.fotos);
      if (fotos === undefined) return res.status(400).json({ erro: `Fotografias inválidas (máximo ${MAX_FOTOS}, até 1,5 MB cada).` });
      set.fotos = fotos;
    }

    const update = { $set: set };
    // Se mudaste o email ou o telefone, os registos futuros com os novos dados também ficam ligados a este cliente.
    const novasChaves = chavesDe({ email: set.email, telefone: set.telefone }).filter((k) => !k.startsWith('n:'));
    if (novasChaves.length) {
      const outro = await Cliente.findOne({ _id: { $ne: req.params.id }, chaves: { $in: novasChaves } }).select('nome').lean();
      if (outro) return res.status(409).json({ erro: `Esse email ou telefone já pertence a outro cliente (${outro.nome}).` });
      update.$addToSet = { chaves: { $each: novasChaves } };
    }

    const cliente = await Cliente.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).lean();
    if (!cliente) return res.status(404).json({ erro: 'Cliente não encontrado.' });
    res.json(cliente);
  } catch (erro) {
    console.error('Erro ao editar cliente:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar o cliente.' });
  }
});

// DELETE /api/clientes/:id — só se não tiver histórico (senão a ficha voltava a ser criada sozinha)
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Cliente não encontrado.' });
    const cliente = await Cliente.findById(req.params.id).select('chaves').lean();
    if (!cliente) return res.status(404).json({ erro: 'Cliente não encontrado.' });

    const registos = await carregarRegistos();
    const { grupos } = agrupar([cliente], registos);
    const grupo = grupos.get(String(cliente._id));
    if (grupo && (grupo.pedidos.length || grupo.orcamentos.length || grupo.eventos.length)) {
      return res.status(409).json({ erro: 'Este cliente tem pedidos, orçamentos ou eventos, por isso não se pode apagar.' });
    }
    await Cliente.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (erro) {
    console.error('Erro ao apagar cliente:', erro);
    res.status(500).json({ erro: 'Não foi possível apagar o cliente.' });
  }
});

module.exports = router;
});

// ===== models/Parceiro =================================================================
__define('models/Parceiro', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Parceiros (espaços, fotógrafos, floristas...) mostrados em carrossel na página inicial.
// O logótipo fica na base de dados em data URL (como as fotos das categorias), porque o disco
// do Render grátis é apagado a cada deploy.
const parceiroSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    logo: { type: String, required: true }, // data:image/...;base64,...
    link: { type: String, trim: true },     // opcional — só http(s)
  },
  { timestamps: true }
);

module.exports = mongoose.model('Parceiro', parceiroSchema);
});

// ===== models/QuoteRequest =============================================================
__define('models/QuoteRequest', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Esta é a "ficha" de cada pedido de orçamento.
// O campo `status` é o que vais usar no painel de gestão (parte 3) para
// saberes rapidamente em que ponto está cada pedido.
const quoteRequestSchema = new mongoose.Schema(
  {
    // Se a pessoa tinha sessão iniciada quando fez o pedido, fica ligado à conta dela —
    // assim aparece na aba "As minhas conversas" e não depende só do link.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

    nome: { type: String, required: true, trim: true },
    // Nome de quem o evento é sobre (aniversariante, noivos, empresa...), quando é diferente
    // de quem está a pedir o orçamento. Opcional, porque nem todo o tipo de evento precisa disto.
    nomeFestejado: { type: String, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    telefone: { type: String, trim: true },

    tipoEvento: {
      type: String,
      required: true,
      enum: [
        'Casamento',
        'Aniversário',
        'Batizado',
        'Evento corporativo',
        'Baby shower',
        'Outro',
      ],
    },
    dataEvento: { type: Date },
    localEvento: { type: String, trim: true },
    numeroConvidados: { type: Number },
    mensagem: { type: String, trim: true },
    // Como nos conheceu (para as estatísticas): instagram | google | facebook | tiktok | recomendacao | outro
    origem: { type: String, trim: true },

    // Fotos de inspiração enviadas com o pedido inicial (ex: prints do Pinterest, fotos de
    // outros eventos). Guardadas como "data URL" (a imagem já codificada em base64), tal como
    // as fotos do portefólio em Categoria — mais simples do que gerir ficheiros em disco.
    imagensInspiracao: [{ type: String }],

    // Estado interno do pedido — usado no painel de admin (fase 3)
    status: {
      type: String,
      enum: ['nao_respondido', 'em_andamento', 'concluido'],
      default: 'nao_respondido',
    },

    // Fechar uma conversa é diferente de mudar o `status`: serve só para a arrumar
    // (passa a aparecer no separador "Fechadas" em vez de "Abertas"), sem apagar nada.
    // Tanto o cliente como o admin podem fechar e reabrir sempre que precisarem.
    fechado: { type: Boolean, default: false },
    fechadoEm: { type: Date },
    // Quando foi enviado ao cliente o email a pedir avaliação (só se pede uma vez por pedido).
    avaliacaoPedidaEm: { type: Date },

    // Lista de tarefas interna do evento — só a equipa a vê (ver routes/quotes). Fica com
    // `select: false` para NÃO sair em nenhuma resposta da API por defeito: as respostas do chat
    // devolvem o pedido inteiro ao cliente, e assim a checklist nunca lhe chega por engano.
    // As rotas de admin pedem-na de propósito (.select('+checklist')).
    checklist: {
      type: [
        {
          texto: { type: String, required: true, trim: true },
          feito: { type: Boolean, default: false },
          feitoPor: { type: String }, // nome de utilizador do admin que a marcou como feita
          feitoEm: { type: Date },
        },
      ],
      select: false,
    },

    // Preparado para a fase 2 (chat): cada pedido vai poder ter mensagens associadas
    mensagens: [
      {
        autor: { type: String, enum: ['cliente', 'admin'] },
        texto: String,
        // Uma imagem opcional anexada à mensagem (ex: mais uma referência visual durante a
        // conversa). Também guardada como data URL, tal como as imagens de inspiração acima.
        imagem: { type: String },
        criadoEm: { type: Date, default: Date.now },
        // Só preenchido em mensagens do admin: guarda o nome de utilizador de quem respondeu.
        enviadoPor: { type: String },
      },
    ],
  },
  { timestamps: true } // cria automaticamente createdAt / updatedAt
);

module.exports = mongoose.model('QuoteRequest', quoteRequestSchema);
});

// ===== models/Review ===================================================================
__define('models/Review', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Testemunhos de clientes mostrados na página inicial.
// Só o dono da conta (owner) pode adicionar ou remover — ver routes/reviews.js.
const reviewSchema = new mongoose.Schema(
  {
    nomeCliente: { type: String, required: true, trim: true },
    tipoEvento: { type: String, trim: true }, // ex: "Casamento", opcional — dá contexto ao testemunho
    texto: { type: String, required: true, trim: true },
    classificacao: { type: Number, min: 1, max: 5, default: 5 },
    // Avaliações escritas pelo dono ficam logo 'aprovada'. As que o cliente deixa depois de
    // a conversa ser fechada entram como 'pendente' e só aparecem no site depois de aprovadas.
    estado: { type: String, enum: ['pendente', 'aprovada'], default: 'aprovada' },
    // Pedido de orçamento a que a avaliação pertence (só nas deixadas pelo cliente). Único: 1 por pedido.
    pedidoId: { type: mongoose.Schema.Types.ObjectId, ref: 'QuoteRequest', unique: true, sparse: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);
});

// ===== models/User =====================================================================
__define('models/User', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');

// Cada pessoa que cria conta no site (por email ou por Google) fica registada aqui.
// Isto permite que os pedidos/conversas fiquem "presos" a uma conta, em vez de
// dependerem só de um link que se pode perder.
const userSchema = new mongoose.Schema(
  {
    nome: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },

    // Só existe se a conta foi criada por email/senha
    senhaHash: { type: String, select: false },

    // Só existe se a conta foi criada (ou associada) através do login com Google
    googleId: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
});

// ===== routes/adminAuth ================================================================
__define('routes/adminAuth', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const AdminUser = require('../models/AdminUser');

const JWT_SECRET = process.env.JWT_SECRET; // definida (ou gerada) no arranque, em server.js

// Cookie próprio dos admins (separado do "token" dos clientes em routes/auth.js),
// para nunca haver confusão entre uma sessão de cliente e uma sessão de admin.
const NOME_COOKIE = 'admin_token';
const OPCOES_COOKIE = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 dias
};

function gerarToken(admin) {
  return jwt.sign({ id: admin._id, username: admin.username, role: admin.role }, JWT_SECRET, { expiresIn: '30d' });
}

function dadosPublicos(admin) {
  return { id: admin._id, username: admin.username, email: admin.email || '', role: admin.role };
}

// Middleware: exige sessão de admin válida (qualquer role)
function requireStaff(req, res, next) { // qualquer sessão válida do painel, incluindo funcionários
  const token = req.cookies?.[NOME_COOKIE];
  if (!token) return res.status(401).json({ erro: 'Não autorizado.' });

  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch (erro) {
    return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
  }
}

// Todas as rotas do painel usam este: os funcionários têm uma área só deles (/api/staff) e
// ficam de fora de tudo o resto, mesmo que tentem chamar a API diretamente.
function requireAdmin(req, res, next) {
  requireStaff(req, res, () => {
    if (req.admin.role === 'funcionario') return res.status(403).json({ erro: 'Sem acesso.' });
    next();
  });
}

// Para rotas públicas que mostram mais coisas a um admin com sessão, sem bloquear ninguém:
// devolve os dados do admin se houver sessão válida, ou null.
function adminOpcional(req) {
  const token = req.cookies?.[NOME_COOKIE];
  if (!token) return null;
  try {
    const dados = jwt.verify(token, JWT_SECRET);
    return dados.role === 'funcionario' ? null : dados; // um funcionário não conta como admin
  } catch (erro) {
    return null;
  }
}

// Middleware: exige que seja especificamente o owner (dono do site)
function requireOwner(req, res, next) {
  requireAdmin(req, res, () => {
    if (req.admin.role !== 'owner') {
      return res.status(403).json({ erro: 'Só o dono da conta pode fazer isto.' });
    }
    next();
  });
}

// POST /api/admin/auth/login
// Aceita tanto o nome de utilizador (ex: "Filipa C.") como o email, e ignora
// maiúsculas/minúsculas e espaços a mais — para não ser fácil de errar ao escrever.
router.post('/login', async (req, res) => {
  try {
    const { username, senha } = req.body;
    if (!username || !senha) {
      return res.status(400).json({ erro: 'Preenche o utilizador (ou email) e a palavra-passe.' });
    }

    const identificador = username.trim();
    const admin = await AdminUser.findOne({
      $or: [
        { username: new RegExp(`^${identificador.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
        { email: identificador.toLowerCase() },
      ],
    }).select('+senhaHash');
    if (!admin) return res.status(401).json({ erro: 'Utilizador ou palavra-passe incorretos.' });

    const senhaCorreta = await bcrypt.compare(senha, admin.senhaHash);
    if (!senhaCorreta) return res.status(401).json({ erro: 'Utilizador ou palavra-passe incorretos.' });

    res.cookie(NOME_COOKIE, gerarToken(admin), OPCOES_COOKIE);
    res.json({ sucesso: true, admin: dadosPublicos(admin) });
  } catch (erro) {
    console.error('Erro ao iniciar sessão de admin:', erro);
    res.status(500).json({ erro: 'Não foi possível iniciar sessão. Tenta novamente.' });
  }
});

// POST /api/admin/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie(NOME_COOKIE, OPCOES_COOKIE);
  res.json({ sucesso: true });
});

// GET /api/admin/auth/me — devolve o admin autenticado (ou 401 se não houver sessão)
router.get('/me', requireStaff, async (req, res) => {
  try {
    const admin = await AdminUser.findById(req.admin.id);
    if (!admin) return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
    res.json({ admin: dadosPublicos(admin) });
  } catch (erro) {
    // Um erro da base de dados (ou um id inválido no token) não pode deitar o servidor abaixo
    console.error('Erro ao validar a sessão de admin:', erro.message);
    res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
  }
});

// POST /api/admin/auth/senha — o próprio admin muda a sua palavra-passe
router.post('/senha', requireStaff, async (req, res) => {
  try {
    const { senhaAtual, novaSenha } = req.body;
    if (!senhaAtual || !novaSenha) {
      return res.status(400).json({ erro: 'Preenche a palavra-passe atual e a nova.' });
    }
    if (novaSenha.length < 6) {
      return res.status(400).json({ erro: 'A nova palavra-passe deve ter pelo menos 6 caracteres.' });
    }

    const admin = await AdminUser.findById(req.admin.id).select('+senhaHash');
    if (!admin) return res.status(404).json({ erro: 'Utilizador não encontrado.' });

    const senhaCorreta = await bcrypt.compare(senhaAtual, admin.senhaHash);
    if (!senhaCorreta) return res.status(401).json({ erro: 'A palavra-passe atual está incorreta.' });

    admin.senhaHash = await bcrypt.hash(novaSenha, 10);
    await admin.save();

    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao mudar palavra-passe de admin:', erro);
    res.status(500).json({ erro: 'Não foi possível mudar a palavra-passe. Tenta novamente.' });
  }
});

// POST /api/admin/auth/email — o próprio admin define ou muda o email da conta
// (confirma com a palavra-passe atual, tal como ao mudar a palavra-passe)
router.post('/email', requireAdmin, async (req, res) => {
  try {
    const { email, senhaAtual } = req.body;
    if (!email || !senhaAtual) {
      return res.status(400).json({ erro: 'Preenche o email e a palavra-passe atual.' });
    }

    const emailLimpo = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
      return res.status(400).json({ erro: 'Este email não parece válido.' });
    }

    const admin = await AdminUser.findById(req.admin.id).select('+senhaHash');
    if (!admin) return res.status(404).json({ erro: 'Utilizador não encontrado.' });

    const senhaCorreta = await bcrypt.compare(senhaAtual, admin.senhaHash);
    if (!senhaCorreta) return res.status(401).json({ erro: 'A palavra-passe está incorreta.' });

    const emailEmUso = await AdminUser.findOne({ email: emailLimpo, _id: { $ne: admin._id } });
    if (emailEmUso) return res.status(409).json({ erro: 'Já há outra conta a usar este email.' });

    admin.email = emailLimpo;
    await admin.save();

    res.json({ sucesso: true, admin: dadosPublicos(admin) });
  } catch (erro) {
    console.error('Erro ao atualizar email de admin:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar o email. Tenta novamente.' });
  }
});

// POST /api/admin/auth/verificar-senha — confirma a password do admin autenticado,
// sem a mudar. Usado como confirmação extra para ações irreversíveis (ex: apagar conversa).
router.post('/verificar-senha', requireAdmin, async (req, res) => {
  try {
    const { senha } = req.body;
    if (!senha) return res.status(400).json({ erro: 'Escreve a tua palavra-passe.' });

    const admin = await AdminUser.findById(req.admin.id).select('+senhaHash');
    if (!admin) return res.status(404).json({ erro: 'Utilizador não encontrado.' });

    const senhaCorreta = await bcrypt.compare(senha, admin.senhaHash);
    if (!senhaCorreta) return res.status(401).json({ erro: 'Palavra-passe incorreta.' });

    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao verificar palavra-passe de admin:', erro);
    res.status(500).json({ erro: 'Não foi possível verificar. Tenta novamente.' });
  }
});

// GET /api/admin/auth/utilizadores — lista todos os admins (só o owner vê isto)
router.get('/utilizadores', requireOwner, async (req, res) => {
  try {
    const admins = await AdminUser.find().sort({ createdAt: 1 });
    res.json(admins.map(dadosPublicos));
  } catch (erro) {
    console.error('Erro ao listar utilizadores admin:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os utilizadores.' });
  }
});

// GET /api/admin/auth/funcionarios — contas de funcionário (para atribuir aos eventos)
router.get('/funcionarios', requireAdmin, async (req, res) => {
  try {
    const lista = await AdminUser.find({ role: 'funcionario' }).select('username').sort({ username: 1 }).lean();
    res.json(lista.map((u) => ({ _id: u._id, username: u.username })));
  } catch (erro) {
    res.status(500).json({ erro: 'Não foi possível carregar os funcionários.' });
  }
});

// POST /api/admin/auth/utilizadores — cria um novo admin ou funcionário (só o owner pode)
router.post('/utilizadores', requireOwner, async (req, res) => {
  try {
    const { username, senha } = req.body;
    const role = req.body.role === 'funcionario' ? 'funcionario' : 'admin';
    if (!username || !senha) {
      return res.status(400).json({ erro: 'Preenche o utilizador e a palavra-passe.' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ erro: 'A palavra-passe deve ter pelo menos 6 caracteres.' });
    }

    const existente = await AdminUser.findOne({ username: username.trim() });
    if (existente) {
      return res.status(409).json({ erro: 'Já existe um utilizador com este nome.' });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const admin = await AdminUser.create({ username: username.trim(), senhaHash, role });

    res.status(201).json(dadosPublicos(admin));
  } catch (erro) {
    console.error('Erro ao criar utilizador admin:', erro);
    res.status(500).json({ erro: 'Não foi possível criar o utilizador. Tenta novamente.' });
  }
});

// DELETE /api/admin/auth/utilizadores/:id — remove um admin (só o owner pode)
router.delete('/utilizadores/:id', requireOwner, async (req, res) => {
  try {
    if (req.params.id === req.admin.id) {
      return res.status(400).json({ erro: 'Não podes remover a tua própria conta.' });
    }

    const alvo = await AdminUser.findById(req.params.id);
    if (!alvo) return res.status(404).json({ erro: 'Utilizador não encontrado.' });
    if (alvo.role === 'owner') {
      return res.status(400).json({ erro: 'Não é possível remover o dono da conta.' });
    }

    await alvo.deleteOne();
    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao remover utilizador admin:', erro);
    res.status(400).json({ erro: 'Não foi possível remover o utilizador.' });
  }
});

module.exports = { router, requireAdmin, requireOwner, requireStaff, adminOpcional };
});

// ===== models/TarefaEquipa =============================================================
__define('models/TarefaEquipa', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');
// Lista de tarefas que a dona cria uma vez ("Montar arco de flores") e depois escolhe ao pôr
// um funcionário num evento. O evento guarda uma cópia do texto, por isso apagar daqui não mexe nos eventos já feitos.
const schema = new mongoose.Schema({
  nome: { type: String, required: true, trim: true, maxlength: 120 },
  descricao: { type: String, trim: true, maxlength: 400 },
}, { timestamps: true });
module.exports = mongoose.model('TarefaEquipa', schema);
});

// ===== routes/tarefasEquipa ============================================================
__define('routes/tarefasEquipa', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const TarefaEquipa = require('../models/TarefaEquipa');
const { requireAdmin } = require('./adminAuth');
router.use(requireAdmin);

router.get('/', async (req, res) => {
  try { res.json(await TarefaEquipa.find().sort({ nome: 1 }).lean()); }
  catch (e) { res.status(500).json({ erro: 'Não foi possível carregar as tarefas.' }); }
});
router.post('/', async (req, res) => {
  try {
    const nome = String((req.body && req.body.nome) || '').trim().slice(0, 120);
    const descricao = String((req.body && req.body.descricao) || '').trim().slice(0, 400);
    if (!nome) return res.status(400).json({ erro: 'Escreve o nome da tarefa.' });
    const existe = await TarefaEquipa.findOne({ nome: new RegExp('^' + nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$', 'i') });
    if (existe) return res.status(409).json({ erro: 'Essa tarefa já existe.' });
    res.status(201).json(await TarefaEquipa.create({ nome, descricao: descricao || undefined }));
  } catch (e) { res.status(500).json({ erro: 'Não foi possível guardar a tarefa.' }); }
});
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    const r = await TarefaEquipa.findByIdAndDelete(req.params.id);
    if (!r) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    res.json({ sucesso: true });
  } catch (e) { res.status(500).json({ erro: 'Não foi possível remover a tarefa.' }); }
});
module.exports = router;
});

// ===== models/FotoMontagem =============================================================
__define('models/FotoMontagem', function (module, exports, require, __dirname, __filename) {
const mongoose = require('mongoose');
// Uma foto (e umas linhas de instruções) por TIPO de objeto da planta — por exemplo, todas as "mesas
// redondas" partilham a mesma foto de como se monta. Guardada em base64, como as outras imagens do site.
const schema = new mongoose.Schema({
  tipo: { type: String, required: true, unique: true, maxlength: 30 },
  imagem: { type: String },
  instrucoes: { type: String, trim: true, maxlength: 1500 },
}, { timestamps: true });
module.exports = mongoose.model('FotoMontagem', schema);
});

// ===== routes/fotosMontagem ============================================================
__define('routes/fotosMontagem', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const FotoMontagem = require('../models/FotoMontagem');
const { requireAdmin, requireStaff } = require('./adminAuth');
const TIPOS = ['mesa_redonda', 'mesa_retangular', 'mesa_noivos', 'mesa_presentes', 'livro_honra', 'photobooth', 'dj', 'sofa', 'cadeira', 'buffet', 'bolo', 'arco', 'painel', 'baloes', 'palco', 'pista', 'bar', 'entrada', 'texto'];

// lista (sem as imagens, que são pesadas): que tipos já têm foto
router.get('/', requireAdmin, async (req, res) => {
  try {
    const l = await FotoMontagem.find().select('tipo instrucoes imagem updatedAt').lean();
    res.json(l.map((f) => ({ tipo: f.tipo, instrucoes: f.instrucoes || '', temFoto: Boolean(f.imagem), atualizadaEm: f.updatedAt })));
  } catch (e) { res.status(500).json({ erro: 'Não foi possível carregar as fotos.' }); }
});
// uma foto completa — também para os funcionários
router.get('/:tipo', requireStaff, async (req, res) => {
  try {
    if (!TIPOS.includes(req.params.tipo)) return res.status(404).json({ erro: 'Tipo inválido.' });
    const f = await FotoMontagem.findOne({ tipo: req.params.tipo }).lean();
    res.json({ tipo: req.params.tipo, imagem: (f && f.imagem) || '', instrucoes: (f && f.instrucoes) || '' });
  } catch (e) { res.status(500).json({ erro: 'Não foi possível carregar a foto.' }); }
});
router.put('/:tipo', requireAdmin, async (req, res) => {
  try {
    if (!TIPOS.includes(req.params.tipo)) return res.status(404).json({ erro: 'Tipo inválido.' });
    const corpo = req.body || {};
    const set = {};
    if (corpo.instrucoes !== undefined) set.instrucoes = String(corpo.instrucoes || '').trim().slice(0, 1500);
    if (corpo.imagem !== undefined) {
      if (corpo.imagem === null || corpo.imagem === '') set.imagem = '';
      else {
        const img = String(corpo.imagem);
        if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(img)) return res.status(400).json({ erro: 'A foto tem de ser JPG, PNG ou WebP.' });
        if (img.length > 2_500_000) return res.status(400).json({ erro: 'A foto é demasiado grande.' });
        set.imagem = img;
      }
    }
    await FotoMontagem.findOneAndUpdate({ tipo: req.params.tipo }, { $set: set }, { upsert: true, new: true, setDefaultsOnInsert: true });
    res.json({ sucesso: true });
  } catch (e) {
    console.error('Erro ao guardar foto de montagem:', e);
    res.status(500).json({ erro: 'Não foi possível guardar a foto.' });
  }
});
module.exports = router;
});

// ===== routes/staff ====================================================================
// Área dos funcionários: só veem os eventos em que a dona os pôs, e só o que precisam para trabalhar
// (sem preços, pagamentos nem contactos do cliente). Não podem alterar nada.
__define('routes/minhaArea', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const QuoteRequest = require('../models/QuoteRequest');
const Orcamento = require('../models/Orcamento');
const Evento = require('../models/Evento');
const Pagamento = require('../models/Pagamento');
const Cliente = require('../models/Cliente');
const User = require('../models/User');
const { requireUser } = require('./auth');
const { chavesDe, digitos } = require('../services/clientes');

// Área do cliente (só com sessão de cliente). Tudo parte dos PEDIDOS desta conta: só se mostram
// orçamentos, eventos e pagamentos ligados a eles. Nunca se mostram notas, equipa, plantas nem despesas.
router.use(requireUser);

const texto = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const euros = (n) => Math.round((Number(n) || 0) * 100) / 100;
const VISIVEIS = ['enviado', 'aceite', 'concluido'];

async function contexto(userId) {
  const user = await User.findById(userId).select('nome email').lean();
  const pedidos = await QuoteRequest.find({ userId }).select('_id nome email telefone createdAt').sort({ createdAt: -1 }).lean();
  const ids = pedidos.map((p) => p._id);
  const orcamentos = ids.length ? await Orcamento.find({ quoteRequestId: { $in: ids }, status: { $in: VISIVEIS } }).select('-imagens -imagensFlores -fotosInternas') : [];
  return { user, pedidos, ids, orcamentos };
}
function chavesDaConta(user, pedidos) {
  const todas = new Set(chavesDe({ email: user && user.email }));
  pedidos.forEach((p) => chavesDe(p).forEach((c) => todas.add(c)));
  return [...todas];
}

router.get('/painel', async (req, res) => {
  try {
    const { user, pedidos, ids, orcamentos } = await contexto(req.user.id);
    if (!user) return res.status(401).json({ erro: 'Sessão inválida.' });

    const orcIds = orcamentos.map((o) => o._id);
    const pagamentosBD = orcIds.length ? await Pagamento.find({ orcamentoId: { $in: orcIds } }).sort({ data: 1 }).lean() : [];
    const pagoDe = {}; pagamentosBD.forEach((g) => { pagoDe[String(g.orcamentoId)] = (pagoDe[String(g.orcamentoId)] || 0) + g.valor; });

    const pagamentos = orcamentos.filter((o) => ['aceite', 'concluido'].includes(o.status) || pagoDe[String(o._id)]).map((o) => {
      const total = euros(o.calcularTotal()), pago = euros(pagoDe[String(o._id)] || 0);
      return {
        orcamentoId: o._id, tipoEvento: o.tipoEvento, nome: o.nome, total, pago, falta: Math.max(0, euros(total - pago)),
        lista: pagamentosBD.filter((g) => String(g.orcamentoId) === String(o._id)).map((g) => ({ data: g.data, valor: g.valor, tipo: g.tipo, metodo: g.metodo || '' })),
      };
    });

    const eventoIds = orcamentos.map((o) => o.eventoId).filter(Boolean);
    const eventosBD = (ids.length || eventoIds.length) ? await Evento.find({ $or: [{ quoteRequestId: { $in: ids } }, { orcamentoId: { $in: orcIds } }, { _id: { $in: eventoIds } }] })
      .select('tipoEvento nomeFestejado dataEvento horaInicio horaFim localEvento morada linkMapa numeroConvidados estado orcamentoId equipa.nome planta.itens.id').sort({ dataEvento: 1 }).lean() : [];
    const eventos = eventosBD.map((e) => {
      const orc = orcamentos.find((o) => String(o.eventoId) === String(e._id) || String(o._id) === String(e.orcamentoId));
      const pago = orc ? (pagoDe[String(orc._id)] || 0) : 0;
      return {
        _id: e._id, tipoEvento: e.tipoEvento, nomeFestejado: e.nomeFestejado, dataEvento: e.dataEvento, horaInicio: e.horaInicio, horaFim: e.horaFim,
        localEvento: e.localEvento, morada: e.morada, linkMapa: e.linkMapa, numeroConvidados: e.numeroConvidados, estado: e.estado,
        preparacao: [
          { rotulo: 'Orçamento aceite', feito: Boolean(orc && ['aceite', 'concluido'].includes(orc.status)) },
          { rotulo: 'Sinal pago', feito: pago > 0 },
          { rotulo: 'Local e horário definidos', feito: Boolean((e.localEvento || e.morada) && e.horaInicio) },
          { rotulo: 'Equipa preparada', feito: (e.equipa || []).length > 0 },
          { rotulo: 'Planta do espaço pronta', feito: Boolean(e.planta && (e.planta.itens || []).length) },
        ],
      };
    });

    const chaves = chavesDaConta(user, pedidos);
    const ficha = chaves.length ? await Cliente.findOne({ chaves: { $in: chaves } }).select('telefone estilos cores preferencias').lean() : null;
    res.json({
      user: { nome: user.nome, email: user.email },
      eventos, pagamentos,
      perfil: { telefone: (ficha && ficha.telefone) || (pedidos.find((p) => p.telefone) || {}).telefone || '', estilos: (ficha && ficha.estilos) || [], cores: (ficha && ficha.cores) || '', preferencias: (ficha && ficha.preferencias) || '' },
    });
  } catch (erro) {
    console.error('Erro na área do cliente:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar a sua área.' });
  }
});

// O cliente atualiza o telefone e os gostos; vai para a ficha dele (a equipa vê, o cliente não vê as notas internas)
router.patch('/perfil', async (req, res) => {
  try {
    const { user, pedidos } = await contexto(req.user.id);
    if (!user) return res.status(401).json({ erro: 'Sessão inválida.' });
    const b = req.body || {};
    const chaves = chavesDaConta(user, pedidos);
    let ficha = chaves.length ? await Cliente.findOne({ chaves: { $in: chaves } }) : null;
    if (!ficha) ficha = new Cliente({ nome: user.nome, email: user.email, chaves, origem: 'automatico' });

    if (b.telefone !== undefined) {
      const tel = texto(b.telefone, 40);
      if (tel && digitos(tel).length < 7) return res.status(400).json({ erro: 'Esse telefone não parece válido.' });
      if (tel) {
        const nova = `t:${digitos(tel)}`;
        const outra = await Cliente.findOne({ chaves: nova, _id: { $ne: ficha._id } }).select('_id').lean();
        if (outra) return res.status(409).json({ erro: 'Esse telefone já está associado a outra conta. Fala connosco para o resolvermos.' });
        if (!ficha.chaves.includes(nova)) ficha.chaves.push(nova);
      }
      ficha.telefone = tel;
    }
    if (b.estilos !== undefined) {
      const lista = Array.isArray(b.estilos) ? b.estilos : [];
      ficha.estilos = [...new Set(lista.map((e) => texto(e, 40)).filter(Boolean))].slice(0, 20);
    }
    if (b.cores !== undefined) ficha.cores = texto(b.cores, 300);
    if (b.preferencias !== undefined) ficha.preferencias = texto(b.preferencias, 2000);
    await ficha.save();
    res.json({ sucesso: true, perfil: { telefone: ficha.telefone || '', estilos: ficha.estilos, cores: ficha.cores || '', preferencias: ficha.preferencias || '' } });
  } catch (erro) {
    console.error('Erro ao guardar o perfil do cliente:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar.' });
  }
});

module.exports = router;
});

__define('routes/staff', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Evento = require('../models/Evento');
const { requireStaff } = require('./adminAuth');

// Todos os eventos da empresa (só leitura): para o funcionário ver o que se passa na semana e quem está onde.
// Sem preços, contactos do cliente nem notas; as notas e as tarefas só aparecem nos eventos dele.
router.get('/todos-eventos', requireStaff, async (req, res) => {
  try {
    const desde = new Date(Date.now() - 30 * 86400000);
    const eventos = await Evento.find({ estado: { $ne: 'cancelado' }, dataEvento: { $gte: desde } })
      .select('nome tipoEvento estado dataEvento horaMontagem horaInicio horaFim localEvento morada linkMapa equipa notas planta')
      .sort({ dataEvento: 1, horaInicio: 1 }).limit(300).lean();
    res.json(eventos.map((e) => {
      const meu = (e.equipa || []).some((m) => String(m.funcionarioId) === String(req.admin.id));
      return {
        _id: e._id, nome: e.nome, tipoEvento: e.tipoEvento, dataEvento: e.dataEvento,
        horaMontagem: e.horaMontagem, horaInicio: e.horaInicio, horaFim: e.horaFim,
        localEvento: e.localEvento, morada: e.morada, linkMapa: e.linkMapa,
        meu,
        minhasTarefas: meu ? (e.equipa || []).filter((m) => String(m.funcionarioId) === String(req.admin.id) && m.funcao).map((m) => m.funcao) : [],
        tarefas: meu ? (e.equipa || []).filter((m) => String(m.funcionarioId) === String(req.admin.id) && m.funcao).map((m) => ({ id: m._id, funcao: m.funcao, feito: !!m.feito })) : [],
        notas: meu ? e.notas : undefined,
        planta: e.planta && e.planta.itens && e.planta.itens.length ? { largura: e.planta.largura, comprimento: e.planta.comprimento, itens: e.planta.itens } : undefined,
        equipa: (e.equipa || []).map((m) => ({ nome: m.nome, funcao: m.funcao || '', feito: !!m.feito })),
      };
    }));
  } catch (erro) {
    console.error('Erro ao listar todos os eventos (funcionário):', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os eventos.' });
  }
});

router.get('/meus-eventos', requireStaff, async (req, res) => {
  try {
    const desde = new Date(Date.now() - 30 * 86400000);
    const eventos = await Evento.find({
      'equipa.funcionarioId': req.admin.id,
      estado: { $ne: 'cancelado' },
      $or: [{ dataEvento: { $gte: desde } }, { dataEvento: null }, { dataEvento: { $exists: false } }],
    }).select('nome tipoEvento estado dataEvento horaMontagem horaInicio horaFim localEvento morada linkMapa equipa materiais notas planta')
      .sort({ dataEvento: 1, horaInicio: 1 }).lean();
    res.json(eventos.map((e) => {
      const minhas = (e.equipa || []).filter((m) => String(m.funcionarioId) === String(req.admin.id) && m.funcao).map((m) => m.funcao);
      return {
        _id: e._id, nome: e.nome, tipoEvento: e.tipoEvento, estado: e.estado, dataEvento: e.dataEvento,
        horaMontagem: e.horaMontagem, horaInicio: e.horaInicio, horaFim: e.horaFim,
        localEvento: e.localEvento, morada: e.morada, linkMapa: e.linkMapa, notas: e.notas,
        minhasTarefas: minhas,
        tarefas: (e.equipa || []).filter((m) => String(m.funcionarioId) === String(req.admin.id) && m.funcao).map((m) => ({ id: m._id, funcao: m.funcao, feito: !!m.feito })),
        planta: e.planta && e.planta.itens && e.planta.itens.length ? { largura: e.planta.largura, comprimento: e.planta.comprimento, itens: e.planta.itens } : undefined,
        equipa: (e.equipa || []).map((m) => ({ nome: m.nome, funcao: m.funcao || '', feito: !!m.feito })),
        materiais: (e.materiais || []).map((m) => ({ nome: m.nome, quantidade: m.quantidade, nota: m.nota || '' })),
      };
    }));
  } catch (erro) {
    console.error('Erro ao listar eventos do funcionário:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os teus eventos.' });
  }
});

// Marcar (ou desmarcar) uma tarefa como feita. O funcionário só mexe nas suas; a dona em qualquer uma.
router.put('/eventos/:id/tarefas/:membroId', requireStaff, async (req, res) => {
  try {
    const { id, membroId } = req.params;
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(membroId)) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    const feito = !!(req.body && req.body.feito);
    const so = req.admin.role === 'funcionario' ? { funcionarioId: req.admin.id } : {};
    const r = await Evento.updateOne(
      { _id: id, equipa: { $elemMatch: { _id: membroId, ...so } } },
      { $set: { 'equipa.$.feito': feito, 'equipa.$.feitoEm': feito ? new Date() : null } }
    );
    if (!r.matchedCount) return res.status(404).json({ erro: 'Tarefa não encontrada. Atualiza a página.' });
    res.json({ sucesso: true, feito });
  } catch (erro) {
    console.error('Erro ao marcar tarefa:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar.' });
  }
});

module.exports = router;
});

// ===== routes/auth =====================================================================
__define('routes/auth', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');

const User = require('../models/User');

const JWT_SECRET = process.env.JWT_SECRET; // definida (ou gerada) no arranque, em server.js
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const NOME_COOKIE = 'token';
const OPCOES_COOKIE = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 dias
};

function gerarToken(user) {
  return jwt.sign({ id: user._id, nome: user.nome, email: user.email }, JWT_SECRET, { expiresIn: '30d' });
}

function dadosPublicos(user) {
  return { id: user._id, nome: user.nome, email: user.email };
}

// Middleware: exige que a pessoa esteja autenticada (usado noutras rotas, ex. "os meus orçamentos")
function requireUser(req, res, next) {
  const token = req.cookies?.[NOME_COOKIE];
  if (!token) return res.status(401).json({ erro: 'É preciso ter sessão iniciada.' });

  try {
    const dados = jwt.verify(token, JWT_SECRET);
    req.user = dados;
    next();
  } catch (erro) {
    return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
  }
}

// Middleware: se houver sessão válida põe req.user, mas nunca bloqueia (usado ao criar pedidos,
// para ligar o pedido à conta quando a pessoa está autenticada, sem obrigar ninguém a ter conta)
function optionalUser(req, res, next) {
  const token = req.cookies?.[NOME_COOKIE];
  if (!token) return next();

  try {
    req.user = jwt.verify(token, JWT_SECRET);
  } catch (erro) {
    // token inválido/expirado — segue em frente como visitante anónimo
  }
  next();
}

// POST /api/auth/registo — cria conta com nome + email + senha
router.post('/registo', async (req, res) => {
  try {
    const { nome, email, senha } = req.body;

    if (!nome || !email || !senha) {
      return res.status(400).json({ erro: 'Preenche nome, email e senha.' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
    }

    const existente = await User.findOne({ email: email.toLowerCase().trim() });
    if (existente) {
      return res.status(409).json({ erro: 'Já existe uma conta com este email. Tenta iniciar sessão.' });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const user = await User.create({ nome: nome.trim(), email: email.toLowerCase().trim(), senhaHash });

    res.cookie(NOME_COOKIE, gerarToken(user), OPCOES_COOKIE);
    res.status(201).json({ sucesso: true, user: dadosPublicos(user) });
  } catch (erro) {
    console.error('Erro ao criar conta:', erro);
    res.status(500).json({ erro: 'Não foi possível criar a conta. Tenta novamente.' });
  }
});

// POST /api/auth/login — entra com email + senha
router.post('/login', async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) {
      return res.status(400).json({ erro: 'Preenche email e senha.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+senhaHash');
    if (!user || !user.senhaHash) {
      return res.status(401).json({ erro: 'Email ou senha incorretos.' });
    }

    const senhaCorreta = await bcrypt.compare(senha, user.senhaHash);
    if (!senhaCorreta) {
      return res.status(401).json({ erro: 'Email ou senha incorretos.' });
    }

    res.cookie(NOME_COOKIE, gerarToken(user), OPCOES_COOKIE);
    res.json({ sucesso: true, user: dadosPublicos(user) });
  } catch (erro) {
    console.error('Erro ao iniciar sessão:', erro);
    res.status(500).json({ erro: 'Não foi possível iniciar sessão. Tenta novamente.' });
  }
});

// POST /api/auth/google — entra (ou cria conta) com um "credential" (ID token) do botão do Google
router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body;
    if (!credential) return res.status(400).json({ erro: 'Falta o token do Google.' });
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(500).json({ erro: 'O login com Google ainda não está configurado no servidor.' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload?.email) return res.status(400).json({ erro: 'Não foi possível confirmar a conta Google.' });

    let user = await User.findOne({ $or: [{ googleId: payload.sub }, { email: payload.email.toLowerCase() }] });

    if (!user) {
      user = await User.create({
        nome: payload.name || payload.email.split('@')[0],
        email: payload.email.toLowerCase(),
        googleId: payload.sub,
      });
    } else if (!user.googleId) {
      user.googleId = payload.sub;
      await user.save();
    }

    res.cookie(NOME_COOKIE, gerarToken(user), OPCOES_COOKIE);
    res.json({ sucesso: true, user: dadosPublicos(user) });
  } catch (erro) {
    console.error('Erro no login com Google:', erro);
    res.status(401).json({ erro: 'Não foi possível confirmar a conta Google.' });
  }
});

// POST /api/auth/logout — termina a sessão
router.post('/logout', (req, res) => {
  res.clearCookie(NOME_COOKIE, OPCOES_COOKIE);
  res.json({ sucesso: true });
});

// GET /api/auth/me — devolve a pessoa autenticada (ou 401 se não houver sessão)
router.get('/me', requireUser, (req, res) => {
  res.json({ user: req.user });
});

module.exports = { router, requireUser, optionalUser };
});

// ===== routes/calendarios ==============================================================
__define('routes/calendarios', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const Calendario = require('../models/Calendario');
const { requireAdmin } = require('./adminAuth');

// GET /api/calendarios — lista os calendários guardados (só usado no painel admin,
// mas sem chave de propósito: os IDs de calendários públicos não são segredo).
router.get('/', async (req, res) => {
  try {
    const calendarios = await Calendario.find().sort({ createdAt: 1 });
    res.json(calendarios);
  } catch (erro) {
    console.error('Erro ao listar calendários:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os calendários.' });
  }
});

// POST /api/calendarios — adiciona um calendário. Protegido por chave de admin.
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { nome, googleCalendarId, cor } = req.body;
    if (!nome || !nome.trim() || !googleCalendarId || !googleCalendarId.trim()) {
      return res.status(400).json({ erro: 'Preenche o nome e o ID do calendário.' });
    }

    const calendario = await Calendario.create({
      nome: nome.trim(),
      googleCalendarId: googleCalendarId.trim(),
      cor: cor || undefined,
    });
    res.status(201).json(calendario);
  } catch (erro) {
    console.error('Erro ao criar calendário:', erro);
    res.status(500).json({ erro: 'Não foi possível adicionar o calendário.' });
  }
});

// DELETE /api/calendarios/:id — remove um calendário da lista. Protegido por chave de admin.
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const calendario = await Calendario.findByIdAndDelete(req.params.id);
    if (!calendario) return res.status(404).json({ erro: 'Calendário não encontrado.' });
    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao apagar calendário:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar o calendário.' });
  }
});

module.exports = router;
});

// ===== routes/categorias ===============================================================
__define('routes/categorias', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const Categoria = require('../models/Categoria');
const { requireAdmin } = require('./adminAuth');

// GET /api/categorias — lista todas as categorias com as suas fotos.
// Pública: é o que alimenta a secção "Os nossos eventos" na página principal.
router.get('/', async (req, res) => {
  try {
    const categorias = await Categoria.find().sort({ createdAt: 1 });
    res.json(categorias);
  } catch (erro) {
    console.error('Erro ao listar categorias:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar as categorias.' });
  }
});

// POST /api/categorias — cria uma nova categoria. Protegido por chave de admin.
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { nome } = req.body;
    if (!nome || !nome.trim()) {
      return res.status(400).json({ erro: 'O nome da categoria é obrigatório.' });
    }

    const existente = await Categoria.findOne({ nome: nome.trim() });
    if (existente) {
      return res.status(409).json({ erro: 'Já existe uma categoria com este nome.' });
    }

    const categoria = await Categoria.create({ nome: nome.trim() });
    res.status(201).json(categoria);
  } catch (erro) {
    console.error('Erro ao criar categoria:', erro);
    res.status(500).json({ erro: 'Não foi possível criar a categoria.' });
  }
});

// DELETE /api/categorias/:id — apaga a categoria e todas as suas fotos. Protegido por chave de admin.
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const categoria = await Categoria.findByIdAndDelete(req.params.id);
    if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });
    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao apagar categoria:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar a categoria.' });
  }
});

// POST /api/categorias/:id/fotos — adiciona uma foto a uma categoria. Protegido por chave de admin.
router.post('/:id/fotos', requireAdmin, async (req, res) => {
  try {
    const { dataUrl, legenda } = req.body;
    if (!dataUrl) return res.status(400).json({ erro: 'Falta a imagem.' });

    const categoria = await Categoria.findById(req.params.id);
    if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });

    // A categoria (com as fotos dentro) tem de caber num único registo da base de dados (16 MB)
    const usado = categoria.fotos.reduce((s, f) => s + (f.dataUrl ? f.dataUrl.length : 0), 0);
    if (usado + String(dataUrl).length > 14 * 1024 * 1024) {
      return res.status(413).json({ erro: 'Esta categoria já tem fotos a mais. Apaga algumas antigas para juntar novas.' });
    }

    categoria.fotos.push({ dataUrl, legenda: legenda?.trim() });
    await categoria.save();

    res.status(201).json(categoria);
  } catch (erro) {
    console.error('Erro ao adicionar foto:', erro);
    res.status(400).json({ erro: 'Não foi possível adicionar a foto.' });
  }
});

// DELETE /api/categorias/:id/fotos/:fotoId — remove uma foto específica. Protegido por chave de admin.
router.delete('/:id/fotos/:fotoId', requireAdmin, async (req, res) => {
  try {
    const categoria = await Categoria.findById(req.params.id);
    if (!categoria) return res.status(404).json({ erro: 'Categoria não encontrada.' });

    categoria.fotos.id(req.params.fotoId)?.deleteOne();
    await categoria.save();

    res.json(categoria);
  } catch (erro) {
    console.error('Erro ao apagar foto:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar a foto.' });
  }
});

module.exports = router;
});

// ===== routes/orcamentos ===============================================================
__define('routes/orcamentos', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const Orcamento = require('../models/Orcamento');
const QuoteRequest = require('../models/QuoteRequest');
const { requireAdmin } = require('./adminAuth');
const orcamentoBase = require('../config/orcamentoBase');
const CatalogoFoto = require('../models/CatalogoFoto');
const Evento = require('../models/Evento');
const { enviarEmail, escaparHtml } = require('../services/notificacoes');
const { calcularConflitos } = require('../services/conflitosEventos');

const ESTADOS_ORCAMENTO = ['novo', 'em_analise', 'enviado', 'aceite', 'recusado', 'concluido'];
const MAX_IMAGENS_POR_ORCAMENTO = 8;
const MAX_TAMANHO_IMAGEM_BYTES = 4 * 1024 * 1024; // 4MB por imagem, já em base64

function imagemValida(dataUrl) {
  return typeof dataUrl === 'string' && dataUrl.startsWith('data:image/') && dataUrl.length <= MAX_TAMANHO_IMAGEM_BYTES;
}

function limparImagens(imagens) {
  if (!Array.isArray(imagens)) return undefined;
  const validas = imagens.filter(imagemValida).slice(0, MAX_IMAGENS_POR_ORCAMENTO);
  return validas;
}

const MAX_CORES_PALETA = 8;

function limparPaleta(cores) {
  if (!Array.isArray(cores)) return undefined;
  return cores
    .filter((cor) => typeof cor === 'string' && /^#[0-9a-fA-F]{6}$/.test(cor))
    .map((cor) => cor.toLowerCase())
    .slice(0, MAX_CORES_PALETA);
}

function textoCurto(valor, max) {
  return String(valor ?? '').trim().slice(0, max);
}

// Tudo neste ficheiro é só para admins — o cliente ainda não vê orçamentos (fase futura).
router.use(requireAdmin);

function limparItens(itens) {
  if (!Array.isArray(itens)) return [];
  return itens
    .filter((item) => item && String(item.descricao || '').trim())
    .map((item) => ({
      descricao: String(item.descricao).trim(),
      secao: item.secao ? String(item.secao).trim() : undefined,
      chave: item.chave ? String(item.chave).trim().slice(0, 80) : undefined,
      quantidade: Number(item.quantidade) || 0,
      precoUnitario: Number(item.precoUnitario) || 0,
    }));
}

// POST /api/orcamentos — cria um orçamento, do zero ou a partir de um pedido existente
// (envia { quoteRequestId } para pré-preencher os dados do cliente a partir desse pedido)
router.post('/', async (req, res) => {
  try {
    // Orçamentos novos arrancam com a base De Cheio: o valor base (recursos humanos &
    // deslocações) e as condições padrão. Só se aplica quando o pedido não traz itens/notas
    // (ex: "Criar orçamento" a partir de um pedido); o editor envia sempre o que lá está.
    const dados = {
      itens: req.body.itens === undefined ? [{ ...orcamentoBase.valorBase }] : limparItens(req.body.itens),
      desconto: Number(req.body.desconto) || 0,
      notas: req.body.notas === undefined ? orcamentoBase.notasPadrao : req.body.notas || '',
      validoAte: req.body.validoAte || undefined,
      criadoPor: req.admin.username,
    };

    if (req.body.quoteRequestId) {
      const pedido = await QuoteRequest.findById(req.body.quoteRequestId);
      if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

      dados.quoteRequestId = pedido._id;
      dados.nome = pedido.nome;
      dados.nomeFestejado = pedido.nomeFestejado;
      dados.email = pedido.email;
      dados.telefone = pedido.telefone;
      dados.tipoEvento = pedido.tipoEvento;
      dados.dataEvento = pedido.dataEvento;
      dados.localEvento = pedido.localEvento;
      dados.numeroConvidados = pedido.numeroConvidados;
      // Ponto de partida: as imagens de inspiração que o cliente já tinha enviado no pedido.
      // O admin pode depois remover as que não interessam e/ou adicionar outras.
      dados.imagens = (pedido.imagensInspiracao || []).slice(0, MAX_IMAGENS_POR_ORCAMENTO);
    } else {
      // Criado do zero: exige pelo menos o nome do cliente
      if (!req.body.nome || !req.body.nome.trim()) {
        return res.status(400).json({ erro: 'O nome do cliente é obrigatório.' });
      }
      dados.nome = req.body.nome.trim();
      dados.nomeFestejado = req.body.nomeFestejado || undefined;
      dados.email = req.body.email || undefined;
      dados.telefone = req.body.telefone || undefined;
      dados.tipoEvento = req.body.tipoEvento || undefined;
      dados.dataEvento = req.body.dataEvento || undefined;
      dados.localEvento = req.body.localEvento || undefined;
      dados.numeroConvidados = Number(req.body.numeroConvidados) || undefined;
      dados.versao = String(req.body.versao || '').trim() || undefined;
      dados.imagens = limparImagens(req.body.imagens) || [];
    }

    // Notas e fotografias internas (só para a equipa)
    if (req.body.notasInternas) dados.notasInternas = textoCurto(req.body.notasInternas, 4000);
    const fotosInternas = limparImagens(req.body.fotosInternas);
    if (fotosInternas) dados.fotosInternas = fotosInternas;
    dados.historico = [{ estado: 'novo', por: req.admin.username }];

    // Página do evento / flores (valem para os dois modos de criação)
    if (req.body.tema) dados.tema = textoCurto(req.body.tema, 120);
    if (req.body.palavrasChave) dados.palavrasChave = textoCurto(req.body.palavrasChave, 200);
    if (req.body.flores) dados.flores = textoCurto(req.body.flores, 400);
    const paleta = limparPaleta(req.body.paleta);
    if (paleta) dados.paleta = paleta;
    const imagensFlores = limparImagens(req.body.imagensFlores);
    if (imagensFlores) dados.imagensFlores = imagensFlores;

    const orcamento = await Orcamento.create(dados);
    res.status(201).json(orcamento);
  } catch (erro) {
    console.error('Erro ao criar orçamento:', erro);
    res.status(400).json({ erro: 'Não foi possível criar o orçamento.' });
  }
});

// GET /api/orcamentos — lista todos os orçamentos (filtro opcional por status)
router.get('/', async (req, res) => {
  try {
    const filtro = {};
    if (req.query.status) filtro.status = req.query.status;
    if (req.query.quoteRequestId) filtro.quoteRequestId = req.query.quoteRequestId;

    // Sem as imagens (em base64 pesam muito) — a lista não as usa; o editor pede o orçamento completo.
    const orcamentos = await Orcamento.find(filtro).select('-imagens -imagensFlores -fotosInternas').sort({ createdAt: -1 });
    res.json(orcamentos);
  } catch (erro) {
    console.error('Erro ao listar orçamentos:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os orçamentos.' });
  }
});

// GET /api/orcamentos/base — o catálogo De Cheio (secções, itens e preços) + valor base e notas padrão.
// Tem de vir antes de "/:id" para o Express não confundir "base" com um ID.
router.get('/base', async (req, res) => {
  try {
    // Junta a cada item o endereço da sua foto (se tiver). O "v" muda quando a foto é trocada,
    // para o navegador não mostrar a antiga.
    const fotos = await CatalogoFoto.find({}, 'chave updatedAt');
    const versoes = new Map(fotos.map((f) => [f.chave, f.updatedAt.getTime()]));
    const secoes = orcamentoBase.secoes.map((secao) => ({
      ...secao,
      itens: secao.itens.map((item) => ({
        ...item,
        foto: versoes.has(item.chave)
          ? `/api/orcamentos/catalogo-fotos/${item.chave}?v=${versoes.get(item.chave)}`
          : undefined,
      })),
    }));
    res.json({ ...orcamentoBase, secoes });
  } catch (erro) {
    console.error('Erro ao ler o catálogo:', erro);
    res.json(orcamentoBase); // sem fotos, mas o catálogo continua a funcionar
  }
});

// ---------- Fotos do catálogo ----------
const CHAVES_DO_CATALOGO = new Set(orcamentoBase.secoes.flatMap((s) => s.itens.map((i) => i.chave)));
const MAX_FOTO_CATALOGO_BYTES = 2 * 1024 * 1024; // 2MB já descodificada

// GET /api/orcamentos/catalogo-fotos/:chave — devolve a imagem
router.get('/catalogo-fotos/:chave', async (req, res) => {
  try {
    const foto = await CatalogoFoto.findOne({ chave: req.params.chave });
    if (!foto) return res.status(404).end();
    res.set('Content-Type', foto.mime);
    res.set('Cache-Control', 'private, max-age=3600');
    res.send(foto.dados);
  } catch (erro) {
    res.status(400).end();
  }
});

// PUT /api/orcamentos/catalogo-fotos/:chave — põe ou troca a foto de uma opção
router.put('/catalogo-fotos/:chave', async (req, res) => {
  try {
    const { chave } = req.params;
    if (!CHAVES_DO_CATALOGO.has(chave)) return res.status(404).json({ erro: 'Item de catálogo desconhecido.' });

    const partes = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(req.body.imagem || ''));
    if (!partes) return res.status(400).json({ erro: 'Imagem inválida.' });
    const dados = Buffer.from(partes[2], 'base64');
    if (!dados.length || dados.length > MAX_FOTO_CATALOGO_BYTES) {
      return res.status(400).json({ erro: 'A imagem é demasiado grande (máx. 2 MB).' });
    }

    const foto = await CatalogoFoto.findOneAndUpdate(
      { chave },
      { chave, mime: partes[1], dados },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    res.json({ sucesso: true, foto: `/api/orcamentos/catalogo-fotos/${chave}?v=${foto.updatedAt.getTime()}` });
  } catch (erro) {
    console.error('Erro ao guardar foto do catálogo:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar a foto.' });
  }
});

// DELETE /api/orcamentos/catalogo-fotos/:chave — tira a foto de uma opção
router.delete('/catalogo-fotos/:chave', async (req, res) => {
  try {
    await CatalogoFoto.deleteOne({ chave: req.params.chave });
    res.json({ sucesso: true });
  } catch (erro) {
    res.status(500).json({ erro: 'Não foi possível apagar a foto.' });
  }
});

// GET /api/orcamentos/:id — um orçamento específico
router.get('/:id', async (req, res) => {
  try {
    const orcamento = await Orcamento.findById(req.params.id);
    if (!orcamento) return res.status(404).json({ erro: 'Orçamento não encontrado.' });
    res.json(orcamento);
  } catch (erro) {
    res.status(400).json({ erro: 'Orçamento inválido.' });
  }
});

// PATCH /api/orcamentos/:id — edita um orçamento (dados do cliente, itens, notas, estado...)
router.patch('/:id', async (req, res) => {
  try {
    const CAMPOS_SIMPLES = [
      'nome',
      'nomeFestejado',
      'email',
      'telefone',
      'tipoEvento',
      'dataEvento',
      'localEvento',
      'numeroConvidados',
      'versao',
      'notas',
      'validoAte',
      'desconto',
      'status',
      'notasInternas',
    ];

    const alteracoes = {};
    for (const campo of CAMPOS_SIMPLES) {
      if (Object.prototype.hasOwnProperty.call(req.body, campo)) {
        alteracoes[campo] = req.body[campo];
      }
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'itens')) {
      alteracoes.itens = limparItens(req.body.itens);
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'imagens')) {
      const imagens = limparImagens(req.body.imagens);
      if (imagens === undefined) {
        return res.status(400).json({ erro: 'Lista de imagens inválida.' });
      }
      alteracoes.imagens = imagens;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'fotosInternas')) {
      const fotosInternas = limparImagens(req.body.fotosInternas);
      if (fotosInternas === undefined) return res.status(400).json({ erro: 'Lista de fotografias inválida.' });
      alteracoes.fotosInternas = fotosInternas;
    }
    if (alteracoes.notasInternas !== undefined) alteracoes.notasInternas = textoCurto(alteracoes.notasInternas, 4000);
    if (Object.prototype.hasOwnProperty.call(req.body, 'tema')) alteracoes.tema = textoCurto(req.body.tema, 120);
    if (Object.prototype.hasOwnProperty.call(req.body, 'palavrasChave')) alteracoes.palavrasChave = textoCurto(req.body.palavrasChave, 200);
    if (Object.prototype.hasOwnProperty.call(req.body, 'flores')) alteracoes.flores = textoCurto(req.body.flores, 400);
    if (Object.prototype.hasOwnProperty.call(req.body, 'paleta')) {
      const paleta = limparPaleta(req.body.paleta);
      if (paleta === undefined) return res.status(400).json({ erro: 'Paleta inválida.' });
      alteracoes.paleta = paleta;
    }
    if (Object.prototype.hasOwnProperty.call(req.body, 'imagensFlores')) {
      const imagensFlores = limparImagens(req.body.imagensFlores);
      if (imagensFlores === undefined) return res.status(400).json({ erro: 'Lista de imagens inválida.' });
      alteracoes.imagensFlores = imagensFlores;
    }
    if (alteracoes.dataEvento === '') alteracoes.dataEvento = null;
    if (alteracoes.validoAte === '') alteracoes.validoAte = null;
    if (alteracoes.numeroConvidados === '' || alteracoes.numeroConvidados === 0) alteracoes.numeroConvidados = null;
    if (alteracoes.versao !== undefined && !String(alteracoes.versao).trim()) alteracoes.versao = 'V00';
    if (alteracoes.status && !ESTADOS_ORCAMENTO.includes(alteracoes.status)) {
      return res.status(400).json({ erro: 'Estado inválido.' });
    }
    if (alteracoes.nome !== undefined && !String(alteracoes.nome).trim()) {
      return res.status(400).json({ erro: 'O nome não pode ficar vazio.' });
    }

    const atualizacao = { $set: alteracoes };
    if (alteracoes.status) {
      // Só entra no histórico quando o estado mudou mesmo
      const antes = await Orcamento.findById(req.params.id).select('status');
      if (antes && antes.status !== alteracoes.status) {
        atualizacao.$push = { historico: { estado: alteracoes.status, por: req.admin.username, em: new Date() } };
      }
    }

    const orcamento = await Orcamento.findByIdAndUpdate(req.params.id, atualizacao, {
      new: true,
      runValidators: true,
    });
    if (!orcamento) return res.status(404).json({ erro: 'Orçamento não encontrado.' });

    res.json(orcamento);
  } catch (erro) {
    console.error('Erro ao editar orçamento:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar as alterações.' });
  }
});

// POST /api/orcamentos/:id/enviar-email — envia o orçamento ao cliente por email (resumo com os
// itens, o total e as condições) e passa-o a "enviado". Corpo opcional: { mensagem }.
router.post('/:id/enviar-email', async (req, res) => {
  try {
    const orcamento = await Orcamento.findById(req.params.id).select('-imagens -imagensFlores -fotosInternas');
    if (!orcamento) return res.status(404).json({ erro: 'Orçamento não encontrado.' });
    if (!orcamento.email) return res.status(400).json({ erro: 'Este orçamento não tem email do cliente. Preenche o email e guarda primeiro.' });
    if (!orcamento.itens.length) return res.status(400).json({ erro: 'O orçamento não tem itens. Adiciona pelo menos um antes de enviar.' });
    if (!process.env.RESEND_API_KEY) {
      return res.status(503).json({ erro: 'O envio de emails ainda não está configurado (falta a RESEND_API_KEY no Render).' });
    }

    const euros = (n) => `${(Number(n) || 0).toFixed(2).replace('.', ',')} €`;
    const quebras = (texto) => escaparHtml(texto).replace(/\n/g, '<br>');
    const linhas = orcamento.itens.map((item) => `<tr>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;">${escaparHtml(item.descricao)}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:center;">${item.quantidade}</td>
      <td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right;">${euros(item.quantidade * item.precoUnitario)}</td>
    </tr>`).join('');
    const desconto = orcamento.desconto > 0
      ? `<tr><td colspan="2" style="padding:6px 8px;text-align:right;">Desconto</td><td style="padding:6px 8px;text-align:right;">−${euros(orcamento.desconto)}</td></tr>`
      : '';
    const mensagem = String(req.body.mensagem || '').trim().slice(0, 1500)
      || 'Obrigada pelo seu pedido! Segue abaixo a nossa proposta de orçamento.';
    const validade = orcamento.validoAte ? `<p style="margin:14px 0 0;">Proposta válida até ${new Date(orcamento.validoAte).toLocaleDateString('pt-PT')}.</p>` : '';
    const condicoes = orcamento.notas ? `<p style="margin:18px 0 0;font-size:13px;color:#555;">${quebras(orcamento.notas)}</p>` : '';
    const sobre = [orcamento.tipoEvento, orcamento.dataEvento ? new Date(orcamento.dataEvento).toLocaleDateString('pt-PT') : null, orcamento.localEvento].filter(Boolean).join(' · ');

    const html = `<div style="font-family:Georgia,serif;color:#2b2b2b;max-width:560px;margin:0 auto;padding:24px;">
      <h2 style="margin:0 0 6px;color:#8a2e3b;">A sua proposta de orçamento</h2>
      ${sobre ? `<p style="margin:0 0 18px;color:#888;font-size:13px;">${escaparHtml(sobre)}</p>` : ''}
      <p style="margin:0 0 14px;line-height:1.5;">Olá ${escaparHtml(orcamento.nome)},</p>
      <p style="margin:0 0 18px;line-height:1.5;">${quebras(mensagem)}</p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <thead><tr style="text-align:left;color:#888;font-size:12px;"><th style="padding:6px 8px;">Item</th><th style="padding:6px 8px;text-align:center;">Qtd.</th><th style="padding:6px 8px;text-align:right;">Valor</th></tr></thead>
        <tbody>${linhas}${desconto}
          <tr><td colspan="2" style="padding:10px 8px;text-align:right;font-weight:bold;">Total</td><td style="padding:10px 8px;text-align:right;font-weight:bold;color:#8a2e3b;">${euros(orcamento.calcularTotal())}</td></tr>
        </tbody>
      </table>
      ${validade}${condicoes}
      <p style="margin:28px 0 0;font-size:12px;color:#888;">DecoraçãoCheio</p>
    </div>`;

    const enviado = await enviarEmail({
      para: orcamento.email,
      assunto: `Proposta de orçamento — ${orcamento.tipoEvento || 'o seu evento'}`,
      html,
    });
    if (!enviado) {
      return res.status(502).json({ erro: 'O email não foi enviado. Confirma a configuração do envio de emails (Resend) e tenta novamente.' });
    }

    const atualizacao = { $set: { enviadoEm: new Date(), enviadoPara: orcamento.email } };
    // Só avança o estado se ainda estava a ser preparado; não mexe em aceite/recusado/concluido.
    if (['novo', 'em_analise'].includes(orcamento.status)) {
      atualizacao.$set.status = 'enviado';
      atualizacao.$push = { historico: { estado: 'enviado', por: req.admin.username, em: new Date() } };
    }
    const atualizado = await Orcamento.findByIdAndUpdate(req.params.id, atualizacao, { new: true });
    res.json(atualizado);
  } catch (erro) {
    console.error('Erro ao enviar orçamento por email:', erro);
    res.status(500).json({ erro: 'Não foi possível enviar o orçamento.' });
  }
});

// POST /api/orcamentos/:id/converter-evento — cria o evento a partir de um orçamento aceite.
router.post('/:id/converter-evento', async (req, res) => {
  try {
    const orcamento = await Orcamento.findById(req.params.id).select('-imagens -imagensFlores -fotosInternas');
    if (!orcamento) return res.status(404).json({ erro: 'Orçamento não encontrado.' });
    if (!['enviado', 'aceite', 'concluido'].includes(orcamento.status)) {
      return res.status(400).json({ erro: 'Envia primeiro o orçamento ao cliente (ou marca-o como "Aceite") para o poderes tornar em evento.' });
    }
    if (orcamento.eventoId) {
      return res.status(409).json({ erro: 'Este orçamento já foi convertido em evento.', eventoId: orcamento.eventoId });
    }

    const evento = await Evento.create({
      orcamentoId: orcamento._id,
      quoteRequestId: orcamento.quoteRequestId,
      nome: orcamento.nome,
      nomeFestejado: orcamento.nomeFestejado,
      email: orcamento.email,
      telefone: orcamento.telefone,
      tipoEvento: orcamento.tipoEvento,
      dataEvento: orcamento.dataEvento,
      localEvento: orcamento.localEvento,
      numeroConvidados: orcamento.numeroConvidados,
      valorTotal: orcamento.calcularTotal(),
      criadoPor: req.admin.username,
    });
    // Tornar em evento quer dizer que o cliente aceitou: o orçamento passa a "Aceite" (fica no histórico)
    const passaAAceite = orcamento.status === 'enviado';
    const atualizado = await Orcamento.findByIdAndUpdate(
      req.params.id,
      {
        $set: { eventoId: evento._id, ...(passaAAceite ? { status: 'aceite' } : {}) },
        ...(passaAAceite ? { $push: { historico: { estado: 'aceite', por: req.admin.username, em: new Date() } } } : {}),
      },
      { new: true }
    );
    // Avisa logo se o evento fica no mesmo dia que outro
    let conflitos = [];
    if (evento.dataEvento) {
      const doDia = await Evento.find({ estado: { $ne: 'cancelado' }, dataEvento: evento.dataEvento }).select('nome dataEvento horaMontagem horaInicio horaFim estado equipa').lean();
      conflitos = calcularConflitos(doDia).get(String(evento._id)) || [];
    }
    res.status(201).json({ orcamento: atualizado, evento, conflitos });
  } catch (erro) {
    console.error('Erro ao converter orçamento em evento:', erro);
    res.status(500).json({ erro: 'Não foi possível converter em evento.' });
  }
});

// DELETE /api/orcamentos/:id — apaga um orçamento
router.delete('/:id', async (req, res) => {
  try {
    const orcamento = await Orcamento.findByIdAndDelete(req.params.id);
    if (!orcamento) return res.status(404).json({ erro: 'Orçamento não encontrado.' });
    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao apagar orçamento:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar o orçamento.' });
  }
});

module.exports = router;
});

// ===== routes/parceiros ================================================================
__define('routes/parceiros', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const Parceiro = require('../models/Parceiro');
const { requireAdmin } = require('./adminAuth');

// Só imagens em base64 (nada de data:text/html). SVG fica de fora: ao ser mostrado numa <img>
// não executa scripts, mas é mais seguro aceitar apenas formatos de imagem normais.
const LOGO_VALIDO = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const LOGO_MAX_CHARS = 2_000_000; // ~1,5 MB de imagem — o painel já reduz o logótipo antes de enviar

// GET /api/parceiros — lista os parceiros para a página inicial. Pública.
router.get('/', async (req, res) => {
  try {
    const parceiros = await Parceiro.find().sort({ createdAt: 1 });
    res.json(parceiros);
  } catch (erro) {
    console.error('Erro ao listar parceiros:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os parceiros.' });
  }
});

// POST /api/parceiros — adiciona um parceiro (nome + logótipo + link opcional).
router.post('/', requireAdmin, async (req, res) => {
  try {
    const { nome, logo, link } = req.body;

    if (!nome || !nome.trim()) {
      return res.status(400).json({ erro: 'Indica o nome do parceiro.' });
    }
    if (!logo || typeof logo !== 'string' || logo.length > LOGO_MAX_CHARS || !LOGO_VALIDO.test(logo)) {
      return res.status(400).json({ erro: 'Escolhe um logótipo válido (PNG, JPG, WebP ou GIF).' });
    }

    let ligacao = (link || '').trim();
    if (ligacao) {
      if (!/^https?:\/\//i.test(ligacao)) ligacao = 'https://' + ligacao;
      try { new URL(ligacao); } catch { return res.status(400).json({ erro: 'O link não é válido.' }); }
    }

    const parceiro = await Parceiro.create({ nome: nome.trim(), logo, link: ligacao || undefined });
    res.status(201).json(parceiro);
  } catch (erro) {
    console.error('Erro ao criar parceiro:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar o parceiro.' });
  }
});

// DELETE /api/parceiros/:id — remove um parceiro.
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const parceiro = await Parceiro.findByIdAndDelete(req.params.id);
    if (!parceiro) return res.status(404).json({ erro: 'Parceiro não encontrado.' });
    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao apagar parceiro:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar o parceiro.' });
  }
});

module.exports = router;
});

// ===== routes/quotes ===================================================================
__define('routes/quotes', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const QuoteRequest = require('../models/QuoteRequest');
const { requireUser } = require('./auth');
const { requireAdmin, adminOpcional } = require('./adminAuth');
const notificacoes = require('../services/notificacoes');
const checklistBase = require('../config/checklistBase');

// Limites simples para as imagens enviadas em base64 (o frontend já as comprime antes de
// enviar, isto é só uma rede de segurança do lado do servidor).
const MAX_IMAGENS_POR_PEDIDO = 5;
const MAX_TAMANHO_IMAGEM_BYTES = 4 * 1024 * 1024; // 4MB por imagem, já em base64

function imagemValida(dataUrl) {
  return typeof dataUrl === 'string' && dataUrl.startsWith('data:image/') && dataUrl.length <= MAX_TAMANHO_IMAGEM_BYTES;
}

// Mensagem automática que aparece na conversa assim que o pedido é criado.
// A frase do aviso por email só entra se os emails aos clientes estiverem mesmo ativos
// (EMAIL_CLIENTES=true e RESEND_API_KEY definida) — para nunca prometer algo que não vai acontecer.
function mensagemBoasVindas() {
  const avisoPorEmail = process.env.EMAIL_CLIENTES === 'true' && process.env.RESEND_API_KEY
    ? ' Será avisado(a) por email assim que respondermos.'
    : '';
  return 'Olá e bem-vindo(a)! 💛 Recebemos o seu pedido de orçamento. '
    + 'Aguarde um pouco: a nossa equipa irá responder o mais rápido possível, mas pode demorar mais do que 1 dia.'
    + avisoPorEmail
    + ' Entretanto, pode acrescentar mais ideias ou imagens de inspiração aqui na conversa.';
}

// POST /api/quotes — cliente envia um novo pedido de orçamento pelo site
// (requireUser: é obrigatório ter sessão iniciada — assim o pedido fica sempre ligado
// à conta da pessoa e ela consegue acompanhar tudo em "Os meus orçamentos")
const ORIGENS_PEDIDO = ['instagram', 'google', 'facebook', 'tiktok', 'recomendacao', 'outro'];
router.post('/', requireUser, async (req, res) => {
  try {
    const { nome, nomeFestejado, email, telefone, tipoEvento, dataEvento, localEvento, numeroConvidados, mensagem, imagens } = req.body;
    const origem = ORIGENS_PEDIDO.includes(req.body.origem) ? req.body.origem : undefined;

    if (!nome || !email || !tipoEvento || !mensagem || !String(mensagem).trim()) {
      return res.status(400).json({ erro: 'Faltam campos obrigatórios (nome, email, tipo de evento, a sua ideia).' });
    }

    let imagensInspiracao = [];
    if (imagens !== undefined) {
      if (!Array.isArray(imagens) || imagens.length > MAX_IMAGENS_POR_PEDIDO) {
        return res.status(400).json({ erro: `Só pode enviar até ${MAX_IMAGENS_POR_PEDIDO} imagens.` });
      }
      if (!imagens.every(imagemValida)) {
        return res.status(400).json({ erro: 'Uma das imagens é inválida ou demasiado grande.' });
      }
      imagensInspiracao = imagens;
    }

    const novoPedido = await QuoteRequest.create({
      userId: req.user.id,
      nome,
      nomeFestejado: nomeFestejado || undefined,
      email,
      telefone,
      tipoEvento,
      dataEvento: dataEvento || undefined,
      localEvento: localEvento || undefined,
      numeroConvidados: numeroConvidados || undefined,
      mensagem,
      origem,
      imagensInspiracao,
      // Mensagem automática de boas-vindas: aparece logo que o cliente abre a conversa.
      // Não altera o estado do pedido (continua "não respondido" até a equipa responder).
      mensagens: [
        {
          autor: 'admin',
          texto: mensagemBoasVindas(),
          enviadoPor: 'Equipa DecoraçãoCheio',
        },
      ],
    });

    notificacoes.avisarEquipaNovoPedido(novoPedido); // sem await: não atrasa a resposta ao cliente

    res.status(201).json({ sucesso: true, pedido: novoPedido });
  } catch (erro) {
    console.error('Erro ao criar pedido de orçamento:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar o pedido. Tenta novamente.' });
  }
});

// GET /api/quotes — lista pedidos (usado pelo admin). Protegido pela chave de admin.
// Aceita filtros opcionais por query string: ?status=em_andamento&tipoEvento=Casamento
router.get('/', requireAdmin, async (req, res) => {
  try {
    const filtro = {};
    if (req.query.status) filtro.status = req.query.status;
    if (req.query.tipoEvento) filtro.tipoEvento = req.query.tipoEvento;
    if (req.query.fechado === 'true') filtro.fechado = true;
    if (req.query.fechado === 'false') filtro.fechado = false;

    const pedidos = await QuoteRequest.find(filtro).sort({ createdAt: -1 });
    res.json(pedidos);
  } catch (erro) {
    console.error('Erro ao listar pedidos:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os pedidos.' });
  }
});

// GET /api/quotes/minhas — lista os orçamentos da pessoa com sessão iniciada.
// Tem de vir antes de "/:id" para o Express não confundir "minhas" com um ID de pedido.
router.get('/minhas', requireUser, async (req, res) => {
  try {
    const filtro = { userId: req.user.id };
    if (req.query.fechado === 'true') filtro.fechado = true;
    if (req.query.fechado === 'false') filtro.fechado = false;

    const pedidos = await QuoteRequest.find(filtro).sort({ updatedAt: -1 });
    res.json(pedidos);
  } catch (erro) {
    console.error('Erro ao listar os meus orçamentos:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os seus orçamentos.' });
  }
});

// GET /api/quotes/:id — um pedido específico, com as mensagens.
// Sem chave de admin de propósito: é assim que o CLIENTE acede à sua própria conversa,
// através do link único que recebe depois de submeter o pedido (ex: /pedido.html?id=...).
router.get('/:id', async (req, res) => {
  try {
    // A checklist é interna da equipa: só vai na resposta quando quem pede tem sessão de admin
    const consulta = QuoteRequest.findById(req.params.id);
    if (adminOpcional(req)) consulta.select('+checklist');
    const pedido = await consulta;
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    // A página da conversa pede isto a cada 5s com ?viewer=cliente ou ?viewer=admin —
    // é assim que sabemos que alguém tem a conversa aberta (e não lhe mandamos email).
    if (req.query.viewer === 'cliente' || req.query.viewer === 'admin') {
      notificacoes.registarPresenca(req.params.id, req.query.viewer);
    }

    res.json(pedido);
  } catch (erro) {
    res.status(400).json({ erro: 'Link inválido.' });
  }
});

// POST /api/quotes/:id/messages/cliente — o CLIENTE envia uma mensagem no chat do seu pedido
router.post('/:id/messages/cliente', async (req, res) => {
  try {
    const { texto, imagem } = req.body;
    const textoLimpo = (texto || '').trim();
    if (!textoLimpo && !imagem) return res.status(400).json({ erro: 'Escreva uma mensagem ou anexe uma imagem.' });
    if (imagem && !imagemValida(imagem)) return res.status(400).json({ erro: 'A imagem é inválida ou demasiado grande.' });

    const pedido = await QuoteRequest.findById(req.params.id);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    if (pedido.fechado) {
      return res.status(409).json({ erro: 'Esta conversa está fechada. Reabra-a para poder enviar mais mensagens.' });
    }

    pedido.mensagens.push({ autor: 'cliente', texto: textoLimpo, imagem: imagem || undefined });
    await pedido.save();

    notificacoes.avisarEquipaMensagemCliente(pedido, textoLimpo, Boolean(imagem));

    res.status(201).json(pedido);
  } catch (erro) {
    console.error('Erro ao enviar mensagem do cliente:', erro);
    res.status(400).json({ erro: 'Não foi possível enviar a mensagem.' });
  }
});

// POST /api/quotes/:id/messages/admin — TU respondes no chat de um pedido. Protegido pela chave de admin.
router.post('/:id/messages/admin', requireAdmin, async (req, res) => {
  try {
    const { texto, imagem } = req.body;
    const textoLimpo = (texto || '').trim();
    if (!textoLimpo && !imagem) return res.status(400).json({ erro: 'Escreva uma mensagem ou anexe uma imagem.' });
    if (imagem && !imagemValida(imagem)) return res.status(400).json({ erro: 'A imagem é inválida ou demasiado grande.' });

    const pedido = await QuoteRequest.findById(req.params.id);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    if (pedido.fechado) {
      return res.status(409).json({ erro: 'Esta conversa está fechada. Reabra-a para poder responder.' });
    }

    pedido.mensagens.push({ autor: 'admin', texto: textoLimpo, imagem: imagem || undefined, enviadoPor: req.admin.username });

    // Assim que respondes pela primeira vez, o estado passa automaticamente para "em andamento"
    if (pedido.status === 'nao_respondido') {
      pedido.status = 'em_andamento';
    }

    await pedido.save();

    notificacoes.avisarClienteResposta(pedido, textoLimpo);

    res.status(201).json(pedido);
  } catch (erro) {
    console.error('Erro ao enviar mensagem do admin:', erro);
    res.status(400).json({ erro: 'Não foi possível enviar a mensagem.' });
  }
});

// PATCH /api/quotes/:id/status — muda o estado de um pedido (vai ganhar uma interface própria na Fase 3)
router.patch('/:id/status', requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['nao_respondido', 'em_andamento', 'concluido'].includes(status)) {
      return res.status(400).json({ erro: 'Estado inválido.' });
    }
    const pedido = await QuoteRequest.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    res.json(pedido);
  } catch (erro) {
    res.status(400).json({ erro: 'Não foi possível atualizar o estado.' });
  }
});

// PATCH /api/quotes/:id/fechar — fecha a conversa (passa para o separador "Fechadas",
// nada é apagado). Sem chave de admin de propósito: tal como as mensagens, tanto o
// cliente (pelo link/pedido.html) como o admin podem fechar a conversa.
router.patch('/:id/fechar', async (req, res) => {
  try {
    const pedido = await QuoteRequest.findById(req.params.id);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    pedido.fechado = true;
    pedido.fechadoEm = new Date();
    await pedido.save();

    notificacoes.pedirAvaliacaoCliente(pedido); // não espera: se o email falhar, fechar continua a funcionar
    res.json(pedido);
  } catch (erro) {
    res.status(400).json({ erro: 'Não foi possível fechar a conversa.' });
  }
});

// PATCH /api/quotes/:id/reabrir — reabre uma conversa fechada, para qualquer um dos
// dois lados poder continuar a falar se precisar de mais alguma coisa.
router.patch('/:id/reabrir', async (req, res) => {
  try {
    const pedido = await QuoteRequest.findById(req.params.id);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    pedido.fechado = false;
    pedido.fechadoEm = undefined;
    await pedido.save();

    res.json(pedido);
  } catch (erro) {
    res.status(400).json({ erro: 'Não foi possível reabrir a conversa.' });
  }
});

// PATCH /api/quotes/:id — o admin edita os dados do pedido (nome, contactos, data, orçamento, etc.)
// Só os campos enviados são atualizados; o resto do pedido (mensagens, status, fechado...) não é tocado.
router.patch('/:id', requireAdmin, async (req, res) => {
  try {
    const CAMPOS_EDITAVEIS = [
      'nome',
      'nomeFestejado',
      'email',
      'telefone',
      'tipoEvento',
      'dataEvento',
      'localEvento',
      'numeroConvidados',
      'mensagem',
      'origem',
    ];

    const alteracoes = {};
    for (const campo of CAMPOS_EDITAVEIS) {
      if (Object.prototype.hasOwnProperty.call(req.body, campo)) {
        alteracoes[campo] = req.body[campo];
      }
    }

    if (alteracoes.nome !== undefined && !alteracoes.nome.trim()) {
      return res.status(400).json({ erro: 'O nome não pode ficar vazio.' });
    }
    if (alteracoes.email !== undefined && !alteracoes.email.trim()) {
      return res.status(400).json({ erro: 'O email não pode ficar vazio.' });
    }
    if (alteracoes.dataEvento === '') alteracoes.dataEvento = null;
    if (alteracoes.numeroConvidados === '') alteracoes.numeroConvidados = null;
    if (alteracoes.origem !== undefined && !ORIGENS_PEDIDO.includes(alteracoes.origem)) alteracoes.origem = null;

    const pedido = await QuoteRequest.findByIdAndUpdate(req.params.id, alteracoes, {
      new: true,
      runValidators: true,
    });
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    res.json(pedido);
  } catch (erro) {
    console.error('Erro ao editar pedido:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar as alterações.' });
  }
});

// ---------- Checklist do evento (só admin) ----------
// Lista de tarefas interna de cada pedido/evento. Todas as rotas respondem só com { checklist }.
// Usam-se atualizações atómicas ($push / $set / $pull) para duas pessoas da equipa poderem marcar
// tarefas ao mesmo tempo sem se pisarem, e `timestamps: false` para marcar uma tarefa não mexer na
// data de "última atividade" do pedido (é ela que ordena a lista "Os meus orçamentos" do cliente).
const MAX_TAREFAS_CHECKLIST = 60;
const MAX_TEXTO_TAREFA = 200;

// POST /api/quotes/:id/checklist — acrescenta uma tarefa
router.post('/:id/checklist', requireAdmin, async (req, res) => {
  try {
    const texto = String(req.body.texto || '').trim().slice(0, MAX_TEXTO_TAREFA);
    if (!texto) return res.status(400).json({ erro: 'Escreve a tarefa.' });

    const atual = await QuoteRequest.findById(req.params.id).select('+checklist');
    if (!atual) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    if ((atual.checklist || []).length >= MAX_TAREFAS_CHECKLIST) {
      return res.status(400).json({ erro: `A lista já tem o máximo de ${MAX_TAREFAS_CHECKLIST} tarefas.` });
    }

    const pedido = await QuoteRequest.findByIdAndUpdate(
      req.params.id,
      { $push: { checklist: { texto } } },
      { new: true, timestamps: false }
    ).select('+checklist');
    res.status(201).json({ checklist: pedido.checklist });
  } catch (erro) {
    console.error('Erro ao acrescentar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível acrescentar a tarefa.' });
  }
});

// POST /api/quotes/:id/checklist/base — põe a lista base do tipo de evento (config/checklistBase).
// Não repete tarefas que já lá estejam, por isso é seguro carregar duas vezes.
router.post('/:id/checklist/base', requireAdmin, async (req, res) => {
  try {
    const atual = await QuoteRequest.findById(req.params.id).select('+checklist');
    if (!atual) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    const existentes = atual.checklist || [];
    const jaTem = new Set(existentes.map((tarefa) => tarefa.texto.toLowerCase()));
    const novas = checklistBase
      .listaPara(atual.tipoEvento)
      .filter((texto) => !jaTem.has(texto.toLowerCase()))
      .slice(0, MAX_TAREFAS_CHECKLIST - existentes.length);
    if (!novas.length) return res.json({ checklist: existentes });

    const pedido = await QuoteRequest.findByIdAndUpdate(
      req.params.id,
      { $push: { checklist: { $each: novas.map((texto) => ({ texto })) } } },
      { new: true, timestamps: false }
    ).select('+checklist');
    res.status(201).json({ checklist: pedido.checklist });
  } catch (erro) {
    console.error('Erro ao criar a lista base:', erro);
    res.status(400).json({ erro: 'Não foi possível criar a lista base.' });
  }
});

// PATCH /api/quotes/:id/checklist/:itemId — marca (ou desmarca) uma tarefa como feita,
// guardando quem a marcou e quando.
router.patch('/:id/checklist/:itemId', requireAdmin, async (req, res) => {
  try {
    if (typeof req.body.feito !== 'boolean') {
      return res.status(400).json({ erro: 'Indica se a tarefa está feita ou não.' });
    }
    const feito = req.body.feito;

    const pedido = await QuoteRequest.findOneAndUpdate(
      { _id: req.params.id, 'checklist._id': req.params.itemId },
      {
        $set: {
          'checklist.$.feito': feito,
          'checklist.$.feitoPor': feito ? req.admin.username : null,
          'checklist.$.feitoEm': feito ? new Date() : null,
        },
      },
      { new: true, timestamps: false }
    ).select('+checklist');
    if (!pedido) return res.status(404).json({ erro: 'Tarefa não encontrada.' });

    res.json({ checklist: pedido.checklist });
  } catch (erro) {
    console.error('Erro ao atualizar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível atualizar a tarefa.' });
  }
});

// DELETE /api/quotes/:id/checklist/:itemId — apaga uma tarefa
router.delete('/:id/checklist/:itemId', requireAdmin, async (req, res) => {
  try {
    const pedido = await QuoteRequest.findByIdAndUpdate(
      req.params.id,
      { $pull: { checklist: { _id: req.params.itemId } } },
      { new: true, timestamps: false }
    ).select('+checklist');
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    res.json({ checklist: pedido.checklist });
  } catch (erro) {
    console.error('Erro ao apagar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar a tarefa.' });
  }
});

// DELETE /api/quotes/:id — apaga um pedido e a conversa para sempre. Além de exigir sessão de
// admin, o frontend pede sempre a palavra-passe do próprio admin outra vez neste caso específico
// (verificada em /api/admin/auth/verificar-senha antes de chegar aqui), como confirmação extra.
router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    const pedido = await QuoteRequest.findByIdAndDelete(req.params.id);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao apagar pedido:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar o pedido.' });
  }
});

module.exports = router;
});

// ===== routes/tarefas ==================================================================
__define('routes/tarefas', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Tarefa = require('../models/Tarefa');
const Evento = require('../models/Evento');
const { PRIORIDADES } = Tarefa;
const { requireAdmin } = require('./adminAuth');

router.use(requireAdmin);

const texto = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const CAMPOS_EVENTO = 'nome tipoEvento dataEvento estado';

// Devolve a tarefa com os dados básicos do evento (evento: null se não tiver ou se foi apagado)
function formatar(t) {
  const { eventoId, ...resto } = t;
  return { ...resto, eventoId: eventoId ? eventoId._id : null, evento: eventoId && eventoId.nome ? eventoId : null };
}
const carregar = (id) => Tarefa.findById(id).populate('eventoId', CAMPOS_EVENTO).lean();

// Converte o corpo do pedido nos campos da tarefa (só os que vieram). Devolve { dados } ou { erro }.
async function lerCampos(corpo) {
  const tem = (campo) => Object.prototype.hasOwnProperty.call(corpo, campo);
  const dados = {};

  if (tem('titulo')) {
    dados.titulo = texto(corpo.titulo, 200);
    if (!dados.titulo) return { erro: 'Escreve o que é preciso fazer.' };
  }
  if (tem('prazo')) {
    if (!corpo.prazo) dados.prazo = null;
    else {
      const d = new Date(corpo.prazo);
      if (Number.isNaN(d.getTime())) return { erro: 'O prazo não é uma data válida.' };
      dados.prazo = d;
    }
  }
  if (tem('prioridade')) {
    if (!PRIORIDADES.includes(corpo.prioridade)) return { erro: 'Prioridade inválida.' };
    dados.prioridade = corpo.prioridade;
  }
  if (tem('eventoId')) {
    if (!corpo.eventoId) dados.eventoId = null;
    else {
      if (!mongoose.isValidObjectId(corpo.eventoId) || !(await Evento.exists({ _id: corpo.eventoId }))) {
        return { erro: 'O evento escolhido já não existe.' };
      }
      dados.eventoId = corpo.eventoId;
    }
  }
  return { dados };
}

// GET /api/tarefas — todas as tarefas (a página filtra e ordena). ?eventoId= limita a um evento.
router.get('/', async (req, res) => {
  try {
    const filtro = {};
    if (req.query.eventoId) {
      if (!mongoose.isValidObjectId(req.query.eventoId)) return res.json([]);
      filtro.eventoId = req.query.eventoId;
    }
    const tarefas = await Tarefa.find(filtro).sort({ createdAt: -1 }).limit(1000).populate('eventoId', CAMPOS_EVENTO).lean();
    res.json(tarefas.map(formatar));
  } catch (erro) {
    console.error('Erro ao listar tarefas:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar as tarefas.' });
  }
});

// POST /api/tarefas — cria uma tarefa
router.post('/', async (req, res) => {
  try {
    const { dados, erro } = await lerCampos(req.body || {});
    if (erro) return res.status(400).json({ erro });
    if (!dados.titulo) return res.status(400).json({ erro: 'Escreve o que é preciso fazer.' });

    const nova = await Tarefa.create({ ...dados, criadoPor: req.admin && req.admin.username });
    res.status(201).json(formatar(await carregar(nova._id)));
  } catch (erro) {
    console.error('Erro ao criar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível criar a tarefa.' });
  }
});

// PATCH /api/tarefas/:id — edita campos e/ou marca como feita ({ feita: true|false })
router.patch('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    const corpo = req.body || {};
    const { dados, erro } = await lerCampos(corpo);
    if (erro) return res.status(400).json({ erro });

    if (typeof corpo.feita === 'boolean') {
      dados.feita = corpo.feita;
      dados.feitaEm = corpo.feita ? new Date() : null;
      dados.feitaPor = corpo.feita ? (req.admin && req.admin.username) || null : null;
    }
    if (!Object.keys(dados).length) return res.status(400).json({ erro: 'Nada para atualizar.' });

    const atualizada = await Tarefa.findByIdAndUpdate(req.params.id, { $set: dados }, { new: true, runValidators: true });
    if (!atualizada) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    res.json(formatar(await carregar(atualizada._id)));
  } catch (erro) {
    console.error('Erro ao atualizar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível atualizar a tarefa.' });
  }
});

// DELETE /api/tarefas/:id
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    const apagada = await Tarefa.findByIdAndDelete(req.params.id);
    if (!apagada) return res.status(404).json({ erro: 'Tarefa não encontrada.' });
    res.json({ ok: true });
  } catch (erro) {
    console.error('Erro ao apagar tarefa:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar a tarefa.' });
  }
});

module.exports = router;
});

// ===== routes/modelosMensagens =========================================================
__define('routes/modelosMensagens', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const ModeloMensagem = require('../models/ModeloMensagem');
const QuoteRequest = require('../models/QuoteRequest');
const { CAMPOS, MODELOS_BASE, valoresDoPedido, preencher } = require('../config/modelosMensagem');
const { requireAdmin } = require('./adminAuth');

router.use(requireAdmin);

const texto = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
const ordenados = () => ModeloMensagem.find().sort({ createdAt: 1, _id: 1 }).lean();

// Lê titulo/texto do pedido. Devolve { dados } ou { erro }. Com `parcial`, só valida o que veio.
function lerCampos(corpo, parcial) {
  const tem = (campo) => Object.prototype.hasOwnProperty.call(corpo, campo);
  const dados = {};
  if (!parcial || tem('titulo')) {
    dados.titulo = texto(corpo.titulo, 80);
    if (!dados.titulo) return { erro: 'Dá um nome ao modelo.' };
  }
  if (!parcial || tem('texto')) {
    dados.texto = texto(corpo.texto, 3000);
    if (!dados.texto) return { erro: 'Escreve a mensagem do modelo.' };
  }
  return { dados };
}

// GET /api/modelos-mensagens — os modelos e os campos que se podem usar neles
router.get('/', async (req, res) => {
  try {
    res.json({ modelos: await ordenados(), campos: CAMPOS });
  } catch (erro) {
    console.error('Erro ao listar modelos de mensagem:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar os modelos.' });
  }
});

// POST /api/modelos-mensagens — cria um modelo
router.post('/', async (req, res) => {
  try {
    const { dados, erro } = lerCampos(req.body || {}, false);
    if (erro) return res.status(400).json({ erro });
    const criado = await ModeloMensagem.create({ ...dados, criadoPor: req.admin && req.admin.username });
    res.status(201).json(criado);
  } catch (erro) {
    console.error('Erro ao criar modelo de mensagem:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar o modelo.' });
  }
});

// POST /api/modelos-mensagens/base — acrescenta os modelos de exemplo (sem repetir os que já existem)
router.post('/base', async (req, res) => {
  try {
    const existentes = await ModeloMensagem.find().select('titulo').lean();
    const jaTem = new Set(existentes.map((m) => m.titulo.toLowerCase()));
    const novos = MODELOS_BASE.filter((m) => !jaTem.has(m.titulo.toLowerCase()));
    if (novos.length) {
      await ModeloMensagem.insertMany(novos.map((m) => ({ ...m, criadoPor: req.admin && req.admin.username })), { ordered: true });
    }
    res.status(201).json({ modelos: await ordenados(), campos: CAMPOS });
  } catch (erro) {
    console.error('Erro ao criar modelos de exemplo:', erro);
    res.status(400).json({ erro: 'Não foi possível criar os modelos de exemplo.' });
  }
});

// POST /api/modelos-mensagens/:id/preencher  { pedidoId } — o texto do modelo com os dados do pedido
router.post('/:id/preencher', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Modelo não encontrado.' });
    const pedidoId = req.body && req.body.pedidoId;
    if (!mongoose.isValidObjectId(pedidoId)) return res.status(400).json({ erro: 'Pedido inválido.' });

    const [modelo, pedido] = await Promise.all([
      ModeloMensagem.findById(req.params.id).lean(),
      QuoteRequest.findById(pedidoId).select('nome nomeFestejado tipoEvento dataEvento localEvento numeroConvidados').lean(),
    ]);
    if (!modelo) return res.status(404).json({ erro: 'Modelo não encontrado.' });
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });

    res.json(preencher(modelo.texto, valoresDoPedido(pedido)));
  } catch (erro) {
    console.error('Erro ao preencher modelo de mensagem:', erro);
    res.status(400).json({ erro: 'Não foi possível usar o modelo.' });
  }
});

// PATCH /api/modelos-mensagens/:id — edita o nome e/ou o texto
router.patch('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Modelo não encontrado.' });
    const { dados, erro } = lerCampos(req.body || {}, true);
    if (erro) return res.status(400).json({ erro });
    if (!Object.keys(dados).length) return res.status(400).json({ erro: 'Nada para atualizar.' });

    const atualizado = await ModeloMensagem.findByIdAndUpdate(req.params.id, { $set: dados }, { new: true, runValidators: true });
    if (!atualizado) return res.status(404).json({ erro: 'Modelo não encontrado.' });
    res.json(atualizado);
  } catch (erro) {
    console.error('Erro ao atualizar modelo de mensagem:', erro);
    res.status(400).json({ erro: 'Não foi possível guardar o modelo.' });
  }
});

// DELETE /api/modelos-mensagens/:id
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ erro: 'Modelo não encontrado.' });
    const apagado = await ModeloMensagem.findByIdAndDelete(req.params.id);
    if (!apagado) return res.status(404).json({ erro: 'Modelo não encontrado.' });
    res.json({ ok: true });
  } catch (erro) {
    console.error('Erro ao apagar modelo de mensagem:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar o modelo.' });
  }
});

module.exports = router;
});

// ===== routes/pesquisa =================================================================
__define('routes/pesquisa', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const Cliente = require('../models/Cliente');
const Evento = require('../models/Evento');
const Orcamento = require('../models/Orcamento');
const QuoteRequest = require('../models/QuoteRequest');
const Decoracao = require('../models/Decoracao');
const { requireAdmin } = require('./adminAuth');

router.use(requireAdmin);

const POR_GRUPO = 15; // resultados mostrados por tipo (o total vem sempre)

// Os tipos que se podem pesquisar e os estados de cada um (a página usa isto para os filtros)
const TIPOS = [
  { chave: 'clientes', rotulo: 'Clientes', estados: [] },
  {
    chave: 'eventos', rotulo: 'Eventos',
    estados: [{ valor: 'agendado', rotulo: 'Agendado' }, { valor: 'realizado', rotulo: 'Realizado' }, { valor: 'cancelado', rotulo: 'Cancelado' }],
  },
  {
    chave: 'orcamentos', rotulo: 'Orçamentos',
    estados: [
      { valor: 'novo', rotulo: 'Novo' }, { valor: 'em_analise', rotulo: 'Em análise' }, { valor: 'enviado', rotulo: 'Enviado' },
      { valor: 'aceite', rotulo: 'Aceite' }, { valor: 'recusado', rotulo: 'Recusado' }, { valor: 'concluido', rotulo: 'Concluído' },
    ],
  },
  {
    chave: 'pedidos', rotulo: 'Pedidos',
    estados: [{ valor: 'nao_respondido', rotulo: 'Não respondido' }, { valor: 'em_andamento', rotulo: 'Em andamento' }, { valor: 'concluido', rotulo: 'Concluído' }],
  },
  { chave: 'materiais', rotulo: 'Materiais e decorações', estados: [] },
];
const rotuloEstado = (tipo, valor) => {
  const t = TIPOS.find((x) => x.chave === tipo);
  const e = t && t.estados.find((x) => x.valor === valor);
  return e ? e.rotulo : valor || '';
};

// Cada palavra pesquisada ignora maiúsculas e acentos ("joao" encontra "João", "cecilia" encontra "Cecília")
const VARIANTES = { a: 'aàáâãäAÀÁÂÃÄ', e: 'eèéêëEÈÉÊË', i: 'iìíîïIÌÍÎÏ', o: 'oòóôõöOÒÓÔÕÖ', u: 'uùúûüUÙÚÛÜ', c: 'cçCÇ', n: 'nñNÑ' };
function regexDaPalavra(palavra) {
  const simples = palavra.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const padrao = [...simples]
    .map((ch) => (VARIANTES[ch] ? `[${VARIANTES[ch]}]` : ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
    .join('');
  return new RegExp(padrao, 'i');
}

// Todas as palavras têm de aparecer, cada uma em pelo menos um dos campos
function condicaoTexto(palavras, campos) {
  return palavras.map((palavra) => {
    const rx = regexDaPalavra(palavra);
    return { $or: campos.map((campo) => ({ [campo]: rx })) };
  });
}

const dataValida = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T00:00:00Z`).getTime());
const dataCurta = (d) => (d ? new Date(d).toLocaleDateString('pt-PT', { timeZone: 'UTC' }) : '');
const euros = (n) => `${Math.round(n).toLocaleString('pt-PT')} €`;
const junta = (...partes) => partes.filter(Boolean).join(' · ');

function totalOrcamento(o) {
  const subtotal = (o.itens || []).reduce((t, i) => t + (i.quantidade || 0) * (i.precoUnitario || 0), 0);
  return Math.max(0, subtotal - (o.desconto || 0));
}

// Corre a consulta de um tipo: devolve { total, itens }
async function procurar(Modelo, filtro, ordem, campos, formatar) {
  const [total, docs] = await Promise.all([
    Modelo.countDocuments(filtro),
    Modelo.find(filtro).sort(ordem).limit(POR_GRUPO).select(campos).lean(),
  ]);
  return { total, itens: docs.map(formatar) };
}

// GET /api/pesquisa/filtros — os tipos e estados para os filtros da página
router.get('/filtros', (req, res) => res.json({ tipos: TIPOS }));

// GET /api/pesquisa?q=&tipo=&estado=&de=&ate=
//   q       palavras a procurar (nomes, emails, telefones, locais, notas, materiais...)
//   tipo    todos (por defeito) | clientes | eventos | orcamentos | pedidos | materiais
//   estado  só com um tipo que tenha estados (ver /filtros)
//   de/ate  intervalo (AAAA-MM-DD) da DATA DO EVENTO — por isso só se aplica a eventos, orçamentos e pedidos
router.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().slice(0, 100);
    const palavras = q.split(/\s+/).filter(Boolean).slice(0, 6);
    const tipo = String(req.query.tipo || 'todos');
    const estado = String(req.query.estado || '');
    const de = String(req.query.de || '');
    const ate = String(req.query.ate || '');

    if (tipo !== 'todos' && !TIPOS.some((t) => t.chave === tipo)) return res.status(400).json({ erro: 'Tipo de pesquisa inválido.' });
    if ((de && !dataValida(de)) || (ate && !dataValida(ate))) return res.status(400).json({ erro: 'Data inválida.' });
    if (de && ate && de > ate) return res.status(400).json({ erro: 'A data inicial é depois da data final.' });
    if (estado) {
      const t = TIPOS.find((x) => x.chave === tipo);
      if (!t || !t.estados.some((e) => e.valor === estado)) return res.status(400).json({ erro: 'Esse estado não existe para o tipo escolhido.' });
    }

    const temFiltros = Boolean(estado || de || ate);
    if (!palavras.length && !temFiltros) return res.json({ pesquisou: false, grupos: [] });

    const intervalo = (de || ate) ? { ...(de && { $gte: new Date(`${de}T00:00:00Z`) }), ...(ate && { $lte: new Date(`${ate}T23:59:59.999Z`) }) } : null;
    const quer = (chave) => tipo === 'todos' || tipo === chave;
    const grupos = [];

    if (quer('clientes') && !intervalo) {
      const filtro = { $and: condicaoTexto(palavras, ['nome', 'email', 'telefone', 'morada', 'notas']) };
      if (!palavras.length) delete filtro.$and;
      const r = await procurar(Cliente, filtro, { nome: 1 }, 'nome email telefone', (c) => ({
        id: c._id, titulo: c.nome, detalhe: junta(c.email, c.telefone), href: `/admin/cliente.html?id=${c._id}`,
      }));
      grupos.push({ tipo: 'clientes', rotulo: 'Clientes', ...r });
    }

    if (quer('eventos')) {
      const filtro = {};
      if (palavras.length) filtro.$and = condicaoTexto(palavras, ['nome', 'nomeFestejado', 'email', 'telefone', 'tipoEvento', 'localEvento', 'morada', 'notas']);
      if (intervalo) filtro.dataEvento = intervalo;
      if (estado) filtro.estado = estado;
      const r = await procurar(Evento, filtro, { dataEvento: -1 }, 'nome tipoEvento dataEvento localEvento estado', (e) => ({
        id: e._id, titulo: e.nome, detalhe: junta(e.tipoEvento, dataCurta(e.dataEvento), e.localEvento), estado: rotuloEstado('eventos', e.estado), href: `/admin/evento.html?id=${e._id}`,
      }));
      grupos.push({ tipo: 'eventos', rotulo: 'Eventos', ...r });
    }

    if (quer('orcamentos')) {
      const filtro = {};
      if (palavras.length) filtro.$and = condicaoTexto(palavras, ['nome', 'nomeFestejado', 'email', 'telefone', 'tipoEvento', 'localEvento', 'tema', 'palavrasChave', 'flores', 'notas', 'notasInternas']);
      if (intervalo) filtro.dataEvento = intervalo;
      if (estado) filtro.status = estado;
      const r = await procurar(Orcamento, filtro, { updatedAt: -1 }, 'nome tipoEvento dataEvento status desconto itens.quantidade itens.precoUnitario', (o) => ({
        id: o._id, titulo: o.nome, detalhe: junta(o.tipoEvento, dataCurta(o.dataEvento), euros(totalOrcamento(o))), estado: rotuloEstado('orcamentos', o.status), href: `/admin/orcamento.html?id=${o._id}`,
      }));
      grupos.push({ tipo: 'orcamentos', rotulo: 'Orçamentos', ...r });
    }

    if (quer('pedidos')) {
      const filtro = {};
      if (palavras.length) filtro.$and = condicaoTexto(palavras, ['nome', 'nomeFestejado', 'email', 'telefone', 'tipoEvento', 'localEvento', 'mensagem']);
      if (intervalo) filtro.dataEvento = intervalo;
      if (estado) filtro.status = estado;
      const r = await procurar(QuoteRequest, filtro, { createdAt: -1 }, 'nome tipoEvento dataEvento status', (p) => ({
        id: p._id, titulo: p.nome, detalhe: junta(p.tipoEvento, dataCurta(p.dataEvento)), estado: rotuloEstado('pedidos', p.status), href: `/admin/chat.html?id=${p._id}`,
      }));
      grupos.push({ tipo: 'pedidos', rotulo: 'Pedidos', ...r });
    }

    // Materiais: os das decorações da galeria e os já associados a eventos (sem data/estado próprios)
    if (quer('materiais') && !intervalo && palavras.length) {
      const deDecoracoes = await procurar(Decoracao, { $and: condicaoTexto(palavras, ['nome', 'categoria', 'descricao', 'materiais.nome']) }, { nome: 1 }, 'nome categoria materiais', (d) => {
        const certos = (d.materiais || []).filter((m) => palavras.some((w) => regexDaPalavra(w).test(m.nome))).map((m) => `${m.nome} ×${m.quantidade}`);
        return { id: d._id, titulo: d.nome, detalhe: junta('Decoração', d.categoria, certos.length && `Materiais: ${certos.join(', ')}`), href: '/admin/decoracoes.html' };
      });
      const rxs = palavras.map(regexDaPalavra);
      const deEventos = await procurar(Evento, { $and: condicaoTexto(palavras, ['materiais.nome']) }, { dataEvento: -1 }, 'nome dataEvento materiais', (e) => {
        const certos = (e.materiais || []).filter((m) => rxs.some((rx) => rx.test(m.nome))).map((m) => `${m.nome} ×${m.quantidade}`);
        return { id: e._id, titulo: certos.join(', ') || 'Material', detalhe: junta('No evento', e.nome, dataCurta(e.dataEvento)), href: `/admin/evento.html?id=${e._id}` };
      });
      grupos.push({
        tipo: 'materiais', rotulo: 'Materiais e decorações',
        total: deDecoracoes.total + deEventos.total,
        itens: [...deDecoracoes.itens, ...deEventos.itens].slice(0, POR_GRUPO),
      });
    }

    res.json({ pesquisou: true, porGrupo: POR_GRUPO, semData: Boolean(intervalo) && ['todos', 'clientes', 'materiais'].includes(tipo), grupos });
  } catch (erro) {
    console.error('Erro na pesquisa:', erro);
    res.status(500).json({ erro: 'Não foi possível pesquisar.' });
  }
});

module.exports = router;
});

// ===== routes/reviews ==================================================================
__define('routes/reviews', function (module, exports, require, __dirname, __filename) {
const express = require('express');
const router = express.Router();
const Review = require('../models/Review');
const QuoteRequest = require('../models/QuoteRequest');
const notificacoes = require('../services/notificacoes');
const { requireOwner } = require('./adminAuth');

// GET /api/reviews — lista as avaliações para a página inicial. Pública.
router.get('/', async (req, res) => {
  try {
    const reviews = await Review.find({ estado: { $ne: 'pendente' } }).sort({ createdAt: -1 });
    res.json(reviews);
  } catch (erro) {
    console.error('Erro ao listar avaliações:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar as avaliações.' });
  }
});

// GET /api/reviews/todas — todas as avaliações, incluindo as pendentes. Só o dono da conta.
router.get('/todas', requireOwner, async (req, res) => {
  try {
    res.json(await Review.find().sort({ createdAt: -1 }));
  } catch (erro) {
    console.error('Erro ao listar avaliações:', erro);
    res.status(500).json({ erro: 'Não foi possível carregar as avaliações.' });
  }
});

// GET /api/reviews/pedido/:pedidoId — o cliente já deixou avaliação neste pedido? Pública
// (quem tem o link do pedido já pode ver tudo sobre ele). Não devolve o texto, só o estado.
router.get('/pedido/:pedidoId', async (req, res) => {
  try {
    const review = await Review.findOne({ pedidoId: req.params.pedidoId });
    res.json({ avaliada: Boolean(review), estado: review ? review.estado : null });
  } catch (erro) {
    res.status(400).json({ erro: 'Pedido inválido.' });
  }
});

// POST /api/reviews/pedido/:pedidoId — o cliente deixa a sua avaliação, depois de a conversa estar
// fechada. Fica 'pendente' até o dono aprovar; só se pode avaliar uma vez por pedido.
router.post('/pedido/:pedidoId', async (req, res) => {
  try {
    const pedido = await QuoteRequest.findById(req.params.pedidoId);
    if (!pedido) return res.status(404).json({ erro: 'Pedido não encontrado.' });
    if (!pedido.fechado) {
      return res.status(409).json({ erro: 'Só pode deixar a avaliação depois de fechar a conversa.' });
    }

    const texto = String(req.body.texto || '').trim();
    if (!texto) return res.status(400).json({ erro: 'Escreva umas palavras sobre a sua experiência.' });
    if (texto.length > 1500) return res.status(400).json({ erro: 'O texto é demasiado longo (máximo 1500 letras).' });

    const nota = Number(req.body.classificacao);
    if (!Number.isInteger(nota) || nota < 1 || nota > 5) {
      return res.status(400).json({ erro: 'Escolha uma classificação de 1 a 5 estrelas.' });
    }

    if (await Review.exists({ pedidoId: pedido._id })) {
      return res.status(409).json({ erro: 'Já recebemos a sua avaliação. Obrigado!' });
    }

    const review = await Review.create({
      nomeCliente: pedido.nome,
      tipoEvento: pedido.tipoEvento,
      texto,
      classificacao: nota,
      estado: 'pendente',
      pedidoId: pedido._id,
    });

    notificacoes.avisarEquipaNovaAvaliacao(review);
    res.status(201).json({ sucesso: true });
  } catch (erro) {
    if (erro && erro.code === 11000) return res.status(409).json({ erro: 'Já recebemos a sua avaliação. Obrigado!' });
    console.error('Erro ao guardar avaliação do cliente:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar a avaliação.' });
  }
});

// PATCH /api/reviews/:id/aprovar — passa uma avaliação pendente a visível no site. Só o dono da conta.
router.patch('/:id/aprovar', requireOwner, async (req, res) => {
  try {
    const review = await Review.findByIdAndUpdate(req.params.id, { estado: 'aprovada' }, { new: true });
    if (!review) return res.status(404).json({ erro: 'Avaliação não encontrada.' });
    res.json(review);
  } catch (erro) {
    console.error('Erro ao aprovar avaliação:', erro);
    res.status(400).json({ erro: 'Não foi possível aprovar a avaliação.' });
  }
});

// POST /api/reviews — adiciona uma avaliação. Só o dono da conta pode.
router.post('/', requireOwner, async (req, res) => {
  try {
    const { nomeCliente, tipoEvento, texto, classificacao } = req.body;

    if (!nomeCliente || !nomeCliente.trim() || !texto || !texto.trim()) {
      return res.status(400).json({ erro: 'Preenche o nome do cliente e o texto da avaliação.' });
    }

    const nota = Number(classificacao) || 5;
    if (nota < 1 || nota > 5) {
      return res.status(400).json({ erro: 'A classificação tem de estar entre 1 e 5.' });
    }

    const review = await Review.create({
      nomeCliente: nomeCliente.trim(),
      tipoEvento: tipoEvento?.trim(),
      texto: texto.trim(),
      classificacao: nota,
    });

    res.status(201).json(review);
  } catch (erro) {
    console.error('Erro ao criar avaliação:', erro);
    res.status(500).json({ erro: 'Não foi possível guardar a avaliação.' });
  }
});

// DELETE /api/reviews/:id — remove uma avaliação. Só o dono da conta pode.
router.delete('/:id', requireOwner, async (req, res) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return res.status(404).json({ erro: 'Avaliação não encontrada.' });
    res.json({ sucesso: true });
  } catch (erro) {
    console.error('Erro ao apagar avaliação:', erro);
    res.status(400).json({ erro: 'Não foi possível apagar a avaliação.' });
  }
});

module.exports = router;
});

// ===== services/notificacoes ===========================================================
__define('services/notificacoes', function (module, exports, require, __dirname, __filename) {
// Notificações por email (via Resend) + deteção de "página aberta".
//
// Regra principal: se a pessoa tiver a conversa aberta no momento, NÃO se envia email
// (ela já está a ver as mensagens a chegar). A página da conversa pede o pedido ao servidor
// a cada 5 segundos; cada pedido regista aqui "esta pessoa esteve cá agora mesmo".
//
// Nada daqui pode partir o site: se o email falhar (ou não estiver configurado), só fica
// uma linha no log e o pedido/mensagem segue normalmente.

const JANELA_PRESENCA_MS = 15 * 1000; // 3 ciclos de polling — se passou mais do que isto, a página já não está aberta
const INTERVALO_MINIMO_AVISOS_MS = 5 * 60 * 1000; // no máx. 1 email de "mensagem nova" por conversa a cada 5 min

const presenca = new Map(); // "idPedido:cliente" | "idPedido:admin" -> timestamp
const ultimoAviso = new Map(); // "idPedido:destino" -> timestamp

function registarPresenca(idPedido, quem) {
  presenca.set(`${idPedido}:${quem}`, Date.now());
}

function estaPresente(idPedido, quem) {
  const visto = presenca.get(`${idPedido}:${quem}`);
  return Boolean(visto) && Date.now() - visto < JANELA_PRESENCA_MS;
}

// Limpeza periódica para os Maps não crescerem para sempre
setInterval(() => {
  const agora = Date.now();
  for (const [chave, t] of presenca) if (agora - t > JANELA_PRESENCA_MS) presenca.delete(chave);
  for (const [chave, t] of ultimoAviso) if (agora - t > INTERVALO_MINIMO_AVISOS_MS) ultimoAviso.delete(chave);
}, 60 * 1000).unref();

function podeAvisar(chave) {
  const t = ultimoAviso.get(chave);
  return !t || Date.now() - t >= INTERVALO_MINIMO_AVISOS_MS;
}

function escaparHtml(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resumir(texto, max = 300) {
  const limpo = String(texto || '').trim();
  return limpo.length > max ? `${limpo.slice(0, max)}…` : limpo;
}

function urlSite() {
  return (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
}

function destinatariosEquipa() {
  return (process.env.EMAIL_EQUIPA || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean);
}

async function enviarEmail({ para, assunto, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('✉️  Email não enviado (falta RESEND_API_KEY no .env / Render).');
    return false;
  }
  try {
    const resposta = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'DecoraçãoCheio <onboarding@resend.dev>',
        to: Array.isArray(para) ? para : [para],
        subject: assunto,
        html,
      }),
    });
    if (!resposta.ok) {
      console.error('✉️  Erro ao enviar email (Resend):', resposta.status, await resposta.text());
      return false;
    }
    return true;
  } catch (erro) {
    console.error('✉️  Erro ao enviar email:', erro.message);
    return false;
  }
}

function modeloEmail({ titulo, paragrafos, botao }) {
  const corpo = paragrafos.map((p) => `<p style="margin:0 0 14px;line-height:1.5;">${p}</p>`).join('');
  const link = botao
    ? `<p style="margin:22px 0 0;"><a href="${botao.url}" style="background:#8a2e3b;color:#fff;text-decoration:none;padding:12px 22px;border-radius:6px;display:inline-block;">${botao.texto}</a></p>`
    : '';
  return `<div style="font-family:Georgia,serif;color:#2b2b2b;max-width:520px;margin:0 auto;padding:24px;">
    <h2 style="margin:0 0 18px;color:#8a2e3b;">${titulo}</h2>${corpo}${link}
    <p style="margin:28px 0 0;font-size:12px;color:#888;">DecoraçãoCheio</p>
  </div>`;
}

// ---------- Avisos para a EQUIPA ----------

// Pedido novo (envia sempre: ninguém pode ter a conversa aberta antes de ela existir)
async function avisarEquipaNovoPedido(pedido) {
  try {
    const para = destinatariosEquipa();
    if (!para.length) return;
    const base = urlSite();
    const ligacao = base ? { url: `${base}/admin/chat.html?id=${pedido._id}`, texto: 'Abrir o pedido' } : null;
    await enviarEmail({
      para,
      assunto: `Novo pedido de orçamento — ${pedido.tipoEvento} (${pedido.nome})`,
      html: modeloEmail({
        titulo: 'Novo pedido de orçamento',
        paragrafos: [
          `<strong>${escaparHtml(pedido.nome)}</strong> (${escaparHtml(pedido.email)}) pediu um orçamento para <strong>${escaparHtml(pedido.tipoEvento)}</strong>.`,
          pedido.mensagem ? `“${escaparHtml(resumir(pedido.mensagem))}”` : '',
        ].filter(Boolean),
        botao: ligacao,
      }),
    });
  } catch (erro) {
    console.error('✉️  Falha no aviso de novo pedido:', erro.message);
  }
}

// Mensagem nova do cliente (não envia se a equipa tiver esta conversa aberta)
async function avisarEquipaMensagemCliente(pedido, texto, temImagem) {
  try {
    const para = destinatariosEquipa();
    if (!para.length) return;
    if (estaPresente(pedido._id, 'admin')) return;
    const chave = `${pedido._id}:equipa`;
    if (!podeAvisar(chave)) return;
    ultimoAviso.set(chave, Date.now());

    const base = urlSite();
    const ligacao = base ? { url: `${base}/admin/chat.html?id=${pedido._id}`, texto: 'Abrir a conversa' } : null;
    await enviarEmail({
      para,
      assunto: `Nova mensagem de ${pedido.nome}`,
      html: modeloEmail({
        titulo: 'Nova mensagem de cliente',
        paragrafos: [
          `<strong>${escaparHtml(pedido.nome)}</strong> escreveu na conversa do pedido (${escaparHtml(pedido.tipoEvento)}):`,
          texto ? `“${escaparHtml(resumir(texto))}”` : '(enviou uma imagem)',
          texto && temImagem ? '(e anexou uma imagem)' : '',
        ].filter(Boolean),
        botao: ligacao,
      }),
    });
  } catch (erro) {
    console.error('✉️  Falha no aviso de mensagem do cliente:', erro.message);
  }
}

// ---------- Aviso para o CLIENTE ----------

// A equipa respondeu (não envia se o cliente tiver a conversa aberta).
// Só fica ativo com EMAIL_CLIENTES=true, porque no Resend sem domínio próprio verificado
// só é possível enviar para o email da própria conta.
async function avisarClienteResposta(pedido, texto) {
  try {
    if (process.env.EMAIL_CLIENTES !== 'true') return;
    if (!pedido.email) return;
    if (estaPresente(pedido._id, 'cliente')) return;
    const chave = `${pedido._id}:cliente`;
    if (!podeAvisar(chave)) return;
    ultimoAviso.set(chave, Date.now());

    const base = urlSite();
    const ligacao = base ? { url: `${base}/pedido.html?id=${pedido._id}`, texto: 'Ver a conversa' } : null;
    await enviarEmail({
      para: pedido.email,
      assunto: 'A nossa equipa respondeu ao seu pedido de orçamento',
      html: modeloEmail({
        titulo: 'Temos uma resposta para si',
        paragrafos: [
          `Olá ${escaparHtml(pedido.nome)}, a nossa equipa respondeu ao seu pedido de orçamento:`,
          texto ? `“${escaparHtml(resumir(texto))}”` : '(enviámos-lhe uma imagem)',
        ],
        botao: ligacao,
      }),
    });
  } catch (erro) {
    console.error('✉️  Falha no aviso ao cliente:', erro.message);
  }
}

// Quando a conversa é fechada, pede ao cliente que deixe uma avaliação.
// Mesma regra do aviso de resposta: só com EMAIL_CLIENTES=true. Envia no máximo uma vez por
// pedido (fechar e reabrir várias vezes não repete) e nunca se o cliente já avaliou.
async function pedirAvaliacaoCliente(pedido) {
  try {
    if (process.env.EMAIL_CLIENTES !== 'true') return;
    if (!pedido.email || pedido.avaliacaoPedidaEm) return;
    if (estaPresente(pedido._id, 'cliente')) return; // está na página: já vê o cartão de avaliação
    const Review = require('../models/Review');
    if (await Review.exists({ pedidoId: pedido._id })) return;

    const base = urlSite();
    const ligacao = base ? { url: `${base}/pedido.html?id=${pedido._id}#avaliar`, texto: 'Deixar a minha avaliação' } : null;
    const enviado = await enviarEmail({
      para: pedido.email,
      assunto: 'Como correu? Deixe-nos a sua avaliação',
      html: modeloEmail({
        titulo: 'Obrigada pela confiança!',
        paragrafos: [
          `Olá ${escaparHtml(pedido.nome)}, a conversa sobre o seu pedido (${escaparHtml(pedido.tipoEvento)}) foi fechada.`,
          'Se tiver um minuto, conte-nos como foi a experiência — a sua opinião ajuda-nos a melhorar e a outros noivos e famílias a escolherem-nos.',
        ],
        botao: ligacao,
      }),
    });
    if (enviado) {
      pedido.avaliacaoPedidaEm = new Date();
      await pedido.save();
    }
  } catch (erro) {
    console.error('✉️  Falha no pedido de avaliação:', erro.message);
  }
}

// Avisa a equipa de que há uma avaliação nova à espera de aprovação.
async function avisarEquipaNovaAvaliacao(review) {
  try {
    const para = destinatariosEquipa();
    if (!para.length) return;
    const base = urlSite();
    const ligacao = base ? { url: `${base}/admin/reviews.html`, texto: 'Ver e aprovar' } : null;
    await enviarEmail({
      para,
      assunto: `Nova avaliação de ${review.nomeCliente} (${review.classificacao}★)`,
      html: modeloEmail({
        titulo: 'Nova avaliação para aprovar',
        paragrafos: [
          `<strong>${escaparHtml(review.nomeCliente)}</strong> deixou uma avaliação de ${review.classificacao} em 5:`,
          `“${escaparHtml(resumir(review.texto))}”`,
          'Só aparece no site depois de a aprovar.',
        ],
        botao: ligacao,
      }),
    });
  } catch (erro) {
    console.error('✉️  Falha no aviso de nova avaliação:', erro.message);
  }
}

module.exports = {
  enviarEmail,
  escaparHtml,
  registarPresenca,
  avisarEquipaNovoPedido,
  avisarEquipaMensagemCliente,
  avisarClienteResposta,
  pedirAvaliacaoCliente,
  avisarEquipaNovaAvaliacao,
};
});

// ===== services/seedFotosCatalogo ======================================================
__define('services/seedFotosCatalogo', function (module, exports, require, __dirname, __filename) {
// Carrega as fotos de arranque (ficheiro seed-fotos.json, tiradas da proposta modelo) para a base
// de dados. Só corre quando ainda não existe NENHUMA foto de catálogo — por isso não volta a pôr
// fotos que a Filipa tenha apagado ou trocado. Depois do primeiro arranque o ficheiro já não é
// necessário e pode ser apagado do repositório.

const fs = require('fs');
const path = require('path');
const CatalogoFoto = require('../models/CatalogoFoto');
const orcamentoBase = require('../config/orcamentoBase');

const FICHEIRO = path.join(__dirname, '..', 'seed-fotos.json');

async function semearFotosDoCatalogo() {
  try {
    if (!fs.existsSync(FICHEIRO)) return;
    if ((await CatalogoFoto.estimatedDocumentCount()) > 0) return;

    const fotos = JSON.parse(fs.readFileSync(FICHEIRO, 'utf8')); // { chave: jpeg em base64 }
    const chavesValidas = new Set(orcamentoBase.secoes.flatMap((s) => s.itens.map((i) => i.chave)));
    let importadas = 0;
    for (const [chave, base64] of Object.entries(fotos)) {
      if (!chavesValidas.has(chave)) continue;
      await CatalogoFoto.create({ chave, mime: 'image/jpeg', dados: Buffer.from(base64, 'base64') });
      importadas += 1;
    }
    if (importadas) console.log(`🖼️  ${importadas} fotos do catálogo carregadas (seed-fotos.json)`);
  } catch (erro) {
    console.error('Não foi possível carregar as fotos iniciais do catálogo:', erro.message);
  }
}

module.exports = { semearFotosDoCatalogo };
});

// ===== server (arranque) ==========================================================
__define('server', function (module, exports, require, __dirname, __filename) {
require('dotenv').config();

// Chave que assina as sessões de login. Tem de estar definida no Render (Environment → JWT_SECRET).
// Se faltar, gera-se uma aleatória só para esta execução: é seguro, mas as sessões caem sempre
// que o servidor reinicia. (Antes usava-se uma chave fixa escrita no código — que, num repositório
// público, qualquer pessoa conseguia ver e usar para forjar uma sessão de admin.)
const crypto = require('crypto');
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = crypto.randomBytes(32).toString('hex');
  console.warn('⚠️  JWT_SECRET não está definido: a usar uma chave temporária. Define JWT_SECRET no Render para as sessões durarem.');
}
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');

const bcrypt = require('bcryptjs');

const quotesRouter = require('./routes/quotes');
const orcamentosRouter = require('./routes/orcamentos');
const categoriasRouter = require('./routes/categorias');
const calendariosRouter = require('./routes/calendarios');
const reviewsRouter = require('./routes/reviews');
const parceirosRouter = require('./routes/parceiros');
const financasRouter = require('./routes/financas');
const eventosRouter = require('./routes/eventos');
const staffRouter = require('./routes/staff');
const minhaAreaRouter = require('./routes/minhaArea');
const tarefasEquipaRouter = require('./routes/tarefasEquipa');
const fotosMontagemRouter = require('./routes/fotosMontagem');
const clientesRouter = require('./routes/clientes');
const decoracoesRouter = require('./routes/decoracoes');
const tarefasRouter = require('./routes/tarefas');
const modelosMensagensRouter = require('./routes/modelosMensagens');
const pesquisaRouter = require('./routes/pesquisa');
const { router: authRouter } = require('./routes/auth');
const { router: adminAuthRouter } = require('./routes/adminAuth');
const AdminUser = require('./models/AdminUser');
const Orcamento = require('./models/Orcamento');
const { semearFotosDoCatalogo } = require('./services/seedFotosCatalogo');

// Rede de segurança: um erro inesperado numa rota não deve deitar o servidor inteiro abaixo
// (no Render grátis, um reinício demora cerca de um minuto).
process.on('unhandledRejection', (erro) => console.error('Erro não tratado:', erro && erro.message ? erro.message : erro));

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/decoracao-de-cheio';

app.use(cors({ origin: true, credentials: true }));
// Limite maior do que o padrão (100kb) porque as fotos (categorias, imagens de inspiração,
// anexos no chat) vão em base64 no corpo do pedido.
// Compressão das respostas (HTML, JSON, CSS, JS) — a página e as fotos em base64 pesam muito menos.
app.use(require('compression')());
app.use(express.json({ limit: '20mb' }));
// Pedido grande demais: responde com uma mensagem (em vez de cortar a ligação)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') return res.status(413).json({ erro: 'O ficheiro é demasiado grande. Tenta uma imagem mais pequena.' });
  next(err);
});
app.use(cookieParser());
// A página inicial leva o endereço real do site (SITE_URL ou o do Render) nas etiquetas de partilha,
// no canonical e nos dados para o Google. Assim, quando houver domínio próprio, basta definir SITE_URL.
let paginaInicial = null;
app.get(['/', '/index.html'], (req, res) => {
  if (paginaInicial === null) paginaInicial = require('fs').readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
  res.set('Cache-Control', 'public, max-age=300');
  res.type('html').send(paginaInicial.replace(/__SITE__/g, enderecoDoSite(req)));
});

// Páginas privadas nunca entram no Google (além do robots.txt e da meta noindex).
app.use((req, res, next) => {
  if (/^\/(admin(\/|$)|login\.html|orcamentos\.html|pedido\.html)/.test(req.path)) res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

app.get('/sobre-nos', (req, res) => res.sendFile(path.join(__dirname, 'public', 'sobre-nos.html')));

app.use(express.static(path.join(__dirname, 'public'), {
  // Tipos de letra e imagens quase nunca mudam: o navegador guarda-os uma semana.
  setHeaders(res, ficheiro) {
    if (/[\\/](fonts|img)[\\/]/.test(ficheiro) || /favicon\.ico$/.test(ficheiro)) res.setHeader('Cache-Control', 'public, max-age=604800');
  },
}));

// Config pública para o frontend (nada secreto — só o ID do cliente Google, que é público por natureza)
app.get('/api/config', (req, res) => {
  res.json({ googleClientId: process.env.GOOGLE_CLIENT_ID || '' });
});

// ----- Ligação ao Google Calendar (subscrição por endereço .ics) -----
// A dona cola o endereço no Google Calendar ("Outros calendários" → "A partir do URL") e os eventos
// marcados aparecem lá sozinhos, atualizados pelo Google de tempos a tempos. O endereço leva um código
// secreto (derivado do JWT_SECRET ou de CALENDARIO_TOKEN), por isso só quem o tem consegue ler.
const { requireAdmin: exigirAdmin } = require('./routes/adminAuth');
const EventoICS = require('./models/Evento');
const tokenCalendario = () => process.env.CALENDARIO_TOKEN
  || crypto.createHmac('sha256', process.env.JWT_SECRET).update('calendario-ics').digest('hex').slice(0, 32);
const icsTexto = (v) => String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const icsLinha = (l) => { // linhas com mais de 75 bytes são dobradas, como manda a norma
  const partes = []; let resto = l;
  while (Buffer.byteLength(resto) > 75) { let n = 74; while (Buffer.byteLength(resto.slice(0, n)) > 74) n--; partes.push(resto.slice(0, n)); resto = ' ' + resto.slice(n); }
  partes.push(resto); return partes.join('\r\n');
};
function gerarICS(eventos, base) {
  const agora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Deccheio//Eventos//PT', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Deccheio — eventos', 'X-WR-TIMEZONE:Europe/Lisbon'];
  eventos.forEach((e) => {
    if (!e.dataEvento) return;
    const dia = new Date(e.dataEvento).toISOString().slice(0, 10).replace(/-/g, '');
    const hm = (h) => (/^\d\d:\d\d$/.test(h || '') ? h.replace(':', '') + '00' : null);
    const ini = hm(e.horaMontagem) || hm(e.horaInicio);
    const fim = hm(e.horaFim);
    L.push('BEGIN:VEVENT', `UID:evento-${e._id}@deccheio`, `DTSTAMP:${agora}`);
    if (ini) {
      L.push(`DTSTART;TZID=Europe/Lisbon:${dia}T${ini}`);
      L.push(`DTEND;TZID=Europe/Lisbon:${dia}T${fim && fim > ini ? fim : String(Math.min(235900, Number(ini) + 20000)).padStart(6, '0')}`);
    } else {
      const seguinte = new Date(new Date(e.dataEvento).getTime() + 86400000).toISOString().slice(0, 10).replace(/-/g, '');
      L.push(`DTSTART;VALUE=DATE:${dia}`, `DTEND;VALUE=DATE:${seguinte}`);
    }
    L.push(`SUMMARY:${icsTexto(`${e.tipoEvento || 'Evento'} — ${e.nome}`)}`);
    const local = [e.localEvento, e.morada].filter(Boolean).join(', ');
    if (local) L.push(`LOCATION:${icsTexto(local)}`);

    // Descrição completa: o que está no evento, quem vai e o que cada um faz
    const dataExt = new Date(e.dataEvento).toLocaleDateString('pt-PT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const porPessoa = new Map();
    (e.equipa || []).forEach((m) => {
      const nome = String(m.nome || '').trim(); if (!nome) return;
      if (!porPessoa.has(nome)) porPessoa.set(nome, []);
      if (m.funcao) porPessoa.get(nome).push(m.funcao + (m.feito ? ' (feito)' : ''));
    });
    const equipa = [...porPessoa].map(([nome, t]) => `• ${nome}${t.length ? ' — ' + t.join('; ') : ''}`);
    const bloco = (titulo, linhas) => { const l = linhas.filter(Boolean); return l.length ? [titulo.toUpperCase(), ...l, ''] : []; };
    const desc = [
      ...bloco('Evento', [`${e.tipoEvento || 'Evento'}${e.nomeFestejado ? ' de ' + e.nomeFestejado : ''}`, `Data: ${dataExt}`, e.numeroConvidados ? `Convidados: ${e.numeroConvidados}` : '']),
      ...bloco('Horários', [e.horaMontagem && `Entrada / montagem: ${e.horaMontagem}`, e.horaInicio && `Início do evento: ${e.horaInicio}`, e.horaFim && `Fim / saída: ${e.horaFim}`]),
      ...bloco('Local', [e.localEvento, e.morada, e.linkMapa && `Mapa: ${e.linkMapa}`]),
      ...bloco('Equipa e tarefas', equipa),
      ...bloco('Cliente', [e.nome, e.telefone && `Telefone: ${e.telefone}`, e.email]),
      ...bloco('Notas', [e.notas && String(e.notas).slice(0, 800)]),
      base ? `Abrir no painel: ${base}/admin/evento.html?id=${e._id}` : '',
    ].join('\n').trim();
    if (desc) L.push(`DESCRIPTION:${icsTexto(desc)}`);
    L.push('END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(icsLinha).join('\r\n') + '\r\n';
}
app.get('/api/calendario-google/feed.ics', async (req, res) => {
  const dado = Buffer.from(String(req.query.t || ''));
  const certo = Buffer.from(tokenCalendario());
  if (dado.length !== certo.length || !crypto.timingSafeEqual(dado, certo)) return res.status(404).end();
  try {
    const desde = new Date(Date.now() - 90 * 86400000);
    const eventos = await EventoICS.find({ estado: { $ne: 'cancelado' }, dataEvento: { $gte: desde } }).lean();
    res.set('Content-Type', 'text/calendar; charset=utf-8').set('Cache-Control', 'private, max-age=300').send(gerarICS(eventos, enderecoDoSite(req)));
  } catch (erro) { console.error('Erro no calendário .ics:', erro); res.status(500).end(); }
});
app.get('/api/calendario-google/link', exigirAdmin, (req, res) => {
  const base = enderecoDoSite(req);
  res.json({ url: `${base}/api/calendario-google/feed.ics?t=${tokenCalendario()}` });
});

app.use('/api/auth', authRouter);
app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/quotes', quotesRouter);
app.use('/api/orcamentos', orcamentosRouter);
app.use('/api/categorias', categoriasRouter);
app.use('/api/calendarios', calendariosRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/parceiros', parceirosRouter);
app.use('/api/financas', financasRouter);
app.use('/api/eventos', eventosRouter);
app.use('/api/staff', staffRouter);
app.use('/api/minha-area', minhaAreaRouter);
app.use('/api/tarefas-equipa', tarefasEquipaRouter);
app.use('/api/fotos-montagem', fotosMontagemRouter);
app.use('/api/clientes', clientesRouter);
app.use('/api/decoracoes', decoracoesRouter);
app.use('/api/tarefas', tarefasRouter);
app.use('/api/modelos-mensagens', modelosMensagensRouter);
app.use('/api/pesquisa', pesquisaRouter);

// ---------- robots.txt, sitemap.xml e página 404 ----------

// Endereço público do site (para o sitemap). Usa SITE_URL / o do Render e, em último caso, o do pedido.
function enderecoDoSite(req) {
  const fixo = (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '');
  if (fixo) return fixo;
  const proto = (req.get('x-forwarded-proto') || req.protocol).split(',')[0].trim() === 'http' ? 'http' : 'https';
  const host = /^[a-z0-9.\-]+(:\d+)?$/i.test(req.get('host') || '') ? req.get('host') : 'localhost';
  return `${proto}://${host}`;
}

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send([
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin/',
    'Disallow: /api/',
    'Disallow: /login.html',
    'Disallow: /orcamentos.html',
    'Disallow: /pedido.html',
    '',
    `Sitemap: ${enderecoDoSite(req)}/sitemap.xml`,
    '',
  ].join('\n'));
});

app.get('/sitemap.xml', (req, res) => {
  const base = enderecoDoSite(req);
  const paginas = ['/', '/sobre-nos', '/legal.html'];
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    paginas.map((pagina) => `  <url><loc>${base}${pagina}</loc></url>`).join('\n') +
    `\n</urlset>\n`
  );
});

// Página 404 (tem de ficar depois de todas as rotas). Para /api devolve JSON.
const PAGINA_404 = `<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>Página não encontrada — De Cheio</title>
<link rel="icon" type="image/x-icon" href="/favicon.ico">
<style>
@font-face { font-family: 'Jost'; font-weight: 100 900; font-display: swap; src: url(/fonts/jost.woff2) format('woff2'); }
@font-face { font-family: 'Fraunces'; font-weight: 100 900; font-display: swap; src: url(/fonts/fraunces-opsz.woff2) format('woff2'); }
@font-face { font-family: 'Work Sans'; font-weight: 100 900; font-display: swap; src: url(/fonts/work-sans.woff2) format('woff2'); }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; overflow: hidden; background: #FAF6EF; color: #322D28; font-family: 'Work Sans', sans-serif; text-align: center; padding: 24px; }
.coracao { position: absolute; top: 50%; left: 50%; width: min(560px, 92vw); transform: translate(-50%, -50%); opacity: 0.34; pointer-events: none; -webkit-mask-image: linear-gradient(to bottom, transparent 0, #000 16%); mask-image: linear-gradient(to bottom, transparent 0, #000 16%); }
.marca { position: relative; font-family: 'Fraunces', serif; font-size: 1.25rem; color: #322D28; text-decoration: none; margin-bottom: 34px; display: inline-flex; align-items: center; gap: 8px; }
.marca svg { width: 22px; height: 20px; }
main { position: relative; }
.codigo { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.18em; text-transform: uppercase; color: #B08B4F; margin: 0 0 12px; }
h1 { font-family: 'Jost', sans-serif; font-weight: 600; letter-spacing: 0.01em; font-size: clamp(2rem, 6vw, 3.2rem); line-height: 1.1; margin: 0 0 14px; }
p { margin: 0 0 28px; color: #6b625a; font-size: 1.05rem; }
.botao { display: inline-block; background: #6B2A34; color: #fff; text-decoration: none; padding: 0.85em 1.7em; border-radius: 4px; font-weight: 600; }
.botao:hover { background: #591f28; }
</style>
</head>
<body>
<img class="coracao" src="/img/fingerprint-heart-512.png" alt="">
<a class="marca" href="/">De <svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21 C 4 14, 1 10, 1 6.5 C 1 3.5, 3.3 1.5, 6 1.5 C 8.5 1.5, 10.5 3, 12 5.2 C 13.5 3, 15.5 1.5, 18 1.5 C 20.7 1.5, 23 3.5, 23 6.5 C 23 10, 20 14, 12 21 Z" fill="currentColor"/></svg> Cheio</a>
<main>
  <p class="codigo">Erro 404</p>
  <h1>Página não encontrada</h1>
  <p>O endereço que abriu não existe ou foi mudado.</p>
  <a class="botao" href="/">Voltar ao início</a>
</main>
</body>
</html>`;

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ erro: 'Não encontrado.' });
  res.status(404).type('html').send(PAGINA_404);
});

// Cria a conta do dono automaticamente na primeira vez que o servidor liga
// (só corre se ainda não existir nenhum utilizador admin na base de dados).
// A palavra-passe vem de OWNER_PASSWORD (Render → Environment). Se não estiver definida, gera-se
// uma aleatória que aparece UMA vez nos logs — nunca fica escrita no código.
async function garantirOwner() {
  const jaExisteAlgumAdmin = await AdminUser.countDocuments();
  if (jaExisteAlgumAdmin > 0) return;

  const username = process.env.OWNER_USERNAME || 'Filipa C.';
  const definida = process.env.OWNER_PASSWORD && process.env.OWNER_PASSWORD.length >= 10;
  const senha = definida ? process.env.OWNER_PASSWORD : crypto.randomBytes(9).toString('base64url');

  const senhaHash = await bcrypt.hash(senha, 10);
  await AdminUser.create({ username, senhaHash, role: 'owner' });
  if (definida) {
    console.log(`👑 Conta de dono criada: "${username}" (palavra-passe = OWNER_PASSWORD). Podes mudá-la em "A minha conta".`);
  } else {
    console.log(`👑 Conta de dono criada: "${username}". Palavra-passe temporária (só aparece esta vez): ${senha} — muda-a em "A minha conta" assim que entrares.`);
  }
}

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log('✅ Ligado ao MongoDB');
    // O estado antigo "rascunho" passou a "novo" (bypass dos validadores: já não faz parte do enum)
    return Orcamento.collection.updateMany({ status: 'rascunho' }, { $set: { status: 'novo' } })
      .then(() => garantirOwner())
      .then(semearFotosDoCatalogo);
  })
  .catch((erro) => console.error('❌ Erro ao ligar ao MongoDB:', erro.message));

app.listen(PORT, () => {
  console.log(`🚀 Servidor a correr em http://localhost:${PORT}`);
});
});

__carregar('server');
