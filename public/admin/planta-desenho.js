// Desenho da planta 2D (partilhado entre o editor da dona e a vista só de leitura dos funcionários).
(function () {
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var E = 40; // píxeis por metro
  // ---- tipos de objetos (medidas em metros) ----
  const TIPOS = {
    mesa_redonda:    { nome: 'Mesa redonda',   w: 1.8, h: 1.8, forma: 'circulo', cor: '#E9D9B4', borda: '#B08B4F', lugares: 8 },
    mesa_retangular: { nome: 'Mesa comprida',  w: 2.4, h: 1.0, forma: 'rect',    cor: '#E9D9B4', borda: '#B08B4F', lugares: 8 },
    cadeira:         { nome: 'Cadeira',        w: 0.45, h: 0.45, forma: 'rect',  cor: '#D9CBB5', borda: '#8C8175' },
    buffet:          { nome: 'Buffet / doces', w: 2.4, h: 0.8, forma: 'rect',    cor: '#F3D9DC', borda: '#B9626F' },
    bolo:            { nome: 'Bolo',           w: 0.6, h: 0.6, forma: 'circulo', cor: '#F3D9DC', borda: '#B9626F' },
    arco:            { nome: 'Arco de flores', w: 2.2, h: 0.5, forma: 'arco',    cor: 'none',    borda: '#2E6B4F' },
    painel:          { nome: 'Painel / fundo', w: 2.4, h: 0.15, forma: 'rect',   cor: '#B08B4F', borda: '#8A6A36' },
    baloes:          { nome: 'Balões',         w: 1.5, h: 1.0, forma: 'baloes',  cor: '#E9A3AD', borda: '#B9626F' },
    palco:           { nome: 'Palco',          w: 4.0, h: 2.5, forma: 'rect',    cor: '#CFE3D8', borda: '#2E6B4F' },
    pista:           { nome: 'Pista de dança', w: 4.0, h: 4.0, forma: 'rect',    cor: '#EDE6F5', borda: '#7A5EA8' },
    bar:             { nome: 'Bar',            w: 2.0, h: 0.8, forma: 'rect',    cor: '#D6E4F0', borda: '#4A7BA6' },
    entrada:         { nome: 'Entrada',        w: 1.4, h: 0.3, forma: 'rect',    cor: '#EADFCF', borda: '#6B2A34' },
    mesa_noivos:     { nome: 'Mesa dos noivos', w: 4.0, h: 1.0, forma: 'rect', cor: '#F3E3B5', borda: '#B08B4F', lugares: 4 },
    mesa_presentes:  { nome: 'Mesa de presentes', w: 1.4, h: 0.8, forma: 'rect', cor: '#F3D9DC', borda: '#B9626F' },
    livro_honra:     { nome: 'Livro de honra', w: 0.8, h: 0.5, forma: 'rect', cor: '#EADFCF', borda: '#6B2A34' },
    photobooth:      { nome: 'Photobooth',     w: 2.0, h: 2.0, forma: 'rect', cor: '#EDE6F5', borda: '#7A5EA8' },
    dj:              { nome: 'DJ / som',       w: 2.0, h: 0.9, forma: 'rect', cor: '#D6E4F0', borda: '#4A7BA6' },
    sofa:            { nome: 'Sofá / lounge',  w: 2.0, h: 0.9, forma: 'rect', cor: '#E4D8C4', borda: '#8C8175' },
    texto:           { nome: 'Texto',          w: 1.5, h: 0.5, forma: 'texto',   cor: 'none',    borda: 'none' },
  };
  
  function desenharItem(i, selecionado) {
    const t = TIPOS[i.tipo]; if (!t) return '';
    const w = i.w * E, h = i.h * E;
    let f = '';
    if (t.forma === 'circulo') f = `<ellipse rx="${w / 2}" ry="${h / 2}" fill="${t.cor}" stroke="${t.borda}" stroke-width="1.5"/>`;
    else if (t.forma === 'rect') f = `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="3" fill="${t.cor}" stroke="${t.borda}" stroke-width="1.5"/>`;
    else if (t.forma === 'arco') f = `<path d="M ${-w / 2} ${h / 2} A ${w / 2} ${h} 0 0 1 ${w / 2} ${h / 2}" fill="none" stroke="${t.borda}" stroke-width="4" stroke-linecap="round"/><path d="M ${-w / 2} ${h / 2} A ${w / 2} ${h} 0 0 1 ${w / 2} ${h / 2}" fill="none" stroke="#E9A3AD" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round"/><rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h * 1.5}" fill="transparent"/>`;
    else if (t.forma === 'baloes') f = [[-.28, .1, .3], [.05, -.2, .33], [.3, .12, .28], [-.05, .22, .26]].map(([a, b, r], k) => `<circle cx="${a * w}" cy="${b * h}" r="${r * Math.min(w, h)}" fill="${['#E9A3AD', '#E9D9B4', '#CFE3D8', '#EDE6F5'][k]}" stroke="${t.borda}" stroke-width="1"/>`).join('');
    else if (t.forma === 'texto') f = `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" fill="transparent" stroke="${selecionado ? 'none' : '#ccc'}" stroke-dasharray="3 3"/>`;
    // cadeiras à volta das mesas
    let cad = '';
    const n = Math.round(i.lugares || 0);
    if (n > 0 && i.tipo === 'mesa_redonda') {
      const r = Math.max(w, h) / 2 + 0.28 * E;
      for (let k = 0; k < n; k++) { const a = (k / n) * 2 * Math.PI; cad += `<circle cx="${Math.cos(a) * r}" cy="${Math.sin(a) * r}" r="${0.2 * E}" fill="#D9CBB5" stroke="#8C8175" stroke-width="1"/>`; }
    } else if (n > 0 && i.tipo === 'mesa_noivos') { // cadeiras só do lado dos convidados
      for (var q = 0; q < n; q++) { var xq = (-w / 2) + (w * (q + 0.5)) / n; cad += '<circle cx="' + xq + '" cy="' + (h / 2 + 0.28 * E) + '" r="' + (0.2 * E) + '" fill="#D9CBB5" stroke="#8C8175" stroke-width="1"/>'; }
    } else if (n > 0 && i.tipo === 'mesa_retangular') {
      const cima = Math.ceil(n / 2), baixo = n - cima;
      [[cima, -1], [baixo, 1]].forEach(([q, lado]) => { for (let k = 0; k < q; k++) { const x = (-w / 2) + (w * (k + 0.5)) / q; cad += `<circle cx="${x}" cy="${lado * (h / 2 + 0.28 * E)}" r="${0.2 * E}" fill="#D9CBB5" stroke="#8C8175" stroke-width="1"/>`; } });
    }
    const tam = Math.max(9, Math.min(14, Math.min(w, Math.max(h, 40)) / 6 + 6));
    const rotulo = i.rotulo ? `<text transform="rotate(${-i.rot})" text-anchor="middle" dominant-baseline="central" font-family="Work Sans, Arial, sans-serif" font-size="${i.tipo === 'texto' ? 14 : tam}" fill="#322D28" style="pointer-events:none">${esc(i.rotulo)}</text>` : '';
    const caixa = selecionado ? `<rect x="${-w / 2 - 6}" y="${-h / 2 - 6}" width="${w + 12}" height="${h + 12}" rx="6" fill="none" stroke="#6B2A34" stroke-width="2" stroke-dasharray="6 4" style="pointer-events:none"/>` : '';
    return `<g class="item" data-id="${esc(i.id)}" transform="translate(${i.x * E} ${i.y * E}) rotate(${i.rot})">${cad}${f}${rotulo}${caixa}</g>`;
  }
  
  
  function fundo(planta) {
    var W = planta.largura * E, H = planta.comprimento * E;
    var g = '<rect width="' + W + '" height="' + H + '" fill="#FFFFFF"/>';
    for (var m = 1; m < planta.largura; m++) g += '<line x1="' + m * E + '" y1="0" x2="' + m * E + '" y2="' + H + '" stroke="' + (m % 5 === 0 ? '#E3DACB' : '#F1ECE2') + '" stroke-width="1"/>';
    for (var n = 1; n < planta.comprimento; n++) g += '<line x1="0" y1="' + n * E + '" x2="' + W + '" y2="' + n * E + '" stroke="' + (n % 5 === 0 ? '#E3DACB' : '#F1ECE2') + '" stroke-width="1"/>';
    g += '<rect x="1" y="1" width="' + (W - 2) + '" height="' + (H - 2) + '" fill="none" stroke="#8C8175" stroke-width="2"/>';
    g += '<text x="' + W / 2 + '" y="' + (H - 6) + '" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#8C8175">' + planta.largura + ' m</text>';
    g += '<text transform="translate(12 ' + H / 2 + ') rotate(-90)" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#8C8175">' + planta.comprimento + ' m</text>';
    return g;
  }
  // Escreve a planta inteira no <svg>; zoom multiplica o tamanho no ecrã
  function desenhar(svg, planta, selecionadoId, zoom) {
    var W = planta.largura * E, H = planta.comprimento * E;
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('width', W * zoom); svg.setAttribute('height', H * zoom);
    svg.innerHTML = fundo(planta) + planta.itens.map(function (i) { return desenharItem(i, i.id === selecionadoId); }).join('');
  }
  window.PlantaDesenho = { TIPOS: TIPOS, E: E, desenharItem: desenharItem, desenhar: desenhar };
})();
