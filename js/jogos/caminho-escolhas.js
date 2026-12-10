/* Escolhas dos caminhos (Aventura e Aventura 3D):
 *  - personagem (o Pipo e amigos), desenhada no 2D e montada no 3D;
 *  - mundo temático (ou "surpresa" = o mundo do nível);
 *  - 2 jogadores à vez (o mesmo caminho para os dois, ganha quem fizer melhor);
 *  - mapa de níveis com estrelas (Radical e Aventureiro).
 * window.CaminhoEscolhas
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;

  const PERSONAGENS = [
    { id: 'pipo', nome: 'Pipo', emoji: '🐱', corpo: '#ff9f1c', barriga: '#ffe0b0', pes: '#e07b00', orelha: 'gato', dentro: '#ffc6d9', cauda: 'gato' },
    { id: 'lili', nome: 'Lili', emoji: '🐰', corpo: '#f3b6d8', barriga: '#fff0f7', pes: '#d982b2', orelha: 'coelho', dentro: '#ff8fc0', cauda: 'pompom' },
    { id: 'bru', nome: 'Bru', emoji: '🐻', corpo: '#b07a4f', barriga: '#f0d2a8', pes: '#7d5232', orelha: 'urso', dentro: '#e6b88a', cauda: 'pompom' },
    { id: 'pingo', nome: 'Pingo', emoji: '🐧', corpo: '#34507a', barriga: '#ffffff', pes: '#ff9f1c', orelha: 'nenhuma', bico: true, barrigaGrande: true },
    { id: 'sapi', nome: 'Sapi', emoji: '🐸', corpo: '#55c15a', barriga: '#dff7b8', pes: '#3c9a40', orelha: 'sapo', olhosAltos: true },
    { id: 'dino', nome: 'Dino', emoji: '🐲', corpo: '#9b6dff', barriga: '#e6dafe', pes: '#6d48c9', orelha: 'chifres', dentro: '#ffd23f', cauda: 'dino' }
  ];

  // índices iguais nos TEMAS do 2D e do 3D
  const MUNDOS = [
    { id: 'surpresa', nome: 'Surpresa', emoji: '🎲', tema: null },
    { id: 'floresta', nome: 'Floresta', emoji: '🌳', tema: 0 },
    { id: 'entardecer', nome: 'Entardecer', emoji: '🌅', tema: 1 },
    { id: 'magia', nome: 'Magia', emoji: '🔮', tema: 2 },
    { id: 'vulcao', nome: 'Vulcão', emoji: '🌋', tema: 3 },
    { id: 'gelo', nome: 'Gelo', emoji: '❄️', tema: 4 },
    { id: 'doces', nome: 'Doces', emoji: '🍭', tema: 5 },
    { id: 'espaco', nome: 'Espaço', emoji: '🚀', tema: 6 }
  ];

  const K = { p1: 'caminho:personagem', p2: 'caminho:personagem2', mundo: 'caminho:mundo', jog: 'caminho:jogadores' };
  const ler = (k, d) => { try { return localStorage.getItem(k) || d; } catch (_) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* ok */ } };
  const porId = id => PERSONAGENS.find(p => p.id === id) || PERSONAGENS[0];

  let forcada = null; // personagem da vez (2 jogadores)
  function personagem() { return forcada || porId(ler(K.p1, 'pipo')); }
  function personagemDe(j) { return porId(ler(j === 2 ? K.p2 : K.p1, j === 2 ? 'lili' : 'pipo')); }
  function mundoEscolhido() { return MUNDOS.find(m => m.id === ler(K.mundo, 'surpresa')) || MUNDOS[0]; }
  // tema a usar: o escolhido, ou o do nível quando é surpresa
  function tema(temaNivel) { const m = mundoEscolhido(); return m.tema === null ? temaNivel : m.tema; }
  function jogadores() { return ler(K.jog, '1') === '2' ? 2 : 1; }

  // ===== Desenho 2D (centro em 0,0; r = raio) =====
  // o: { passo (deslocamento dos pés), olhar (desvio das pupilas), aflito (boca em O) }
  function desenhar2D(ctx, r, p, o) {
    o = o || {};
    const pe = o.passo || 0, olhar = o.olhar || 0;
    // pés
    ctx.fillStyle = p.pes;
    ctx.beginPath(); ctx.ellipse(-r * 0.45, r * 0.8 + pe, r * 0.3, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(r * 0.45, r * 0.8 - pe, r * 0.3, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    // orelhas (ou chifres, ou olhos de sapo)
    if (p.orelha === 'gato') {
      for (const s of [-1, 1]) {
        ctx.fillStyle = p.corpo;
        ctx.beginPath(); ctx.moveTo(s * r * 0.85, -r * 0.35); ctx.lineTo(s * r * 0.6, -r * 1.25); ctx.lineTo(s * r * 0.15, -r * 0.8); ctx.closePath(); ctx.fill();
        ctx.fillStyle = p.dentro;
        ctx.beginPath(); ctx.moveTo(s * r * 0.7, -r * 0.5); ctx.lineTo(s * r * 0.58, -r * 1.0); ctx.lineTo(s * r * 0.32, -r * 0.75); ctx.closePath(); ctx.fill();
      }
    } else if (p.orelha === 'coelho') {
      for (const s of [-1, 1]) {
        ctx.fillStyle = p.corpo;
        ctx.beginPath(); ctx.ellipse(s * r * 0.38, -r * 1.25, r * 0.22, r * 0.62, s * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.dentro;
        ctx.beginPath(); ctx.ellipse(s * r * 0.38, -r * 1.22, r * 0.11, r * 0.45, s * 0.15, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p.orelha === 'urso') {
      for (const s of [-1, 1]) {
        ctx.fillStyle = p.corpo;
        ctx.beginPath(); ctx.arc(s * r * 0.68, -r * 0.72, r * 0.32, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = p.dentro;
        ctx.beginPath(); ctx.arc(s * r * 0.68, -r * 0.72, r * 0.17, 0, Math.PI * 2); ctx.fill();
      }
    } else if (p.orelha === 'chifres') {
      ctx.fillStyle = p.dentro;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * 0.55, -r * 0.7); ctx.lineTo(s * r * 0.5, -r * 1.25); ctx.lineTo(s * r * 0.2, -r * 0.88); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = p.pes;
      for (const k of [-0.25, 0, 0.25]) { ctx.beginPath(); ctx.moveTo(k * r - r * 0.1, -r * 0.95); ctx.lineTo(k * r, -r * 1.2); ctx.lineTo(k * r + r * 0.1, -r * 0.95); ctx.closePath(); ctx.fill(); }
    } else if (p.orelha === 'sapo') {
      ctx.fillStyle = p.corpo;
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.42, -r * 0.72, r * 0.36, 0, Math.PI * 2); ctx.fill(); }
    }
    // corpo
    ctx.fillStyle = p.corpo;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.barriga;
    ctx.beginPath();
    if (p.barrigaGrande) ctx.ellipse(0, r * 0.25, r * 0.72, r * 0.7, 0, 0, Math.PI * 2);
    else ctx.ellipse(0, r * 0.35, r * 0.6, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // olhos
    const oy = p.olhosAltos ? -r * 0.62 : -r * 0.18, ox = p.olhosAltos ? r * 0.42 : r * 0.36;
    for (const lado of [-1, 1]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.ellipse(lado * ox, oy, r * 0.24, r * 0.29, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2b2d42';
      ctx.beginPath(); ctx.arc(lado * ox + olhar, oy - r * 0.08, r * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(lado * ox + olhar + r * 0.05, oy - r * 0.13, r * 0.045, 0, Math.PI * 2); ctx.fill();
    }
    // bochechas
    ctx.fillStyle = 'rgba(255,93,143,0.45)';
    ctx.beginPath(); ctx.arc(-r * 0.62, r * 0.12, r * 0.13, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.62, r * 0.12, r * 0.13, 0, Math.PI * 2); ctx.fill();
    if (p.bico) {
      ctx.fillStyle = '#ff9f1c';
      ctx.beginPath(); ctx.moveTo(-r * 0.18, r * 0.02); ctx.lineTo(r * 0.18, r * 0.02); ctx.lineTo(0, r * (o.aflito ? 0.32 : 0.24)); ctx.closePath(); ctx.fill();
      return;
    }
    // boca
    ctx.strokeStyle = '#2b2d42';
    ctx.lineWidth = Math.max(1, r * 0.08);
    ctx.beginPath();
    if (o.aflito) ctx.arc(0, r * 0.22, r * 0.1, 0, Math.PI * 2);
    else if (p.orelha === 'sapo') ctx.arc(0, -r * 0.05, r * 0.42, 0.2 * Math.PI, 0.8 * Math.PI);
    else ctx.arc(0, r * 0.08, r * 0.17, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  // retrato num canvas pequeno (botões, mapa, ecrãs de 2 jogadores)
  function retrato(p, tam) {
    tam = tam || 64;
    const c = el('canvas', { class: 'cam-retrato', width: tam * 2, height: tam * 2, 'aria-hidden': 'true' });
    c.style.width = tam + 'px'; c.style.height = tam + 'px';
    const ctx = c.getContext('2d');
    if (ctx) { ctx.translate(tam, tam * 1.12); desenhar2D(ctx, tam * 0.56, p); }
    return c;
  }

  // ===== Barra de escolhas (personagem, mundo, jogadores) =====
  // o: { doisJogadores: true/false (só nos jogos sem desafio), aoMudar() }
  function painel(o) {
    o = o || {};
    const barra = el('div', { class: 'cam-escolhas' });
    function desenhar() {
      barra.replaceChildren();
      const dois = o.doisJogadores && jogadores() === 2;
      barra.appendChild(botao(dois ? 'Jogador 1' : 'Personagem', retrato(personagemDe(1), 40), personagemDe(1).nome, () => escolherPersonagem(1)));
      if (dois) barra.appendChild(botao('Jogador 2', retrato(personagemDe(2), 40), personagemDe(2).nome, () => escolherPersonagem(2)));
      const m = mundoEscolhido();
      barra.appendChild(botao('Mundo', el('span', { class: 'cam-escolha-emoji', text: m.emoji }), m.nome, escolherMundo));
      if (o.doisJogadores) {
        barra.appendChild(botao('Jogadores', el('span', { class: 'cam-escolha-emoji', text: dois ? '👥' : '👤' }), dois ? '2 à vez' : '1', () => {
          gravar(K.jog, dois ? '1' : '2'); C.som('toque'); desenhar();
          App.mostrarAviso(dois ? 'Agora joga só 1.' : 'Dois jogadores! Cada um joga o mesmo caminho à vez.');
        }));
      }
    }
    function botao(rotulo, imagem, valor, acao) {
      return el('button', { class: 'cam-escolha', type: 'button', onclick: acao }, [
        imagem,
        el('span', { class: 'cam-escolha-texto' }, [el('small', { text: rotulo }), el('b', { text: valor })])
      ]);
    }
    function janela(titulo, opcoes) {
      const fundo = el('div', { class: 'cam-janela-fundo', onclick: e => { if (e.target === fundo) fundo.remove(); } });
      fundo.appendChild(el('div', { class: 'cam-janela', role: 'dialog', 'aria-label': titulo }, [
        el('h3', { text: titulo }),
        el('div', { class: 'cam-janela-grelha' }, opcoes.map(op => el('button', {
          class: 'cam-opcao' + (op.atual ? ' atual' : ''), type: 'button',
          onclick: () => { op.escolher(); C.som('certo'); fundo.remove(); desenhar(); if (o.aoMudar) o.aoMudar(); }
        }, [op.imagem, el('span', { text: op.nome })]))),
        el('button', { class: 'btn-grande cor-azul cam-janela-fechar', type: 'button', onclick: () => fundo.remove(), text: 'Fechar' })
      ]));
      document.body.appendChild(fundo);
    }
    function escolherPersonagem(j) {
      const atual = personagemDe(j).id;
      janela(jogadores() === 2 && o.doisJogadores ? 'Personagem do Jogador ' + j : 'Escolhe a personagem', PERSONAGENS.map(p => ({
        nome: p.nome, imagem: retrato(p, 70), atual: p.id === atual, escolher: () => gravar(j === 2 ? K.p2 : K.p1, p.id)
      })));
    }
    function escolherMundo() {
      const atual = mundoEscolhido().id;
      janela('Escolhe o mundo', MUNDOS.map(m => ({
        nome: m.nome, imagem: el('span', { class: 'cam-opcao-emoji', text: m.emoji }), atual: m.id === atual, escolher: () => gravar(K.mundo, m.id)
      })));
    }
    desenhar();
    return barra;
  }

  // ===== 2 jogadores à vez =====
  // número pseudo-aleatório com semente: os dois jogadores têm o mesmo caminho
  function aleatorioComSemente(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const melhorQue = (a, b) => (a.ganhou !== b.ganhou) ? (a.ganhou ? 1 : -1)
    : (a.estrelas !== b.estrelas) ? (a.estrelas > b.estrelas ? 1 : -1)
    : (a.quedas !== b.quedas) ? (a.quedas < b.quedas ? 1 : -1) : 0;

  // devolve um motor com o mesmo montar(ecra, nivel, aoTerminar, desafio)
  function comVez(MOTOR) {
    return {
      montar(ecra, nivel, aoTerminar, desafio) {
        if (desafio || jogadores() !== 2) return MOTOR.montar(ecra, nivel, aoTerminar, desafio);
        const aleatorioOriginal = Math.random;
        const semente = Math.floor(aleatorioOriginal() * 1e9);
        const resultados = [];
        let limparVez = null, ativo = true;
        const repor = () => { Math.random = aleatorioOriginal; forcada = null; };
        function vez(j) {
          ecra.replaceChildren();
          forcada = personagemDe(j);
          Math.random = aleatorioComSemente(semente);
          limparVez = MOTOR.montar(ecra, nivel, res => {
            if (limparVez) { const l = limparVez; limparVez = null; l(); }
            repor();
            resultados[j - 1] = res;
            if (!ativo) return;
            if (j === 1) intervalo(); else comparar();
          });
          const palco = ecra.querySelector('.cam-palco');
          if (palco) palco.appendChild(el('div', { class: 'cam-vez' }, [retrato(personagemDe(j), 34), el('span', { text: 'Jogador ' + j })]));
        }
        function intervalo() {
          const r = resultados[0], p2 = personagemDe(2);
          C.som('toque');
          ecra.replaceChildren(el('div', { class: 'final cam-dois' }, [
            el('p', { class: 'final-texto', text: 'O Jogador 1 ' + (r.ganhou ? 'chegou à meta' : 'caiu') + ' e apanhou ⭐ ' + r.estrelas + '.' }),
            retrato(p2, 110),
            el('h2', { class: 'final-titulo', text: 'Agora é a vez do Jogador 2!' }),
            el('p', { class: 'final-texto', text: p2.nome + ' vai fazer o mesmo caminho.' }),
            el('div', { class: 'final-botoes' }, [el('button', { class: 'btn-grande cor-verde', onclick: () => vez(2), text: '▶ Jogar' })])
          ]));
        }
        function comparar() {
          const [a, b] = resultados;
          const v = melhorQue(a, b);
          C.som('fim'); C.confetis(70);
          const cartao = (j, r, ganhou) => el('div', { class: 'cam-dois-cartao' + (ganhou ? ' ganhou' : '') }, [
            el('span', { class: 'cam-dois-coroa', 'aria-hidden': 'true', text: ganhou ? '👑' : '' }),
            retrato(personagemDe(j), 84),
            el('b', { text: 'Jogador ' + j }),
            el('span', { text: (r.ganhou ? '🏁 Chegou à meta' : '🙈 Caiu') }),
            el('span', { class: 'cam-dois-estrelas', text: '⭐ ' + r.estrelas + ' / ' + r.total })
          ]);
          ecra.replaceChildren(el('div', { class: 'final cam-dois' }, [
            el('h2', { class: 'final-titulo', text: v === 0 ? 'Empate! 🤝' : 'Ganhou o Jogador ' + (v > 0 ? 1 : 2) + '! 🏆' }),
            el('div', { class: 'cam-dois-lado' }, [cartao(1, a, v > 0), cartao(2, b, v < 0)]),
            el('div', { class: 'final-botoes' }, [el('button', {
              class: 'btn-grande cor-verde', text: 'Continuar ▶',
              onclick: () => {
                const m = v >= 0 ? a : b;
                aoTerminar({ ganhou: a.ganhou || b.ganhou, estrelas: m.estrelas, total: m.total, quedas: m.quedas });
              }
            })])
          ]));
        }
        vez(1);
        return function () { ativo = false; if (limparVez) { const l = limparVez; limparVez = null; l(); } repor(); };
      }
    };
  }

  // ===== Mapa de níveis =====
  // o: { total, aberto(n), estrelas(n), aoEscolher(n), fechado(n) }
  function mapa(o) {
    const ALT = 96, caixa = el('div', { class: 'cam-mapa' });
    const W = 100, pontos = [];
    for (let n = 1; n <= o.total; n++) pontos.push({ x: 50 + 30 * Math.sin((n - 1) * 1.25), y: 56 + (n - 1) * ALT });
    const altura = 56 * 2 + (o.total - 1) * ALT;
    caixa.style.height = altura + 'px';
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'cam-mapa-linha');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + altura);
    svg.setAttribute('preserveAspectRatio', 'none');
    let d = '';
    pontos.forEach((p, k) => {
      if (k === 0) { d += 'M' + p.x + ' ' + p.y; return; }
      const a = pontos[k - 1], my = (a.y + p.y) / 2;
      d += ' C' + a.x + ' ' + my + ' ' + p.x + ' ' + my + ' ' + p.x + ' ' + p.y;
    });
    for (const [cls, w] of [['fundo', 14], ['tracos', 4]]) {
      const path = document.createElementNS(NS, 'path');
      path.setAttribute('d', d); path.setAttribute('class', cls);
      path.setAttribute('vector-effect', 'non-scaling-stroke');
      path.setAttribute('stroke-width', String(w));
      svg.appendChild(path);
    }
    caixa.appendChild(svg);
    // onde está a personagem: o primeiro nível aberto ainda sem estrelas (ou o último)
    let aqui = 1;
    for (let n = 1; n <= o.total; n++) if (o.aberto(n)) aqui = n;
    for (let n = 1; n <= o.total; n++) if (o.aberto(n) && !o.estrelas(n)) { aqui = n; break; }
    pontos.forEach((p, k) => {
      const n = k + 1, livre = o.aberto(n), est = o.estrelas(n);
      const b = el('button', {
        class: 'cam-mapa-nivel' + (livre ? '' : ' fechado') + (n === aqui ? ' aqui' : '') + (n === o.total ? ' ultimo' : ''),
        style: 'left:' + p.x + '%;top:' + p.y + 'px',
        'aria-label': 'Nível ' + n + (livre ? ', ' + est + ' de 3 estrelas' : ', fechado'),
        onclick: () => {
          if (!livre) { if (o.fechado) o.fechado(n); return; }
          C.som('toque'); o.aoEscolher(n);
        }
      }, [
        el('span', { class: 'cam-mapa-numero', text: livre ? (n === o.total ? '🏆' : String(n)) : '🔒' }),
        el('span', { class: 'cam-mapa-estrelas', text: livre ? '★★★'.slice(0, est) + '☆☆☆'.slice(0, 3 - est) : '' })
      ]);
      caixa.appendChild(b);
      if (n === aqui) {
        const r = retrato(personagem(), 46);
        r.classList.add('cam-mapa-eu');
        r.style.left = 'calc(' + p.x + '% + ' + (p.x > 50 ? -62 : 34) + 'px)';
        r.style.top = (p.y - 34) + 'px';
        caixa.appendChild(r);
      }
    });
    return caixa;
  }

  window.CaminhoEscolhas = { PERSONAGENS, MUNDOS, personagem, personagemDe, tema, jogadores, desenhar2D, retrato, painel, comVez, mapa };
})();
