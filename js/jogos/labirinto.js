/* Jogo: Labirintos. Arrastar a personagem com o dedo (ou rato, ou setas do teclado) até ao objetivo.
 * Cada labirinto é gerado ao acaso e tem sempre caminho. Cada nível tem 3 labirintos seguidos.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const JOGO = 'labirinto';
  const POR_NIVEL = 3;

  const NIVEIS = [
    { id: 'pequeno', nome: 'Pequeno', icone: '🟢', cor: 'verde', descricao: '5 × 5', lado: 5 },
    { id: 'medio', nome: 'Médio', icone: '🟠', cor: 'laranja', descricao: '8 × 8', lado: 8 },
    { id: 'grande', nome: 'Grande', icone: '🔴', cor: 'rosa', descricao: '11 × 11', lado: 11 },
    // Gigante: tudo visível, mas com muitos desvios compridos que parecem levar à saída e acabam em becos
    { id: 'gigante', nome: 'Gigante', icone: '🧠', cor: 'azul', descricao: '21 × 21, cheio de becos enganadores', lado: 21, enganador: true },
    // Muito difícil: labirinto maior, entrada e saída o mais longe possível uma da outra
    // e nevoeiro: só se vê à volta da personagem e o caminho já percorrido.
    { id: 'muito-dificil', nome: 'Muito difícil', icone: '🌫️', cor: 'roxo', descricao: '15 × 15 com nevoeiro', lado: 15, nevoeiro: true, longe: true }
  ];

  const TEMAS = [
    { quem: '🐭', alvo: '🧀', texto: 'Leva o ratinho até ao queijo!', parede: '#9b5de5', chao: '#f3e8ff', rasto: '#ffd23f' },
    { quem: '🐝', alvo: '🌻', texto: 'Leva a abelha até à flor!', parede: '#2f9e44', chao: '#ebfbee', rasto: '#ffa94d' },
    { quem: '🐶', alvo: '🦴', texto: 'Leva o cão até ao osso!', parede: '#e67700', chao: '#fff4e6', rasto: '#74c0fc' },
    { quem: '🐰', alvo: '🥕', texto: 'Leva o coelho até à cenoura!', parede: '#d6336c', chao: '#fff0f6', rasto: '#69db7c' },
    { quem: '🚀', alvo: '🪐', texto: 'Leva o foguetão até ao planeta!', parede: '#4f7cff', chao: '#e7f5ff', rasto: '#ff8787' },
    { quem: '🐢', alvo: '🏝️', texto: 'Leva a tartaruga até à ilha!', parede: '#0c8599', chao: '#e3fafc', rasto: '#ffd43b' }
  ];

  // ===== Gerar o labirinto (algoritmo de "voltar atrás") =====
  // misto: em vez de seguir sempre o último corredor, às vezes ramifica de um sítio ao acaso,
  // o que cria muito mais encruzilhadas
  function gerar(n, misto) {
    // direita[r][c]: parede entre (r,c) e (r,c+1); baixo[r][c]: parede entre (r,c) e (r+1,c)
    const direita = [], baixo = [], visto = [];
    for (let r = 0; r < n; r++) {
      direita.push(new Array(n).fill(true));
      baixo.push(new Array(n).fill(true));
      visto.push(new Array(n).fill(false));
    }
    const pilha = [[0, 0]];
    visto[0][0] = true;
    while (pilha.length) {
      const idx = misto && Math.random() < 0.35 ? Math.floor(Math.random() * pilha.length) : pilha.length - 1;
      const [r, c] = pilha[idx];
      const viz = [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !visto[a][b]);
      if (!viz.length) { pilha.splice(idx, 1); continue; }
      const [a, b] = viz[Math.floor(Math.random() * viz.length)];
      if (a === r) direita[r][Math.min(b, c)] = false;
      else baixo[Math.min(a, r)][c] = false;
      visto[a][b] = true;
      pilha.push([a, b]);
    }
    return { n, direita, baixo };
  }

  function aberto(lab, r, c, dr, dc) {
    const a = r + dr, b = c + dc;
    if (a < 0 || b < 0 || a >= lab.n || b >= lab.n) return false;
    if (dr === 0) return !lab.direita[r][Math.min(b, c)];
    return !lab.baixo[Math.min(a, r)][c];
  }

  // Gera vários labirintos e fica com o mais enganador: caminho certo comprido e, nas encruzilhadas
  // do caminho, desvios grandes que avançam na direção da saída antes de acabarem em becos.
  function labirintoEnganador(n) {
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const saida = [n - 1, n - 1];
    const longe = (r, c) => Math.abs(saida[0] - r) + Math.abs(saida[1] - c);
    let melhor = null;
    for (let t = 0; t < 40; t++) {
      const lab = gerar(n, true);
      // caminho certo (o labirinto é uma árvore: há um só caminho)
      const pai = new Map([['0,0', null]]);
      const fila = [[0, 0]];
      while (fila.length) {
        const [r, c] = fila.shift();
        for (const [dr, dc] of DIRS) {
          const k = (r + dr) + ',' + (c + dc);
          if (aberto(lab, r, c, dr, dc) && !pai.has(k)) { pai.set(k, r + ',' + c); fila.push([r + dr, c + dc]); }
        }
      }
      const noCaminho = new Set();
      for (let k = saida.join(','); k; k = pai.get(k)) noCaminho.add(k);
      let pontos = noCaminho.size * 3, enganos = 0;
      noCaminho.forEach(k => {
        const [r, c] = k.split(',').map(Number);
        for (const [dr, dc] of DIRS) {
          const k2 = (r + dr) + ',' + (c + dc);
          if (!aberto(lab, r, c, dr, dc) || noCaminho.has(k2)) continue;
          // medir o desvio que começa aqui
          let tam = 0, maisPerto = Infinity;
          const pilha = [[r + dr, c + dc]], vistos = new Set([k, k2]);
          while (pilha.length) {
            const [a, b] = pilha.pop();
            tam++;
            maisPerto = Math.min(maisPerto, longe(a, b));
            for (const [x, y] of DIRS) {
              const k3 = (a + x) + ',' + (b + y);
              if (aberto(lab, a, b, x, y) && !vistos.has(k3)) { vistos.add(k3); pilha.push([a + x, b + y]); }
            }
          }
          if (tam < 6) continue;
          const engana = maisPerto < longe(r, c) - 2;
          if (engana && tam >= 12) enganos++;
          pontos += Math.min(tam, 70) * (engana ? 2 : 1);
        }
      });
      pontos += enganos * 25;
      if (!melhor || pontos > melhor.pontos) melhor = { lab, pontos, enganos, caminho: noCaminho.size };
    }
    return melhor;
  }

  // Célula mais longe de (r, c) seguindo os corredores
  function maisLonge(lab, r0, c0) {
    const n = lab.n;
    const dist = new Map([[r0 + ',' + c0, 0]]);
    let fila = [[r0, c0]], ultimo = [r0, c0];
    while (fila.length) {
      const nova = [];
      for (const [r, c] of fila) {
        ultimo = [r, c];
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const k = (r + dr) + ',' + (c + dc);
          if (aberto(lab, r, c, dr, dc) && !dist.has(k)) { dist.set(k, 1); nova.push([r + dr, c + dc]); }
        }
      }
      fila = nova;
    }
    return ultimo;
  }

  function iniciar(ecra) {
    let limparAtual = null;
    const limpar = () => { if (limparAtual) { limparAtual(); limparAtual = null; } };

    function escolherNivel() {
      limpar();
      C.escolherNivel(ecra, JOGO, 'Escolhe o tamanho do labirinto:', NIVEIS, jogarNivel);
    }

    function jogarNivel(nivel) {
      let indice = 0;
      const temas = C.baralhar(TEMAS);
      function proximo() {
        limpar();
        if (indice >= POR_NIVEL) {
          C.guardar(JOGO + ':' + nivel.id, 3);
          C.ecraFinal(ecra, {
            estrelas: 3,
            mensagem: 'Saíste de ' + POR_NIVEL + ' labirintos!',
            aoRepetir: () => jogarNivel(nivel),
            aoVoltar: escolherNivel
          });
          return;
        }
        limparAtual = montar(ecra, nivel, temas[indice % temas.length], indice, () => { indice++; proximo(); });
      }
      proximo();
    }

    escolherNivel();
    return limpar;
  }

  function montar(ecra, nivel, tema, indice, aoTerminar) {
    ecra.replaceChildren();
    const n = nivel.lado;
    const escolhido = nivel.enganador ? labirintoEnganador(n) : null;
    const lab = escolhido ? escolhido.lab : gerar(n);

    const progresso = C.barraProgresso(POR_NIVEL);
    for (let i = 0; i < indice; i++) progresso.marcar(i, 'certo');
    ecra.appendChild(progresso.el);
    ecra.appendChild(el('p', { class: 'subtitulo puzzle-dica', text: tema.texto + (nivel.nevoeiro ? ' Há nevoeiro: só vês o que está perto. 🌫️' : '') }));

    const tabuleiro = el('div', { class: 'lab-tabuleiro' });
    const telaParedes = el('canvas', { class: 'lab-tela' });
    const telaRasto = el('canvas', { class: 'lab-tela' });
    const quem = el('div', { class: 'lab-figura lab-quem', text: tema.quem, 'aria-label': 'Personagem' });
    const alvo = el('div', { class: 'lab-figura lab-alvo', text: tema.alvo, 'aria-label': 'Objetivo' });
    tabuleiro.style.background = tema.chao;
    const telaNevoeiro = el('canvas', { class: 'lab-tela' });
    tabuleiro.append(telaRasto, telaParedes, alvo);
    if (nivel.nevoeiro) tabuleiro.append(telaNevoeiro);
    tabuleiro.append(quem);
    ecra.appendChild(tabuleiro);

    let inicio = [0, 0], saida = [n - 1, n - 1];
    if (nivel.longe) {
      inicio = maisLonge(lab, Math.floor(Math.random() * n), Math.floor(Math.random() * n));
      saida = maisLonge(lab, inicio[0], inicio[1]);
    }
    let pos = inicio.slice();
    const caminho = [inicio.slice()];
    const vistas = new Set([inicio.join(',')]);
    let terminado = false;

    function figura(f, r, c) {
      f.style.left = ((c + 0.5) / n * 100) + '%';
      f.style.top = ((r + 0.5) / n * 100) + '%';
      f.style.fontSize = (72 / n) + 'cqw';
    }
    figura(alvo, saida[0], saida[1]);
    figura(quem, inicio[0], inicio[1]);

    function desenhar() {
      const tam = tabuleiro.clientWidth;
      const dpr = window.devicePixelRatio || 1;
      const cel = tam / n;
      [telaParedes, telaRasto].forEach(t => { t.width = Math.round(tam * dpr); t.height = Math.round(tam * dpr); });
      const ctx = telaParedes.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.strokeStyle = tema.parede;
      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(4, cel * 0.14);
      const m = ctx.lineWidth / 2;
      ctx.beginPath();
      // contorno exterior
      ctx.rect(m, m, tam - 2 * m, tam - 2 * m);
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (c < n - 1 && lab.direita[r][c]) { ctx.moveTo((c + 1) * cel, r * cel); ctx.lineTo((c + 1) * cel, (r + 1) * cel); }
          if (r < n - 1 && lab.baixo[r][c]) { ctx.moveTo(c * cel, (r + 1) * cel); ctx.lineTo((c + 1) * cel, (r + 1) * cel); }
        }
      }
      ctx.stroke();
      desenharRasto();
      desenharNevoeiro();
    }

    function desenharRasto() {
      const tam = tabuleiro.clientWidth;
      const dpr = window.devicePixelRatio || 1;
      const cel = tam / n;
      const ctx = telaRasto.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, tam, tam);
      ctx.strokeStyle = tema.rasto;
      ctx.lineWidth = cel * 0.32;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      caminho.forEach(([r, c], i) => {
        const x = (c + 0.5) * cel, y = (r + 0.5) * cel;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    // Nevoeiro: tapa tudo menos um círculo à volta da personagem; o caminho já visitado fica meio visível
    function desenharNevoeiro() {
      if (!nivel.nevoeiro) return;
      const tam = tabuleiro.clientWidth;
      const dpr = window.devicePixelRatio || 1;
      const cel = tam / n;
      if (telaNevoeiro.width !== Math.round(tam * dpr)) { telaNevoeiro.width = Math.round(tam * dpr); telaNevoeiro.height = Math.round(tam * dpr); }
      const ctx = telaNevoeiro.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, tam, tam);
      ctx.fillStyle = '#2b2d42';
      ctx.fillRect(0, 0, tam, tam);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      vistas.forEach(k => {
        const [r, c] = k.split(',').map(Number);
        ctx.fillRect(c * cel - 1, r * cel - 1, cel + 2, cel + 2);
      });
      const cx = (pos[1] + 0.5) * cel, cy = (pos[0] + 0.5) * cel, raio = cel * 2.3;
      const grad = ctx.createRadialGradient(cx, cy, cel * 0.8, cx, cy, raio);
      grad.addColorStop(0, 'rgba(0,0,0,1)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, raio, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }

    function passo(dr, dc) {
      if (terminado || !aberto(lab, pos[0], pos[1], dr, dc)) return false;
      pos = [pos[0] + dr, pos[1] + dc];
      // voltar para trás apaga o rasto
      const ant = caminho[caminho.length - 2];
      if (ant && ant[0] === pos[0] && ant[1] === pos[1]) caminho.pop();
      else caminho.push(pos.slice());
      figura(quem, pos[0], pos[1]);
      quem.style.transform = 'translate(-50%, -50%)' + (dc < 0 ? ' scaleX(-1)' : '');
      vistas.add(pos.join(','));
      desenharRasto();
      desenharNevoeiro();
      if (pos[0] === saida[0] && pos[1] === saida[1]) chegou();
      return true;
    }

    // Avança em direção à célula indicada pelo dedo, só por caminhos abertos
    function irPara(r, c) {
      for (let k = 0; k < n * 2; k++) {
        const dr = Math.sign(r - pos[0]), dc = Math.sign(c - pos[1]);
        if (!dr && !dc) return;
        const primeiro = Math.abs(r - pos[0]) >= Math.abs(c - pos[1]) ? [[dr, 0], [0, dc]] : [[0, dc], [dr, 0]];
        let moveu = false;
        for (const [a, b] of primeiro) {
          if ((a || b) && passo(a, b)) { moveu = true; break; }
        }
        if (!moveu) return;
      }
    }

    function celulaDe(e) {
      const rect = tabuleiro.getBoundingClientRect();
      const c = Math.floor((e.clientX - rect.left) / rect.width * n);
      const r = Math.floor((e.clientY - rect.top) / rect.height * n);
      return [Math.min(n - 1, Math.max(0, r)), Math.min(n - 1, Math.max(0, c))];
    }

    let arrasto = null;
    tabuleiro.addEventListener('pointerdown', e => {
      if (terminado) return;
      e.preventDefault();
      arrasto = e.pointerId;
      try { tabuleiro.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
      quem.classList.add('a-arrastar');
      irPara(...celulaDe(e));
    });
    tabuleiro.addEventListener('pointermove', e => {
      if (arrasto !== e.pointerId) return;
      e.preventDefault();
      irPara(...celulaDe(e));
    });
    const soltar = e => { if (arrasto === e.pointerId) { arrasto = null; quem.classList.remove('a-arrastar'); } };
    tabuleiro.addEventListener('pointerup', soltar);
    tabuleiro.addEventListener('pointercancel', soltar);
    tabuleiro.addEventListener('touchmove', e => e.preventDefault(), { passive: false });

    // Teclado: setas
    const teclas = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const aoTeclar = e => {
      const d = teclas[e.key];
      if (!d) return;
      e.preventDefault();
      if (!passo(d[0], d[1])) C.som('errado');
    };
    document.addEventListener('keydown', aoTeclar);

    function chegou() {
      terminado = true;
      quem.classList.remove('a-arrastar');
      alvo.classList.add('apanhado');
      if (nivel.nevoeiro) { telaNevoeiro.style.transition = 'opacity 0.8s'; telaNevoeiro.style.opacity = '0'; }
      C.som('certo');
      C.confetis(40);
      setTimeout(() => {
        if (!tabuleiro.isConnected) return;
        tabuleiro.appendChild(el('div', { class: 'cen-feito' }, [
          el('div', { class: 'cen-feito-texto', text: 'Conseguiste! ⭐' }),
          el('button', {
            class: 'btn-grande cor-verde',
            text: indice === POR_NIVEL - 1 ? 'Terminar 🏁' : 'Próximo labirinto ➡️',
            onclick: () => { C.som('toque'); aoTerminar(); }
          })
        ]));
      }, 600);
    }

    let timer;
    const aoRedimensionar = () => { clearTimeout(timer); timer = setTimeout(() => { if (tabuleiro.isConnected) desenhar(); }, 120); };
    window.addEventListener('resize', aoRedimensionar);
    requestAnimationFrame(desenhar);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', aoRedimensionar);
      document.removeEventListener('keydown', aoTeclar);
    };
  }

  App.registarJogo({
    id: 'labirinto',
    categoria: 'puzzles',
    nome: 'Labirintos',
    icone: '🌀',
    cor: 'azul',
    descricao: 'Encontra a saída',
    iniciar
  });
})();
