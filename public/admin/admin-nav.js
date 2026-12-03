/*
 * Menu único do painel de administração (botão de 3 tracinhos + painel lateral).
 *
 * Em cada página basta ter:   <nav id="admin-nav" data-ativo="calendario"></nav>
 * e incluir este ficheiro:    <script src="/admin/admin-nav.js"></script>   (depois do <nav>)
 *
 * Para acrescentar ou mudar uma página do menu, edita só a lista ITENS aqui em baixo.
 * O botão "Sair" tem o id btn-sair; o logout é tratado pelo script de cada página.
 * Os links só para a dona têm a classe admin-so-owner (mostrados por protegerPaginaAdmin).
 */
(function () {
  var host = document.getElementById('admin-nav');
  if (!host) return;

  // ----- modo escuro: escolha guardada neste navegador (claro por defeito) -----
  var CHAVE_TEMA = 'deccheio_tema';
  function lerTema() { try { return localStorage.getItem(CHAVE_TEMA) === 'escuro' ? 'escuro' : 'claro'; } catch (e) { return 'claro'; } }
  function aplicarTema(t) {
    if (t === 'escuro') document.documentElement.setAttribute('data-tema', 'escuro');
    else document.documentElement.removeAttribute('data-tema');
  }
  aplicarTema(lerTema());
  // Funcionários só têm a sua própria página
  fetch('/api/admin/auth/me').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && d.admin && d.admin.role === 'funcionario') window.location.replace('/admin/funcionario.html');
  }).catch(function () {});
  var ativo = host.getAttribute('data-ativo') || '';

  // [chave, endereço, texto, soDona]  — agrupados
  var GRUPOS = [
    ['Gestão', [
      ['painel', '/admin/', 'Painel'],
      ['pedidos', '/admin/pedidos.html', 'Pedidos'],
      ['orcamentos', '/admin/orcamentos.html', 'Orçamentos'],
      ['eventos-marcados', '/admin/eventos-marcados.html', 'Eventos'],
      ['equipa', '/admin/equipa.html', 'Equipa'],
      ['calendario', '/admin/calendario.html', 'Calendário'],
      ['tarefas-equipa', '/admin/tarefas-equipa.html', 'Tarefas da equipa'],
      ['clientes', '/admin/clientes.html', 'Clientes'],
    ]],
    ['Finanças', [
      ['financas', '/admin/financas.html', 'Resumo financeiro'],
      ['pagamentos', '/admin/pagamentos.html', 'Pagamentos'],
      ['despesas', '/admin/despesas.html', 'Despesas'],
      ['estatisticas', '/admin/estatisticas.html', 'Estatísticas'],
    ]],
    ['Site', [
      ['portfolio', '/admin/eventos.html', 'Portefólio do site'],
      ['parceiros', '/admin/parceiros.html', 'Parceiros'],
      ['reviews', '/admin/reviews.html', 'Avaliações', true],
    ]],
    ['Conta', [
      ['conta', '/admin/conta.html', 'A minha conta'],
    ]],
  ];

  if (!document.getElementById('admin-nav-css')) {
    var estilo = document.createElement('style');
    estilo.id = 'admin-nav-css';
    estilo.textContent = [
      '.an-nav{display:flex;align-items:center;justify-content:flex-end;padding-top:2px}',
      '.an-burger{display:inline-flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;width:44px;height:44px;padding:0;border-radius:12px;border:1px solid rgba(var(--rgb-borda,50,45,40),.16);background:var(--card,#FFFDF9);cursor:pointer;transition:background .15s ease,border-color .15s ease}',
      '.an-burger:hover{background:var(--bg-alt,#F1E9DC);border-color:rgba(var(--rgb-borda,50,45,40),.3)}',
      '.an-burger:focus-visible,.an-fechar:focus-visible,.an-drawer a:focus-visible,.an-sair:focus-visible{outline:2px solid #B08B4F;outline-offset:2px}',
      '.an-burger span{display:block;width:22px;height:2px;border-radius:2px;background:var(--ink,#322D28)}',
      '.an-overlay{position:fixed;inset:0;z-index:1000;background:rgba(var(--rgb-borda,50,45,40),.45);opacity:0;visibility:hidden;transition:opacity .2s ease,visibility .2s}',
      '.an-overlay.aberto{opacity:1;visibility:visible}',
      '.an-drawer{position:fixed;top:0;right:0;bottom:0;z-index:1001;width:min(330px,88vw);background:var(--bg,#FAF6EF);box-shadow:-12px 0 40px rgba(var(--rgb-borda,50,45,40),.2);display:flex;flex-direction:column;transform:translateX(100%);visibility:hidden;transition:transform .25s ease,visibility .25s;font-family:inherit;color:var(--ink,#322D28)}',
      '.an-drawer.aberto{transform:none;visibility:visible}',
      '.an-topo{display:flex;align-items:center;justify-content:space-between;padding:20px 22px 14px;border-bottom:1px solid rgba(var(--rgb-borda,50,45,40),.1)}',
      '.an-topo strong{font-family:"Fraunces",Georgia,serif;font-weight:500;font-size:1.2rem}',
      '.an-fechar{width:38px;height:38px;border-radius:50%;border:0;background:transparent;font-size:1.7rem;line-height:1;color:var(--ink,#322D28);cursor:pointer}',
      '.an-fechar:hover{background:var(--bg-alt,#F1E9DC)}',
      '.an-lista{flex:1;overflow-y:auto;padding:8px 14px 18px}',
      '.an-grupo{font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;color:#B08B4F;font-weight:600;margin:18px 10px 6px}',
      '.an-drawer a{display:block;font-size:1rem;color:var(--ink,#322D28);text-decoration:none;padding:.7em .9em;border-radius:10px}',
      '.an-drawer a:hover{background:var(--bg-alt,#F1E9DC)}',
      '.an-drawer a[aria-current="page"]{background:var(--ink,#322D28);color:var(--bg,#FAF6EF)}',
      '.an-drawer a[hidden]{display:none!important}',
      '.an-rodape{padding:14px 18px 22px;border-top:1px solid rgba(var(--rgb-borda,50,45,40),.1)}',
      '.an-sair{width:100%;font-family:inherit;font-size:.95rem;color:#6B2A34;background:transparent;border:1px solid rgba(107,42,52,.3);border-radius:10px;padding:.7em 1em;cursor:pointer}',
      '.an-sair:hover{background:rgba(107,42,52,.08)}',
      '.an-nav{position:relative;gap:10px;margin-left:auto;flex:0 0 auto}',
      '.an-sino{position:relative;display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border-radius:12px;border:1px solid rgba(var(--rgb-borda,50,45,40),.16);background:var(--card,#FFFDF9);cursor:pointer;color:var(--ink,#322D28);transition:background .15s ease,border-color .15s ease}',
      '.an-sino:hover{background:var(--bg-alt,#F1E9DC);border-color:rgba(var(--rgb-borda,50,45,40),.3)}',
      '.an-sino:focus-visible,.an-aviso:focus-visible{outline:2px solid #B08B4F;outline-offset:2px}',
      '.an-sino svg{width:22px;height:22px}',
      '.an-sino-n{position:absolute;top:-6px;right:-6px;min-width:19px;height:19px;padding:0 5px;border-radius:10px;background:#6B2A34;color:var(--bg,#FAF6EF);font-size:11px;font-weight:600;line-height:19px;text-align:center;font-family:inherit}',
      '.an-sino-n[hidden],.an-avisos[hidden]{display:none!important}',
      '.an-avisos{position:absolute;top:52px;right:0;z-index:1002;width:min(390px,92vw);max-height:min(70vh,560px);overflow-y:auto;background:var(--bg,#FAF6EF);border:1px solid rgba(var(--rgb-borda,50,45,40),.14);border-radius:14px;box-shadow:0 14px 40px rgba(var(--rgb-borda,50,45,40),.22);color:var(--ink,#322D28);font-family:inherit}',
      '.an-avisos-topo{display:flex;justify-content:space-between;align-items:baseline;padding:14px 16px 8px;border-bottom:1px solid rgba(var(--rgb-borda,50,45,40),.1)}',
      '.an-avisos-topo strong{font-family:\"Fraunces\",Georgia,serif;font-weight:500;font-size:1.1rem}',
      '.an-avisos-topo span{font-size:.78rem;color:#8C8175}',
      '.an-aviso{display:block;padding:10px 16px 10px 14px;border-left:4px solid #8C8175;border-bottom:1px solid rgba(var(--rgb-borda,50,45,40),.07);text-decoration:none;color:var(--ink,#322D28)}',
      '.an-aviso:hover{background:var(--bg-alt,#F1E9DC)}',
      '.an-aviso.urgente{border-left-color:#6B2A34}.an-aviso.aviso{border-left-color:#B08B4F}',
      '.an-aviso b{display:block;font-size:.9rem;font-weight:600;overflow-wrap:anywhere}',
      '.an-aviso small{display:block;margin-top:2px;font-size:.78rem;color:#8C8175}',
      '.an-aviso .an-novo{display:inline-block;width:8px;height:8px;margin-right:6px;border-radius:50%;background:#6B2A34;vertical-align:middle}',
      '.an-avisos-vazio{padding:22px 16px;font-size:.92rem;color:var(--verde-txt,#2E6B4F);text-align:center;margin:0}',
      '.an-avisos-rodape{display:block;padding:12px 16px;font-size:.85rem;text-align:center;color:var(--ink,#322D28)}',
      'html[data-tema="escuro"]{color-scheme:dark;--bg:#171413;--bg-alt:#221E1B;--ink:#EDE6DB;--taupe:#A99E90;--gold:#C9A468;--wine:#B9626F;--card:#211D1A;--campo:#2A2521;--linha:#3A342F;--verde-txt:#6FBF98;--ouro-claro:#4A3D22;--verde-claro:#1F3B2E;--rgb-borda:237,230,219}',
      'html[data-tema="escuro"] .btn-primary,html[data-tema="escuro"] .btn.btn-primary{background:#8E3A47;color:#fff}',
      'html[data-tema="escuro"] .btn-primary:hover{background:#A34556}',
      'html[data-tema="escuro"] .an-sair{color:#E9A3AD;border-color:rgba(233,163,173,.35)}',
      'html[data-tema="escuro"] .an-sair:hover{background:rgba(233,163,173,.1)}',
      'html[data-tema="escuro"] input,html[data-tema="escuro"] select,html[data-tema="escuro"] textarea{color-scheme:dark}',
      '.an-tema{display:flex;align-items:center;justify-content:space-between;width:100%;margin-bottom:10px;font-family:inherit;font-size:.95rem;color:var(--ink,#322D28);background:transparent;border:1px solid rgba(var(--rgb-borda,50,45,40),.2);border-radius:10px;padding:.7em 1em;cursor:pointer}',
      '.an-tema:hover{background:var(--bg-alt,#F1E9DC)}',
      '.an-tema i{position:relative;width:38px;height:22px;border-radius:12px;background:var(--linha,#E4D8C4);transition:background .2s}',
      '.an-tema i::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--card,#fff);box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .2s}',
      '.an-tema[aria-checked="true"] i{background:#8E3A47}.an-tema[aria-checked="true"] i::after{transform:translateX(16px)}',
      '@media (prefers-reduced-motion:reduce){.an-drawer,.an-overlay{transition:none}}',
    ].join('\n');
    document.head.appendChild(estilo);
  }

  // ----- botão dos 3 tracinhos -----
  host.className = 'an-nav';
  host.innerHTML = '';
  var burger = document.createElement('button');
  burger.type = 'button';
  burger.className = 'an-burger';
  burger.setAttribute('aria-label', 'Abrir menu');
  burger.setAttribute('aria-expanded', 'false');
  burger.setAttribute('aria-controls', 'an-drawer');
  burger.innerHTML = '<span></span><span></span><span></span>';
  host.appendChild(burger);

  // ----- sino de avisos (pedidos novos, pagamentos, eventos próximos, tarefas) -----
  var CHAVE_VISTOS = 'deccheio_avisos_vistos';
  var avisos = [];
  var painelAberto = false;
  var ultimaCarga = 0;

  var sino = document.createElement('button');
  sino.type = 'button';
  sino.className = 'an-sino';
  sino.setAttribute('aria-label', 'Avisos');
  sino.setAttribute('aria-expanded', 'false');
  sino.setAttribute('aria-controls', 'an-avisos');
  sino.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a2 2 0 0 0 3.4 0"/></svg>';
  var numero = document.createElement('span');
  numero.className = 'an-sino-n';
  numero.hidden = true;
  sino.appendChild(numero);

  var painelAvisos = document.createElement('div');
  painelAvisos.id = 'an-avisos';
  painelAvisos.className = 'an-avisos';
  painelAvisos.hidden = true;

  host.appendChild(sino);
  host.appendChild(painelAvisos);

  function lerVistos() {
    try { return JSON.parse(localStorage.getItem(CHAVE_VISTOS) || '[]'); } catch (e) { return []; }
  }
  function guardarVistos(ids) {
    try { localStorage.setItem(CHAVE_VISTOS, JSON.stringify(ids)); } catch (e) { /* sem armazenamento: o número volta a aparecer, sem mais problemas */ }
  }
  function idsNovos() {
    var vistos = lerVistos();
    return avisos.filter(function (a) { return vistos.indexOf(a.id) < 0; }).map(function (a) { return a.id; });
  }

  function atualizarNumero() {
    var n = idsNovos().length;
    numero.hidden = n === 0;
    numero.textContent = n > 99 ? '99+' : String(n);
    sino.setAttribute('aria-label', n ? 'Avisos (' + n + ' novos)' : 'Avisos');
  }

  function desenharAvisos(novos) {
    painelAvisos.innerHTML = '';
    var topo = document.createElement('div');
    topo.className = 'an-avisos-topo';
    var t = document.createElement('strong');
    t.textContent = 'Avisos';
    var c = document.createElement('span');
    c.textContent = avisos.length ? (avisos.length === 1 ? '1 aviso' : avisos.length + ' avisos') : '';
    topo.appendChild(t);
    topo.appendChild(c);
    painelAvisos.appendChild(topo);

    if (!avisos.length) {
      var vazio = document.createElement('p');
      vazio.className = 'an-avisos-vazio';
      vazio.textContent = 'Sem avisos. Está tudo em dia.';
      painelAvisos.appendChild(vazio);
    }
    avisos.forEach(function (aviso) {
      var a = document.createElement('a');
      a.className = 'an-aviso ' + aviso.nivel;
      a.href = aviso.href || '#';
      var b = document.createElement('b');
      if (novos.indexOf(aviso.id) >= 0) {
        var ponto = document.createElement('span');
        ponto.className = 'an-novo';
        ponto.title = 'Novo';
        b.appendChild(ponto);
      }
      b.appendChild(document.createTextNode(aviso.titulo));
      a.appendChild(b);
      if (aviso.detalhe) {
        var s = document.createElement('small');
        s.textContent = aviso.detalhe;
        a.appendChild(s);
      }
      painelAvisos.appendChild(a);
    });
    var rodape = document.createElement('a');
    rodape.className = 'an-avisos-rodape';
    rodape.href = '/admin/financas.html';
    rodape.textContent = 'Ver o resumo financeiro';
    painelAvisos.appendChild(rodape);
  }

  function abrirAvisos() {
    var novos = idsNovos();
    desenharAvisos(novos);
    painelAberto = true;
    painelAvisos.hidden = false;
    sino.setAttribute('aria-expanded', 'true');
    // Ao abrir, ficam todos como vistos (só guarda os que ainda existem, para não crescer sem fim)
    guardarVistos(avisos.map(function (a) { return a.id; }));
    atualizarNumero();
  }
  function fecharAvisos(devolverFoco) {
    if (!painelAberto) return;
    painelAberto = false;
    painelAvisos.hidden = true;
    sino.setAttribute('aria-expanded', 'false');
    if (devolverFoco) sino.focus();
  }

  function carregarAvisos() {
    ultimaCarga = Date.now();
    fetch('/api/financas/avisos', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (dados) {
        if (!dados || !Array.isArray(dados.avisos)) return;
        avisos = dados.avisos;
        if (painelAberto) { desenharAvisos([]); guardarVistos(avisos.map(function (a) { return a.id; })); }
        atualizarNumero();
      })
      .catch(function () { /* sem rede ou sem sessão: o sino simplesmente fica sem número */ });
  }

  sino.addEventListener('click', function (evento) {
    evento.stopPropagation();
    painelAberto ? fecharAvisos(true) : abrirAvisos();
  });
  document.addEventListener('click', function (evento) {
    if (painelAberto && !painelAvisos.contains(evento.target) && evento.target !== sino) fecharAvisos(false);
  });
  document.addEventListener('keydown', function (evento) {
    if (evento.key === 'Escape' && painelAberto) fecharAvisos(true);
  });
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && Date.now() - ultimaCarga > 60000) carregarAvisos();
  });
  setInterval(carregarAvisos, 300000);
  carregarAvisos();

  // ----- painel lateral (fica no <body> para não ser cortado pelo cabeçalho) -----
  var overlay = document.createElement('div');
  overlay.className = 'an-overlay';

  var drawer = document.createElement('aside');
  drawer.id = 'an-drawer';
  drawer.className = 'an-drawer';
  drawer.setAttribute('role', 'dialog');
  drawer.setAttribute('aria-modal', 'true');
  drawer.setAttribute('aria-label', 'Menu do painel');

  var topo = document.createElement('div');
  topo.className = 'an-topo';
  topo.innerHTML = '<strong>Painel De Cheio</strong>';
  var fechar = document.createElement('button');
  fechar.type = 'button';
  fechar.className = 'an-fechar';
  fechar.setAttribute('aria-label', 'Fechar menu');
  fechar.innerHTML = '&times;';
  topo.appendChild(fechar);
  drawer.appendChild(topo);

  var lista = document.createElement('nav');
  lista.className = 'an-lista';
  lista.setAttribute('aria-label', 'Páginas do painel');
  GRUPOS.forEach(function (grupo) {
    var titulo = document.createElement('p');
    titulo.className = 'an-grupo';
    titulo.textContent = grupo[0];
    lista.appendChild(titulo);
    grupo[1].forEach(function (item) {
      var a = document.createElement('a');
      a.href = item[1];
      a.textContent = item[2];
      if (item[0] === ativo) a.setAttribute('aria-current', 'page');
      if (item[3]) { a.classList.add('admin-so-owner'); a.hidden = true; }
      lista.appendChild(a);
    });
  });
  drawer.appendChild(lista);

  var rodape = document.createElement('div');
  rodape.className = 'an-rodape';
  var sair = document.createElement('button');
  sair.type = 'button';
  sair.id = 'btn-sair';
  sair.className = 'an-sair';
  sair.textContent = 'Sair';
  var botaoTema = document.createElement('button');
  botaoTema.type = 'button';
  botaoTema.className = 'an-tema';
  botaoTema.setAttribute('role', 'switch');
  function pintarTema() { botaoTema.setAttribute('aria-checked', lerTema() === 'escuro' ? 'true' : 'false'); }
  botaoTema.innerHTML = '<span>Modo escuro</span><i></i>';
  pintarTema();
  botaoTema.addEventListener('click', function () {
    var novo = lerTema() === 'escuro' ? 'claro' : 'escuro';
    try { localStorage.setItem(CHAVE_TEMA, novo); } catch (e) { /* sem armazenamento: vale só nesta página */ }
    aplicarTema(novo); pintarTema();
  });
  rodape.appendChild(botaoTema);
  rodape.appendChild(sair);
  drawer.appendChild(rodape);

  document.body.appendChild(overlay);
  document.body.appendChild(drawer);

  // ----- abrir / fechar -----
  var aberto = false;
  function focaveis() {
    return Array.prototype.slice.call(drawer.querySelectorAll('a:not([hidden]), button'));
  }
  function abrir() {
    aberto = true;
    overlay.classList.add('aberto');
    drawer.classList.add('aberto');
    burger.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    // espera um instante: o painel só fica focável depois de começar a aparecer
    var atual = drawer.querySelector('a[aria-current="page"]') || drawer.querySelector('a');
    if (atual) setTimeout(function () { if (aberto) atual.focus(); }, 60);
  }
  function fecharMenu(devolverFoco) {
    if (!aberto) return;
    aberto = false;
    overlay.classList.remove('aberto');
    drawer.classList.remove('aberto');
    burger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (devolverFoco) burger.focus();
  }

  burger.addEventListener('click', function () { aberto ? fecharMenu(true) : abrir(); });
  fechar.addEventListener('click', function () { fecharMenu(true); });
  overlay.addEventListener('click', function () { fecharMenu(true); });
  document.addEventListener('keydown', function (evento) {
    if (!aberto) return;
    if (evento.key === 'Escape') { fecharMenu(true); return; }
    if (evento.key === 'Tab') {
      // mantém o foco dentro do menu enquanto está aberto
      var itens = focaveis();
      if (!itens.length) return;
      var primeiro = itens[0], ultimo = itens[itens.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) { evento.preventDefault(); ultimo.focus(); }
      else if (!evento.shiftKey && document.activeElement === ultimo) { evento.preventDefault(); primeiro.focus(); }
    }
  });
})();
