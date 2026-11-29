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
  var ativo = host.getAttribute('data-ativo') || '';

  // [chave, endereço, texto, soDona]  — agrupados
  var GRUPOS = [
    ['Gestão', [
      ['painel', '/admin/', 'Painel'],
      ['pedidos', '/admin/pedidos.html', 'Pedidos'],
      ['orcamentos', '/admin/orcamentos.html', 'Orçamentos'],
      ['decoracoes', '/admin/decoracoes.html', 'Galeria de decorações'],
      ['calendario', '/admin/calendario.html', 'Calendário'],
      ['clientes', '/admin/clientes.html', 'Clientes'],
    ]],
    ['Finanças', [
      ['financas', '/admin/financas.html', 'Resumo financeiro'],
      ['pagamentos', '/admin/pagamentos.html', 'Pagamentos'],
      ['despesas', '/admin/despesas.html', 'Despesas'],
      ['estatisticas', '/admin/estatisticas.html', 'Estatísticas'],
    ]],
    ['Site', [
      ['portfolio', '/admin/eventos.html', 'Os nossos eventos'],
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
      '.an-burger{display:inline-flex;flex-direction:column;justify-content:center;align-items:center;gap:5px;width:44px;height:44px;padding:0;border-radius:12px;border:1px solid rgba(50,45,40,.16);background:#FFFDF9;cursor:pointer;transition:background .15s ease,border-color .15s ease}',
      '.an-burger:hover{background:#F1E9DC;border-color:rgba(50,45,40,.3)}',
      '.an-burger:focus-visible,.an-fechar:focus-visible,.an-drawer a:focus-visible,.an-sair:focus-visible{outline:2px solid #B08B4F;outline-offset:2px}',
      '.an-burger span{display:block;width:22px;height:2px;border-radius:2px;background:#322D28}',
      '.an-overlay{position:fixed;inset:0;z-index:1000;background:rgba(50,45,40,.45);opacity:0;visibility:hidden;transition:opacity .2s ease,visibility .2s}',
      '.an-overlay.aberto{opacity:1;visibility:visible}',
      '.an-drawer{position:fixed;top:0;right:0;bottom:0;z-index:1001;width:min(330px,88vw);background:#FAF6EF;box-shadow:-12px 0 40px rgba(50,45,40,.2);display:flex;flex-direction:column;transform:translateX(100%);visibility:hidden;transition:transform .25s ease,visibility .25s;font-family:inherit;color:#322D28}',
      '.an-drawer.aberto{transform:none;visibility:visible}',
      '.an-topo{display:flex;align-items:center;justify-content:space-between;padding:20px 22px 14px;border-bottom:1px solid rgba(50,45,40,.1)}',
      '.an-topo strong{font-family:"Fraunces",Georgia,serif;font-weight:500;font-size:1.2rem}',
      '.an-fechar{width:38px;height:38px;border-radius:50%;border:0;background:transparent;font-size:1.7rem;line-height:1;color:#322D28;cursor:pointer}',
      '.an-fechar:hover{background:#F1E9DC}',
      '.an-lista{flex:1;overflow-y:auto;padding:8px 14px 18px}',
      '.an-grupo{font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;color:#B08B4F;font-weight:600;margin:18px 10px 6px}',
      '.an-drawer a{display:block;font-size:1rem;color:#322D28;text-decoration:none;padding:.7em .9em;border-radius:10px}',
      '.an-drawer a:hover{background:#F1E9DC}',
      '.an-drawer a[aria-current="page"]{background:#322D28;color:#FAF6EF}',
      '.an-drawer a[hidden]{display:none!important}',
      '.an-rodape{padding:14px 18px 22px;border-top:1px solid rgba(50,45,40,.1)}',
      '.an-sair{width:100%;font-family:inherit;font-size:.95rem;color:#6B2A34;background:transparent;border:1px solid rgba(107,42,52,.3);border-radius:10px;padding:.7em 1em;cursor:pointer}',
      '.an-sair:hover{background:rgba(107,42,52,.08)}',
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
