/* Jogos: Colorir (desenhos com contorno) e Desenho livre.
 *
 * Duas camadas: a tinta (por baixo, fundo branco) e o contorno (por cima, transparente).
 * Assim o pincel nunca tapa as linhas e o balde enche só a zona tocada.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;

  const LARGURA = 1000;
  const ALTURA = 750;
  const MAX_DESFAZER = 12;

  const CORES = [
    ['#e63946', 'Vermelho'], ['#ff8c1a', 'Laranja'], ['#ffd60a', 'Amarelo'], ['#ffe8a3', 'Bege'],
    ['#8ac926', 'Verde-claro'], ['#2a9d4b', 'Verde'], ['#2ec4b6', 'Verde-água'], ['#4cc9f0', 'Azul-claro'],
    ['#3a5bd9', 'Azul'], ['#c8a2ff', 'Lilás'], ['#8e44ad', 'Roxo'], ['#ff70a6', 'Cor-de-rosa'],
    ['#9d0208', 'Vermelho-escuro'], ['#f6c9a0', 'Cor de pele'], ['#8b5a2b', 'Castanho'], ['#9e9e9e', 'Cinzento'],
    ['#222222', 'Preto'], ['#ffffff', 'Branco']
  ];

  const CARIMBOS = ['⭐', '❤️', '🌸', '🦋', '🐶', '🐱', '🌈', '☀️', '🍎', '🐟', '🚗', '🎈'];

  const TAMANHOS = [
    { nome: 'Fino', pincel: 6, carimbo: 50 },
    { nome: 'Médio', pincel: 16, carimbo: 90 },
    { nome: 'Grosso', pincel: 30, carimbo: 140 },
    { nome: 'Muito grosso', pincel: 54, carimbo: 200 }
  ];

  const FERRAMENTAS = [
    { id: 'pincel', icone: '🖌️', nome: 'Pincel' },
    { id: 'balde', icone: '🪣', nome: 'Balde de tinta' },
    { id: 'borracha', icone: '🧽', nome: 'Borracha' },
    { id: 'carimbo', icone: '⭐', nome: 'Carimbos' }
  ];

  const FONTE_EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  // ===== Guardar no dispositivo (o desenho continua da próxima vez) =====
  function chave(id) { return 'pintar:' + id; }

  function guardarLocal(id, dataUrl) {
    try {
      localStorage.setItem(chave(id), dataUrl);
    } catch (e) {
      // sem espaço: apaga os outros desenhos guardados e tenta outra vez
      Object.keys(localStorage).filter(k => k.startsWith('pintar:') && k !== chave(id)).forEach(k => localStorage.removeItem(k));
      try { localStorage.setItem(chave(id), dataUrl); } catch (e2) { /* paciência */ }
    }
  }

  function svgUrl(desenho) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(DesenhosPintar.svgCompleto(desenho, LARGURA, ALTURA));
  }

  function carregarImagem(src) {
    return new Promise((ok, falha) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = falha;
      img.src = src;
    });
  }

  // ===== Balde de tinta (preenchimento por linhas) =====
  function hexParaRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // barreira(i) diz se o píxel i trava a tinta
  function encher(tinta, x0, y0, cor, barreira, alargar) {
    const w = LARGURA, h = ALTURA;
    const img = tinta.getImageData(0, 0, w, h);
    const d = img.data;
    const zona = new Uint8Array(w * h);
    const inicio = y0 * w + x0;
    if (barreira(inicio, d)) return false;

    const pilha = [inicio];
    while (pilha.length) {
      const i = pilha.pop();
      if (zona[i]) continue;
      const y = (i / w) | 0;
      let esq = i, dir = i;
      const linha = y * w;
      while (esq > linha && !zona[esq - 1] && !barreira(esq - 1, d)) esq--;
      while (dir < linha + w - 1 && !zona[dir + 1] && !barreira(dir + 1, d)) dir++;
      let cimaAberto = false, baixoAberto = false;
      for (let j = esq; j <= dir; j++) {
        zona[j] = 1;
        if (y > 0) {
          const c = j - w;
          const livre = !zona[c] && !barreira(c, d);
          if (livre && !cimaAberto) pilha.push(c);
          cimaAberto = livre;
        }
        if (y < h - 1) {
          const b = j + w;
          const livre = !zona[b] && !barreira(b, d);
          if (livre && !baixoAberto) pilha.push(b);
          baixoAberto = livre;
        }
      }
    }

    // Alarga um pouco para debaixo das linhas (evita um risco branco junto ao contorno)
    for (let passo = 0; passo < alargar; passo++) {
      const novos = [];
      for (let i = 0; i < zona.length; i++) {
        if (zona[i]) continue;
        const x = i % w;
        if ((x > 0 && zona[i - 1] === 1) || (x < w - 1 && zona[i + 1] === 1) ||
            (i >= w && zona[i - w] === 1) || (i < zona.length - w && zona[i + w] === 1)) novos.push(i);
      }
      novos.forEach(i => { zona[i] = 1; });
    }

    const [r, g, b] = hexParaRgb(cor);
    for (let i = 0; i < zona.length; i++) {
      if (!zona[i]) continue;
      const k = i * 4;
      d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
    }
    tinta.putImageData(img, 0, 0);
    return true;
  }

  // ===== Ecrã de pintura =====
  function editor(ecra, ctx, { id, desenho }) {
    const root = el('div', { class: 'pintar' });
    ecra.classList.add('ecra-pintar');

    // --- camadas ---
    const telaTinta = el('canvas', { class: 'camada-tinta', width: LARGURA, height: ALTURA, 'aria-label': 'Folha para pintar', role: 'img' });
    const telaContorno = el('canvas', { class: 'camada-contorno', width: LARGURA, height: ALTURA, 'aria-hidden': 'true' });
    const tinta = telaTinta.getContext('2d', { willReadFrequently: true });
    const contorno = telaContorno.getContext('2d', { willReadFrequently: true });
    const moldura = el('div', { class: 'pintar-moldura' }, [telaTinta, telaContorno]);
    const area = el('div', { class: 'pintar-area' }, [moldura]);

    let mascara = null; // alfa do contorno (onde há linha)

    tinta.fillStyle = '#fff';
    tinta.fillRect(0, 0, LARGURA, ALTURA);

    // --- estado ---
    let ferramenta = 'pincel';
    let cor = CORES[0][0];
    let tamanho = 1;
    let carimbo = CARIMBOS[0];
    const historico = [];

    // --- ferramentas ---
    const botoesFerramenta = {};
    const barraFerramentas = el('div', { class: 'pintar-ferramentas', role: 'toolbar', 'aria-label': 'Ferramentas' });
    FERRAMENTAS.forEach(f => {
      const b = el('button', { class: 'pintar-btn', 'aria-label': f.nome, title: f.nome, 'aria-pressed': 'false', text: f.icone, onclick: () => escolherFerramenta(f.id) });
      botoesFerramenta[f.id] = b;
      barraFerramentas.appendChild(b);
    });
    barraFerramentas.appendChild(el('span', { class: 'pintar-separador', 'aria-hidden': 'true' }));
    const btnDesfazer = el('button', { class: 'pintar-btn', 'aria-label': 'Desfazer', title: 'Desfazer', text: '↩️', onclick: desfazer });
    const btnApagar = el('button', { class: 'pintar-btn', 'aria-label': 'Apagar tudo', title: 'Apagar tudo', text: '🗑️', onclick: apagarTudo });
    const btnGuardar = el('button', { class: 'pintar-btn', 'aria-label': 'Guardar imagem', title: 'Guardar imagem', text: '💾', onclick: guardarImagem });
    barraFerramentas.append(btnDesfazer, btnApagar, btnGuardar);

    // --- tamanhos e cores ---
    const botoesTamanho = [];
    const tamanhos = el('div', { class: 'pintar-tamanhos', role: 'group', 'aria-label': 'Tamanho' });
    TAMANHOS.forEach((t, i) => {
      const ponto = el('span', { class: 'pintar-ponto' });
      ponto.style.width = ponto.style.height = (8 + i * 8) + 'px';
      const b = el('button', { class: 'pintar-btn pintar-btn-tamanho', 'aria-label': t.nome, title: t.nome, 'aria-pressed': 'false', onclick: () => escolherTamanho(i) }, [ponto]);
      botoesTamanho.push(b);
      tamanhos.appendChild(b);
    });

    const botoesCor = [];
    const paleta = el('div', { class: 'pintar-paleta', role: 'group', 'aria-label': 'Cores' });
    CORES.forEach(([hex, nome]) => {
      const b = el('button', { class: 'pintar-cor', 'aria-label': nome, title: nome, 'aria-pressed': 'false', onclick: () => escolherCor(hex) });
      b.style.background = hex;
      b.dataset.cor = hex;
      botoesCor.push(b);
      paleta.appendChild(b);
    });

    const botoesCarimbo = [];
    const carimbos = el('div', { class: 'pintar-paleta pintar-carimbos', role: 'group', 'aria-label': 'Carimbos', hidden: '' });
    CARIMBOS.forEach(c => {
      const b = el('button', { class: 'pintar-cor pintar-carimbo', 'aria-label': 'Carimbo ' + c, 'aria-pressed': 'false', text: c, onclick: () => escolherCarimbo(c) });
      botoesCarimbo.push(b);
      carimbos.appendChild(b);
    });

    const lateral = el('div', { class: 'pintar-lateral' }, [tamanhos, paleta, carimbos]);
    root.append(barraFerramentas, area, lateral);
    ecra.appendChild(root);

    function escolherFerramenta(f) {
      ferramenta = f;
      C.som('toque');
      for (const [k, b] of Object.entries(botoesFerramenta)) b.setAttribute('aria-pressed', String(k === f));
      paleta.hidden = f === 'carimbo';
      carimbos.hidden = f !== 'carimbo';
      tamanhos.classList.toggle('inativo', f === 'balde');
      moldura.dataset.ferramenta = f;
    }
    function escolherTamanho(i) {
      tamanho = i;
      C.som('toque');
      botoesTamanho.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    }
    function escolherCor(hex) {
      cor = hex;
      C.som('toque');
      botoesCor.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cor === hex)));
      botoesTamanho.forEach(b => { b.firstChild.style.background = hex === '#ffffff' ? '#ddd' : hex; });
      if (ferramenta === 'borracha') escolherFerramenta('pincel');
    }
    function escolherCarimbo(c) {
      carimbo = c;
      C.som('toque');
      botoesCarimbo.forEach(b => b.setAttribute('aria-pressed', String(b.textContent === c)));
    }

    // --- desfazer e guardar automático ---
    function lembrar() {
      historico.push(tinta.getImageData(0, 0, LARGURA, ALTURA));
      if (historico.length > MAX_DESFAZER) historico.shift();
      btnDesfazer.disabled = false;
    }
    function desfazer() {
      const anterior = historico.pop();
      if (!anterior) return;
      tinta.putImageData(anterior, 0, 0);
      btnDesfazer.disabled = historico.length === 0;
      C.som('toque');
      agendarGravacao();
    }
    function apagarTudo() {
      lembrar();
      tinta.fillStyle = '#fff';
      tinta.fillRect(0, 0, LARGURA, ALTURA);
      ctx.mostrarAviso('Folha limpa! Podes desfazer com ↩️');
      agendarGravacao();
    }

    let timerGravar = null;
    function agendarGravacao() {
      clearTimeout(timerGravar);
      timerGravar = setTimeout(gravarAgora, 700);
    }
    function gravarAgora() {
      if (timerGravar === null) return;
      clearTimeout(timerGravar);
      timerGravar = null;
      guardarLocal(id, telaTinta.toDataURL('image/png'));
    }

    // --- guardar imagem no dispositivo (Fotografias / Transferências) ---
    function imagemFinal() {
      const c = el('canvas', { width: LARGURA, height: ALTURA });
      const g = c.getContext('2d');
      g.drawImage(telaTinta, 0, 0);
      g.drawImage(telaContorno, 0, 0);
      return c;
    }
    function guardarImagem() {
      C.som('toque');
      imagemFinal().toBlob(async blob => {
        if (!blob) return;
        const nome = 'desenho-' + (desenho ? desenho.id : 'livre') + '-' + new Date().toISOString().slice(0, 10) + '.png';
        const ficheiro = new File([blob], nome, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [ficheiro] })) {
          try {
            await navigator.share({ files: [ficheiro], title: 'O meu desenho' });
            return;
          } catch (e) {
            if (e && e.name === 'AbortError') return;
          }
        }
        const url = URL.createObjectURL(blob);
        const a = el('a', { href: url, download: nome });
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        ctx.mostrarAviso('Desenho guardado! 🖼️');
      }, 'image/png');
    }

    // --- desenhar com o dedo / rato / caneta ---
    let ativo = null; // { id, x, y }

    function ponto(e) {
      const r = telaTinta.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(LARGURA - 1, (e.clientX - r.left) * LARGURA / r.width)),
        y: Math.max(0, Math.min(ALTURA - 1, (e.clientY - r.top) * ALTURA / r.height))
      };
    }

    function traco(de, ate) {
      tinta.strokeStyle = ferramenta === 'borracha' ? '#ffffff' : cor;
      tinta.lineWidth = TAMANHOS[tamanho].pincel * (ferramenta === 'borracha' ? 1.6 : 1);
      tinta.lineCap = 'round';
      tinta.lineJoin = 'round';
      tinta.beginPath();
      tinta.moveTo(de.x, de.y);
      tinta.lineTo(ate.x, ate.y);
      tinta.stroke();
    }

    function balde(p) {
      const x = Math.floor(p.x), y = Math.floor(p.y);
      let barreira;
      if (mascara) {
        barreira = i => mascara[i] >= 90;
      } else {
        const d0 = tinta.getImageData(x, y, 1, 1).data;
        const r0 = d0[0], g0 = d0[1], b0 = d0[2];
        barreira = (i, d) => {
          const k = i * 4;
          return Math.abs(d[k] - r0) + Math.abs(d[k + 1] - g0) + Math.abs(d[k + 2] - b0) > 90;
        };
        if (hexParaRgb(cor).every((v, i) => v === d0[i])) return; // já é desta cor
      }
      const copia = tinta.getImageData(0, 0, LARGURA, ALTURA);
      if (encher(tinta, x, y, cor, barreira, mascara ? 3 : 1)) {
        historico.push(copia);
        if (historico.length > MAX_DESFAZER) historico.shift();
        btnDesfazer.disabled = false;
        C.som('certo');
        agendarGravacao();
      }
    }

    function poeCarimbo(p) {
      lembrar();
      const t = TAMANHOS[tamanho].carimbo;
      tinta.font = t + 'px ' + FONTE_EMOJI;
      tinta.textAlign = 'center';
      tinta.textBaseline = 'middle';
      tinta.fillText(carimbo, p.x, p.y);
      C.som('toque');
      agendarGravacao();
    }

    function aoBaixar(e) {
      if (ativo || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      const p = ponto(e);
      if (ferramenta === 'balde') return balde(p);
      if (ferramenta === 'carimbo') return poeCarimbo(p);
      lembrar();
      ativo = { id: e.pointerId, x: p.x, y: p.y };
      try { telaTinta.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }
      traco(p, { x: p.x + 0.01, y: p.y });
    }
    function aoMover(e) {
      if (!ativo || e.pointerId !== ativo.id) return;
      e.preventDefault();
      const eventos = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      (eventos.length ? eventos : [e]).forEach(ev => {
        const p = ponto(ev);
        traco(ativo, p);
        ativo.x = p.x; ativo.y = p.y;
      });
    }
    function aoLevantar(e) {
      if (!ativo || e.pointerId !== ativo.id) return;
      ativo = null;
      agendarGravacao();
    }
    telaTinta.addEventListener('pointerdown', aoBaixar);
    telaTinta.addEventListener('pointermove', aoMover);
    telaTinta.addEventListener('pointerup', aoLevantar);
    telaTinta.addEventListener('pointercancel', aoLevantar);
    telaTinta.addEventListener('contextmenu', e => e.preventDefault());

    // --- tamanho do ecrã: a folha (4:3) ocupa o espaço disponível ---
    function ajustar() {
      const topo = root.getBoundingClientRect().top + window.scrollY;
      const fundo = parseFloat(getComputedStyle(ecra).paddingBottom) || 0;
      root.style.height = Math.max(260, window.innerHeight - topo - fundo) + 'px';
      const w = area.clientWidth, h = area.clientHeight;
      const largura = Math.min(w, h * LARGURA / ALTURA);
      moldura.style.width = Math.floor(largura) + 'px';
      moldura.style.height = Math.floor(largura * ALTURA / LARGURA) + 'px';
    }
    const ro = window.ResizeObserver ? new ResizeObserver(ajustar) : null;
    if (ro) ro.observe(area);
    window.addEventListener('resize', ajustar);
    window.addEventListener('orientationchange', ajustar);
    requestAnimationFrame(ajustar);

    // --- carregar contorno e desenho guardado ---
    escolherFerramenta('pincel');
    escolherTamanho(1);
    escolherCor(cor);
    escolherCarimbo(carimbo);
    btnDesfazer.disabled = true;

    const guardado = localStorage.getItem(chave(id));
    if (guardado) {
      carregarImagem(guardado).then(img => tinta.drawImage(img, 0, 0, LARGURA, ALTURA)).catch(() => {});
    }
    if (desenho) {
      carregarImagem(svgUrl(desenho)).then(img => {
        contorno.drawImage(img, 0, 0, LARGURA, ALTURA);
        const d = contorno.getImageData(0, 0, LARGURA, ALTURA).data;
        mascara = new Uint8Array(LARGURA * ALTURA);
        for (let i = 0; i < mascara.length; i++) mascara[i] = d[i * 4 + 3];
      }).catch(() => ctx.mostrarAviso('Não foi possível abrir o desenho.'));
    }

    return function limpar() {
      if (timerGravar !== null) gravarAgora();
      if (ro) ro.disconnect();
      window.removeEventListener('resize', ajustar);
      window.removeEventListener('orientationchange', ajustar);
      ecra.classList.remove('ecra-pintar');
    };
  }

  // ===== Escolher desenho para colorir =====
  function galeria(ecra) {
    ecra.appendChild(el('p', { class: 'subtitulo', text: 'Escolhe um desenho para pintar:' }));
    const grelha = el('div', { class: 'grelha pintar-galeria' });
    DesenhosPintar.lista.forEach(d => {
      const miniatura = el('span', { class: 'pintar-miniatura', 'aria-hidden': 'true' });
      const guardado = localStorage.getItem(chave('colorir:' + d.id));
      miniatura.style.backgroundImage = 'url("' + svgUrl(d) + '")' + (guardado ? ', url("' + guardado + '")' : '');
      grelha.appendChild(el('button', {
        class: 'cartao pintar-cartao',
        onclick: () => { C.som('toque'); App.ir('#/pintar/colorir/' + d.id); }
      }, [miniatura, el('span', { class: 'nome', text: d.nome })]));
    });
    ecra.appendChild(grelha);
  }

  App.registarJogo({
    id: 'colorir',
    categoria: 'pintar',
    nome: 'Colorir',
    icone: '🖍️',
    cor: 'rosa',
    descricao: 'Desenhos para pintar',
    iniciar(ecra, ctx) {
      const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      const desenho = DesenhosPintar.lista.find(d => d.id === partes[2]);
      if (!desenho) return galeria(ecra);
      ctx.titulo('🖍️ ' + desenho.nome);
      return editor(ecra, ctx, { id: 'colorir:' + desenho.id, desenho });
    }
  });

  App.registarJogo({
    id: 'desenho-livre',
    categoria: 'pintar',
    nome: 'Desenho livre',
    icone: '🖌️',
    cor: 'roxo',
    descricao: 'Folha em branco',
    iniciar(ecra, ctx) {
      return editor(ecra, ctx, { id: 'livre', desenho: null });
    }
  });
})();
