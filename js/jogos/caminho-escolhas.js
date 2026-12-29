/* Escolhas dos caminhos (Aventura e Aventura 3D):
 *  - personagem (o Pipo e amigos), desenhada no 2D e montada no 3D;
 *  - mundo temático (ou "surpresa" = o mundo do nível);
 *  - 1 a 4 jogadores à vez (o mesmo caminho para todos, ganha quem fizer melhor);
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

  const K = { p1: 'caminho:personagem', mundo: 'caminho:mundo', jog: 'caminho:jogadores', ordem: 'caminho:ordem' };
  const MAX_JOGADORES = 4;
  const chaveJogador = j => j === 1 ? K.p1 : K.p1 + j;           // caminho:personagem, caminho:personagem2, …
  const PADRAO = ['pipo', 'lili', 'bru', 'pingo'];
  const ler = (k, d) => { try { return localStorage.getItem(k) || d; } catch (_) { return d; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* ok */ } };
  const porId = id => PERSONAGENS.find(p => p.id === id) || PERSONAGENS[0];

  // ===== Foto do jogador (a cara na personagem) =====
  const chaveFoto = j => 'caminho:foto' + (j === 1 ? '' : j);   // caminho:foto, caminho:foto2, …
  const imagens = {};
  function imagemDe(url) {
    if (!imagens[url]) { const i = new Image(); i.src = url; imagens[url] = i; }
    return imagens[url];
  }
  const pronta = i => !!(i && i.complete && i.naturalWidth > 0);
  // personagem + foto (se houver) do jogador j
  function comFoto(base, j) {
    const url = ler(chaveFoto(j), '');
    return url ? Object.assign({}, base, { foto: imagemDe(url), fotoUrl: url }) : base;
  }
  // recorta o centro da fotografia num quadrado pequeno e guarda-a
  function prepararFoto(ficheiro, j) {
    return new Promise((ok, falha) => {
      const urlTemp = URL.createObjectURL(ficheiro);
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth, h = img.naturalHeight, lado = Math.round(Math.min(w, h) * 0.8);
        const tela = document.createElement('canvas');
        tela.width = tela.height = 240;
        // um pouco acima do centro: nas selfies a cara costuma estar mais para cima
        const y = Math.max(0, Math.min(h - lado, (h - lado) * 0.4));
        tela.getContext('2d').drawImage(img, (w - lado) / 2, y, lado, lado, 0, 0, 240, 240);
        URL.revokeObjectURL(urlTemp);
        const url = tela.toDataURL('image/jpeg', 0.82);
        try { localStorage.setItem(chaveFoto(j), url); ok(url); } catch (e) { falha(e); }
      };
      img.onerror = () => { URL.revokeObjectURL(urlTemp); falha(); };
      img.src = urlTemp;
    });
  }

  // abre a câmara (frontal) do iPad/iPhone, ou a galeria, e guarda a foto do jogador j
  function tirarFotoJogador(j) {
    return C.escolherFoto().then(f => prepararFoto(f, j).catch(e => { App.mostrarAviso('Não foi possível usar a fotografia.'); throw e; }));
  }
  const fotoUrl = j => ler(chaveFoto(j), '');
  function apagarFoto(j) { try { localStorage.removeItem(chaveFoto(j)); } catch (_) { /* ok */ } }
  // a foto do jogador j num círculo (ou null se não tiver)
  function caraFoto(j, classe) {
    const url = fotoUrl(j);
    return url ? el('img', { class: 'foto-jogador ' + (classe || ''), src: url, alt: '', draggable: 'false' }) : null;
  }

  let forcada = null; // personagem da vez (vários jogadores)
  let doFim = null;   // quem ganhou (vários jogadores), para o ecrã das estrelas
  // ordem de jogar (vários jogadores): números dos jogadores; quem joga em 1.º é o "Jogador 1" no ecrã
  function ordem() {
    let lista = null;
    try { lista = JSON.parse(ler(K.ordem, 'null')); } catch (_) { /* ordem normal */ }
    return ArrastarOrdem.validar(lista, MAX_JOGADORES);
  }
  const quemJoga = () => jogadores() > 1 ? ordem().slice(0, jogadores()) : [1];
  function personagem() { return forcada || personagemDe(quemJoga()[0]); }
  // para o ecrã das estrelas: quem ganhou (vários jogadores) ou o jogador
  function personagemDoFim() { const p = doFim || personagem(); doFim = null; return p; }
  function personagemDe(j) { return comFoto(porId(ler(chaveJogador(j), PADRAO[j - 1] || 'pipo')), j); }
  function mundoEscolhido() { return MUNDOS.find(m => m.id === ler(K.mundo, 'surpresa')) || MUNDOS[0]; }
  // tema a usar: o escolhido, ou o do nível quando é surpresa
  function tema(temaNivel) { const m = mundoEscolhido(); return m.tema === null ? temaNivel : m.tema; }
  function jogadores() { const n = parseInt(ler(K.jog, '1'), 10); return n >= 2 && n <= MAX_JOGADORES ? n : 1; }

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
    // a cara do jogador (foto) em vez dos olhos e da boca
    if (pronta(p.foto)) {
      const fy = -r * 0.08, fr = r * 0.66;
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(0, fy, fr + r * 0.07, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(0, fy, fr, 0, Math.PI * 2); ctx.clip();
      ctx.drawImage(p.foto, -fr, fy - fr, fr * 2, fr * 2);
      ctx.restore();
      if (o.aflito) {
        ctx.fillStyle = '#2b2d42';
        ctx.beginPath(); ctx.arc(0, r * 0.4, r * 0.1, 0, Math.PI * 2); ctx.fill();
      }
      return;
    }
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
    if (ctx) {
      ctx.translate(tam, tam * 1.12);
      desenhar2D(ctx, tam * 0.56, p);
      // a foto ainda a carregar: volta a desenhar quando chegar
      if (p.foto && !pronta(p.foto)) p.foto.addEventListener('load', () => { ctx.clearRect(-tam, -tam * 1.12, tam * 2, tam * 2); desenhar2D(ctx, tam * 0.56, p); }, { once: true });
    }
    return c;
  }

  // ===== Barra de escolhas (personagem, mundo, jogadores) =====
  // o: { doisJogadores: true/false (só nos jogos sem desafio), aoMudar() }
  function painel(o) {
    o = o || {};
    const barra = el('div', { class: 'cam-escolhas' });
    function desenhar() {
      barra.replaceChildren();
      const n = o.doisJogadores === false ? 1 : jogadores();
      const varios = n > 1;
      if (o.doisJogadores !== false) {
        barra.appendChild(botao('Jogadores', el('span', { class: 'cam-escolha-emoji', text: varios ? '👥' : '👤' }), varios ? n + ' à vez' : '1', escolherJogadores));
      }
      const quem = varios ? quemJoga() : [1];
      const fichas = quem.map(j => {
        const pj = personagemDe(j);
        const b = botao('Personagem', retrato(pj, 40), pj.nome, () => escolherPersonagem(j));
        barra.appendChild(b);
        return b;
      });
      if (varios) {
        const numerar = lista => lista.forEach((b, k) => { b.querySelector('small').textContent = 'Jogador ' + (k + 1); });
        numerar(fichas);
        ArrastarOrdem.ligar(fichas, {
          pegas: b => [b],
          aoMudar: novas => {
            gravar(K.ordem, JSON.stringify(novas.map(b => quem[fichas.indexOf(b)]).concat(ordem().slice(n))));
            numerar(novas);
            C.som('toque');
            if (o.aoMudar) o.aoMudar();
          }
        });
      }
      const m = mundoEscolhido();
      barra.appendChild(botao('Mundo', el('span', { class: 'cam-escolha-emoji', text: m.emoji }), m.nome, escolherMundo));
      if (varios) barra.appendChild(el('p', { class: 'cam-escolhas-dica', text: 'Arrasta os jogadores para mudar a ordem de jogar.' }));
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
      const temFoto = !!ler(chaveFoto(j), '');
      const opcoes = PERSONAGENS.map(p => ({
        nome: p.nome, imagem: retrato(comFoto(p, j), 70), atual: p.id === atual, escolher: () => gravar(chaveJogador(j), p.id)
      }));
      opcoes.push({
        nome: temFoto ? 'Outra foto' : 'Pôr a minha cara', imagem: el('span', { class: 'cam-opcao-emoji', text: '📷' }),
        escolher: () => tirarFoto(j)
      });
      if (temFoto) opcoes.push({
        nome: 'Tirar a foto', imagem: el('span', { class: 'cam-opcao-emoji', text: '🙈' }),
        escolher: () => apagarFoto(j)
      });
      janela(jogadores() > 1 && o.doisJogadores !== false ? 'Personagem do Jogador ' + (quemJoga().indexOf(j) + 1) : 'Escolhe a personagem', opcoes);
    }
    // câmara (frontal) do iPad/iPhone, ou uma foto da galeria
    function tirarFoto(j) {
      tirarFotoJogador(j).then(() => {
        C.som('certo');
        App.mostrarAviso('Já está! A personagem tem a tua cara. 😄');
        desenhar(); if (o.aoMudar) o.aoMudar();
      }, () => { /* cancelou */ });
    }
    function escolherJogadores() {
      const atual = jogadores();
      janela('Quantos jogadores?', [1, 2, 3, 4].map(k => ({
        nome: k === 1 ? '1 jogador' : k + ' jogadores', atual: k === atual,
        imagem: el('span', { class: 'cam-opcao-emoji', text: ['👤', '👥', '👥👤', '👥👥'][k - 1] }),
        escolher: () => {
          gravar(K.jog, String(k));
          // personagens diferentes por omissão
          for (let j = 2; j <= k; j++) if (!ler(chaveJogador(j), '')) gravar(chaveJogador(j), PADRAO[j - 1]);
          if (k > 1) App.mostrarAviso(k + ' jogadores! Cada um faz o mesmo caminho à vez.');
        }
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

  // ===== Vários jogadores à vez =====
  // número pseudo-aleatório com semente: os dois jogadores têm o mesmo caminho
  function aleatorioComSemente(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  // quem jogou melhor: chegou à meta; depois mais acertos (desafios) ou mais estrelas; depois menos erros/quedas
  function comparar(a, b) {
    if (a.res.ganhou !== b.res.ganhou) return a.res.ganhou ? 1 : -1;
    if (a.resumo && b.resumo) {
      if (a.resumo.acertos !== b.resumo.acertos) return a.resumo.acertos > b.resumo.acertos ? 1 : -1;
      if (a.resumo.erros !== b.resumo.erros) return a.resumo.erros < b.resumo.erros ? 1 : -1;
      return 0;
    }
    if (a.res.estrelas !== b.res.estrelas) return a.res.estrelas > b.res.estrelas ? 1 : -1;
    if (a.res.quedas !== b.res.quedas) return a.res.quedas < b.res.quedas ? 1 : -1;
    return 0;
  }
  const textoPontos = t => t.resumo ? '✅ ' + t.resumo.acertos + '  ❌ ' + t.resumo.erros : '⭐ ' + t.res.estrelas + ' / ' + t.res.total;

  // Devolve um motor com o mesmo montar(ecra, nivel, aoTerminar, desafio).
  // Com vários jogadores, cada um joga o mesmo caminho à vez (e, nos desafios, as mesmas palavras/contas:
  // criarDesafio() cria um desafio novo para cada vez). aoTerminar(resultado, { desafio do vencedor }).
  function comVez(MOTOR) {
    return {
      montar(ecra, nivel, aoTerminar, desafio, criarDesafio) {
        const N = jogadores();
        if (N < 2 || (desafio && !criarDesafio)) return MOTOR.montar(ecra, nivel, aoTerminar, desafio);
        const aleatorioOriginal = Math.random;
        const semente = Math.floor(aleatorioOriginal() * 1e9);
        const quem = quemJoga(); // quem[0] joga primeiro
        const vezes = [];
        let limparVez = null, ativo = true;
        const repor = () => { Math.random = aleatorioOriginal; forcada = null; };
        function vez(j) {
          ecra.replaceChildren();
          forcada = personagemDe(quem[j - 1]);
          Math.random = aleatorioComSemente(semente);
          const d = desafio ? criarDesafio() : null;
          limparVez = MOTOR.montar(ecra, nivel, res => {
            if (limparVez) { const l = limparVez; limparVez = null; l(); }
            repor();
            vezes[j - 1] = { j, res, desafio: d, resumo: d ? d.resumo() : null };
            if (!ativo) return;
            if (j < N) intervalo(j + 1); else classificacao();
          }, d || undefined);
          if (d && d.comecar) setTimeout(() => { if (ativo && vezes.length < j) d.comecar(); }, 400);
          const palco = ecra.querySelector('.cam-palco');
          if (palco) palco.appendChild(el('div', { class: 'cam-vez' }, [retrato(personagemDe(quem[j - 1]), 34), el('span', { text: 'Jogador ' + j + ' de ' + N })]));
        }
        function intervalo(j) {
          const ant = vezes[j - 2], pj = personagemDe(quem[j - 1]);
          C.som('toque');
          ecra.replaceChildren(el('div', { class: 'final cam-dois' }, [
            el('p', { class: 'final-texto', text: 'O Jogador ' + (j - 1) + ' ' + (ant.res.ganhou ? 'chegou à meta' : 'caiu') + ': ' + textoPontos(ant) + '.' }),
            retrato(pj, 110),
            el('h2', { class: 'final-titulo', text: 'Agora é a vez do Jogador ' + j + '!' }),
            el('p', { class: 'final-texto', text: pj.nome + ' vai fazer o mesmo caminho.' }),
            el('div', { class: 'final-botoes' }, [el('button', { class: 'btn-grande cor-verde', onclick: () => vez(j), text: '▶ Jogar' })])
          ]));
        }
        function classificacao() {
          const ordem = vezes.slice().sort((a, b) => comparar(b, a) || a.j - b.j);
          // lugares com empates (1, 1, 3…)
          ordem.forEach((t, k) => { t.lugar = k > 0 && comparar(t, ordem[k - 1]) === 0 ? ordem[k - 1].lugar : k + 1; });
          const vencedores = ordem.filter(t => t.lugar === 1);
          C.som('fim'); C.confetis(70);
          const MEDALHA = ['🥇', '🥈', '🥉', '4.º'];
          const cartao = t => el('div', { class: 'cam-dois-cartao' + (t.lugar === 1 ? ' ganhou' : '') }, [
            el('span', { class: 'cam-dois-coroa', 'aria-hidden': 'true', text: t.lugar === 1 ? '👑' : '' }),
            el('span', { class: 'cam-dois-lugar', text: MEDALHA[t.lugar - 1] }),
            retrato(personagemDe(quem[t.j - 1]), 76),
            el('b', { text: 'Jogador ' + t.j }),
            el('span', { text: (t.res.ganhou ? '🏁 Chegou à meta' : '🙈 Caiu') }),
            el('span', { class: 'cam-dois-estrelas', text: textoPontos(t) })
          ]);
          const titulo = vencedores.length === N ? 'Empate! 🤝'
            : vencedores.length > 1 ? 'Empate: Jogadores ' + vencedores.map(t => t.j).join(' e ') + '! 🏆'
            : 'Ganhou o Jogador ' + vencedores[0].j + '! 🏆';
          ecra.replaceChildren(el('div', { class: 'final cam-dois' }, [
            el('h2', { class: 'final-titulo', text: titulo }),
            el('div', { class: 'cam-dois-lado' }, ordem.map(cartao)),
            el('div', { class: 'final-botoes' }, [el('button', {
              class: 'btn-grande cor-verde', text: 'Continuar ▶',
              onclick: () => {
                const m = ordem[0];
                doFim = personagemDe(quem[m.j - 1]);
                aoTerminar({ ganhou: vezes.some(t => t.res.ganhou), estrelas: m.res.estrelas, total: m.res.total, quedas: m.res.quedas }, { desafio: m.desafio });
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

  // fotos dos jogadores 1 a 4 (as mesmas em todos os jogos com jogadores)
  window.FotosJogadores = { url: fotoUrl, tirar: tirarFotoJogador, apagar: apagarFoto, cara: caraFoto };
  window.CaminhoEscolhas = { PERSONAGENS, prepararFoto, pronta, personagemDoFim, MUNDOS, personagem, personagemDe, tema, jogadores, desenhar2D, retrato, painel, comVez, mapa };
})();
