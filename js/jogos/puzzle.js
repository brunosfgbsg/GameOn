/* Jogo: Puzzle. Arrastar as peças (dedo ou rato) para montar a imagem no tabuleiro. */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const JOGO = 'puzzle';

  const NIVEIS = [
    { id: '4', nome: '4 peças', icone: '🟢', cor: 'verde', descricao: 'Para começar', lado: 2, guia: 0.45 },
    { id: '9', nome: '9 peças', icone: '🟠', cor: 'laranja', descricao: 'Um bocadinho mais', lado: 3, guia: 0.3 },
    { id: '16', nome: '16 peças', icone: '🔴', cor: 'rosa', descricao: 'Desafio!', lado: 4, guia: 0.15 }
  ];

  // ===== Forma das peças (com encaixes) =====
  // Desenha um lado da peça de A para B. s = 1 encaixe para fora, -1 para dentro, 0 liso.
  function lado(p, ax, ay, bx, by, s) {
    if (!s) { p.lineTo(bx, by); return; }
    const dx = bx - ax, dy = by - ay;
    // normal "para fora" (o contorno é desenhado no sentido dos ponteiros do relógio)
    const nx = dy, ny = -dx;
    const pt = (t, k) => [ax + dx * t + nx * k * s, ay + dy * t + ny * k * s];
    p.lineTo(...pt(0.34, 0));
    p.bezierCurveTo(...pt(0.42, 0), ...pt(0.30, 0.22), ...pt(0.5, 0.22));
    p.bezierCurveTo(...pt(0.70, 0.22), ...pt(0.58, 0), ...pt(0.66, 0));
    p.lineTo(bx, by);
  }

  function formaPeca(w, l) {
    const p = new Path2D();
    p.moveTo(0, 0);
    lado(p, 0, 0, w, 0, l.cima);
    lado(p, w, 0, w, w, l.direita);
    lado(p, w, w, 0, w, l.baixo);
    lado(p, 0, w, 0, 0, l.esquerda);
    p.closePath();
    return p;
  }

  function carregarImagem(url) {
    return new Promise((ok, falha) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = falha;
      img.src = url;
    });
  }

  // ===== Ecrãs =====
  function iniciar(ecra) {
    let limparAtual = null;
    const limpar = () => { if (limparAtual) { limparAtual(); limparAtual = null; } };

    function escolherNivel() {
      limpar();
      C.escolherNivel(ecra, JOGO, 'Quantas peças queres?', NIVEIS, escolherImagem);
    }

    function escolherImagem(nivel) {
      limpar();
      ecra.replaceChildren();
      ecra.appendChild(el('p', { class: 'subtitulo', text: 'Escolhe uma imagem:' }));
      const grelha = el('div', { class: 'grelha puzzle-imagens' });
      PuzzleImagens.forEach(imagem => {
        grelha.appendChild(el('button', {
          class: 'puzzle-imagem',
          onclick: () => { C.som('toque'); jogar(nivel, imagem); }
        }, [
          el('img', { src: imagem.url, alt: '', draggable: 'false' }),
          el('span', { class: 'nome', text: imagem.nome })
        ]));
      });
      ecra.appendChild(grelha);
    }

    function jogar(nivel, imagem) {
      limpar();
      ecra.replaceChildren();
      carregarImagem(imagem.url).then(img => {
        limparAtual = montar(ecra, nivel, imagem, img, () => {
          C.guardar(JOGO + ':' + nivel.id, 3);
          C.ecraFinal(ecra, {
            estrelas: 3,
            mensagem: 'Montaste o puzzle ' + (imagem.nome === 'Casa' ? 'da ' : 'do ') + imagem.nome + '!',
            aoRepetir: () => jogar(nivel, imagem),
            aoVoltar: escolherNivel
          });
        });
      }).catch(() => App.mostrarAviso('Não foi possível abrir a imagem.'));
    }

    escolherNivel();
    return limpar;
  }

  // ===== O puzzle propriamente dito =====
  // opcoes.explodir: mostra a imagem inteira e depois as peças voam para todo o ecrã
  function montar(ecra, nivel, imagem, img, aoTerminar, opcoes) {
    let explodindo = false;
    const n = nivel.lado;
    const mesa = el('div', { class: 'puzzle-mesa' });
    const tabuleiro = el('div', { class: 'puzzle-tabuleiro' });
    const guia = el('canvas', { class: 'puzzle-guia', 'aria-hidden': 'true' });
    tabuleiro.appendChild(guia);
    mesa.appendChild(tabuleiro);
    ecra.appendChild(el('p', { class: 'subtitulo puzzle-dica', text: 'Arrasta as peças para o sítio certo!' }));
    ecra.appendChild(mesa);

    // Encaixes aleatórios entre peças vizinhas
    const horiz = [], vert = [];
    for (let r = 0; r < n; r++) {
      horiz.push([]); vert.push([]);
      for (let c = 0; c < n; c++) {
        horiz[r].push(Math.random() < 0.5 ? 1 : -1);
        vert[r].push(Math.random() < 0.5 ? 1 : -1);
      }
    }

    const pecas = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const lados = {
          cima: r > 0 ? -horiz[r - 1][c] : 0,
          baixo: r < n - 1 ? horiz[r][c] : 0,
          esquerda: c > 0 ? -vert[r][c - 1] : 0,
          direita: c < n - 1 ? vert[r][c] : 0
        };
        const tela = el('canvas', { class: 'puzzle-peca', 'aria-hidden': 'true' });
        mesa.appendChild(tela);
        pecas.push({ r, c, lados, tela, colocada: false, x: 0, y: 0 });
      }
    }

    // Medidas atuais (recalculadas quando o ecrã muda de tamanho)
    let g = null;
    let z = 10;
    let terminado = false;
    const teste = document.createElement('canvas').getContext('2d');

    function medir() {
      const rect = mesa.getBoundingClientRect();
      const larg = Math.max(260, rect.width);
      const alt = Math.max(320, (window.visualViewport ? window.visualViewport.height : window.innerHeight) - rect.top - 16);
      mesa.style.height = alt + 'px';
      const deitado = larg > alt * 1.15;
      const margem = 8;
      let lado, bx, by;
      if (deitado) {
        lado = Math.min(alt - margem * 2, larg * 0.52);
        bx = margem; by = (alt - lado) / 2;
      } else {
        lado = Math.min(larg - margem * 2, alt * 0.58);
        bx = (larg - lado) / 2; by = margem;
      }
      const w = lado / n;
      const pad = Math.ceil(w * 0.26);
      // Zona onde as peças soltas começam
      const zona = deitado
        ? { x: bx + lado + margem, y: 0, w: larg - (bx + lado + margem), h: alt }
        : { x: 0, y: by + lado + margem, w: larg, h: alt - (by + lado + margem) };
      return { larg, alt, lado, bx, by, w, pad, zona };
    }

    function desenharGuia() {
      const dpr = window.devicePixelRatio || 1;
      guia.width = Math.round(g.lado * dpr);
      guia.height = Math.round(g.lado * dpr);
      guia.style.width = g.lado + 'px';
      guia.style.height = g.lado + 'px';
      const ctx = guia.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.globalAlpha = nivel.guia;
      ctx.drawImage(img, 0, 0, g.lado, g.lado);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(43, 45, 66, 0.25)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      pecas.forEach(p => {
        ctx.save();
        ctx.translate(p.c * g.w, p.r * g.w);
        ctx.stroke(formaPeca(g.w, p.lados));
        ctx.restore();
      });
    }

    function desenharPeca(p) {
      const dpr = window.devicePixelRatio || 1;
      const tam = g.w + g.pad * 2;
      p.tela.width = Math.round(tam * dpr);
      p.tela.height = Math.round(tam * dpr);
      p.tela.style.width = tam + 'px';
      p.tela.style.height = tam + 'px';
      p.forma = formaPeca(g.w, p.lados);
      const ctx = p.tela.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.translate(g.pad, g.pad);
      ctx.save();
      ctx.clip(p.forma);
      ctx.drawImage(img, -p.c * g.w, -p.r * g.w, g.lado, g.lado);
      ctx.restore();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.stroke(p.forma);
    }

    // Posição certa (canto da tela da peça) dentro da mesa
    function destino(p) {
      return { x: g.bx + p.c * g.w - g.pad, y: g.by + p.r * g.w - g.pad };
    }

    function mover(p, x, y) {
      const tam = g.w + g.pad * 2;
      p.x = Math.min(Math.max(x, -g.pad / 2), g.larg - tam + g.pad / 2);
      p.y = Math.min(Math.max(y, -g.pad / 2), g.alt - tam + g.pad / 2);
      p.tela.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
    }

    // Espalha as peças soltas por "lugares" na zona livre, baralhados e com um pouco de desvio
    function espalhar(p, lugar, total) {
      const tam = g.w + g.pad * 2;
      const usarZona = g.zona.w >= tam && g.zona.h >= tam;
      const z0 = usarZona ? g.zona : { x: 0, y: 0, w: g.larg, h: g.alt };
      const proporcao = z0.w / z0.h;
      const cols = Math.max(1, Math.round(Math.sqrt(total * proporcao)));
      const linhas = Math.ceil(total / cols);
      const cw = z0.w / cols, ch = z0.h / linhas;
      const col = lugar % cols, lin = Math.floor(lugar / cols);
      const folgaX = Math.max(0, cw - g.w) / 2, folgaY = Math.max(0, ch - g.w) / 2;
      const cx = z0.x + col * cw + cw / 2 + (Math.random() - 0.5) * folgaX;
      const cy = z0.y + lin * ch + ch / 2 + (Math.random() - 0.5) * folgaY;
      mover(p, cx - tam / 2, cy - tam / 2);
    }

    function dispor(primeiraVez) {
      const antigo = g;
      g = medir();
      tabuleiro.style.cssText = 'left:' + g.bx + 'px;top:' + g.by + 'px;width:' + g.lado + 'px;height:' + g.lado + 'px';
      desenharGuia();
      const lugares = C.baralhar(pecas.map((_, i) => i));
      pecas.forEach((p, i) => {
        desenharPeca(p);
        if (p.colocada) { const d = destino(p); mover(p, d.x, d.y); }
        else if (primeiraVez || !antigo) espalhar(p, lugares[i], pecas.length);
        else {
          // mantém a peça no mesmo sítio relativo da mesa
          mover(p, (p.x / antigo.larg) * g.larg, (p.y / antigo.alt) * g.alt);
        }
      });
    }

    // ===== Arrastar (Pointer Events: dedo, rato e caneta) =====
    let arrasto = null;

    function pecaEm(px, py) {
      const tam = g.w + g.pad * 2;
      let melhor = null;
      for (const p of pecas) {
        if (p.colocada) continue;
        const lx = px - p.x, ly = py - p.y;
        if (lx < 0 || ly < 0 || lx > tam || ly > tam) continue;
        if (!teste.isPointInPath(p.forma, lx - g.pad, ly - g.pad)) continue;
        const zi = Number(p.tela.style.zIndex || 0);
        if (!melhor || zi > melhor.z) melhor = { p, z: zi };
      }
      return melhor && melhor.p;
    }

    function ponto(e) {
      const r = mesa.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    function aoPousar(p) {
      const d = destino(p);
      const dist = Math.hypot(p.x - d.x, p.y - d.y);
      if (dist < Math.max(22, g.w * 0.3)) {
        p.colocada = true;
        p.tela.classList.add('colocada');
        p.tela.style.zIndex = 1;
        mover(p, d.x, d.y);
        C.som('certo');
        if (pecas.every(q => q.colocada)) terminar();
      }
    }

    function terminar() {
      terminado = true;
      mesa.classList.add('completa');
      const final = el('img', { class: 'puzzle-completo', src: imagem.url, alt: imagem.nome });
      tabuleiro.appendChild(final);
      C.confetis(50);
      setTimeout(() => { if (mesa.isConnected) aoTerminar(); }, 1600);
    }

    mesa.addEventListener('pointerdown', e => {
      if (arrasto || terminado || !g || explodindo) return;
      const pt = ponto(e);
      const p = pecaEm(pt.x, pt.y);
      if (!p) return;
      e.preventDefault();
      arrasto = { p, id: e.pointerId, dx: pt.x - p.x, dy: pt.y - p.y };
      try { mesa.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
      p.tela.style.zIndex = ++z;
      p.tela.classList.add('a-arrastar');
      C.som('toque');
    });

    mesa.addEventListener('pointermove', e => {
      if (!arrasto || e.pointerId !== arrasto.id) return;
      e.preventDefault();
      const pt = ponto(e);
      mover(arrasto.p, pt.x - arrasto.dx, pt.y - arrasto.dy);
    });

    function soltar(e) {
      if (!arrasto || e.pointerId !== arrasto.id) return;
      const p = arrasto.p;
      arrasto = null;
      p.tela.classList.remove('a-arrastar');
      aoPousar(p);
    }
    mesa.addEventListener('pointerup', soltar);
    mesa.addEventListener('pointercancel', soltar);

    // Evita que o iOS faça scroll ou zoom enquanto se arrasta
    const bloquear = e => { if (arrasto) e.preventDefault(); };
    mesa.addEventListener('touchmove', bloquear, { passive: false });

    let timer;
    const aoRedimensionar = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (mesa.isConnected && !terminado) dispor(false); }, 150);
    };
    window.addEventListener('resize', aoRedimensionar);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', aoRedimensionar);

    // Esperar que o ecrã tenha tamanho antes de dispor as peças
    requestAnimationFrame(() => {
      dispor(true);
      if (opcoes && opcoes.explodir) explodir();
    });

    // Explosão: as peças começam no sítio certo (imagem inteira) e voam para sítios ao acaso
    function explodir() {
      explodindo = true;
      pecas.forEach(p => { const d = destino(p); mover(p, d.x, d.y); });
      setTimeout(() => {
        if (!mesa.isConnected) return;
        mesa.classList.add('a-explodir');
        C.som('fim');
        const tam = g.w + g.pad * 2;
        // grelha de lugares espalhados por toda a mesa (com um pouco de desvio), baralhados
        const total = pecas.length;
        const cols = Math.max(1, Math.round(Math.sqrt(total * g.larg / g.alt)));
        const linhas = Math.ceil(total / cols);
        const cw = g.larg / cols, ch = g.alt / linhas;
        const lugares = C.baralhar(pecas.map((_, i) => i));
        pecas.forEach((p, i) => {
          const lugar = lugares[i];
          const col = lugar % cols, lin = Math.floor(lugar / cols);
          const x = col * cw + cw / 2 - tam / 2 + (Math.random() - 0.5) * Math.max(0, cw - tam) * 0.8;
          const y = lin * ch + ch / 2 - tam / 2 + (Math.random() - 0.5) * Math.max(0, ch - tam) * 0.8;
          p.tela.style.zIndex = ++z;
          p.tela.style.transitionDelay = (Math.random() * 0.15) + 's';
          p.tela.style.setProperty('--giro', ((Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 320)) + 'deg');
          mover(p, Math.min(g.larg - tam, Math.max(0, x)), Math.min(g.alt - tam, Math.max(0, y)));
        });
        setTimeout(() => {
          mesa.classList.remove('a-explodir');
          pecas.forEach(p => { p.tela.style.transitionDelay = ''; });
          explodindo = false;
        }, 1400);
      }, 900);
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', aoRedimensionar);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', aoRedimensionar);
    };
  }

  // Para outros jogos (ex.: Pintura guiada) poderem montar um puzzle com uma imagem quadrada sua
  window.PuzzleMotor = { montar, niveis: NIVEIS };

  App.registarJogo({
    id: 'quebra-cabecas',
    categoria: 'puzzles',
    nome: 'Quebra-cabeças',
    icone: '🧩',
    cor: 'laranja',
    descricao: 'Arrasta as peças',
    iniciar
  });
})();
