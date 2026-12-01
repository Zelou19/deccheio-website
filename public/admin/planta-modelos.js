// Modelos de planta prontos a usar, por tipo de evento. Geram uma disposição de partida (mesas à volta
// da pista, mesa dos noivos, entrada, etc.) com o número de mesas calculado a partir dos convidados.
// Depois a dona arrasta e ajusta o que quiser.
(function () {
  var T = window.PlantaDesenho.TIPOS;
  var id = function () { return Math.random().toString(36).slice(2, 10); };
  var r1 = function (v) { return Math.round(v * 100) / 100; };

  function obj(tipo, x, y, extra) {
    var t = T[tipo];
    var o = { id: id(), tipo: tipo, x: r1(x), y: r1(y), w: t.w, h: t.h, rot: 0, rotulo: '', lugares: t.lugares || 0 };
    for (var k in (extra || {})) o[k] = extra[k];
    return o;
  }
  // posições em grelha: `colunas` = lista de x centrais; devolve n posições, linha a linha, a partir de y0
  function grelha(n, xs, y0, passoY) {
    var pos = [];
    for (var i = 0; i < n; i++) pos.push({ x: xs[i % xs.length], y: y0 + Math.floor(i / xs.length) * passoY });
    return pos;
  }
  function colunas(x0, x1, passo) {
    var n = Math.max(1, Math.floor((x1 - x0) / passo + 0.0001));
    var ini = x0 + ((x1 - x0) - (n - 1) * passo) / 2;
    return Array.from({ length: n }, function (_, i) { return ini + i * passo; });
  }
  var PASSO = 3.6; // distância entre mesas redondas (mesa + cadeiras + espaço para passar)

  function mesas(n, xs, y0, lugares, prefixo) {
    return grelha(n, xs, y0, PASSO).map(function (p, i) {
      return obj('mesa_redonda', p.x, p.y, { lugares: lugares, rotulo: (prefixo || 'Mesa') + ' ' + (i + 1) });
    });
  }

  var MODELOS = {
    casamento: {
      nome: 'Casamento', descricao: 'Mesa dos noivos, mesas dos convidados à volta da pista, bolo, doces, DJ, bar, photobooth, entrada e livro de honra.',
      gerar: function (conv) {
        var lug = 10, n = Math.max(2, Math.ceil(conv / lug));
        var cb = n > 8 ? 2 : 1;                       // colunas de mesas de cada lado da pista
        var linhas = Math.ceil(n / (2 * cb));
        var W = 2 * (1.8 + cb * PASSO) + 6, topo = 7.5, H = topo + Math.max(linhas, 2) * PASSO + 3.5;
        var esq = colunas(1.6, 1.6 + cb * PASSO, PASSO), dir = colunas(W - 1.6 - cb * PASSO, W - 1.6, PASSO);
        var xs = esq.concat(dir);
        // ordem: alternar esquerda/direita para as mesas ficarem equilibradas
        var it = [];
        it.push(obj('painel', W / 2, 0.4, { w: 4.8, rotulo: 'Fundo' }));
        it.push(obj('arco', W / 2, 1.6, { w: 3.2, rotulo: 'Arco' }));
        it.push(obj('mesa_noivos', W / 2, 3.2, { rotulo: 'Noivos' }));
        it.push(obj('bolo', W / 2 + 3.6, 3.0, { w: 0.9, h: 0.9, rotulo: 'Bolo' }));
        it.push(obj('buffet', 2.6, 3.4, { rotulo: 'Doces', rot: 0 }));
        it.push(obj('dj', W - 2.4, 3.4, { rotulo: 'DJ' }));
        mesas(n, xs, topo + 0.6, lug).forEach(function (m) { it.push(m); });
        it.push(obj('pista', W / 2, topo + 0.6 + 1.6, { w: 4.6, h: 4.6, rotulo: 'Pista de dança' }));
        it.push(obj('bar', W - 2.6, H - 3.4, { rotulo: 'Bar' }));
        it.push(obj('photobooth', 2.2, H - 3.2, { rotulo: 'Photobooth' }));
        it.push(obj('mesa_presentes', W / 2 - 1.2, H - 1.4, { rotulo: 'Presentes' }));
        it.push(obj('livro_honra', W / 2 + 1.0, H - 1.4, { rotulo: 'Livro de honra' }));
        it.push(obj('entrada', W / 2, H - 0.3, { w: 2.4, rotulo: 'Entrada' }));
        return { largura: r1(W), comprimento: r1(H), itens: it };
      },
    },
    batizado: {
      nome: 'Batizado', descricao: 'Mesa principal de doces com painel, bolo e balões, mesas de convidados, mesa de presentes e entrada.',
      gerar: function (conv) {
        var lug = 8, n = Math.max(2, Math.ceil(conv / lug));
        var W = 15, xs = colunas(1.8, W - 1.8, PASSO), linhas = Math.ceil(n / xs.length), topo = 6.2, H = topo + linhas * PASSO + 3.2;
        var it = [];
        it.push(obj('painel', W / 2, 0.4, { w: 4.2, rotulo: 'Painel' }));
        it.push(obj('buffet', W / 2, 2.2, { w: 3.6, rotulo: 'Doces' }));
        it.push(obj('bolo', W / 2 - 1.2, 2.2, { rotulo: '' }));
        it.push(obj('baloes', W / 2 - 3.4, 1.8, { rotulo: '' }));
        it.push(obj('baloes', W / 2 + 3.4, 1.8, { rotulo: '' }));
        mesas(n, xs, topo, lug).forEach(function (m) { it.push(m); });
        it.push(obj('mesa_presentes', 2, H - 1.6, { rotulo: 'Presentes' }));
        it.push(obj('entrada', W / 2, H - 0.3, { w: 2.4, rotulo: 'Entrada' }));
        return { largura: W, comprimento: r1(H), itens: it };
      },
    },
    aniversario: {
      nome: 'Aniversário', descricao: 'Painel com mesa do bolo, doces, balões, mesas de convidados, photobooth e entrada.',
      gerar: function (conv) {
        var lug = 8, n = Math.max(2, Math.ceil(conv / lug));
        var W = 15, xs = colunas(1.8, W - 1.8, PASSO), linhas = Math.ceil(n / xs.length), topo = 6.2, H = topo + linhas * PASSO + 3.2;
        var it = [];
        it.push(obj('painel', W / 2, 0.4, { w: 4.8, rotulo: 'Painel' }));
        it.push(obj('buffet', W / 2, 2.2, { w: 3.0, rotulo: 'Doces' }));
        it.push(obj('bolo', W / 2 - 1.0, 2.2, { rotulo: '' }));
        it.push(obj('baloes', W / 2 - 3.6, 1.8, {}));
        it.push(obj('baloes', W / 2 + 3.6, 1.8, {}));
        it.push(obj('buffet', 2.4, 3.6, { rotulo: 'Doces', w: 1.8 }));
        it.push(obj('photobooth', W - 2.2, 3.4, { rotulo: 'Photobooth' }));
        mesas(n, xs, topo, lug).forEach(function (m) { it.push(m); });
        it.push(obj('mesa_presentes', 2, H - 1.6, { rotulo: 'Presentes' }));
        it.push(obj('entrada', W / 2, H - 0.3, { w: 2.4, rotulo: 'Entrada' }));
        return { largura: W, comprimento: r1(H), itens: it };
      },
    },
    babyshower: {
      nome: 'Baby shower', descricao: 'Painel com balões, mesa de doces e bolo, cantinho lounge, mesas pequenas e photobooth.',
      gerar: function (conv) {
        var lug = 6, n = Math.max(2, Math.ceil(conv / lug));
        var W = 14, xs = colunas(1.8, W - 1.8, PASSO), linhas = Math.ceil(n / xs.length), topo = 6.6, H = topo + linhas * PASSO + 3.2;
        var it = [];
        it.push(obj('painel', W / 2, 0.4, { w: 4.2, rotulo: 'Painel' }));
        it.push(obj('baloes', W / 2 - 3.2, 1.6, {}));
        it.push(obj('baloes', W / 2 + 3.2, 1.6, {}));
        it.push(obj('buffet', W / 2, 2.2, { w: 3.0, rotulo: 'Doces' }));
        it.push(obj('bolo', W / 2 - 1.0, 2.2, { rotulo: '' }));
        it.push(obj('sofa', 2.4, 3.6, { rotulo: 'Lounge' }));
        it.push(obj('photobooth', W - 2.2, 3.6, { rotulo: 'Photobooth' }));
        mesas(n, xs, topo, lug).forEach(function (m) { it.push(m); });
        it.push(obj('mesa_presentes', 2, H - 1.6, { rotulo: 'Presentes' }));
        it.push(obj('entrada', W / 2, H - 0.3, { w: 2.4, rotulo: 'Entrada' }));
        return { largura: W, comprimento: r1(H), itens: it };
      },
    },
    corporativo: {
      nome: 'Evento corporativo', descricao: 'Palco com fundo, mesas de convidados, bar e coffee break, receção e entrada.',
      gerar: function (conv) {
        var lug = 10, n = Math.max(2, Math.ceil(conv / lug));
        var W = 18, xs = colunas(1.8, W - 1.8, PASSO), linhas = Math.ceil(n / xs.length), topo = 6.8, H = topo + linhas * PASSO + 3.6;
        var it = [];
        it.push(obj('painel', W / 2, 0.4, { w: 7, rotulo: 'Fundo' }));
        it.push(obj('palco', W / 2, 2.2, { w: 7, h: 2.8, rotulo: 'Palco' }));
        it.push(obj('bar', 3, 3.2, { rotulo: 'Bar' }));
        it.push(obj('buffet', W - 3.2, 3.2, { rotulo: 'Coffee break' }));
        mesas(n, xs, topo, lug).forEach(function (m) { it.push(m); });
        it.push(obj('mesa_presentes', W / 2 - 1.6, H - 1.6, { w: 2.4, rotulo: 'Receção' }));
        it.push(obj('entrada', W / 2 + 2.4, H - 0.3, { w: 2.4, rotulo: 'Entrada' }));
        return { largura: W, comprimento: r1(H), itens: it };
      },
    },
  };

  var POR_TIPO = { 'Casamento': 'casamento', 'Batizado': 'batizado', 'Aniversário': 'aniversario', 'Baby shower': 'babyshower', 'Evento corporativo': 'corporativo' };
  window.PlantaModelos = {
    lista: Object.keys(MODELOS).map(function (k) { return { chave: k, nome: MODELOS[k].nome, descricao: MODELOS[k].descricao }; }),
    sugerido: function (tipoEvento) { return POR_TIPO[tipoEvento] || null; },
    gerar: function (chave, convidados) { var m = MODELOS[chave]; return m ? m.gerar(Math.max(1, Math.min(1000, Number(convidados) || 60))) : null; },
  };
})();
