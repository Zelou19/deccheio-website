// Transforma o logótipo de um parceiro numa silhueta dourada, sem fundo.
// Usado no carrossel da página inicial e no painel de admin, para todos os logótipos ficarem iguais
// seja qual for o ficheiro original. O original fica guardado tal como foi enviado; isto só muda
// a forma como é mostrado.
//
//   window.logoDourado(dataUrl [, cor]) -> Promise<string>   (data URL PNG; em caso de erro devolve o original)
(function () {
  const COR_PADRAO = '#B08B4F';
  const LADO_MAX = 600;     // px — as imagens já vêm reduzidas, isto é só uma salvaguarda
  const TOL_MIN = 28;       // distância à cor do fundo abaixo da qual o pixel é fundo (transparente)
  const TOL_MAX = 90;       // distância acima da qual o pixel é logótipo (opaco); entre os dois fica suavizado

  function corParaRgb(cor) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const ctx = c.getContext('2d');
    ctx.fillStyle = cor;
    ctx.fillRect(0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2]];
  }

  // Cor de fundo = a mais comum nas margens da imagem. null se as margens já são transparentes.
  function corDoFundo(dados, w, h) {
    const contagem = new Map();
    let opacos = 0, total = 0;
    const ver = (x, y) => {
      const i = (y * w + x) * 4;
      total++;
      if (dados[i + 3] < 40) return;
      opacos++;
      const chave = ((dados[i] >> 4) << 8) | ((dados[i + 1] >> 4) << 4) | (dados[i + 2] >> 4);
      const e = contagem.get(chave) || { n: 0, r: 0, g: 0, b: 0 };
      e.n++; e.r += dados[i]; e.g += dados[i + 1]; e.b += dados[i + 2];
      contagem.set(chave, e);
    };
    for (let x = 0; x < w; x++) { ver(x, 0); ver(x, h - 1); }
    for (let y = 1; y < h - 1; y++) { ver(0, y); ver(w - 1, y); }

    if (opacos < total * 0.5 || !contagem.size) return null; // fundo já transparente
    let melhor = null;
    contagem.forEach((e) => { if (!melhor || e.n > melhor.n) melhor = e; });
    return [melhor.r / melhor.n, melhor.g / melhor.n, melhor.b / melhor.n];
  }

  function carregar(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('imagem inválida'));
      img.src = src;
    });
  }

  async function logoDourado(src, cor) {
    try {
      const img = await carregar(src);
      const escala = Math.min(1, LADO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * escala));
      const h = Math.max(1, Math.round(img.naturalHeight * escala));

      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      const imagem = ctx.getImageData(0, 0, w, h);
      const d = imagem.data;

      const fundo = corDoFundo(d, w, h);
      const [R, G, B] = corParaRgb(cor || COR_PADRAO);
      let minX = w, minY = h, maxX = -1, maxY = -1;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          let alfa = d[i + 3];
          if (fundo && alfa) {
            const dist = Math.hypot(d[i] - fundo[0], d[i + 1] - fundo[1], d[i + 2] - fundo[2]);
            const t = Math.min(1, Math.max(0, (dist - TOL_MIN) / (TOL_MAX - TOL_MIN)));
            alfa = Math.round(alfa * t);
          }
          d[i] = R; d[i + 1] = G; d[i + 2] = B; d[i + 3] = alfa;
          if (alfa > 24) {
            if (x < minX) minX = x; if (x > maxX) maxX = x;
            if (y < minY) minY = y; if (y > maxY) maxY = y;
          }
        }
      }
      if (maxX < 0) return src; // ficou tudo transparente (imagem em branco): melhor mostrar o original

      ctx.putImageData(imagem, 0, 0);
      // Corta as margens vazias, para o logótipo ocupar o espaço todo e todos ficarem com tamanho parecido
      const cw = maxX - minX + 1, ch = maxY - minY + 1;
      const saida = document.createElement('canvas');
      saida.width = cw; saida.height = ch;
      saida.getContext('2d').drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
      return saida.toDataURL('image/png');
    } catch (erro) {
      return src;
    }
  }

  window.logoDourado = logoDourado;
})();
