/* Jogo: Caminho Mágico. Jogo em tempo real (canvas + requestAnimationFrame).
 *
 * O Pipo anda pelo caminho enquanto a criança tem o dedo no ecrã.
 * Deslizar o dedo para os lados faz o Pipo virar. Se sair do caminho, cai no abismo.
 * Pelo caminho há estrelas para apanhar, pedras e poderes temporários:
 *   🍄 Gigante (parte as pedras), 🧪 Pequenino, ⚡ Rapidez, 🧲 Íman de estrelas, 🫧 Bolha (salva de uma queda).
 * No computador: seta para cima (ou espaço) para andar, setas para os lados para virar.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const JOGO = 'caminho';

  const NIVEIS = [
    { id: '1', nome: 'Fácil', icone: '🟢', cor: 'verde', descricao: 'Caminho largo e calmo',
      comprimento: 2600, largura: 185, ponte: 120, curva: 90, velocidade: 125, pedras: 0.45, pontes: 0.5, ajuda: 35, tema: 0 },
    { id: '2', nome: 'Médio', icone: '🟠', cor: 'laranja', descricao: 'Pontes e pedras',
      comprimento: 3600, largura: 145, ponte: 92, curva: 120, velocidade: 145, pedras: 0.9, pontes: 0.8, ajuda: 15, tema: 1 },
    { id: '3', nome: 'Difícil', icone: '🔴', cor: 'rosa', descricao: 'Estreito e rápido!',
      comprimento: 4600, largura: 118, ponte: 74, curva: 140, velocidade: 165, pedras: 1.3, pontes: 1, ajuda: 0, tema: 2 }
  ];

  const TEMAS = [
    { ceu: ['#3b2a7a', '#140b33'], caminho: '#f7da90', risca: '#ecc66f', relva: '#62c34a', relvaEscura: '#3e9a30', falesia: '#7b5a3a', falesiaEscura: '#4f3822' },
    { ceu: ['#12506a', '#05161f'], caminho: '#eac497', risca: '#d9ad79', relva: '#3fae5a', relvaEscura: '#27803e', falesia: '#6f6254', falesiaEscura: '#463c33' },
    { ceu: ['#5a1640', '#1a0614'], caminho: '#e2cdb0', risca: '#cbb491', relva: '#9b7fe0', relvaEscura: '#6d55b8', falesia: '#5d4a6e', falesiaEscura: '#382b45' },
    // vulcão (lava lá em baixo)
    { ceu: ['#4a0d05', '#d2410f'], caminho: '#cdb8a0', risca: '#b59f86', relva: '#5b4a42', relvaEscura: '#3a2e29', falesia: '#3b2b25', falesiaEscura: '#1f1512' },
    // gelo
    { ceu: ['#0c2d55', '#02101f'], caminho: '#e8f4ff', risca: '#c9e1f5', relva: '#8fd3ff', relvaEscura: '#4fa6dd', falesia: '#7fa9c9', falesiaEscura: '#4b7090' }
  ];

  const PODERES = {
    gigante: { icone: '🍄', nome: 'Gigante!', duracao: 8, cor: '#ff5d8f' },
    pequeno: { icone: '🧪', nome: 'Pequenino!', duracao: 8, cor: '#2ec4a0' },
    rapido: { icone: '⚡', nome: 'Rapidez!', duracao: 6, cor: '#ffd23f' },
    iman: { icone: '🧲', nome: 'Íman de estrelas!', duracao: 10, cor: '#9b5de5' },
    bolha: { icone: '🫧', nome: 'Bolha protetora!', duracao: 20, cor: '#7fd4ff' }
  };
  const TIPOS_PODER = Object.keys(PODERES);

  // Pontuação: a barra enche e cada marca passada dá uma estrela
  const LIMIARES = [0.25, 0.55, 0.85];
  function estrelasDe(frac) { return Math.max(1, LIMIARES.filter(l => frac >= l - 1e-9).length); }

  // Ecrã final dos caminhos: uma barra que enche devagar e acende as estrelas pelo caminho.
  // botoes: [{ texto, cor, acao, contagem }] (contagem = segundos até carregar sozinho)
  function ecraFinalCaminho(ecra, { titulo, emoji, frac, rotulo, mensagem, botoes, festa }) {
    frac = limitar(frac || 0, 0, 1);
    const estrelas = estrelasDe(frac);
    const DUR = 1.8;
    const grandes = [0, 1, 2].map(() => el('span', { class: 'cam-fim-estrela', text: '⭐' }));
    const enchimento = el('span', { class: 'cam-fim-enchimento' });
    const marcas = LIMIARES.map(l => el('span', { class: 'cam-fim-marca', style: 'left:' + (l * 100) + '%' }, [el('span', { text: '⭐' })]));
    const numero = el('span', { class: 'cam-fim-numero', text: '0%' });
    const temporizadores = [];
    const botoesEl = botoes.map(b => {
      const bt = el('button', { class: 'btn-grande cor-' + (b.cor || 'azul'), text: b.texto, onclick: () => { parar(); b.acao(); } });
      if (b.contagem) {
        let falta = b.contagem;
        bt.textContent = b.texto + ' (' + falta + ')';
        const id = setInterval(() => {
          falta--;
          if (!bt.isConnected) { clearInterval(id); return; }
          if (falta <= 0) { parar(); b.acao(); } else bt.textContent = b.texto + ' (' + falta + ')';
        }, 1000);
        temporizadores.push(() => clearInterval(id));
      }
      return bt;
    });
    function parar() { temporizadores.forEach(f => f()); temporizadores.length = 0; }
    ecra.replaceChildren(el('div', { class: 'final cam-fim' }, [
      emoji ? el('div', { class: 'cam-fim-emoji', 'aria-hidden': 'true', text: emoji }) : null,
      el('div', { class: 'cam-fim-estrelas', 'aria-label': estrelas + ' de 3 estrelas' }, grandes),
      el('h2', { class: 'final-titulo', text: titulo }),
      el('div', { class: 'cam-fim-barra' }, [
        el('span', { class: 'cam-fim-rotulo', text: rotulo || 'Estrelas' }),
        el('div', { class: 'cam-fim-trilho' }, [enchimento].concat(marcas)),
        numero
      ]),
      mensagem ? el('p', { class: 'final-texto', text: mensagem }) : null,
      el('div', { class: 'final-botoes' }, botoesEl)
    ]));
    if (festa !== false) { C.som('fim'); C.confetis(estrelas >= 2 ? 80 : 30); }
    // animação: enche a barra e acende as estrelas quando passa as marcas
    requestAnimationFrame(() => requestAnimationFrame(() => {
      enchimento.style.transition = 'width ' + (DUR * Math.max(frac, 0.15)) + 's linear';
      enchimento.style.width = (frac * 100) + '%';
    }));
    const inicio = performance.now();
    const contar = () => {
      if (!numero.isConnected) return;
      const k = Math.min(1, (performance.now() - inicio) / (DUR * Math.max(frac, 0.15) * 1000));
      numero.textContent = Math.round(k * frac * 100) + '%';
      if (k < 1) requestAnimationFrame(contar);
    };
    requestAnimationFrame(contar);
    let acesas = 0;
    const acender = i => {
      if (!grandes[i].isConnected) return;
      grandes[i].classList.add('ganha');
      if (marcas[i]) marcas[i].classList.add('ganha');
      C.som('certo');
    };
    LIMIARES.forEach((l, i) => {
      if (frac >= l - 1e-9) { acesas++; temporizadores.push(((id) => () => clearTimeout(id))(setTimeout(() => acender(i), 150 + DUR * l * 1000))); }
    });
    if (acesas === 0) temporizadores.push(((id) => () => clearTimeout(id))(setTimeout(() => acender(0), 600))); // acabar vale sempre 1 estrela
    return { estrelas, parar };
  }

  const PASSO = 10;          // distância entre pontos do caminho (unidades do mundo)
  const RAIO = 16;           // raio do Pipo
  const RAIO_PEDRA = 18;
  const GANHO_DEDO = 1.15;   // quanto o Pipo vira por cada pixel que o dedo desliza
  const VIDAS = 3;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // ===== Ecrãs do jogo =====
  function iniciar(ecra) {
    let limparAtual = null;
    const limpar = () => { if (limparAtual) { limparAtual(); limparAtual = null; } };

    function escolherNivel() {
      limpar();
      C.escolherNivel(ecra, JOGO, 'Escolhe o caminho:', NIVEIS, jogar);
      ecra.appendChild(el('div', { class: 'cam-legenda' }, [
        el('p', { class: 'cam-legenda-titulo', text: 'Poderes mágicos pelo caminho:' }),
        el('ul', null, TIPOS_PODER.map(t => el('li', null, [
          el('span', { class: 'cam-legenda-icone', 'aria-hidden': 'true', text: PODERES[t].icone }),
          el('span', { text: {
            gigante: 'Fica gigante e parte as pedras',
            pequeno: 'Fica pequenino e passa melhor',
            rapido: 'Corre mais depressa',
            iman: 'Puxa as estrelas para ti',
            bolha: 'Salva-te de uma queda'
          }[t] })
        ])))
      ]));
    }

    function jogar(nivel) {
      limpar();
      ecra.replaceChildren();
      limparAtual = montar(ecra, nivel, resultado => {
        limpar();
        if (resultado.ganhou) {
          const frac = resultado.total ? resultado.estrelas / resultado.total : 1;
          const fim = ecraFinalCaminho(ecra, {
            titulo: 'Chegaste à meta!',
            frac,
            rotulo: '⭐ ' + resultado.estrelas + ' / ' + resultado.total,
            mensagem: 'Enche a barra com estrelas para ganhar ⭐⭐⭐!',
            botoes: [
              { texto: '🔁 Outra vez', cor: 'verde', acao: () => jogar(nivel) },
              { texto: '🏠 Escolher', cor: 'azul', acao: escolherNivel }
            ]
          });
          C.guardar(JOGO + ':' + nivel.id, fim.estrelas);
        } else {
          C.som('errado');
          ecra.replaceChildren(el('div', { class: 'final' }, [
            el('div', { class: 'final-estrelas', 'aria-hidden': 'true', text: '🙈' }),
            el('h2', { class: 'final-titulo', text: 'Oh não, caíste!' }),
            el('p', { class: 'final-texto', text: 'Apanhaste ' + resultado.estrelas + ' estrelas. Vamos tentar outra vez?' }),
            el('div', { class: 'final-botoes' }, [
              el('button', { class: 'btn-grande cor-verde', onclick: () => jogar(nivel), text: '🔁 Outra vez' }),
              el('button', { class: 'btn-grande cor-azul', onclick: escolherNivel, text: '🏠 Escolher' })
            ])
          ]));
        }
      });
    }

    escolherNivel();
    return limpar;
  }

  // ===== Gerar o caminho e os objetos =====
  function gerarMundo(nivel) {
    const fim = nivel.comprimento;
    const total = fim + 600;
    const n = Math.ceil(total / PASSO) + 1;

    // Pontos de controlo das curvas, a cada 200 unidades
    const ESP = nivel.espaco || 200;
    const pc = [0, 0];
    const limite = nivel.curva * 1.4;
    for (let d = 2 * ESP; d <= total + ESP; d += ESP) {
      const ant = pc[pc.length - 1];
      let novo = ant + rnd(-nivel.curva, nivel.curva);
      if (d > fim - ESP) novo = ant; // reta final até à meta
      pc.push(limitar(novo, -limite, limite));
    }

    // Pontes (troços estreitos)
    const pontes = [];
    for (let d = 520; d < fim - 400; d += rnd(420, 700)) {
      if (Math.random() < nivel.pontes) {
        const comp = rnd(120, 220);
        pontes.push([d, d + comp]);
        d += comp;
      }
    }
    const naPonte = d => pontes.some(p => d >= p[0] && d <= p[1]);

    // Linhas de fichas (letras ou números) nos jogos de desafio, longe das pontes
    const linhas = [];
    if (nivel.linhas) {
      for (let d = 380; d < fim - 400; d += 270) {
        while (naPonte(d) || naPonte(d - 110) || naPonte(d + 110)) d += 20;
        linhas.push({ d, fichas: null, feita: false, passada: false });
      }
    }
    const pertoLinha = (d, m) => linhas.some(l => Math.abs(l.d - d) < m);

    const cx = new Float32Array(n);
    const lg = new Float32Array(n);
    const ponte = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const d = i * PASSO;
      const k = Math.floor(d / ESP);
      const t = (d - k * ESP) / ESP;
      const s = (1 - Math.cos(Math.PI * t)) / 2;
      cx[i] = pc[k] + (pc[k + 1] - pc[k]) * s;

      // largura: mais larga no início e no fim, estreita nas pontes (com transição suave)
      let w = nivel.largura;
      if (d < 260) w += 50 * (1 - d / 260);
      if (d > fim - 160) w += Math.min(70, (d - (fim - 160)) * 0.6);
      for (const p of pontes) {
        const dentro = Math.min(d - (p[0] - 30), (p[1] + 30) - d);
        if (dentro > 0) w = Math.min(w, nivel.largura - (nivel.largura - nivel.ponte) * Math.min(1, dentro / 30));
      }
      lg[i] = w;
      ponte[i] = naPonte(d) ? 1 : 0;
    }

    const amostra = (arr, d) => {
      const f = limitar(d / PASSO, 0, n - 1.001);
      const i = Math.floor(f);
      return arr[i] + (arr[i + 1] - arr[i]) * (f - i);
    };
    const centro = d => amostra(cx, d);
    const largura = d => amostra(lg, d);

    // Estrelas em grupos ao longo do caminho
    const itens = [];
    for (let d = 260; !nivel.semEstrelas && d < fim - 120; d += rnd(150, 220)) {
      const w = largura(d);
      const padrao = Math.random();
      const desvio = naPonte(d) ? 0 : rnd(-1, 1) * (w / 2 - 28);
      for (let j = 0; j < 5; j++) {
        const dd = d + j * 28;
        let o = desvio;
        if (padrao < 0.35 && !naPonte(dd)) o = Math.sin(j / 4 * Math.PI) * (w / 2 - 28) * (desvio >= 0 ? -1 : 1) + desvio * 0.3;
        o = limitar(o, -(largura(dd) / 2 - 20), largura(dd) / 2 - 20);
        itens.push({ tipo: 'estrela', d: dd, x: centro(dd) + o, vivo: true, fase: Math.random() * 6 });
      }
    }
    const totalEstrelas = itens.length;

    // Pedras (nunca nas pontes, deixam sempre espaço para passar)
    if (nivel.pedras > 0) {
      for (let d = 420; d < fim - 200; d += rnd(260, 380) / nivel.pedras) {
        if (naPonte(d) || naPonte(d - 70) || naPonte(d + 70) || pertoLinha(d, 100)) continue;
        const w = largura(d);
        const lado = Math.random() < 0.5 ? -1 : 1;
        // em caminhos estreitos a pedra é mais pequena e fica encostada à beira, para haver sempre passagem
        const raio = w < 150 ? Math.min(RAIO_PEDRA, w * 0.18) : RAIO_PEDRA * rnd(0.9, 1.15);
        const o = w < 150 ? lado * (w / 2 - raio * 0.6) : lado * rnd(0, w / 2 - raio - 4);
        itens.push({ tipo: 'pedra', d, x: centro(d) + o, vivo: true, raio, forma: Math.random() });
        if (w > 160 && Math.random() < 0.4) {
          itens.push({ tipo: 'pedra', d: d + 60, x: centro(d + 60) - o * 0.8, vivo: true, raio: RAIO_PEDRA * rnd(0.9, 1.1), forma: Math.random() });
        }
      }
    }

    // Poderes
    let anterior = '';
    for (let d = 380; d < fim - 250; d += nivel.linhas ? rnd(700, 1000) : rnd(380, 520)) {
      if (naPonte(d)) d += 60;
      if (pertoLinha(d, 90)) d += 135;
      let tipo;
      do { tipo = TIPOS_PODER[Math.floor(Math.random() * TIPOS_PODER.length)]; } while (tipo === anterior);
      anterior = tipo;
      const o = rnd(-1, 1) * largura(d) / 4;
      // não pôr um poder em cima de uma pedra
      for (const it of itens) if (it.tipo === 'pedra' && it.vivo && Math.abs(it.d - d) < 50) it.vivo = false;
      itens.push({ tipo: 'poder', poder: tipo, d, x: centro(d) + o, vivo: true, fase: Math.random() * 6 });
    }
    // Adversários (Caminho Radical): joaninhas que andam de um lado para o outro,
    // pedregulhos que rolam na nossa direção, pássaros que atravessam o caminho e rajadas de vento
    if (nivel.inimigos) {
      const tipos = nivel.inimigos.tipos;
      let d = 600;
      while (d < fim - 300) {
        const tipo = tipos[Math.floor(Math.random() * tipos.length)];
        // sítio ocupado (ponte, pedra, poder): tenta um pouco mais à frente
        if ((tipo !== 'passaro' && !(tipo === 'vento' && nivel.inimigos.ventoNasPontes) && (naPonte(d) || naPonte(d + 60))) ||
            itens.some(it => (it.tipo === 'pedra' || it.tipo === 'poder' || it.tipo === 'inimigo') && Math.abs(it.d - d) < 90)) { d += 50; continue; }
        const w = largura(d);
        const base = { tipo: 'inimigo', sub: tipo, d, x: centro(d), vivo: true, fase: Math.random() * 6, ativo: false };
        if (tipo === 'joaninha') Object.assign(base, { amp: w / 2 - 8, vel: rnd(1.2, 2.2) * (0.8 + nivel.inimigos.rapidez), raio: 12 });
        if (tipo === 'pedregulho') Object.assign(base, { desvio: (Math.random() < 0.5 ? -1 : 1) * Math.max(0, w / 2 - 14), vel: rnd(60, 95) * nivel.inimigos.rapidez, raio: 11, rot: 0 });
        if (tipo === 'passaro') Object.assign(base, { dir: Math.random() < 0.5 ? -1 : 1, vel: rnd(110, 150) * nivel.inimigos.rapidez, raio: 13 });
        if (tipo === 'vento') Object.assign(base, { comp: rnd(140, 220), dir: Math.random() < 0.5 ? -1 : 1, forca: rnd(28, 45) * nivel.inimigos.rapidez });
        itens.push(base);
        d += rnd(0.6, 1.4) * 1000 / nivel.inimigos.densidade;
      }
    }
    // as pedras retiradas não contam
    for (let i = itens.length - 1; i >= 0; i--) if (!itens[i].vivo) itens.splice(i, 1);
    itens.sort((a, b) => a.d - b.d);

    const inimigos = itens.filter(it => it.tipo === 'inimigo');
    const outros = itens.filter(it => it.tipo !== 'inimigo');
    return { fim, n, cx, lg, ponte, centro, largura, naPonte, itens: outros, inimigos, totalEstrelas, linhas };
  }

  // ===== O jogo =====
  // desafio (opcional): jogos de apanhar letras/números pela ordem certa. Tem:
  //   el (painel no topo), valorCerto(), distratores(n), apanhar(valor) -> { tipo: 'certo'|'errado'|'recomecar'|'completo'|'fim', texto }
  function montar(ecra, nivel, aoTerminar, desafio) {
    ecra.classList.add('ecra-caminho');
    if (window.Musica) Musica.estilo('aventura');
    const tema = TEMAS[nivel.tema];
    const mundo = gerarMundo(desafio
      ? Object.assign({}, nivel, { largura: nivel.largura + 40, ponte: nivel.ponte + 30, comprimento: 40000, semEstrelas: true, linhas: true })
      : nivel);
    if (desafio) mundo.fim = Infinity; // a meta só aparece quando o desafio acaba

    const canvas = el('canvas', { class: 'cam-canvas', 'aria-label': 'Caminho mágico. Mantém o dedo no ecrã para andar e desliza para os lados para virar.' });
    const vidasEl = el('span', { class: 'cam-vidas', 'aria-label': 'Vidas' });
    // barra de estrelas que vai enchendo, com as 3 marcas de estrela
    const enchimentoHud = el('span', { class: 'cam-hud-enchimento' });
    const marcasHud = LIMIARES.map(l => el('span', { class: 'cam-hud-marca', style: 'left:' + (l * 100) + '%', text: '⭐' }));
    const numeroHud = el('b', { text: '0' });
    const estrelasEl = el('span', { class: 'cam-hud-barra', 'aria-label': 'Estrelas apanhadas' }, [
      el('span', { class: 'cam-hud-trilho' }, [enchimentoHud].concat(marcasHud)),
      numeroHud
    ]);
    const poderesEl = el('div', { class: 'cam-poderes' });
    const barraEl = el('span', { class: 'cam-progresso-eu', 'aria-hidden': 'true' });
    const dica = el('div', { class: 'cam-dica' }, [
      el('p', { class: 'cam-dica-mao', 'aria-hidden': 'true', text: '👆' }),
      el('p', { text: 'Mantém o dedo no ecrã para andar.' }),
      el('p', { text: 'Desliza o dedo para os lados para virar.' })
    ]);
    const palco = el('div', { class: 'cam-palco' }, [
      canvas,
      el('div', { class: 'cam-hud' }, [vidasEl, estrelasEl, poderesEl]),
      desafio ? desafio.el : el('div', { class: 'cam-progresso', 'aria-hidden': 'true' }, [el('span', { class: 'cam-progresso-linha' }), barraEl, el('span', { class: 'cam-progresso-meta', text: '🏁' })]),
      dica
    ]);
    if (desafio) {
      estrelasEl.hidden = true;
      dica.classList.add('cam-dica-baixa');
    }
    ecra.appendChild(palco);
    const ctx = canvas.getContext('2d');

    // ----- Estado -----
    const pipo = { x: 0, d: 30, v: 0, escala: 1, inclinacao: 0, passo: 0, vx: 0 };
    const poder = { gigante: 0, pequeno: 0, rapido: 0, iman: 0, bolha: 0 };
    let vidas = VIDAS, apanhadas = 0, quedas = 0;
    let estado = 'jogar'; // jogar | cair | meta | acabou
    let tEstado = 0, atordoado = 0, invencivel = 0, tremer = 0;
    let camX = 0;
    let segurar = false, dedoId = null, dedoX = 0, viragem = 0;
    const teclas = {};
    const textos = [];
    const particulas = [];
    const fundoEstrelas = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(0.6, 2), f: rnd(0.1, 0.45), b: Math.random() * 6 }));

    // ----- Tamanho do ecrã -----
    let W = 0, H = 0, dpr = 1, escalaMundo = 1, Ypipo = 0;
    function redimensionar() {
      const topo = palco.getBoundingClientRect().top;
      const alt = Math.max(320, window.innerHeight - topo - 12);
      palco.style.height = alt + 'px';
      W = palco.clientWidth;
      H = alt;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      escalaMundo = Math.min(W / 420, H / 560);
      Ypipo = H * (desafio ? 0.8 : 0.72);
    }
    redimensionar();
    window.addEventListener('resize', redimensionar);

    // ----- Comandos: dedo / rato -----
    function baixar(e) {
      if (dedoId !== null) return;
      e.preventDefault();
      dedoId = e.pointerId;
      dedoX = e.clientX;
      segurar = true;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* ok */ }
      dica.classList.add('escondida');
      if (estado === 'jogar' && pipo.v === 0) C.som('toque');
    }
    function mover(e) {
      if (e.pointerId !== dedoId) return;
      e.preventDefault();
      if (estado !== 'jogar') { dedoX = e.clientX; return; }
      viragem += (e.clientX - dedoX) / escalaMundo * GANHO_DEDO;
      dedoX = e.clientX;
    }
    function largar(e) {
      if (e.pointerId !== dedoId) return;
      dedoId = null;
      segurar = false;
    }
    canvas.addEventListener('pointerdown', baixar);
    canvas.addEventListener('pointermove', mover);
    canvas.addEventListener('pointerup', largar);
    canvas.addEventListener('pointercancel', largar);
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    const TECLAS = ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', ' ', 'w', 'a', 'd'];
    function teclaBaixo(e) {
      if (!TECLAS.includes(e.key)) return;
      e.preventDefault();
      teclas[e.key] = true;
      dica.classList.add('escondida');
    }
    function teclaCima(e) { if (TECLAS.includes(e.key)) teclas[e.key] = false; }
    window.addEventListener('keydown', teclaBaixo);
    window.addEventListener('keyup', teclaCima);

    // ----- Ajudas -----
    function texto(t, cor) {
      textos.push({ t, x: pipo.x, d: pipo.d + 30, vida: 1.3, cor: cor || '#fff' });
    }
    function explosao(x, d, cor, quantas) {
      for (let i = 0; i < quantas; i++) {
        const a = Math.random() * Math.PI * 2, v = rnd(40, 160);
        particulas.push({ x, d, vx: Math.cos(a) * v, vd: Math.sin(a) * v, vida: rnd(0.4, 0.9), cor, r: rnd(2, 5) });
      }
    }
    function raioPipo() { return RAIO * pipo.escala; }

    function apanharPoder(tipo) {
      if (tipo === 'gigante') poder.pequeno = 0;
      if (tipo === 'pequeno') poder.gigante = 0;
      poder[tipo] = PODERES[tipo].duracao;
      C.som('certo');
      texto(PODERES[tipo].nome, PODERES[tipo].cor);
      explosao(pipo.x, pipo.d, PODERES[tipo].cor, 24);
    }

    // ----- Fichas dos desafios (letras / números) -----
    const CORES_FICHA = ['#4f7cff', '#ff5d8f', '#2ec4a0', '#ff9f1c', '#9b5de5'];
    function preencherLinha(l) {
      const certo = mundo.fim === Infinity ? desafio.valorCerto() : null;
      if (certo == null) { l.fichas = []; return; }
      const n = nivel.id === '1' ? 2 : 3;
      const valores = C.baralhar([certo].concat(desafio.distratores(n - 1)));
      const w = mundo.largura(l.d), c = mundo.centro(l.d);
      l.fichas = valores.map((v, i) => ({
        valor: v,
        x: c + (n === 2 ? (i ? 1 : -1) * w / 4 : (i - 1) * w / 3.2),
        pop: 0,
        cor: CORES_FICHA[Math.floor(Math.random() * CORES_FICHA.length)]
      }));
    }
    function refazerLinhas() {
      for (const l of mundo.linhas) if (!l.feita && !l.passada && l.d > pipo.d + 15) l.fichas = null;
    }
    function atualizarFichas(dt) {
      const r = raioPipo() * 0.7 + 20;
      for (const l of mundo.linhas) {
        if (l.d > pipo.d + 560) break;
        if (l.feita || l.passada) continue;
        if (!l.fichas) preencherLinha(l);
        if (l.d < pipo.d - 40) { l.passada = true; continue; }
        for (const f of l.fichas) {
          f.pop = Math.min(1, f.pop + dt * 3);
          if (Math.hypot(f.x - pipo.x, l.d - pipo.d) < r) { apanharFicha(l, f); break; }
        }
      }
    }
    function apanharFicha(l, f) {
      l.feita = true;
      const res = desafio.apanhar(f.valor) || { tipo: 'certo' };
      if (res.tipo === 'errado' || res.tipo === 'recomecar') {
        C.som('errado');
        tremer = 0.3;
        explosao(f.x, l.d, '#ff5d5d', 18);
        texto(res.texto || 'Essa não!', '#ffb3b3');
        if (navigator.vibrate) navigator.vibrate(80);
        if (res.tipo === 'recomecar') refazerLinhas();
      } else {
        C.som('certo');
        explosao(f.x, l.d, '#7dffb0', 22);
        texto(res.texto || 'Boa!', '#b8ffd2');
        if (res.tipo === 'completo' || res.tipo === 'fim') C.confetis(50);
        if (res.tipo === 'fim') {
          mundo.fim = Math.ceil(pipo.d + 320);
          for (const x of mundo.linhas) if (!x.feita && x.d > pipo.d) x.fichas = [];
        } else refazerLinhas();
      }
    }

    // ----- Adversários -----
    function levarToque(it, nome) {
      if (poder.gigante > 0) {
        it.vivo = false;
        C.som('certo');
        texto('Pum!', '#ff5d8f');
        explosao(it.x, it.d, '#ffb3c7', 24);
        tremer = 0.2;
        return;
      }
      if (invencivel > 0) return;
      if (poder.bolha > 0) {
        poder.bolha = 0;
        it.vivo = false;
        invencivel = 1;
        C.som('certo');
        texto('A bolha protegeu-te!', '#7fd4ff');
        explosao(pipo.x, pipo.d, '#bfeaff', 24);
        return;
      }
      atordoado = 0.8;
      invencivel = 1.2;
      pipo.v = 0;
      pipo.d = Math.max(0, pipo.d - 30);
      tremer = 0.35;
      C.som('errado');
      if (navigator.vibrate) navigator.vibrate(90);
      texto(nome, '#fff');
    }
    function atualizarInimigos(dt) {
      const r = raioPipo() * 0.8;
      for (const it of mundo.inimigos) {
        if (!it.vivo) continue;
        if (it.d > pipo.d + 700 || it.d < pipo.d - 250) {
          if (it.d < pipo.d - 250) it.vivo = it.sub === 'pedregulho' ? false : it.vivo;
          continue;
        }
        const c = mundo.centro(it.d), w = mundo.largura(it.d);
        if (it.sub === 'joaninha') {
          it.fase += dt * it.vel;
          it.x = c + Math.sin(it.fase) * it.amp;
        } else if (it.sub === 'pedregulho') {
          if (!it.ativo && it.d - pipo.d < 520) it.ativo = true;
          if (it.ativo) {
            it.d -= it.vel * dt;
            it.rot -= it.vel * dt / it.raio;
          }
          it.x = mundo.centro(it.d) + limitar(it.desvio, -(mundo.largura(it.d) / 2 - 12), mundo.largura(it.d) / 2 - 12);
        } else if (it.sub === 'passaro') {
          if (!it.ativo && it.d - pipo.d < 340) { it.ativo = true; it.x = c - it.dir * (w / 2 + 90); }
          if (it.ativo) {
            it.x += it.dir * it.vel * dt;
            if ((it.x - c) * it.dir > w / 2 + 120) it.vivo = false;
          } else it.x = c - it.dir * (w / 2 + 90);
        } else if (it.sub === 'vento') {
          if (pipo.d >= it.d && pipo.d <= it.d + it.comp) pipo.x += it.dir * it.forca * dt;
          continue;
        }
        if (Math.hypot(it.x - pipo.x, it.d - pipo.d) < r + it.raio) {
          levarToque(it, it.sub === 'joaninha' ? 'Ui, uma joaninha!' : it.sub === 'passaro' ? 'Ui, um pássaro!' : 'Ai, o pedregulho!');
        }
      }
    }

    // ----- Atualizar -----
    function atualizar(dt) {
      tEstado += dt;
      for (const k in poder) if (poder[k] > 0) poder[k] = Math.max(0, poder[k] - dt);
      atordoado = Math.max(0, atordoado - dt);
      invencivel = Math.max(0, invencivel - dt);
      tremer = Math.max(0, tremer - dt);

      const alvoEscala = poder.gigante > 0 ? 1.75 : poder.pequeno > 0 ? 0.6 : 1;
      pipo.escala += (alvoEscala - pipo.escala) * Math.min(1, dt * 6);

      if (estado === 'jogar') {
        const anda = segurar || teclas.ArrowUp || teclas[' '] || teclas.w;
        let alvoV = 0;
        if (anda && atordoado <= 0) {
          alvoV = nivel.velocidade * (poder.rapido > 0 ? 1.6 : 1) * (poder.gigante > 0 ? 0.92 : 1);
        }
        pipo.v += limitar(alvoV - pipo.v, -650 * dt, 420 * dt);
        if (pipo.v < 1 && alvoV === 0) pipo.v = 0;
        pipo.d += pipo.v * dt;

        // virar
        let lateral = viragem;
        viragem = 0;
        if (teclas.ArrowLeft || teclas.a) lateral -= 210 * dt;
        if (teclas.ArrowRight || teclas.d) lateral += 210 * dt;
        pipo.x += lateral;
        pipo.vx += ((lateral / Math.max(dt, 0.001)) - pipo.vx) * Math.min(1, dt * 10);

        // ajuda suave nos níveis fáceis: perto da beira, empurra um bocadinho para dentro
        const cx = mundo.centro(pipo.d), w = mundo.largura(pipo.d);
        const dist = pipo.x - cx;
        if (nivel.ajuda && Math.abs(dist) > w / 2 - 14 && Math.abs(dist) <= w / 2) {
          pipo.x -= Math.sign(dist) * nivel.ajuda * dt;
        }

        if (pipo.v > 0) pipo.passo += pipo.v * dt * 0.09;
        pipo.inclinacao = limitar(Math.atan2(pipo.vx, Math.max(pipo.v, 60)), -0.7, 0.7);

        // saiu do caminho?
        if (Math.abs(pipo.x - cx) > w / 2) {
          if (poder.bolha > 0) {
            poder.bolha = 0;
            pipo.x = cx + Math.sign(pipo.x - cx) * (w / 2 - 26);
            invencivel = 1;
            C.som('certo');
            texto('A bolha salvou-te!', '#7fd4ff');
            explosao(pipo.x, pipo.d, '#bfeaff', 30);
          } else {
            estado = 'cair';
            tEstado = 0;
            C.som('errado');
            if (navigator.vibrate) navigator.vibrate(120);
          }
        }

        if (desafio) atualizarFichas(dt);
        if (mundo.inimigos.length) atualizarInimigos(dt);

        // objetos
        const r = raioPipo();
        for (const it of mundo.itens) {
          if (!it.vivo) continue;
          if (it.d < pipo.d - 80) continue;
          if (it.d > pipo.d + 140) break;
          const dx = it.x - pipo.x, dd = it.d - pipo.d;
          const dist2 = Math.hypot(dx, dd);
          if (it.tipo === 'estrela') {
            if (poder.iman > 0 && dist2 < 130) {
              it.x -= dx * Math.min(1, dt * 7);
              it.d -= dd * Math.min(1, dt * 7);
            }
            if (dist2 < r + 14) {
              it.vivo = false;
              apanhadas++;
              C.som('toque');
              explosao(it.x, it.d, '#ffd23f', 8);
            }
          } else if (it.tipo === 'poder') {
            if (dist2 < r + 18) {
              it.vivo = false;
              apanharPoder(it.poder);
            }
          } else if (it.tipo === 'pedra') {
            if (dist2 < r * 0.85 + it.raio) {
              if (poder.gigante > 0) {
                it.vivo = false;
                C.som('certo');
                texto('Pum!', '#ff5d8f');
                explosao(it.x, it.d, '#9a9aa8', 26);
                tremer = 0.25;
              } else if (atordoado <= 0 && invencivel <= 0) {
                atordoado = 0.7;
                pipo.v = 0;
                pipo.d = Math.max(0, it.d - it.raio - r - 18);
                tremer = 0.3;
                C.som('errado');
                texto('Ai! Uma pedra!', '#fff');
              } else if (pipo.d > it.d - it.raio - r) {
                pipo.d = Math.max(0, it.d - it.raio - r - 2);
              }
            }
          }
        }

        if (desafio && mundo.fim === Infinity && pipo.d > 39000) mundo.fim = pipo.d + 300;
        if (pipo.d >= mundo.fim) {
          estado = 'meta';
          tEstado = 0;
          C.confetis(60);
        }
      } else if (estado === 'cair') {
        if (tEstado > 1.1) {
          vidas--;
          quedas++;
          if (vidas <= 0) {
            estado = 'acabou';
            aoTerminar({ ganhou: false, estrelas: apanhadas, total: mundo.totalEstrelas, quedas });
            return;
          }
          // voltar ao caminho um pouco atrás, fora das pontes
          let d = Math.max(30, pipo.d - 40);
          while (d > 30 && mundo.naPonte(d + 20)) d -= 10;
          d = Math.max(30, d - 20);
          pipo.d = d;
          pipo.x = mundo.centro(d);
          pipo.v = 0;
          pipo.vx = 0;
          for (const k in poder) poder[k] = 0;
          invencivel = 1.5;
          viragem = 0;
          for (const l of mundo.linhas) if (!l.feita && l.d > d) { l.passada = false; l.fichas = null; }
          estado = 'jogar';
          tEstado = 0;
          segurar = false;
          dedoId = null;
          dica.replaceChildren(
            el('p', { class: 'cam-dica-mao', 'aria-hidden': 'true', text: '👆' }),
            el('p', { text: 'Toca e mantém o dedo para continuar.' })
          );
          dica.classList.remove('escondida');
        }
      } else if (estado === 'meta') {
        pipo.v = Math.max(60, pipo.v * 0.98);
        pipo.d += pipo.v * dt;
        pipo.x += (mundo.centro(pipo.d) - pipo.x) * Math.min(1, dt * 3);
        pipo.passo += pipo.v * dt * 0.09;
        if (tEstado > 1.4) {
          estado = 'acabou';
          aoTerminar({ ganhou: true, estrelas: apanhadas, total: mundo.totalEstrelas, quedas });
          return;
        }
      }

      // câmara: segue o Pipo, a espreitar um pouco a curva que vem a seguir
      const alvoCam = pipo.x * 0.65 + mundo.centro(pipo.d + 160) * 0.35;
      camX += (alvoCam - camX) * Math.min(1, dt * 3.5);

      for (const t of textos) { t.vida -= dt; t.d += 30 * dt; }
      for (let i = textos.length - 1; i >= 0; i--) if (textos[i].vida <= 0) textos.splice(i, 1);
      for (const p of particulas) { p.vida -= dt; p.x += p.vx * dt; p.d += p.vd * dt; p.vx *= 0.96; p.vd *= 0.96; }
      for (let i = particulas.length - 1; i >= 0; i--) if (particulas[i].vida <= 0) particulas.splice(i, 1);
    }

    // ----- Desenhar -----
    let fundoCache = null, fundoTam = '';
    function sx(x) { return W / 2 + (x - camX) * escalaMundo; }
    function sy(d) { return Ypipo - (d - pipo.d) * escalaMundo; }

    function desenharFundo(t) {
      const chave = W + 'x' + H;
      if (fundoTam !== chave) {
        fundoTam = chave;
        fundoCache = ctx.createLinearGradient(0, 0, 0, H);
        fundoCache.addColorStop(0, tema.ceu[0]);
        fundoCache.addColorStop(1, tema.ceu[1]);
      }
      ctx.fillStyle = fundoCache;
      ctx.fillRect(0, 0, W, H);
      // estrelinhas do abismo (andam devagar, parecem muito lá em baixo)
      for (const s of fundoEstrelas) {
        const y = ((s.y * H + pipo.d * escalaMundo * s.f) % H + H) % H;
        const x = ((s.x * W - camX * escalaMundo * s.f) % W + W) % W;
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + s.b);
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function desenharCaminho() {
      const dMin = pipo.d - (H - Ypipo) / escalaMundo - 40;
      const dMax = pipo.d + Ypipo / escalaMundo + 40;
      const i0 = Math.max(0, Math.floor(dMin / PASSO));
      const i1 = Math.min(mundo.n - 1, Math.ceil(dMax / PASSO));
      const e = escalaMundo;
      const funda = 26 * e; // altura da falésia

      // troços seguidos de terra ou de ponte
      const trocos = [];
      let ini = i0;
      for (let i = i0 + 1; i <= i1; i++) {
        if (mundo.ponte[i] !== mundo.ponte[ini] || i === i1) {
          trocos.push([ini, i, mundo.ponte[ini]]);
          ini = i;
        }
      }
      const pontoE = (i, extra) => [sx(mundo.cx[i] - mundo.lg[i] / 2 - extra), sy(i * PASSO)];
      const pontoD = (i, extra) => [sx(mundo.cx[i] + mundo.lg[i] / 2 + extra), sy(i * PASSO)];
      function poligono(a, b, extra, dy) {
        ctx.beginPath();
        for (let i = a; i <= b; i++) { const p = pontoE(i, extra); i === a ? ctx.moveTo(p[0], p[1] + dy) : ctx.lineTo(p[0], p[1] + dy); }
        for (let i = b; i >= a; i--) { const p = pontoD(i, extra); ctx.lineTo(p[0], p[1] + dy); }
        ctx.closePath();
      }

      // 1) falésias e sombras (por baixo de tudo)
      for (const [a, b, ehPonte] of trocos) {
        if (ehPonte) {
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          poligono(a, b, 0, 18 * e);
          ctx.fill();
        } else {
          ctx.fillStyle = tema.falesiaEscura;
          poligono(a, b, 4, funda);
          ctx.fill();
          ctx.fillStyle = tema.falesia;
          poligono(a, b, 5, funda * 0.5);
          ctx.fill();
        }
      }
      // 2) terra: relva + caminho
      for (const [a, b, ehPonte] of trocos) {
        if (ehPonte) continue;
        ctx.fillStyle = tema.relvaEscura;
        poligono(a, b, 7, 3 * e);
        ctx.fill();
        ctx.fillStyle = tema.relva;
        poligono(a, b, 7, 0);
        ctx.fill();
        ctx.fillStyle = tema.caminho;
        poligono(a, b, -4, 0);
        ctx.fill();
        // pedrinhas/riscas no meio do caminho para se perceber o movimento
        ctx.fillStyle = tema.risca;
        for (let i = a; i <= b; i++) {
          if (i % 6 !== 0) continue;
          const x = sx(mundo.cx[i] + Math.sin(i * 12.9898) * mundo.lg[i] * 0.3);
          ctx.beginPath();
          ctx.ellipse(x, sy(i * PASSO), 5 * e, 3 * e, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // 3) pontes de madeira
      for (const [a, b, ehPonte] of trocos) {
        if (!ehPonte) continue;
        ctx.fillStyle = '#a4703d';
        poligono(a, b, 0, 0);
        ctx.fill();
        ctx.strokeStyle = '#6d4523';
        ctx.lineWidth = Math.max(1, 2 * e);
        for (let i = a; i <= b; i++) {
          if (i % 2 !== 0) continue;
          const pe = pontoE(i, 0), pd = pontoD(i, 0);
          ctx.beginPath();
          ctx.moveTo(pe[0], pe[1]);
          ctx.lineTo(pd[0], pd[1]);
          ctx.stroke();
        }
        // cordas
        ctx.strokeStyle = '#e8d3a6';
        ctx.lineWidth = Math.max(1.5, 3 * e);
        for (const lado of [-1, 1]) {
          ctx.beginPath();
          for (let i = a; i <= b; i++) {
            const p = lado < 0 ? pontoE(i, 2) : pontoD(i, 2);
            i === a ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]);
          }
          ctx.stroke();
        }
      }

      // linha da meta (xadrez)
      const yMeta = sy(mundo.fim);
      if (yMeta > -40 && yMeta < H + 40) {
        const iM = Math.round(mundo.fim / PASSO);
        const xa = sx(mundo.cx[iM] - mundo.lg[iM] / 2), xb = sx(mundo.cx[iM] + mundo.lg[iM] / 2);
        const casas = 10, lado = (xb - xa) / casas;
        for (let r = 0; r < 2; r++) {
          for (let c = 0; c < casas; c++) {
            ctx.fillStyle = (r + c) % 2 ? '#222' : '#fff';
            ctx.fillRect(xa + c * lado, yMeta - (r + 1) * lado * 0.8, lado + 0.5, lado * 0.8 + 0.5);
          }
        }
      }
    }

    function desenharItens(t) {
      const e = escalaMundo;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const it of mundo.itens) {
        if (!it.vivo) continue;
        const y = sy(it.d);
        if (y < -60 || y > H + 60) continue;
        const x = sx(it.x);
        if (it.tipo === 'estrela') {
          const s = 1 + 0.12 * Math.sin(t * 5 + it.fase);
          ctx.font = Math.round(24 * e * s) + 'px system-ui, sans-serif';
          ctx.fillText('⭐', x, y);
        } else if (it.tipo === 'poder') {
          const p = PODERES[it.poder];
          const sobe = Math.sin(t * 3 + it.fase) * 3 * e;
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.ellipse(x, y + 16 * e, 15 * e, 5 * e, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 6 + it.fase);
          ctx.fillStyle = p.cor;
          ctx.beginPath();
          ctx.arc(x, y - 4 * e + sobe, 24 * e, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(x, y - 4 * e + sobe, 18 * e, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 3 * e;
          ctx.strokeStyle = p.cor;
          ctx.stroke();
          ctx.font = Math.round(22 * e) + 'px system-ui, sans-serif';
          ctx.fillText(p.icone, x, y - 3 * e + sobe);
        } else if (it.tipo === 'pedra') {
          const r = it.raio * e;
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath();
          ctx.ellipse(x + 3 * e, y + r * 0.55, r * 1.05, r * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8d8f9c';
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const a = k / 8 * Math.PI * 2;
            const rr = r * (0.85 + 0.15 * Math.sin(a * 3 + it.forma * 6));
            const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.85;
            k === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#b5b7c3';
          ctx.beginPath();
          ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.25, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function desenharPipo(t) {
      const e = escalaMundo;
      let x = sx(pipo.x), y = Ypipo;
      let r = raioPipo() * e;
      let alfa = 1, rodar = pipo.inclinacao;
      let sombra = true;
      if (estado === 'cair') {
        const k = Math.min(1, tEstado / 1.0);
        r *= 1 - k * 0.85;
        y += k * 40 * e;
        rodar += k * 6;
        alfa = 1 - k * 0.6;
        sombra = false;
      }
      if (invencivel > 0 && Math.floor(t * 12) % 2 === 0) alfa *= 0.45;

      // rasto de velocidade
      if (poder.rapido > 0 && pipo.v > 20) {
        ctx.strokeStyle = 'rgba(255,210,63,0.7)';
        ctx.lineWidth = 3 * e;
        for (let k = -1; k <= 1; k++) {
          ctx.beginPath();
          ctx.moveTo(x + k * r * 0.6, y + r * 1.1);
          ctx.lineTo(x + k * r * 0.6 - Math.sin(rodar) * 30 * e, y + r * 1.1 + 26 * e + Math.random() * 10 * e);
          ctx.stroke();
        }
      }
      if (sombra) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.ellipse(x, y + r * 0.95, r * 0.95, r * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // a abanar quando está à beira do caminho
      const cx = mundo.centro(pipo.d), w = mundo.largura(pipo.d);
      const beira = estado === 'jogar' && Math.abs(pipo.x - cx) > w / 2 - 10;
      if (beira) rodar += Math.sin(t * 30) * 0.12;

      ctx.save();
      ctx.globalAlpha = alfa;
      ctx.translate(x, y);
      ctx.rotate(rodar);
      const pe = Math.sin(pipo.passo) * r * 0.25;
      // pés
      ctx.fillStyle = '#e07b00';
      ctx.beginPath(); ctx.ellipse(-r * 0.45, r * 0.8 + pe, r * 0.3, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(r * 0.45, r * 0.8 - pe, r * 0.3, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      // orelhas
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.moveTo(-r * 0.85, -r * 0.35); ctx.lineTo(-r * 0.6, -r * 1.25); ctx.lineTo(-r * 0.15, -r * 0.8); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.85, -r * 0.35); ctx.lineTo(r * 0.6, -r * 1.25); ctx.lineTo(r * 0.15, -r * 0.8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffc6d9';
      ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.5); ctx.lineTo(-r * 0.58, -r * 1.0); ctx.lineTo(-r * 0.32, -r * 0.75); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(r * 0.7, -r * 0.5); ctx.lineTo(r * 0.58, -r * 1.0); ctx.lineTo(r * 0.32, -r * 0.75); ctx.closePath(); ctx.fill();
      // corpo
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe0b0';
      ctx.beginPath(); ctx.ellipse(0, r * 0.35, r * 0.6, r * 0.5, 0, 0, Math.PI * 2); ctx.fill();
      // olhos (olham para onde vai)
      const olhar = limitar(pipo.vx / 300, -1, 1) * r * 0.08;
      for (const lado of [-1, 1]) {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.ellipse(lado * r * 0.36, -r * 0.18, r * 0.24, r * 0.29, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2b2d42';
        ctx.beginPath(); ctx.arc(lado * r * 0.36 + olhar, -r * 0.26, r * 0.13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(lado * r * 0.36 + olhar + r * 0.05, -r * 0.31, r * 0.045, 0, Math.PI * 2); ctx.fill();
      }
      // bochechas
      ctx.fillStyle = 'rgba(255,93,143,0.45)';
      ctx.beginPath(); ctx.arc(-r * 0.62, r * 0.12, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(r * 0.62, r * 0.12, r * 0.13, 0, Math.PI * 2); ctx.fill();
      // boca
      ctx.strokeStyle = '#2b2d42';
      ctx.lineWidth = Math.max(1, r * 0.08);
      ctx.beginPath();
      if (estado === 'cair' || atordoado > 0 || beira) ctx.arc(0, r * 0.22, r * 0.1, 0, Math.PI * 2);
      else ctx.arc(0, r * 0.08, r * 0.17, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      ctx.restore();

      // bolha protetora
      if (poder.bolha > 0 && estado === 'jogar') {
        ctx.globalAlpha = 0.35 + 0.1 * Math.sin(t * 4);
        ctx.fillStyle = '#bfeaff';
        ctx.beginPath(); ctx.arc(x, y, r * 1.55, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.beginPath(); ctx.arc(x - r * 0.6, y - r * 0.7, r * 0.25, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
        ctx.globalAlpha = 1;
      }
      // anel do íman
      if (poder.iman > 0 && estado === 'jogar') {
        ctx.strokeStyle = 'rgba(155,93,229,0.6)';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.lineDashOffset = -t * 30;
        ctx.beginPath(); ctx.arc(x, y, r * 2 + 6 * Math.sin(t * 5), 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
      }
      // estrelinhas a rodar quando bate numa pedra
      if (atordoado > 0) {
        ctx.font = Math.round(14 * e) + 'px system-ui, sans-serif';
        for (let k = 0; k < 3; k++) {
          const a = t * 6 + k * 2.1;
          ctx.fillText('💫', x + Math.cos(a) * r * 1.1, y - r * 1.2 + Math.sin(a) * r * 0.35);
        }
      }
      // aviso de perigo
      if (beira && !poder.bolha) {
        ctx.font = 'bold ' + Math.round(22 * e) + 'px system-ui, sans-serif';
        ctx.fillStyle = '#ff5d5d';
        ctx.fillText('!', x, y - r * 1.9);
      }
    }

    function desenharEfeitos() {
      const e = escalaMundo;
      for (const p of particulas) {
        ctx.globalAlpha = Math.max(0, Math.min(1, p.vida * 2));
        ctx.fillStyle = p.cor;
        ctx.beginPath();
        ctx.arc(sx(p.x), sy(p.d), p.r * e, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.font = 'bold ' + Math.round(20 * e) + 'px ui-rounded, system-ui, sans-serif';
      ctx.lineWidth = 4;
      for (const t of textos) {
        ctx.globalAlpha = Math.min(1, t.vida * 2);
        const x = limitar(sx(t.x), 90, W - 90);
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.strokeText(t.t, x, sy(t.d) - 30 * e);
        ctx.fillStyle = t.cor;
        ctx.fillText(t.t, x, sy(t.d) - 30 * e);
      }
      ctx.globalAlpha = 1;
    }

    function desenharFichas(t) {
      const e = escalaMundo;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const l of mundo.linhas) {
        if (!l.fichas || l.feita) continue;
        const y = sy(l.d);
        if (y < -60) break;
        if (y > H + 60) continue;
        for (const f of l.fichas) {
          const k = f.pop;
          const s = k < 1 ? 1 + 0.4 * Math.sin(k * Math.PI) * (1 - k) : 1; // aparece com um pulinho
          const rr = 21 * e * Math.max(0.05, k) * s * (1 + 0.04 * Math.sin(t * 4 + f.x));
          const x = sx(f.x);
          ctx.globalAlpha = l.passada ? 0.35 : 1;
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath(); ctx.ellipse(x, y + rr * 0.95, rr * 0.9, rr * 0.3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = f.cor;
          ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(x, y, rr * 0.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#2b2d42';
          const tam = String(f.valor).length > 1 ? 0.85 : 1.15;
          const manuscrita = document.body.classList.contains('letra-manuscrita') && /\p{L}/u.test(String(f.valor));
          ctx.font = manuscrita
            ? Math.round(rr * tam * 0.95) + 'px "Manuscrita PT", cursive'
            : '800 ' + Math.round(rr * tam) + 'px ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
          ctx.fillText(f.valor, x, y + rr * 0.06);
        }
      }
      ctx.globalAlpha = 1;
    }

    // voa = só os pássaros (desenhados por cima do Pipo); senão, o resto
    function desenharInimigos(t, voa) {
      const e = escalaMundo;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const it of mundo.inimigos) {
        if (!it.vivo || (it.sub === 'passaro') !== voa) continue;
        const y = sy(it.d);
        if (it.sub === 'vento') {
          const y2 = sy(it.d + it.comp);
          if (y < -20 || y2 > H + 20) continue;
          // faixa de vento com riscos a passar
          for (let k = 0; k < 9; k++) {
            const dd = it.d + (k + 0.5) / 9 * it.comp;
            const c = mundo.centro(dd), w = mundo.largura(dd) + 80;
            const fase = ((t * it.forca * 3 + k * 37) % w + w) % w;
            const x0 = c - it.dir * w / 2 + it.dir * fase;
            ctx.strokeStyle = 'rgba(255,255,255,0.75)';
            ctx.lineWidth = 3 * e;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(sx(x0), sy(dd));
            ctx.lineTo(sx(x0 - it.dir * 26), sy(dd));
            ctx.stroke();
          }
          ctx.globalAlpha = 0.9;
          ctx.font = Math.round(26 * e) + 'px system-ui, sans-serif';
          const cm = mundo.centro(it.d + it.comp / 2), wm = mundo.largura(it.d + it.comp / 2);
          ctx.save();
          ctx.translate(sx(cm - it.dir * (wm / 2 + 26)), sy(it.d + it.comp / 2));
          if (it.dir > 0) ctx.scale(-1, 1); // 💨 aponta para a esquerda; vira para soprar para a direita
          ctx.fillText('💨', 0, 0);
          ctx.restore();
          ctx.globalAlpha = 1;
          continue;
        }
        if (y < -60 || y > H + 60) continue;
        const x = sx(it.x);
        if (it.sub === 'joaninha') {
          ctx.fillStyle = 'rgba(0,0,0,0.25)';
          ctx.beginPath(); ctx.ellipse(x, y + 10 * e, 12 * e, 4 * e, 0, 0, Math.PI * 2); ctx.fill();
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.cos(it.fase) > 0 ? 0.25 : -0.25);
          ctx.fillStyle = 'rgba(255,80,80,0.35)';
          ctx.beginPath(); ctx.arc(0, 0, 19 * e, 0, Math.PI * 2); ctx.fill();
          ctx.font = Math.round(32 * e) + 'px system-ui, sans-serif';
          ctx.fillText('🐞', 0, 0);
          ctx.restore();
        } else if (it.sub === 'pedregulho') {
          const r = it.raio * e * 1.25;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath(); ctx.ellipse(x, y + r * 0.8, r, r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(it.rot);
          ctx.fillStyle = '#7d6a5a';
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#5a4a3d';
          ctx.lineWidth = 2.5 * e;
          ctx.beginPath(); ctx.moveTo(-r * 0.7, 0); ctx.lineTo(r * 0.7, 0); ctx.moveTo(0, -r * 0.7); ctx.lineTo(0, r * 0.7); ctx.stroke();
          ctx.restore();
          if (it.ativo) {
            // pó a levantar atrás do pedregulho
            ctx.fillStyle = 'rgba(255,255,255,0.35)';
            for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(x + rnd(-r, r), y - r - rnd(0, 10 * e), rnd(2, 4) * e, 0, Math.PI * 2); ctx.fill(); }
          }
        } else if (it.sub === 'passaro') {
          // sombra no chão e o pássaro mais acima
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath(); ctx.ellipse(x, y + 6 * e, 14 * e, 5 * e, 0, 0, Math.PI * 2); ctx.fill();
          ctx.save();
          ctx.translate(x, y - 16 * e + Math.sin(t * 12 + it.fase) * 3 * e);
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.beginPath(); ctx.arc(0, 0, 22 * e, 0, Math.PI * 2); ctx.fill();
          if (it.dir > 0) ctx.scale(-1, 1);
          ctx.font = Math.round(36 * e) + 'px system-ui, sans-serif';
          ctx.fillText('🦅', 0, 0);
          ctx.restore();
        }
      }
    }

    function desenhar(t) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (tremer > 0) ctx.translate(rnd(-4, 4), rnd(-4, 4));
      desenharFundo(t);
      desenharCaminho();
      desenharItens(t);
      if (desafio) desenharFichas(t);
      if (mundo.inimigos.length) desenharInimigos(t, false);
      desenharPipo(t);
      if (mundo.inimigos.length) desenharInimigos(t, true);
      desenharEfeitos();
    }

    // ----- Painel (HUD), só muda o DOM quando os valores mudam -----
    let hudAntes = '';
    function atualizarHud() {
      const ativos = TIPOS_PODER.filter(k => poder[k] > 0);
      const chave = vidas + '|' + apanhadas + '|' + ativos.map(k => k + Math.ceil(poder[k])).join(',');
      if (chave !== hudAntes) {
        hudAntes = chave;
        vidasEl.textContent = '❤️'.repeat(Math.max(0, vidas)) + '🤍'.repeat(VIDAS - Math.max(0, vidas));
        const frac = mundo.totalEstrelas ? apanhadas / mundo.totalEstrelas : 0;
        enchimentoHud.style.width = (frac * 100) + '%';
        marcasHud.forEach((m, i) => m.classList.toggle('ganha', frac >= LIMIARES[i]));
        numeroHud.textContent = String(apanhadas);
        poderesEl.replaceChildren(...ativos.map(k => el('span', { class: 'cam-poder', style: 'border-color:' + PODERES[k].cor }, [
          el('span', { 'aria-hidden': 'true', text: PODERES[k].icone }),
          el('b', { text: String(Math.ceil(poder[k])) })
        ])));
      }
      if (!desafio) barraEl.style.left = (limitar(pipo.d / mundo.fim, 0, 1) * 100) + '%';
    }

    // ----- Ciclo do jogo -----
    let pedido = 0, ultimo = 0, ativo = true;
    function ciclo(agora) {
      if (!ativo) return;
      const dt = ultimo ? Math.min(0.05, (agora - ultimo) / 1000) : 0;
      ultimo = agora;
      if (estado !== 'acabou') {
        atualizar(dt);
        if (!ativo) return;
        desenhar(agora / 1000);
        atualizarHud();
      }
      pedido = requestAnimationFrame(ciclo);
    }
    pedido = requestAnimationFrame(ciclo);

    // se a app for para segundo plano, o Pipo para
    function visibilidade() { if (document.hidden) { segurar = false; dedoId = null; for (const k in teclas) teclas[k] = false; } }
    document.addEventListener('visibilitychange', visibilidade);

    return function limparJogo() {
      ativo = false;
      cancelAnimationFrame(pedido);
      window.removeEventListener('resize', redimensionar);
      window.removeEventListener('keydown', teclaBaixo);
      window.removeEventListener('keyup', teclaCima);
      document.removeEventListener('visibilitychange', visibilidade);
      ecra.classList.remove('ecra-caminho');
      if (window.Musica) Musica.estilo('calma');
    };
  }

  window.CaminhoMotor = { montar, NIVEIS, PODERES, TIPOS_PODER, ecraFinalCaminho, estrelasDe, LIMIARES };

  App.registarJogo({
    id: 'caminho',
    categoria: 'aventura',
    nome: 'Caminho Mágico',
    icone: '🌈',
    cor: 'roxo',
    descricao: 'Guia o Pipo sem cair!',
    iniciar
  });
})();
