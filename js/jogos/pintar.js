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

  // Cores mágicas: brilhantes, arco-íris e néon
  const CORES_MAGICAS = [
    { efeito: 'brilho', hex: '#e0a800', nome: 'Dourado com brilhantes' },
    { efeito: 'brilho', hex: '#aab4c3', nome: 'Prateado com brilhantes' },
    { efeito: 'brilho', hex: '#ff4fa3', nome: 'Cor-de-rosa com brilhantes' },
    { efeito: 'brilho', hex: '#2bb3e6', nome: 'Azul com brilhantes' },
    { efeito: 'arcoiris', hex: '#ff0000', nome: 'Arco-íris' },
    { efeito: 'neon', hex: '#ff2bd6', nome: 'Néon cor-de-rosa' },
    { efeito: 'neon', hex: '#39ff14', nome: 'Néon verde' },
    { efeito: 'neon', hex: '#00e5ff', nome: 'Néon azul' }
  ];

  // Autocolantes por temas
  const TEMAS_CARIMBOS = [
    { icone: '🐶', nome: 'Animais', lista: ['🐶', '🐱', '🐰', '🦊', '🐻', '🐼', '🐨', '🦁', '🐯', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🦄', '🐝', '🦋', '🐞', '🐢', '🐙', '🐠', '🐬', '🦖'] },
    { icone: '🌸', nome: 'Natureza', lista: ['🌸', '🌻', '🌷', '🌹', '🌈', '☀️', '🌙', '⭐', '☁️', '❄️', '🌳', '🌵', '🍄', '🍁', '🌊', '🔥'] },
    { icone: '🍎', nome: 'Comida', lista: ['🍎', '🍓', '🍌', '🍉', '🍇', '🍒', '🍕', '🍔', '🍦', '🍩', '🍪', '🎂', '🍭', '🧁', '🥕', '🌽'] },
    { icone: '🚗', nome: 'Coisas', lista: ['🚗', '🚀', '✈️', '🚂', '⛵', '🏠', '🏰', '⚽', '🎈', '🎁', '👑', '💎', '❤️', '💜', '🎵', '🎨'] }
  ];
  const CARIMBOS = TEMAS_CARIMBOS[0].lista;

  const TAMANHOS = [
    { nome: 'Fino', pincel: 6, carimbo: 50 },
    { nome: 'Médio', pincel: 16, carimbo: 90 },
    { nome: 'Grosso', pincel: 30, carimbo: 140 },
    { nome: 'Muito grosso', pincel: 54, carimbo: 200 }
  ];

  const FERRAMENTAS = [
    { id: 'pincel', icone: '🖌️', nome: 'Pincel' },
    { id: 'giz', icone: '🖍️', nome: 'Lápis de cera' },
    { id: 'spray', icone: '💨', nome: 'Spray' },
    { id: 'espelho', icone: '🦋', nome: 'Pincel espelho (pinta dos dois lados)' },
    { id: 'trilho', icone: '🌟', nome: 'Trilho de estrelas e corações' },
    { id: 'balde', icone: '🪣', nome: 'Balde de tinta' },
    { id: 'borracha', icone: '🧽', nome: 'Borracha' },
    { id: 'carimbo', icone: '⭐', nome: 'Carimbos' }
  ];

  const FONTE_EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

  // ===== Guardar no dispositivo (o desenho continua da próxima vez) =====
  // Guarda em IndexedDB (cabe muito mais do que no localStorage, que enchia com os brilhantes).
  // Cada criança (perfil) tem os seus desenhos; o primeiro perfil usa as chaves antigas.
  function chave(id) { return (window.Perfis ? Perfis.prefixoDados() : '') + 'pintar:' + id; }
  // quando foi pintado pela última vez (para ordenar "Os meus desenhos")
  function chaveQuando(id) { return 'pintar-quando:' + chave(id); }

  const Armazem = (function () {
    let bd = null;
    const pendentes = new Map(); // id -> promessa da última gravação

    function abrir() {
      if (!bd) {
        // pede ao browser para não apagar os desenhos quando houver pouco espaço
        if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
        bd = new Promise((ok, falha) => {
          if (!window.indexedDB) return falha(new Error('sem IndexedDB'));
          const pedido = indexedDB.open('gameon-pintar', 1);
          pedido.onupgradeneeded = () => pedido.result.createObjectStore('desenhos');
          pedido.onsuccess = () => ok(pedido.result);
          pedido.onerror = () => falha(pedido.error);
        });
      }
      return bd;
    }
    function operacao(modo, fazer) {
      return abrir().then(db => new Promise((ok, falha) => {
        const tx = db.transaction('desenhos', modo);
        const pedido = fazer(tx.objectStore('desenhos'));
        tx.oncomplete = () => ok(pedido && pedido.result);
        tx.onerror = () => falha(tx.error);
        tx.onabort = () => falha(tx.error);
      }));
    }
    function dataUrlParaBlob(url) {
      return fetch(url).then(r => r.blob());
    }

    return {
      // blob pode ser uma promessa (toBlob é assíncrono); quem ler entretanto espera por ela
      guardar(id, blob) {
        try { localStorage.setItem(chaveQuando(id), String(Date.now())); } catch (e) { /* ok */ }
        const antes = pendentes.get(id) || Promise.resolve();
        const p = antes.catch(() => {}).then(() => blob).then(b => b && operacao('readwrite', st => st.put(b, chave(id))))
          .then(() => { try { localStorage.removeItem(chave(id)); } catch (e) { /* ok */ } });
        pendentes.set(id, p);
        p.catch(err => console.warn('Não foi possível guardar o desenho:', err)).then(() => {
          if (pendentes.get(id) === p) pendentes.delete(id);
        });
        return p;
      },
      // ids de todos os desenhos guardados (sem o prefixo "pintar:")
      async listar() {
        let chaves = [];
        try { chaves = await operacao('readonly', st => st.getAllKeys()); } catch (e) { /* sem IndexedDB */ }
        const prefixo = chave(''); // só os desenhos da criança que está a jogar
        const ids = new Set((chaves || []).filter(k => typeof k === 'string' && k.startsWith(prefixo)).map(k => k.slice(prefixo.length)));
        Object.keys(localStorage).filter(k => k.startsWith(prefixo)).forEach(k => ids.add(k.slice(prefixo.length)));
        return [...ids];
      },
      async apagar(id) {
        try { await operacao('readwrite', st => st.delete(chave(id))); } catch (e) { /* ok */ }
        try { localStorage.removeItem(chave(id)); localStorage.removeItem(chaveQuando(id)); } catch (e) { /* ok */ }
      },
      async ler(id) {
        if (pendentes.has(id)) { try { await pendentes.get(id); } catch (e) { /* ok */ } }
        try {
          const blob = await operacao('readonly', st => st.get(chave(id)));
          if (blob) return blob;
        } catch (e) { /* sem IndexedDB: tenta o antigo */ }
        // desenhos guardados pela versão antiga (localStorage): passa-os para o IndexedDB
        const antigo = localStorage.getItem(chave(id));
        if (!antigo) return null;
        const blob = await dataUrlParaBlob(antigo);
        this.guardar(id, blob);
        return blob;
      }
    };
  })();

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

  // ===== Exemplo pintado (Pintura guiada) =====
  // Enche, de uma vez, a zona de cada ponto da sugestão; devolve um canvas com o desenho pintado.
  const cacheExemplos = new Map();
  function gerarExemplo(desenho, sugestao, w, h) {
    return calcularExemplo(desenho, sugestao, w, h).then(o => o.canvas);
  }
  function calcularExemplo(desenho, sugestao, w, h) {
    const k = desenho.id + ':' + w;
    if (!cacheExemplos.has(k)) {
      const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(DesenhosPintar.svgCompleto(desenho, w, h));
      cacheExemplos.set(k, carregarImagem(url).then(img => {
        const c = document.createElement('canvas');
        c.width = w; c.height = h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage(img, 0, 0, w, h);
        const linhas = g.getImageData(0, 0, w, h).data;
        const n = w * h;
        const barreira = new Uint8Array(n);
        for (let i = 0; i < n; i++) barreira[i] = linhas[i * 4 + 3] >= 90 ? 1 : 0;
        const zona = new Int16Array(n).fill(-1);
        const cores = sugestao.map(([, , cor]) => hexParaRgb(cor));
        sugestao.forEach(([x, y], idx) => {
          const x0 = Math.round(x * w / 800), y0 = Math.round(y * h / 600);
          if (x0 < 0 || y0 < 0 || x0 >= w || y0 >= h) return;
          const ini = y0 * w + x0;
          if (barreira[ini] || zona[ini] !== -1) return;
          const pilha = [ini];
          while (pilha.length) {
            const i = pilha.pop();
            if (zona[i] !== -1) continue;
            const linha = i - (i % w);
            let e = i, d = i;
            while (e > linha && !barreira[e - 1] && zona[e - 1] === -1) e--;
            while (d < linha + w - 1 && !barreira[d + 1] && zona[d + 1] === -1) d++;
            for (let j = e; j <= d; j++) {
              zona[j] = idx;
              if (j >= w && !barreira[j - w] && zona[j - w] === -1) pilha.push(j - w);
              if (j < n - w && !barreira[j + w] && zona[j + w] === -1) pilha.push(j + w);
            }
          }
        });
        // alarga para debaixo das linhas
        const passos = Math.max(1, Math.round(3 * w / 1000));
        for (let p = 0; p < passos; p++) {
          const novos = [];
          for (let i = 0; i < n; i++) {
            if (zona[i] !== -1) continue;
            const x = i % w;
            const v = (x > 0 && zona[i - 1] !== -1) ? zona[i - 1] : (x < w - 1 && zona[i + 1] !== -1) ? zona[i + 1] :
              (i >= w && zona[i - w] !== -1) ? zona[i - w] : (i < n - w && zona[i + w] !== -1) ? zona[i + w] : -1;
            if (v !== -1) novos.push(i, v);
          }
          for (let q = 0; q < novos.length; q += 2) zona[novos[q]] = novos[q + 1];
        }
        const img2 = g.createImageData(w, h);
        const d2 = img2.data;
        for (let i = 0; i < n; i++) {
          const c2 = zona[i] === -1 ? [255, 255, 255] : cores[zona[i]];
          d2[i * 4] = c2[0]; d2[i * 4 + 1] = c2[1]; d2[i * 4 + 2] = c2[2]; d2[i * 4 + 3] = 255;
        }
        g.putImageData(img2, 0, 0);
        g.drawImage(img, 0, 0, w, h);
        return { canvas: c, zona, barreira, cores };
      }));
    }
    return cacheExemplos.get(k);
  }

  // ===== Balde de tinta (preenchimento por linhas) =====
  function hexParaRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function hslParaRgb(h, s, l) {
    h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
    return [f(0), f(8), f(4)];
  }
  function misturar(rgb, alvo, t) {
    return rgb.map((v, i) => Math.round(v + (alvo[i] - v) * t));
  }
  function rgbTexto(rgb, alfa) {
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (alfa === undefined ? 1 : alfa) + ')';
  }

  // Cor de cada píxel ao encher com o balde, conforme o efeito
  function corDoBalde(hex, efeito) {
    const base = hexParaRgb(hex);
    const branco = [255, 255, 255];
    if (efeito === 'brilho') {
      const escuro = misturar(base, [0, 0, 0], 0.18);
      return () => {
        const r = Math.random();
        if (r < 0.025) return branco;
        if (r < 0.09) return misturar(base, branco, 0.35 + Math.random() * 0.5);
        if (r < 0.13) return escuro;
        return base;
      };
    }
    if (efeito === 'arcoiris') return (x, y) => hslParaRgb((x + y) * 0.3, 90, 58);
    return () => base;
  }

  // barreira(i) diz se o píxel i trava a tinta; corPixel(x, y) dá a cor de cada píxel
  function encher(tinta, x0, y0, corPixel, barreira, alargar) {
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

    for (let i = 0; i < zona.length; i++) {
      if (!zona[i]) continue;
      const k = i * 4;
      const c = corPixel(i % w, (i / w) | 0);
      d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255;
    }
    tinta.putImageData(img, 0, 0);
    return true;
  }

  // ===== Ecrã de pintura =====
  function editor(ecra, ctx, { id, desenho, sugestao, numeros }) {
    const root = el('div', { class: 'pintar' });
    ecra.classList.add('ecra-pintar');

    // --- camadas ---
    const telaTinta = el('canvas', { class: 'camada-tinta', width: LARGURA, height: ALTURA, 'aria-label': 'Folha para pintar', role: 'img' });
    const telaContorno = el('canvas', { class: 'camada-contorno', width: LARGURA, height: ALTURA, 'aria-hidden': 'true' });
    const tinta = telaTinta.getContext('2d', { willReadFrequently: true });
    const contorno = telaContorno.getContext('2d', { willReadFrequently: true });
    const folha = el('div', { class: 'pintar-folha' }, [telaTinta, telaContorno]);
    const moldura = el('div', { class: 'pintar-moldura' }, [folha]);
    const area = el('div', { class: 'pintar-area' }, [moldura]);

    let mascara = null; // alfa do contorno (onde há linha)

    tinta.fillStyle = '#fff';
    tinta.fillRect(0, 0, LARGURA, ALTURA);

    // --- estado ---
    let ferramenta = 'pincel';
    let cor = CORES[0][0];
    let efeito = 'normal';
    let matiz = 0; // para o arco-íris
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
    const btnMais = el('button', { class: 'pintar-btn', 'aria-label': 'Aproximar', title: 'Aproximar (ou abre dois dedos na folha)', text: '🔍' });
    const btnMenos = el('button', { class: 'pintar-btn pintar-btn-menos', 'aria-label': 'Afastar', title: 'Afastar', text: '🔍' });
    btnMais.appendChild(el('span', { class: 'pintar-zoom-sinal', 'aria-hidden': 'true', text: '+' }));
    btnMenos.appendChild(el('span', { class: 'pintar-zoom-sinal', 'aria-hidden': 'true', text: '−' }));
    barraFerramentas.append(btnMais, btnMenos, btnDesfazer, btnApagar, btnGuardar);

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
    // Pintura por números: só as cores do desenho, cada uma com o seu número
    const coresNumeradas = numeros ? [...new Set(sugestao.map(q => q[2]))] : [];
    const paletaCores = numeros ? coresNumeradas.map((hex, i) => [hex, 'Número ' + (i + 1)]) : CORES;
    paletaCores.forEach(([hex, nome], i) => {
      const b = el('button', { class: 'pintar-cor', 'aria-label': nome, title: nome, 'aria-pressed': 'false', onclick: () => escolherCor(hex) });
      b.style.background = hex;
      b.dataset.cor = hex;
      b.dataset.efeito = 'normal';
      if (numeros) {
        b.classList.add('pintar-cor-numero');
        b.textContent = String(i + 1);
        const [r, g, bl] = hexParaRgb(hex);
        b.style.color = (r * 0.3 + g * 0.59 + bl * 0.11) > 150 ? '#2b2d42' : '#fff';
      }
      botoesCor.push(b);
      paleta.appendChild(b);
    });

    if (!numeros) paleta.appendChild(el('span', { class: 'pintar-paleta-titulo', text: '✨ Cores mágicas' }));
    if (!numeros) CORES_MAGICAS.forEach(m => {
      const b = el('button', { class: 'pintar-cor magica ' + m.efeito, 'aria-label': m.nome, title: m.nome, 'aria-pressed': 'false', onclick: () => escolherCor(m.hex, m.efeito) });
      if (m.efeito !== 'arcoiris') b.style.setProperty('--c', m.hex);
      b.dataset.cor = m.hex;
      b.dataset.efeito = m.efeito;
      botoesCor.push(b);
      paleta.appendChild(b);
    });

    let botoesCarimbo = [];
    const carimbos = el('div', { class: 'pintar-carimbos', role: 'group', 'aria-label': 'Autocolantes', hidden: '' });
    const temas = el('div', { class: 'pintar-temas', role: 'tablist' });
    const grelhaCarimbos = el('div', { class: 'pintar-paleta' });
    const botoesTema = TEMAS_CARIMBOS.map((t, i) => el('button', {
      class: 'pintar-tema', role: 'tab', 'aria-label': t.nome, title: t.nome, text: t.icone, onclick: () => { C.som('toque'); mostrarTema(i); }
    }));
    temas.append(...botoesTema);
    carimbos.append(temas, grelhaCarimbos);
    function mostrarTema(i) {
      botoesTema.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
      grelhaCarimbos.replaceChildren();
      botoesCarimbo = TEMAS_CARIMBOS[i].lista.map(c => {
        const b = el('button', { class: 'pintar-cor pintar-carimbo', 'aria-label': 'Autocolante ' + c, 'aria-pressed': String(c === carimbo), text: c, onclick: () => escolherCarimbo(c) });
        grelhaCarimbos.appendChild(b);
        return b;
      });
    }

    const lateral = el('div', { class: 'pintar-lateral' }, [tamanhos, paleta, carimbos]);

    // --- exemplo pintado (Pintura guiada): toca para ver grande e escolher as cores ---
    if (sugestao && !numeros) {
      root.classList.add('com-exemplo');
      const caixa = el('button', { class: 'pintar-exemplo', 'aria-label': 'Ver o exemplo em grande', title: 'Exemplo' });
      lateral.prepend(caixa);
      gerarExemplo(desenho, sugestao, 800, 600).then(c => {
        const img = el('img', { src: c.toDataURL('image/png'), alt: 'Exemplo pintado' });
        caixa.appendChild(img);
        caixa.addEventListener('click', () => abrirExemplo(c));
      }).catch(() => {});
    }

    if (sugestao) {
      const btnTerminei = el('button', { class: 'btn-grande cor-verde pintar-terminei', text: '✅ Terminei!', onclick: () => avaliar() });
      barraFerramentas.appendChild(btnTerminei);
    }

    let limpezaPuzzle = null;

    function avaliar() {
      C.som('toque');
      calcularExemplo(desenho, sugestao, LARGURA, ALTURA).then(ex => {
        const d = tinta.getImageData(0, 0, LARGURA, ALTURA).data;
        const area = new Float64Array(ex.cores.length), certo = new Float64Array(ex.cores.length);
        for (let i = 0; i < ex.zona.length; i++) {
          const z = ex.zona[i];
          if (z === -1 || ex.barreira[i]) continue;
          area[z]++;
          const c = ex.cores[z], k = i * 4;
          if (Math.abs(d[k] - c[0]) + Math.abs(d[k + 1] - c[1]) + Math.abs(d[k + 2] - c[2]) < 90) certo[z]++;
        }
        let somaZonas = 0, nZonas = 0, somaArea = 0, somaCerto = 0;
        for (let z = 0; z < area.length; z++) {
          if (area[z] < 40) continue;
          nZonas++;
          somaZonas += Math.min(1, certo[z] / area[z] / 0.8);
          somaArea += area[z];
          somaCerto += certo[z];
        }
        const nota = nZonas ? 0.5 * (somaZonas / nZonas) + 0.5 * (somaCerto / somaArea) : 0;
        const estrelas = nota >= 0.9 ? 5 : nota >= 0.75 ? 4 : nota >= 0.55 ? 3 : nota >= 0.3 ? 2 : 1;
        C.guardar(id, estrelas); // guarda a melhor e conta para a caderneta da criança
        if (timerGravar !== null) gravarAgora();
        mostrarResultado(estrelas);
      });
    }

    function mostrarResultado(estrelas) {
      const linha = el('div', { class: 'pintar-estrelas', 'aria-label': estrelas + ' de 5 estrelas' });
      for (let i = 0; i < 5; i++) linha.appendChild(el('span', { class: 'pintar-estrela', text: '⭐' }));
      const titulos = ['Boa tentativa!', 'Bom trabalho!', 'Muito bem!', 'Excelente!', 'Perfeito!'];
      const textos = [
        'Experimenta pintar com as cores do exemplo.',
        'Algumas cores já estão iguais ao exemplo.',
        'Muitas cores iguais ao exemplo!',
        'Quase igual ao exemplo!',
        'Igualzinho ao exemplo!'
      ];
      const caixa = el('div', { class: 'pintar-resultado-caixa' }, [
        linha,
        el('h2', { text: titulos[estrelas - 1] }),
        el('p', { text: textos[estrelas - 1] }),
        el('div', { class: 'final-botoes' }, [
          el('button', { class: 'btn-grande cor-laranja', text: '🧩 Fazer o puzzle', onclick: () => { fundo.remove(); fazerPuzzle(estrelas); } }),
          el('button', { class: 'btn-grande cor-azul', text: '🎨 Continuar a pintar', onclick: () => fundo.remove() })
        ])
      ]);
      const fundo = el('div', { class: 'pintar-resultado', role: 'dialog', 'aria-label': 'Resultado' }, [caixa]);
      document.body.appendChild(fundo);
      // as estrelas acendem uma a uma
      linha.querySelectorAll('.pintar-estrela').forEach((st, i) => {
        setTimeout(() => {
          if (i < estrelas) {
            st.classList.add('acesa');
            if (localStorage.getItem('som') !== 'off') C.som(i === estrelas - 1 ? 'certo' : 'toque');
          } else st.classList.add('apagada');
        }, 350 + i * 380);
      });
      setTimeout(() => { if (fundo.isConnected) { C.confetis(estrelas >= 4 ? 90 : 40); if (estrelas >= 3) C.som('fim'); } }, 350 + 5 * 380);
    }

    // Puzzle de 16 peças com o desenho pintado (imagem quadrada: estrelas em cima, nome em baixo)
    function fazerPuzzle(estrelas) {
      if (!window.PuzzleMotor) return ctx.mostrarAviso('O puzzle não está disponível.');
      if (timerGravar !== null) gravarAgora();
      const L = 1000;
      const q = el('canvas', { width: L, height: L });
      const g = q.getContext('2d');
      const faixa = (L - ALTURA) / 2;
      const grad = g.createLinearGradient(0, 0, L, L);
      grad.addColorStop(0, '#fff6d6'); grad.addColorStop(1, '#ffe1ec');
      g.fillStyle = grad; g.fillRect(0, 0, L, L);
      // bolinhas coloridas nas faixas
      const corezinhas = ['#e63946', '#ff8c1a', '#ffd60a', '#8ac926', '#4cc9f0', '#8e44ad', '#ff70a6'];
      for (let i = 0; i < 40; i++) {
        g.fillStyle = corezinhas[i % corezinhas.length];
        const y = i % 2 ? 10 + Math.random() * (faixa - 20) : L - faixa + 10 + Math.random() * (faixa - 20);
        g.beginPath(); g.arc(Math.random() * L, y, 6 + Math.random() * 8, 0, Math.PI * 2); g.fill();
      }
      g.drawImage(telaTinta, 0, faixa);
      g.drawImage(telaContorno, 0, faixa);
      g.lineWidth = 6; g.strokeStyle = '#2b2d42'; g.strokeRect(0, faixa, L, ALTURA);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '70px ' + FONTE_EMOJI;
      let txt = '';
      for (let i = 0; i < 5; i++) txt += i < estrelas ? '⭐' : '☆';
      g.fillStyle = '#ffb703';
      g.fillText(txt, L / 2, faixa / 2 + 4);
      g.font = 'bold 72px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif';
      g.fillStyle = '#2b2d42';
      g.fillText(desenho.nome, L / 2, L - faixa / 2 + 4);

      const url = q.toDataURL('image/png');
      carregarImagem(url).then(img => {
        // sai do ecrã de pintura e monta o puzzle no mesmo sítio
        terminarEditor();
        ecra.replaceChildren();
        ctx.titulo('🧩 ' + desenho.nome);
        const nivel = (PuzzleMotor.niveis || []).find(n => n.lado === 4) || { id: '16', lado: 4, guia: 0.15 };
        limpezaPuzzle = PuzzleMotor.montar(ecra, nivel, { url, nome: desenho.nome }, img, () => {
          C.som('fim');
          C.confetis(80);
          ecra.replaceChildren(el('div', { class: 'final' }, [
            el('img', { class: 'pintar-final-img', src: url, alt: desenho.nome }),
            el('h2', { class: 'final-titulo', text: 'Montaste o puzzle!' }),
            el('div', { class: 'final-botoes' }, [
              el('button', { class: 'btn-grande cor-verde', text: '🎨 Voltar ao desenho', onclick: () => App.ir(location.hash) }),
              el('button', { class: 'btn-grande cor-azul', text: '🖼️ Outro desenho', onclick: () => App.ir('#/pintar/' + (numeros ? 'numeros' : 'guiada')) })
            ])
          ]));
        }, { explodir: true });
      });
    }

    function abrirExemplo(c) {
      C.som('toque');
      const img = el('img', { src: c.toDataURL('image/png'), alt: 'Exemplo pintado. Toca numa cor para a escolher.' });
      const fundo = el('div', { class: 'pintar-exemplo-grande', role: 'dialog', 'aria-label': 'Exemplo' }, [
        el('p', { text: 'Toca numa cor do exemplo para pintar com ela' }),
        img,
        el('button', { class: 'btn-grande cor-azul', text: 'Fechar' })
      ]);
      fundo.addEventListener('click', e => {
        if (e.target === img) {
          const r = img.getBoundingClientRect();
          const x = Math.floor((e.clientX - r.left) * c.width / r.width);
          const y = Math.floor((e.clientY - r.top) * c.height / r.height);
          const px = c.getContext('2d').getImageData(x, y, 1, 1).data;
          // a cor da paleta mais parecida
          let melhor = null, dist = Infinity;
          CORES.forEach(([hex]) => {
            const q = hexParaRgb(hex);
            const dd = Math.abs(q[0] - px[0]) + Math.abs(q[1] - px[1]) + Math.abs(q[2] - px[2]);
            if (dd < dist) { dist = dd; melhor = hex; }
          });
          if (ferramenta === 'borracha' || ferramenta === 'carimbo') escolherFerramenta('balde');
          escolherCor(melhor);
        }
        fundo.remove();
      });
      document.body.appendChild(fundo);
    }
    root.append(barraFerramentas, area, lateral);
    ecra.appendChild(root);

    function escolherFerramenta(f) {
      ferramenta = f;
      C.som('toque');
      for (const [k, b] of Object.entries(botoesFerramenta)) b.setAttribute('aria-pressed', String(k === f));
      paleta.hidden = f === 'carimbo';
      carimbos.hidden = f !== 'carimbo';
      tamanhos.classList.toggle('inativo', f === 'balde');
      root.classList.toggle('com-carimbos', f === 'carimbo');
      moldura.dataset.ferramenta = f;
    }
    function escolherTamanho(i) {
      tamanho = i;
      C.som('toque');
      botoesTamanho.forEach((b, j) => b.setAttribute('aria-pressed', String(i === j)));
    }
    function escolherCor(hex, ef) {
      cor = hex;
      efeito = ef || 'normal';
      C.som('toque');
      botoesCor.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cor === hex && b.dataset.efeito === efeito)));
      botoesTamanho.forEach(b => {
        b.firstChild.style.background = efeito === 'arcoiris' ? 'conic-gradient(red, orange, yellow, lime, cyan, blue, magenta, red)' : hex === '#ffffff' ? '#ddd' : hex;
      });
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
      if (numeros) { clearTimeout(timerNumeros); timerNumeros = setTimeout(verificarNumeros, 250); }
    }

    // --- Pintura por números: números em cada zona; desaparecem quando a zona tem a cor certa ---
    let timerNumeros = null;
    let zonasNumeradas = null; // [{ zona, n, x, y, tam, certa }]
    let exemploNumeros = null;
    let completo = false;
    const telaNumeros = numeros ? el('canvas', { class: 'camada-numeros', width: LARGURA, height: ALTURA, 'aria-hidden': 'true' }) : null;
    if (telaNumeros) folha.appendChild(telaNumeros);

    function prepararNumeros() {
      return calcularExemplo(desenho, sugestao, LARGURA, ALTURA).then(ex => {
        exemploNumeros = ex;
        const area = new Map();
        for (let i = 0; i < ex.zona.length; i++) { const z = ex.zona[i]; if (z !== -1 && !ex.barreira[i]) area.set(z, (area.get(z) || 0) + 1); }
        zonasNumeradas = [];
        sugestao.forEach(([x, y, c], idx) => {
          const px = Math.round(x * LARGURA / 800), py = Math.round(y * ALTURA / 600);
          if (ex.zona[py * LARGURA + px] !== idx) return; // a zona já tem número (outro ponto)
          const a = area.get(idx) || 0;
          if (a < 40) return;
          zonasNumeradas.push({ zona: idx, n: coresNumeradas.indexOf(c) + 1, x: px, y: py, tam: Math.max(16, Math.min(46, Math.sqrt(a) * 0.45)), certa: false });
        });
        verificarNumeros(true);
      });
    }
    function desenharNumeros() {
      const g = telaNumeros.getContext('2d');
      g.clearRect(0, 0, LARGURA, ALTURA);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      zonasNumeradas.forEach(z => {
        if (z.certa) return;
        g.font = '800 ' + Math.round(z.tam) + 'px ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", sans-serif';
        g.lineWidth = Math.max(3, z.tam * 0.18);
        g.strokeStyle = '#fff';
        g.strokeText(String(z.n), z.x, z.y);
        g.fillStyle = '#2b2d42';
        g.fillText(String(z.n), z.x, z.y);
      });
    }
    function verificarNumeros(inicio) {
      if (!zonasNumeradas || !exemploNumeros) return;
      const d = tinta.getImageData(0, 0, LARGURA, ALTURA).data;
      const ex = exemploNumeros;
      const total = new Map(), certos = new Map();
      for (let i = 0; i < ex.zona.length; i++) {
        const z = ex.zona[i];
        if (z === -1 || ex.barreira[i]) continue;
        total.set(z, (total.get(z) || 0) + 1);
        const c = ex.cores[z], k = i * 4;
        if (Math.abs(d[k] - c[0]) + Math.abs(d[k + 1] - c[1]) + Math.abs(d[k + 2] - c[2]) < 90) certos.set(z, (certos.get(z) || 0) + 1);
      }
      let novas = 0;
      zonasNumeradas.forEach(z => {
        const ok = (certos.get(z.zona) || 0) / (total.get(z.zona) || 1) >= 0.85;
        if (ok && !z.certa) novas++;
        z.certa = ok;
      });
      desenharNumeros();
      if (novas && !inicio) C.som('certo');
      if (!inicio && !completo && zonasNumeradas.length && zonasNumeradas.every(z => z.certa)) {
        completo = true;
        setTimeout(() => avaliar(), 400);
      }
      if (inicio && zonasNumeradas.length && zonasNumeradas.every(z => z.certa)) completo = true;
    }
    function gravarAgora() {
      if (timerGravar === null) return;
      clearTimeout(timerGravar);
      timerGravar = null;
      // o canvas é copiado já, para a gravação não depender do ecrã que vem a seguir
      const copia = el('canvas', { width: LARGURA, height: ALTURA });
      copia.getContext('2d').drawImage(telaTinta, 0, 0);
      Armazem.guardar(id, new Promise(ok => copia.toBlob(ok, 'image/png')));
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
    let timerSpray = null;

    function ponto(e) {
      const r = telaTinta.getBoundingClientRect();
      return {
        x: Math.max(0, Math.min(LARGURA - 1, (e.clientX - r.left) * LARGURA / r.width)),
        y: Math.max(0, Math.min(ALTURA - 1, (e.clientY - r.top) * ALTURA / r.height))
      };
    }

    function corAgora() {
      return efeito === 'arcoiris' ? hslParaRgb(matiz, 90, 55) : hexParaRgb(cor);
    }

    function brilhos(de, ate, raio, quantos) {
      for (let i = 0; i < quantos; i++) {
        const t = Math.random();
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.sqrt(Math.random()) * raio;
        const x = de.x + (ate.x - de.x) * t + Math.cos(ang) * dist;
        const y = de.y + (ate.y - de.y) * t + Math.sin(ang) * dist;
        const r = Math.random();
        tinta.fillStyle = r < 0.5 ? 'rgba(255,255,255,0.95)' : rgbTexto(misturar(hexParaRgb(cor), [255, 255, 255], 0.6), 0.9);
        if (r < 0.12) {
          // estrelinha de 4 pontas
          const s = 2 + Math.random() * raio * 0.35;
          tinta.beginPath();
          tinta.moveTo(x, y - s); tinta.lineTo(x + s * 0.25, y - s * 0.25); tinta.lineTo(x + s, y);
          tinta.lineTo(x + s * 0.25, y + s * 0.25); tinta.lineTo(x, y + s); tinta.lineTo(x - s * 0.25, y + s * 0.25);
          tinta.lineTo(x - s, y); tinta.lineTo(x - s * 0.25, y - s * 0.25); tinta.closePath();
          tinta.fill();
        } else {
          tinta.beginPath();
          tinta.arc(x, y, 0.8 + Math.random() * 1.8, 0, Math.PI * 2);
          tinta.fill();
        }
      }
    }

    function linha(de, ate, estilo, largura) {
      tinta.strokeStyle = estilo;
      tinta.lineWidth = largura;
      tinta.lineCap = 'round';
      tinta.lineJoin = 'round';
      tinta.beginPath();
      tinta.moveTo(de.x, de.y);
      tinta.lineTo(ate.x, ate.y);
      tinta.stroke();
    }

    function traco(de, ate) {
      const w = TAMANHOS[tamanho].pincel;
      const comp = Math.hypot(ate.x - de.x, ate.y - de.y);
      if (ferramenta === 'borracha') return linha(de, ate, '#ffffff', w * 1.6);
      const rgb = corAgora();
      if (efeito === 'arcoiris') matiz += comp * 0.6 + 0.5;

      if (ferramenta === 'spray') return spray(ate);

      if (ferramenta === 'trilho') return trilho(de, ate, rgb, w);

      if (ferramenta === 'espelho') {
        // pinta o traço e o seu reflexo (como as asas de uma borboleta)
        const esp = q => ({ x: LARGURA - q.x, y: q.y });
        [[de, ate], [esp(de), esp(ate)]].forEach(([a, b]) => {
          if (efeito === 'neon') {
            tinta.save(); tinta.shadowColor = cor; tinta.shadowBlur = Math.max(8, w * 0.9);
            linha(a, b, cor, w); tinta.restore();
            linha(a, b, rgbTexto(misturar(rgb, [255, 255, 255], 0.65)), Math.max(2, w * 0.35));
          } else {
            linha(a, b, rgbTexto(rgb), w);
            if (efeito === 'brilho') brilhos(a, b, w / 2, Math.ceil(comp / 3) + 1);
          }
        });
        return;
      }

      if (ferramenta === 'giz') {
        const passos = Math.max(1, Math.round(comp / 2));
        const n = Math.max(3, Math.round(w * 0.7));
        for (let p = 0; p < passos; p++) {
          const t = p / passos;
          const cx = de.x + (ate.x - de.x) * t, cy = de.y + (ate.y - de.y) * t;
          for (let i = 0; i < n; i++) {
            const ang = Math.random() * Math.PI * 2;
            const dist = Math.random() * w / 2;
            tinta.fillStyle = rgbTexto(rgb, 0.35 + Math.random() * 0.4);
            const t2 = 1 + Math.random() * 2.5;
            tinta.fillRect(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, t2, t2);
          }
        }
        if (efeito === 'brilho') brilhos(de, ate, w / 2, Math.ceil(comp / 6));
        return;
      }

      // pincel néon: redesenha o traço todo (brilho por baixo, centro claro por cima) para não ficar aos bocados
      if (efeito === 'neon') {
        if (!ativo || !ativo.pontos || !historico.length) return;
        ativo.pontos.push({ x: ate.x, y: ate.y });
        tinta.putImageData(historico[historico.length - 1], 0, 0);
        const caminho = () => {
          tinta.beginPath();
          ativo.pontos.forEach((q, i) => (i ? tinta.lineTo(q.x, q.y) : tinta.moveTo(q.x, q.y)));
          if (ativo.pontos.length === 1) tinta.lineTo(ativo.pontos[0].x + 0.01, ativo.pontos[0].y);
        };
        tinta.save();
        tinta.lineCap = 'round'; tinta.lineJoin = 'round';
        tinta.shadowColor = cor;
        tinta.shadowBlur = Math.max(8, w * 0.9);
        tinta.strokeStyle = cor; tinta.lineWidth = w;
        caminho(); tinta.stroke();
        tinta.restore();
        tinta.lineCap = 'round'; tinta.lineJoin = 'round';
        tinta.strokeStyle = rgbTexto(misturar(rgb, [255, 255, 255], 0.65)); tinta.lineWidth = Math.max(2, w * 0.35);
        caminho(); tinta.stroke();
        return;
      }
      linha(de, ate, rgbTexto(rgb), w);
      if (efeito === 'brilho') brilhos(de, ate, w / 2, Math.ceil(comp / 3) + 1);
    }

    // Trilho: estrelas e corações ao longo do traço
    function forma(tipo, x, y, r, ang) {
      tinta.save();
      tinta.translate(x, y);
      tinta.rotate(ang);
      tinta.beginPath();
      if (tipo === 0) {
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 ? r * 0.45 : r;
          const a = -Math.PI / 2 + i * Math.PI / 5;
          tinta.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
      } else {
        tinta.moveTo(0, r * 0.9);
        tinta.bezierCurveTo(-r * 1.4, -r * 0.1, -r * 0.6, -r * 1.1, 0, -r * 0.4);
        tinta.bezierCurveTo(r * 0.6, -r * 1.1, r * 1.4, -r * 0.1, 0, r * 0.9);
      }
      tinta.closePath();
      tinta.fill();
      tinta.restore();
    }
    function trilho(de, ate, rgb, w) {
      const r = Math.max(7, w * 0.75);
      const passo = r * 2.2;
      const comp = Math.hypot(ate.x - de.x, ate.y - de.y);
      if (!ativo) return;
      if (ativo.resto === undefined) { ativo.resto = 0; ativo.n = 0; }
      let t = ativo.resto;
      while (t <= comp) {
        const k = comp ? t / comp : 0;
        const c = efeito === 'arcoiris' ? hslParaRgb(matiz + ativo.n * 35, 90, 55) : rgb;
        tinta.fillStyle = rgbTexto(c);
        if (efeito === 'neon') { tinta.shadowColor = cor; tinta.shadowBlur = r; }
        forma(ativo.n % 2, de.x + (ate.x - de.x) * k, de.y + (ate.y - de.y) * k, r, (Math.random() - 0.5) * 0.8);
        tinta.shadowBlur = 0;
        if (efeito === 'brilho') brilhos(de, ate, r, 3);
        ativo.n++;
        t += passo;
      }
      ativo.resto = t - comp;
    }

    function spray(p) {
      const raio = TAMANHOS[tamanho].pincel * 1.5 + 6;
      const n = Math.round(raio * 0.9);
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * Math.random() * raio;
        const rgb = efeito === 'arcoiris' ? hslParaRgb(matiz + Math.random() * 40, 90, 55) : hexParaRgb(cor);
        tinta.fillStyle = efeito === 'brilho' && Math.random() < 0.25 ? '#ffffff' : rgbTexto(rgb, 0.8);
        tinta.beginPath();
        tinta.arc(p.x + Math.cos(ang) * dist, p.y + Math.sin(ang) * dist, 0.8 + Math.random() * 1.2, 0, Math.PI * 2);
        tinta.fill();
      }
      if (efeito === 'arcoiris') matiz += 1.5;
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
        if (efeito === 'normal' && hexParaRgb(cor).every((v, i) => v === d0[i])) return; // já é desta cor
      }
      const copia = tinta.getImageData(0, 0, LARGURA, ALTURA);
      if (encher(tinta, x, y, corDoBalde(cor, efeito), barreira, mascara ? 3 : 1)) {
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

    // Dedos na folha: 1 dedo pinta; 2 dedos aproximam/afastam e deslocam a folha.
    const toques = new Map();
    let pinca = null;      // estado do gesto de 2 dedos
    let pendente = null;   // balde/carimbo: só atua ao levantar o dedo (para não pintar ao fazer zoom)
    let bloqueado = false; // depois de um zoom, espera que todos os dedos saiam

    function aoBaixar(e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      e.preventDefault();
      toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { telaTinta.setPointerCapture(e.pointerId); } catch (err) { /* ok */ }

      if (toques.size === 2) {
        // segundo dedo: cancela o que o primeiro começou e passa a zoom
        if (ativo) {
          const antes = historico.pop();
          if (antes) tinta.putImageData(antes, 0, 0);
          btnDesfazer.disabled = historico.length === 0;
          ativo = null;
          clearInterval(timerSpray);
        }
        pendente = null;
        bloqueado = true;
        const [a1, a2] = [...toques.values()];
        const r = moldura.getBoundingClientRect();
        pinca = {
          s0: zoom.s, tx0: zoom.tx, ty0: zoom.ty,
          d0: Math.max(10, Math.hypot(a1.x - a2.x, a1.y - a2.y)),
          m0: { x: (a1.x + a2.x) / 2 - r.left, y: (a1.y + a2.y) / 2 - r.top }
        };
        return;
      }
      if (toques.size > 2 || bloqueado || ativo) return;

      const p = ponto(e);
      if (ferramenta === 'balde' || ferramenta === 'carimbo') {
        pendente = { id: e.pointerId, p, x: e.clientX, y: e.clientY };
        return;
      }
      lembrar();
      ativo = { id: e.pointerId, x: p.x, y: p.y, pontos: [] };
      traco(p, { x: p.x + 0.01, y: p.y });
      if (ferramenta === 'spray') {
        clearInterval(timerSpray);
        timerSpray = setInterval(() => { if (ativo) spray(ativo); }, 40);
      }
    }
    function aoMover(e) {
      if (toques.has(e.pointerId)) toques.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinca && toques.size >= 2) {
        e.preventDefault();
        const [a1, a2] = [...toques.values()];
        const r = moldura.getBoundingClientRect();
        const d = Math.max(10, Math.hypot(a1.x - a2.x, a1.y - a2.y));
        const m = { x: (a1.x + a2.x) / 2 - r.left, y: (a1.y + a2.y) / 2 - r.top };
        const s2 = limitarZoom(pinca.s0 * d / pinca.d0);
        // o ponto da folha que estava entre os dedos continua entre os dedos
        const cx = (pinca.m0.x - pinca.tx0) / pinca.s0, cy = (pinca.m0.y - pinca.ty0) / pinca.s0;
        aplicarZoom(s2, m.x - cx * s2, m.y - cy * s2);
        return;
      }
      if (pendente && e.pointerId === pendente.id && Math.hypot(e.clientX - pendente.x, e.clientY - pendente.y) > 25) pendente = null;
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
      toques.delete(e.pointerId);
      if (toques.size < 2) pinca = null;
      if (toques.size === 0) bloqueado = false;
      if (pendente && e.pointerId === pendente.id) {
        const p = pendente.p;
        pendente = null;
        if (e.type === 'pointerup') {
          if (ferramenta === 'balde') balde(p);
          else if (ferramenta === 'carimbo') poeCarimbo(p);
        }
        return;
      }
      if (!ativo || e.pointerId !== ativo.id) return;
      ativo = null;
      clearInterval(timerSpray);
      agendarGravacao();
    }
    telaTinta.addEventListener('pointerdown', aoBaixar);
    telaTinta.addEventListener('pointermove', aoMover);
    telaTinta.addEventListener('pointerup', aoLevantar);
    telaTinta.addEventListener('pointercancel', aoLevantar);

    // --- zoom (2 dedos, roda do rato ou botões ➕ ➖) ---
    const zoom = { s: 1, tx: 0, ty: 0 };
    function limitarZoom(v) { return Math.max(1, Math.min(5, v)); }
    function aplicarZoom(s2, tx, ty) {
      const w = moldura.clientWidth, h = moldura.clientHeight;
      zoom.s = s2;
      zoom.tx = Math.min(0, Math.max(w - w * s2, tx));
      zoom.ty = Math.min(0, Math.max(h - h * s2, ty));
      folha.style.transform = 'translate(' + zoom.tx + 'px,' + zoom.ty + 'px) scale(' + zoom.s + ')';
      btnMenos.disabled = zoom.s <= 1.001;
      btnMais.disabled = zoom.s >= 4.999;
    }
    function zoomEm(fator, mx, my) {
      const s2 = limitarZoom(zoom.s * fator);
      const cx = (mx - zoom.tx) / zoom.s, cy = (my - zoom.ty) / zoom.s;
      aplicarZoom(s2, mx - cx * s2, my - cy * s2);
    }
    btnMais.addEventListener('click', () => { C.som('toque'); zoomEm(1.6, moldura.clientWidth / 2, moldura.clientHeight / 2); });
    btnMenos.addEventListener('click', () => { C.som('toque'); zoomEm(1 / 1.6, moldura.clientWidth / 2, moldura.clientHeight / 2); });
    moldura.addEventListener('wheel', e => {
      e.preventDefault();
      const r = moldura.getBoundingClientRect();
      zoomEm(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.002)), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    // Safari (iPad com rato/trackpad): gestos de pinça
    moldura.addEventListener('gesturestart', e => e.preventDefault());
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
      aplicarZoom(1, 0, 0);
    }
    const ro = window.ResizeObserver ? new ResizeObserver(ajustar) : null;
    if (ro) ro.observe(area);
    window.addEventListener('resize', ajustar);
    window.addEventListener('orientationchange', ajustar);
    requestAnimationFrame(ajustar);

    // --- carregar contorno e desenho guardado ---
    escolherFerramenta(numeros ? 'balde' : 'pincel');
    escolherTamanho(1);
    escolherCor(numeros ? coresNumeradas[0] : cor);
    mostrarTema(0);
    escolherCarimbo(carimbo);
    btnDesfazer.disabled = true;

    Armazem.ler(id).then(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      return carregarImagem(url).then(img => {
        // só se a criança ainda não começou a pintar
        if (!historico.length) tinta.drawImage(img, 0, 0, LARGURA, ALTURA);
        URL.revokeObjectURL(url);
      });
    }).catch(() => {}).then(() => { if (numeros) prepararNumeros(); });
    if (desenho) {
      carregarImagem(svgUrl(desenho)).then(img => {
        contorno.drawImage(img, 0, 0, LARGURA, ALTURA);
        const d = contorno.getImageData(0, 0, LARGURA, ALTURA).data;
        mascara = new Uint8Array(LARGURA * ALTURA);
        for (let i = 0; i < mascara.length; i++) mascara[i] = d[i * 4 + 3];
      }).catch(() => ctx.mostrarAviso('Não foi possível abrir o desenho.'));
    }

    let editorTerminado = false;
    function terminarEditor() {
      if (editorTerminado) return;
      editorTerminado = true;
      document.querySelectorAll('.pintar-exemplo-grande, .pintar-resultado').forEach(n => n.remove());
      clearInterval(timerSpray);
      clearTimeout(timerNumeros);
      if (timerGravar !== null) gravarAgora();
      if (ro) ro.disconnect();
      window.removeEventListener('resize', ajustar);
      window.removeEventListener('orientationchange', ajustar);
      ecra.classList.remove('ecra-pintar');
    }

    return function limpar() {
      terminarEditor();
      if (limpezaPuzzle) { try { limpezaPuzzle(); } catch (e) { /* ok */ } limpezaPuzzle = null; }
    };
  }

  // ===== Escolher desenho para colorir (páginas de 9) =====
  const POR_PAGINA = 9;
  function galeria(ecra, opcoes) {
    const { tipo, lista, sugestoes, semExemplo } = opcoes || { tipo: 'colorir', lista: DesenhosPintar.lista };
    const paginas = Math.ceil(lista.length / POR_PAGINA);
    const chavePagina = 'pintar-pagina:' + tipo;
    let pagina = Math.min(paginas - 1, Number(sessionStorage.getItem(chavePagina) || 0));

    const subtitulo = el('p', { class: 'subtitulo', text: 'Escolhe um desenho para pintar:' });
    const grelha = el('div', { class: 'grelha pintar-galeria' });
    const btnAnterior = el('button', { class: 'pintar-btn', 'aria-label': 'Página anterior', text: '◀️', onclick: () => mudar(-1) });
    const btnSeguinte = el('button', { class: 'pintar-btn', 'aria-label': 'Página seguinte', text: '▶️', onclick: () => mudar(1) });
    const pontos = el('div', { class: 'pintar-pontos', 'aria-hidden': 'true' });
    const textoPagina = el('span', { class: 'pintar-texto-pagina', 'aria-live': 'polite' });
    const navegacao = el('div', { class: 'pintar-paginas' }, [btnAnterior, el('div', {}, [textoPagina, pontos]), btnSeguinte]);

    function mudar(delta) {
      const nova = Math.max(0, Math.min(paginas - 1, pagina + delta));
      if (nova === pagina) return;
      pagina = nova;
      sessionStorage.setItem(chavePagina, String(pagina));
      C.som('toque');
      mostrar();
      window.scrollTo(0, 0); const ecraRolar = document.getElementById('ecra'); if (ecraRolar) ecraRolar.scrollTop = 0;
    }

    const urlsMiniaturas = [];
    function mostrar() {
      urlsMiniaturas.splice(0).forEach(u => URL.revokeObjectURL(u));
      grelha.replaceChildren();
      lista.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA).forEach(d => {
        const miniatura = el('span', { class: 'pintar-miniatura', 'aria-hidden': 'true' });
        const contornoUrl = 'url("' + svgUrl(d) + '")';
        miniatura.style.backgroundImage = contornoUrl;
        const filhos = [miniatura, el('span', { class: 'nome', text: d.nome })];
        if (sugestoes) {
          const est = Number(localStorage.getItem('estrelas:' + tipo + ':' + d.id) || 0);
          let t = '';
          for (let i = 0; i < 5; i++) t += i < est ? '⭐' : '☆';
          filhos.push(el('span', { class: 'estrelas-nivel', 'aria-label': est + ' de 5 estrelas', text: t }));
        }
        if (sugestoes && !semExemplo) {
          const ex = el('img', { class: 'pintar-mini-exemplo', alt: '' });
          gerarExemplo(d, sugestoes[d.id], 240, 180).then(c => { ex.src = c.toDataURL('image/png'); }).catch(() => {});
          filhos.splice(1, 0, ex);
        }
        Armazem.ler(tipo + ':' + d.id).then(blob => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          urlsMiniaturas.push(url);
          miniatura.style.backgroundImage = contornoUrl + ', url("' + url + '")';
        }).catch(() => {});
        grelha.appendChild(el('button', {
          class: 'cartao pintar-cartao',
          onclick: () => { C.som('toque'); App.ir('#/pintar/' + tipo + '/' + d.id); }
        }, filhos));
      });
      textoPagina.textContent = 'Página ' + (pagina + 1) + ' de ' + paginas;
      pontos.replaceChildren(...Array.from({ length: paginas }, (_, i) => el('span', { class: i === pagina ? 'atual' : '' })));
      btnAnterior.disabled = pagina === 0;
      btnSeguinte.disabled = pagina === paginas - 1;
    }

    // deslizar o dedo para mudar de página
    let inicioX = null;
    grelha.addEventListener('touchstart', e => { inicioX = e.touches[0].clientX; }, { passive: true });
    grelha.addEventListener('touchend', e => {
      if (inicioX === null) return;
      const dx = e.changedTouches[0].clientX - inicioX;
      inicioX = null;
      if (Math.abs(dx) > 80) mudar(dx < 0 ? 1 : -1);
    });

    ecra.append(subtitulo, navegacao, grelha);
    mostrar();
  }

  window.PintarMotor = { editor, galeria, gerarExemplo, calcularExemplo };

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
      if (!desenho) return galeria(ecra, { tipo: 'colorir', lista: DesenhosPintar.lista });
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
      // #/pintar/desenho-livre/<folha>: cada folha nova tem o seu nome; sem nome é a primeira folha
      const partes = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      const folha = partes[2] && /^[a-z0-9-]+$/.test(partes[2]) ? partes[2] : '';
      return editor(ecra, ctx, { id: folha ? 'livre:' + folha : 'livre', desenho: null });
    }
  });

  // ===== Os meus desenhos: tudo o que já foi pintado =====
  const NOMES_TIPO = { colorir: 'Colorir', guiada: 'Pintura guiada', numeros: 'Por números', livre: 'Desenho livre' };
  const ROTA_TIPO = { colorir: 'colorir', guiada: 'guiada', numeros: 'numeros', livre: 'desenho-livre' };

  function lerIdDesenho(id) {
    const [tipo, resto] = id.split(':');
    if (tipo === 'livre') return { tipo, desenho: null, rota: '#/pintar/desenho-livre' + (resto ? '/' + resto : '') };
    const desenho = DesenhosPintar.lista.find(d => d.id === resto);
    if (!desenho || !ROTA_TIPO[tipo]) return null;
    return { tipo, desenho, rota: '#/pintar/' + ROTA_TIPO[tipo] + '/' + desenho.id };
  }

  async function miniaturaDe(id, info) {
    const blob = await Armazem.ler(id);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    try {
      const img = await carregarImagem(url);
      const c = document.createElement('canvas');
      c.width = 400; c.height = 300;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 400, 300);
      // folha em branco? não aparece
      const d = g.getImageData(0, 0, 400, 300).data;
      let pintados = 0;
      for (let i = 0; i < d.length; i += 16) if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) pintados++;
      if (pintados < 60) return null;
      if (info.desenho) g.drawImage(await carregarImagem(svgUrl(info.desenho)), 0, 0, 400, 300);
      return c.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function osMeusDesenhos(ecra) {
    const grelha = el('div', { class: 'grelha pintar-galeria' });
    const novo = el('button', {
      class: 'cartao cor-roxo pintar-cartao-novo',
      onclick: () => { C.som('toque'); App.ir('#/pintar/desenho-livre/folha-' + Date.now().toString(36)); }
    }, [el('span', { class: 'icone', 'aria-hidden': 'true', text: '➕' }), el('span', { class: 'nome', text: 'Folha nova' })]);
    const vazio = el('p', { class: 'subtitulo', text: 'Ainda não há desenhos. Pinta um e ele aparece aqui!', hidden: '' });
    ecra.append(el('p', { class: 'subtitulo', text: 'Os desenhos que já pintaste:' }), grelha, vazio);
    grelha.appendChild(novo);

    Armazem.listar().then(async ids => {
      const quando = id => Number(localStorage.getItem(chaveQuando(id)) || 0);
      ids.sort((a, b) => quando(b) - quando(a));
      let algum = false;
      for (const id of ids) {
        const info = lerIdDesenho(id);
        if (!info || !grelha.isConnected) continue;
        let mini = null;
        try { mini = await miniaturaDe(id, info); } catch (e) { mini = null; }
        if (!mini || !grelha.isConnected) continue;
        algum = true;
        const est = Number(localStorage.getItem('estrelas:' + id) || 0);
        let t = '';
        if (info.tipo === 'guiada' || info.tipo === 'numeros') for (let i = 0; i < 5; i++) t += i < est ? '⭐' : '☆';
        const btnApagar = el('button', { class: 'pintar-apagar-desenho', 'aria-label': 'Apagar este desenho', text: '🗑️' });
        const cartao = el('div', { class: 'cartao pintar-cartao pintar-meu' }, [
          el('button', { class: 'pintar-abrir', 'aria-label': 'Abrir', onclick: () => { C.som('toque'); App.ir(info.rota); } }, [
            el('img', { class: 'pintar-miniatura-img', src: mini, alt: '' }),
            el('span', { class: 'nome', text: info.desenho ? info.desenho.nome : 'Desenho livre' }),
            el('span', { class: 'descricao', text: NOMES_TIPO[info.tipo] }),
            t ? el('span', { class: 'estrelas-nivel', text: t }) : null
          ]),
          btnApagar
        ]);
        // apagar pede confirmação: o primeiro toque pergunta, o segundo apaga
        let confirmar = null;
        btnApagar.addEventListener('click', () => {
          if (!confirmar) {
            btnApagar.textContent = 'Apagar?';
            btnApagar.classList.add('confirmar');
            confirmar = setTimeout(() => { btnApagar.textContent = '🗑️'; btnApagar.classList.remove('confirmar'); confirmar = null; }, 2500);
            return;
          }
          clearTimeout(confirmar);
          Armazem.apagar(id).then(() => { cartao.remove(); C.som('toque'); });
        });
        grelha.appendChild(cartao);
      }
      if (!algum && grelha.isConnected) vazio.hidden = false;
    });
  }

  App.registarJogo({
    id: 'meus-desenhos',
    categoria: 'pintar',
    nome: 'Os meus desenhos',
    icone: '🗂️',
    cor: 'verde',
    descricao: 'Tudo o que já pintaste',
    iniciar(ecra) { osMeusDesenhos(ecra); }
  });
})();
