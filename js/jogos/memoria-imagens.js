/* Jogo: Memória das imagens, para 1 a 4 jogadores que jogam à vez.
 *
 * - 7 níveis, de 6 a 21 pares.
 * - Quem acerta num par fica com ele: as duas cartas voam para a montra desse jogador
 *   e o jogador joga outra vez. Quem falha passa a vez.
 * - No fim mostra o pódio (com mais de um jogador) ou as estrelas (a jogar sozinho).
 */
(function () {
  'use strict';
  const el = App.el;
  // a cara do jogador n (foto tirada) ou o seu boneco
  const FOTOS = () => window.FotosJogadores;
  function temFoto(n) { return !!(FOTOS() && FOTOS().url(n)); }
  function cara(j, classe, extra) {
    const foto = FOTOS() && FOTOS().cara(j.numero);
    return el('span', Object.assign({ class: classe + (foto ? ' com-foto' : ''), 'aria-hidden': 'true' }, extra || {}), foto ? [foto] : [document.createTextNode(j.avatar)]);
  }
  // o boneco em texto (vazio quando há foto)
  const emojiDe = j => temFoto(j.numero) ? '' : ' ' + j.avatar;
  const C = Comum;

  const TEMAS = [
    { id: 'animais', nome: 'Animais', icone: '🐶', imagens: ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🦆', '🦉', '🐴', '🦄', '🐝', '🐢', '🐙', '🐬', '🐳', '🦒', '🐘', '🦓', '🐌'] },
    { id: 'comida', nome: 'Comida', icone: '🍎', imagens: ['🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🍒', '🍑', '🍍', '🥝', '🍅', '🥕', '🌽', '🥦', '🍄', '🧀', '🥚', '🍞', '🍕', '🍔', '🍟', '🌭', '🍩', '🍪', '🎂', '🍦', '🍭', '🍫'] },
    { id: 'transportes', nome: 'Transportes', icone: '🚗', imagens: ['🚗', '🚕', '🚌', '🏎️', '🚓', '🚑', '🚒', '🚐', '🚚', '🚜', '🛵', '🚲', '🛴', '🚂', '🚁', '✈️', '🚀', '🛸', '⛵', '🚤', '🚢', '🛶', '🚠', '🚃'] },
    { id: 'mistura', nome: 'Mistura', icone: '🎲', imagens: null }
  ];

  const NIVEIS = [
    { id: 'n1', nome: 'Nível 1', icone: '🌱', cor: 'verde', pares: 6 },
    { id: 'n2', nome: 'Nível 2', icone: '🌼', cor: 'azul', pares: 8 },
    { id: 'n3', nome: 'Nível 3', icone: '🌳', cor: 'laranja', pares: 10 },
    { id: 'n4', nome: 'Nível 4', icone: '⭐', cor: 'rosa', pares: 12 },
    { id: 'n5', nome: 'Nível 5', icone: '🌙', cor: 'roxo', pares: 15 },
    { id: 'n6', nome: 'Nível 6', icone: '🚀', cor: 'azul', pares: 18 },
    { id: 'n7', nome: 'Nível 7', icone: '👑', cor: 'rosa', pares: 21 }
  ].map(n => Object.assign(n, { descricao: n.pares + ' pares' }));

  const CORES = ['azul', 'rosa', 'verde', 'laranja'];
  const AVATARES = ['🐱', '🐶', '🦊', '🐼', '🐸', '🐵', '🦁', '🐰', '🐯', '🐨', '🐷', '🦄'];
  const CHAVE = 'memoria-imagens:';
  const MAX_JOGADORES = 4;

  function lerConfig() {
    let cfg = null;
    try { cfg = JSON.parse(localStorage.getItem(CHAVE + 'config')); } catch (e) { /* ignora */ }
    const base = { quantos: 2, tema: 'animais', jogadores: [] };
    cfg = Object.assign(base, cfg || {});
    for (let i = 0; i < MAX_JOGADORES; i++) {
      const j = cfg.jogadores[i] || {};
      cfg.jogadores[i] = {
        nome: typeof j.nome === 'string' && j.nome.trim() ? j.nome.slice(0, 14) : 'Jogador ' + (i + 1),
        avatar: AVATARES.includes(j.avatar) ? j.avatar : AVATARES[i],
        cor: CORES[i]
      };
    }
    // ordem de jogar: os números dos jogadores (cada um mantém o nome, a cor e a foto)
    cfg.ordem = ArrastarOrdem.validar(cfg.ordem, MAX_JOGADORES);
    cfg.quantos = Math.min(MAX_JOGADORES, Math.max(1, Number(cfg.quantos) || 2));
    if (!TEMAS.some(t => t.id === cfg.tema)) cfg.tema = 'animais';
    return cfg;
  }
  function guardarConfig(cfg) {
    try { localStorage.setItem(CHAVE + 'config', JSON.stringify(cfg)); } catch (e) { /* ignora */ }
  }

  function imagensDoTema(temaId) {
    const tema = TEMAS.find(t => t.id === temaId) || TEMAS[0];
    if (tema.imagens) return tema.imagens;
    return [...new Set(TEMAS.flatMap(t => t.imagens || []))];
  }

  const reduzirMovimento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function iniciar(ecra) {
    const cfg = lerConfig();
    let temporizadores = [];
    let aoRedimensionar = null;

    function depois(ms, fn) {
      const t = setTimeout(fn, ms);
      temporizadores.push(t);
      return t;
    }
    function limparTudo() {
      temporizadores.forEach(clearTimeout);
      temporizadores = [];
      if (aoRedimensionar) { window.removeEventListener('resize', aoRedimensionar); aoRedimensionar = null; }
      document.querySelectorAll('.mem-voar, .mem-vez').forEach(n => n.remove());
    }

    // ===== Ecrã 1: jogadores e tema =====
    function ecraJogadores() {
      limparTudo();
      ecra.replaceChildren();
      const caixa = el('div', { class: 'mem-config' });

      caixa.appendChild(el('p', { class: 'subtitulo', text: 'Quantos jogadores?' }));
      const numeros = el('div', { class: 'mem-numeros', role: 'group', 'aria-label': 'Número de jogadores' });
      for (let n = 1; n <= MAX_JOGADORES; n++) {
        numeros.appendChild(el('button', {
          class: 'mem-numero' + (n === cfg.quantos ? ' ativo' : ''),
          'aria-pressed': String(n === cfg.quantos),
          'aria-label': n === 1 ? '1 jogador' : n + ' jogadores',
          onclick: () => { C.som('toque'); cfg.quantos = n; guardarConfig(cfg); ecraJogadores(); }
        }, [
          el('span', { class: 'mem-numero-n', text: String(n) }),
          el('span', { class: 'mem-numero-bonecos', 'aria-hidden': 'true', text: '🙂'.repeat(n) })
        ]));
      }
      caixa.appendChild(numeros);

      const lista = el('div', { class: 'mem-lista-jogadores' });
      const linhas = [];
      cfg.ordem.slice(0, cfg.quantos).forEach(n => {
        const i = n - 1;
        const j = cfg.jogadores[i];
        const mostrarAvatar = () => {
          const foto = FOTOS() && FOTOS().cara(n);
          btnAvatar.replaceChildren(foto || document.createTextNode(j.avatar));
          btnAvatar.classList.toggle('com-foto', !!foto);
          btnFoto.textContent = foto ? '✖️' : '📷';
          btnFoto.setAttribute('aria-label', foto ? 'Tirar a foto de ' + j.nome : 'Pôr a cara de ' + j.nome);
        };
        const btnFoto = el('button', {
          class: 'mem-foto-btn', type: 'button',
          onclick: () => {
            C.som('toque');
            if (temFoto(n)) { FOTOS().apagar(n); mostrarAvatar(); return; }
            FOTOS().tirar(n).then(() => { C.som('certo'); mostrarAvatar(); }, () => { /* cancelou */ });
          }
        });
        const btnAvatar = el('button', {
          class: 'mem-avatar-btn',
          'aria-label': 'Mudar boneco de ' + j.nome,
          onclick: () => {
            if (temFoto(n)) { FOTOS().tirar(n).then(() => { C.som('certo'); mostrarAvatar(); }, () => {}); return; }
            const usados = jogadoresAtivos().map(x => x.avatar);
            let k = AVATARES.indexOf(j.avatar);
            do { k = (k + 1) % AVATARES.length; } while (usados.includes(AVATARES[k]) && AVATARES[k] !== j.avatar);
            j.avatar = AVATARES[k];
            mostrarAvatar();
            btnAvatar.classList.remove('salta'); void btnAvatar.offsetWidth; btnAvatar.classList.add('salta');
            C.som('toque');
            guardarConfig(cfg);
          }
        });
        const nome = el('input', {
          class: 'mem-nome',
          type: 'text',
          maxlength: '14',
          enterkeyhint: 'done',
          autocomplete: 'off',
          autocapitalize: 'words',
          spellcheck: 'false',
          'aria-label': 'Nome do jogador ' + (i + 1)
        });
        nome.value = j.nome;
        nome.addEventListener('input', () => {
          j.nome = nome.value.slice(0, 14);
          guardarConfig(cfg);
        });
        nome.addEventListener('blur', () => {
          if (!nome.value.trim()) { j.nome = 'Jogador ' + (i + 1); nome.value = j.nome; guardarConfig(cfg); }
        });
        nome.addEventListener('keydown', e => { if (e.key === 'Enter') nome.blur(); });
        const lugar = el('span');
        const pega = cfg.quantos > 1 ? el('button', { class: 'mem-pega', type: 'button' }, [
          el('span', { class: 'mem-pega-risco', 'aria-hidden': 'true', text: '☰' }), lugar
        ]) : null;
        const linha = el('div', { class: 'mem-jogador-linha cor-' + j.cor }, [pega, btnAvatar, nome, btnFoto]);
        linhas.push({ n, linha, pegas: [pega, btnAvatar], mostrarLugar: k => {
          lugar.textContent = k + '.º';
          pega.setAttribute('aria-label', j.nome + ', joga em ' + k + '.º lugar. Arrasta para mudar a ordem');
        } });
        lista.appendChild(linha);
        mostrarAvatar();
      });
      caixa.appendChild(lista);
      if (cfg.quantos > 1) {
        const daLinha = x => linhas.find(l => l.linha === x);
        linhas.forEach((l, k) => l.mostrarLugar(k + 1));
        ArrastarOrdem.ligar(linhas.map(l => l.linha), {
          pegas: x => daLinha(x).pegas,
          aoMudar: novas => {
            cfg.ordem = novas.map(x => daLinha(x).n).concat(cfg.ordem.slice(cfg.quantos));
            novas.forEach((x, k) => daLinha(x).mostrarLugar(k + 1));
            guardarConfig(cfg);
            C.som('toque');
          }
        });
        caixa.appendChild(el('p', { class: 'mem-dica mem-dica-ordem', text: 'Arrasta os jogadores por ☰ para mudar a ordem de jogar.' }));
      }
      caixa.appendChild(el('p', { class: 'mem-dica', text: 'Toca no boneco para o mudar, no nome para o escrever e em 📷 para pôr a tua cara.' }));

      caixa.appendChild(el('p', { class: 'subtitulo', text: 'Que imagens?' }));
      const temas = el('div', { class: 'mem-temas', role: 'group', 'aria-label': 'Imagens' });
      TEMAS.forEach(t => {
        temas.appendChild(el('button', {
          class: 'mem-tema' + (t.id === cfg.tema ? ' ativo' : ''),
          'aria-pressed': String(t.id === cfg.tema),
          onclick: () => {
            C.som('toque');
            cfg.tema = t.id;
            guardarConfig(cfg);
            temas.querySelectorAll('.mem-tema').forEach(b => {
              const sel = b === botao;
              b.classList.toggle('ativo', sel);
              b.setAttribute('aria-pressed', String(sel));
            });
          }
        }, [
          el('span', { class: 'mem-tema-icone', 'aria-hidden': 'true', text: t.icone }),
          el('span', { text: t.nome })
        ]));
        const botao = temas.lastChild;
      });
      caixa.appendChild(temas);

      caixa.appendChild(el('button', {
        class: 'btn-grande cor-verde mem-seguir',
        text: 'Escolher o nível ➜',
        onclick: () => { C.som('toque'); ecraNiveis(); }
      }));
      ecra.appendChild(caixa);
    }

    // ===== Ecrã 2: nível =====
    function ecraNiveis() {
      limparTudo();
      jogadoresAtivos().forEach(j => { if (!j.nome.trim()) j.nome = 'Jogador'; });
      C.escolherNivel(ecra, 'memoria-imagens', 'Quantos pares?', NIVEIS, jogar);
      const voltar = el('button', {
        class: 'btn-grande cor-azul mem-mudar',
        text: (cfg.quantos === 1 ? '🙂' : '👥') + ' Mudar jogadores',
        onclick: () => { C.som('toque'); ecraJogadores(); }
      });
      ecra.appendChild(el('div', { class: 'mem-rodape' }, [voltar]));
    }

    function jogadoresAtivos() {
      return cfg.ordem.slice(0, cfg.quantos).map(n => Object.assign(cfg.jogadores[n - 1], { numero: n }));
    }

    // ===== Ecrã 3: o jogo =====
    function jogar(nivel) {
      limparTudo();
      const imagens = C.baralhar(imagensDoTema(cfg.tema)).slice(0, nivel.pares);
      const cartas = C.baralhar(imagens.flatMap((img, i) => [
        { par: i, imagem: img }, { par: i, imagem: img }
      ]));
      const jogadores = jogadoresAtivos().map(j => ({
        nome: j.nome.trim() || 'Jogador', avatar: j.avatar, cor: j.cor, pares: [], numero: j.numero
      }));
      const sozinho = jogadores.length === 1;
      let vez = 0;
      let viradas = [];
      let bloqueado = false;
      let encontrados = 0;
      let tentativas = 0;

      ecra.replaceChildren();
      const jogo = el('div', { class: 'mem-jogo' + (sozinho ? ' sozinho' : '') });

      // Montras dos jogadores
      const montras = el('div', { class: 'mem-montras n' + jogadores.length });
      jogadores.forEach(j => {
        j.contador = el('span', { class: 'mem-contador', text: '0' });
        j.vitrine = el('div', { class: 'mem-vitrine', 'aria-hidden': 'true' });
        j.painel = el('div', { class: 'mem-montra cor-' + j.cor, 'aria-label': j.nome }, [
          el('div', { class: 'mem-montra-topo' }, [
            cara(j, 'mem-montra-avatar'),
            el('span', { class: 'mem-montra-nome', text: j.nome }),
            j.contador
          ]),
          j.vitrine
        ]);
        montras.appendChild(j.painel);
      });

      const info = el('p', { class: 'instrucao mem-info', 'aria-live': 'polite' });
      const mesa = el('div', { class: 'mem-mesa' });
      cartas.forEach((c, i) => {
        c.botao = el('button', {
          class: 'mem-carta',
          'aria-label': 'Carta ' + (i + 1) + ', escondida',
          onclick: () => virar(c)
        }, [
          el('span', { class: 'mem-verso', 'aria-hidden': 'true' }),
          el('span', { class: 'mem-frente', 'aria-hidden': 'true', text: c.imagem })
        ]);
        mesa.appendChild(c.botao);
      });

      jogo.append(montras, info, mesa);
      ecra.appendChild(jogo);

      // Tamanho das cartas: o maior possível para caberem todas no ecrã
      function ajustarMesa() {
        const n = cartas.length;
        const gap = n > 30 ? 6 : n > 16 ? 8 : 12;
        const largura = mesa.clientWidth - 12; // tira o padding da mesa
        // tira o padding da mesa (2 × 6 px) e uma pequena folga
        const altura = Math.max(220, C.alturaLivre(mesa) - 16);
        const proporcao = 0.82; // largura / altura de cada carta
        const opcoes = [];
        for (let cols = 2; cols <= n; cols++) {
          const linhas = Math.ceil(n / cols);
          const w = Math.min(
            (largura - gap * (cols - 1)) / cols,
            ((altura - gap * (linhas - 1)) / linhas) * proporcao,
            150
          );
          opcoes.push({ cols, w, vazios: linhas * cols - n });
        }
        // Quase do mesmo tamanho? Prefere a grelha com menos buracos na última linha
        const maior = Math.max(...opcoes.map(o => o.w));
        const melhor = opcoes.filter(o => o.w >= maior * 0.85)
          .sort((a, b) => a.vazios - b.vazios || b.w - a.w)[0];
        // Em ecrãs muito pequenos é melhor deslizar do que ter cartas minúsculas
        const w = Math.max(44, Math.floor(melhor.w));
        const cols = melhor.w < 44 ? Math.max(2, Math.floor((largura + gap) / (44 + gap))) : melhor.cols;
        mesa.style.gap = gap + 'px';
        mesa.style.gridTemplateColumns = 'repeat(' + cols + ', ' + w + 'px)';
        mesa.style.setProperty('--carta', w + 'px');
        jogadores.forEach(arrumarVitrine);
      }
      aoRedimensionar = () => ajustarMesa();
      window.addEventListener('resize', aoRedimensionar);

      // As cartas ganhas ficam em leque, sempre numa linha, mesmo com 21 pares
      function arrumarVitrine(j) {
        const minis = j.vitrine.children;
        if (!minis.length) return;
        const tam = minis[0].offsetWidth || 30;
        const espaco = j.vitrine.clientWidth;
        const passo = minis.length > 1 ? Math.min(tam + 3, (espaco - tam) / (minis.length - 1)) : 0;
        for (let i = 0; i < minis.length; i++) minis[i].style.marginLeft = i === 0 ? '0' : (passo - tam) + 'px';
      }

      function mostrarVez(anunciar) {
        jogadores.forEach((j, i) => j.painel.classList.toggle('vez', i === vez));
        const j = jogadores[vez];
        mesa.dataset.cor = j.cor;
        if (sozinho) {
          info.textContent = encontrados ? 'Faltam ' + (cartas.length / 2 - encontrados) + ' pares.' : 'Encontra os pares!';
          return;
        }
        info.textContent = 'É a vez de ' + j.nome + emojiDe(j);
        if (anunciar) anunciarVez(j);
      }

      function anunciarVez(j) {
        document.querySelectorAll('.mem-vez').forEach(n => n.remove());
        const faixa = el('div', { class: 'mem-vez cor-' + j.cor, 'aria-hidden': 'true' }, [
          cara(j, 'mem-vez-avatar'),
          el('span', { text: 'Vez de ' + j.nome + '!' })
        ]);
        document.body.appendChild(faixa);
        depois(1300, () => faixa.remove());
      }

      function virar(c) {
        const b = c.botao;
        if (bloqueado || c.virada || c.ganha) return;
        c.virada = true;
        b.classList.add('virada');
        b.setAttribute('aria-label', c.imagem);
        C.som('toque');
        viradas.push(c);
        if (viradas.length < 2) return;

        tentativas++;
        const [x, y] = viradas;
        viradas = [];
        bloqueado = true;
        const j = jogadores[vez];
        if (x.par === y.par) {
          encontrados++;
          x.ganha = y.ganha = true;
          depois(450, () => {
            C.som('certo');
            x.botao.classList.add('certa');
            y.botao.classList.add('certa');
          });
          depois(900, () => {
            levarParaMontra(j, x, y, () => {
              if (encontrados === cartas.length / 2) { depois(500, terminar); return; }
              bloqueado = false;
              if (!sozinho) info.textContent = 'Boa, ' + j.nome + '! Joga outra vez' + emojiDe(j);
              else mostrarVez(false);
            });
          });
        } else {
          depois(1200, () => {
            [x, y].forEach(c2 => {
              c2.virada = false;
              c2.botao.classList.remove('virada');
              c2.botao.setAttribute('aria-label', 'Carta escondida');
            });
            bloqueado = false;
            if (!sozinho) {
              vez = (vez + 1) % jogadores.length;
              mostrarVez(true);
            }
          });
        }
      }

      // As duas cartas voam até à montra de quem as ganhou
      function levarParaMontra(j, x, y, fim) {
        const mini = el('span', { class: 'mem-mini', text: x.imagem });
        mini.style.visibility = 'hidden';
        j.vitrine.appendChild(mini);
        j.pares.push(x.imagem);
        arrumarVitrine(j);
        const destino = mini.getBoundingClientRect();

        const chegar = () => {
          mini.style.visibility = '';
          mini.classList.add('chegou');
          j.contador.textContent = String(j.pares.length);
          j.contador.classList.remove('salta'); void j.contador.offsetWidth; j.contador.classList.add('salta');
          j.painel.classList.remove('ganhou'); void j.painel.offsetWidth; j.painel.classList.add('ganhou');
        };

        if (reduzirMovimento() || !Element.prototype.animate) {
          x.botao.classList.add('ganha');
          y.botao.classList.add('ganha');
          chegar();
          fim();
          return;
        }

        let chegaram = 0;
        [x, y].forEach((c, k) => {
          const origem = c.botao.getBoundingClientRect();
          const voar = el('div', { class: 'mem-voar', 'aria-hidden': 'true', text: c.imagem });
          Object.assign(voar.style, {
            left: origem.left + 'px', top: origem.top + 'px',
            width: origem.width + 'px', height: origem.height + 'px',
            fontSize: Math.round(origem.width * 0.6) + 'px'
          });
          document.body.appendChild(voar);
          c.botao.classList.add('ganha');
          const dx = destino.left + destino.width / 2 - (origem.left + origem.width / 2);
          const dy = destino.top + destino.height / 2 - (origem.top + origem.height / 2);
          const escala = destino.width / origem.width;
          // sobe um pouco antes de voar, como se a carta saltasse da mesa
          const anim = voar.animate([
            { transform: 'translate(0, 0) scale(1) rotate(0deg)', offset: 0 },
            { transform: 'translate(' + dx * 0.15 + 'px, ' + (dy * 0.15 - 40) + 'px) scale(1.25) rotate(' + (k ? -12 : 12) + 'deg)', offset: 0.25 },
            { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(' + escala + ') rotate(' + (k ? -360 : 360) + 'deg)', offset: 1 }
          ], { duration: 850, delay: k * 140, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
          anim.onfinish = () => {
            voar.remove();
            chegaram++;
            if (chegaram === 1) chegar();
            if (chegaram === 2) fim();
          };
        });
      }

      function terminar() {
        bloqueado = true;
        document.querySelectorAll('.mem-vez').forEach(n => n.remove());
        if (sozinho) {
          const n = cartas.length / 2;
          const estrelas = tentativas <= Math.ceil(n * 1.5) ? 3 : tentativas <= Math.ceil(n * 2.2) ? 2 : 1;
          C.guardar('memoria-imagens:' + nivel.id, estrelas);
          limparTudo();
          C.ecraFinal(ecra, {
            estrelas,
            mensagem: 'Encontraste ' + n + ' pares em ' + tentativas + ' tentativas.',
            aoRepetir: () => jogar(nivel),
            aoVoltar: ecraNiveis
          });
          // com foto: a cara de quem jogou, por cima das estrelas
          const fim = ecra.querySelector('.final');
          if (fim && temFoto(jogadores[0].numero)) fim.prepend(cara(jogadores[0], 'mem-fim-cara'));
          return;
        }
        limparTudo();
        podio(jogadores, nivel);
      }

      requestAnimationFrame(() => { ajustarMesa(); mostrarVez(!sozinho); });
    }

    // ===== Ecrã 4: o pódio =====
    function podio(jogadores, nivel) {
      C.som('fim');
      // Lugares com empates: quem tem os mesmos pares fica no mesmo lugar
      const ordenados = jogadores.slice().sort((a, b) => b.pares.length - a.pares.length);
      let lugar = 0, anterior = -1;
      ordenados.forEach((j, i) => {
        if (j.pares.length !== anterior) { lugar = i + 1; anterior = j.pares.length; }
        j.lugar = lugar;
      });
      const vencedores = ordenados.filter(j => j.lugar === 1);

      ecra.replaceChildren();
      const titulo = vencedores.length === jogadores.length
        ? 'Empate! Todos ganharam! 🤝'
        : vencedores.length > 1
          ? 'Empate! ' + vencedores.map(j => j.nome).join(' e ') + ' ganharam!'
          : vencedores[0].nome + ' ganhou! 🏆';

      const palco = el('div', { class: 'mem-podio' });
      // Ordem no palco: 2.º à esquerda, 1.º ao centro, 3.º à direita
      const degraus = [2, 1, 3].filter(l => ordenados.some(j => j.lugar === l));
      degraus.forEach(l => {
        const aqui = ordenados.filter(j => j.lugar === l);
        const atraso = l === 1 ? 1.1 : l === 2 ? 0.6 : 0.1;
        const pessoas = el('div', { class: 'mem-podio-pessoas' }, aqui.map(j => el('div', { class: 'mem-podio-pessoa' }, [
          l === 1 ? el('span', { class: 'mem-coroa', 'aria-hidden': 'true', text: '👑' }) : null,
          cara(j, 'mem-podio-avatar cor-' + j.cor),
          el('span', { class: 'mem-podio-nome', text: j.nome }),
          el('span', { class: 'mem-podio-pares', text: j.pares.length + (j.pares.length === 1 ? ' par' : ' pares') })
        ])));
        pessoas.style.animationDelay = (atraso + 0.45) + 's';
        const bloco = el('div', { class: 'mem-degrau lugar' + l, 'aria-label': l + '.º lugar' }, [
          el('span', { class: 'mem-degrau-numero', text: l + '.º' })
        ]);
        bloco.style.animationDelay = atraso + 's';
        palco.appendChild(el('div', { class: 'mem-podio-coluna' }, [pessoas, bloco]));
      });

      // Quem ficou fora do pódio (4.º lugar)
      const fora = ordenados.filter(j => j.lugar > 3);
      const resto = fora.length ? el('div', { class: 'mem-fora' }, fora.map(j => el('span', { class: 'mem-fora-item cor-' + j.cor },
        [el('span', { text: j.lugar + '.º' }), cara(j, 'mem-fora-cara'), el('span', { text: j.nome + ' · ' + j.pares.length + ' pares' })]))) : null;

      // As montras de cada um, com as cartas ganhas
      const montras = el('div', { class: 'mem-podio-montras' }, ordenados.map(j => el('div', { class: 'mem-podio-montra cor-' + j.cor }, [
        el('span', { class: 'mem-podio-montra-nome' }, [cara(j, 'mem-podio-montra-cara'), el('span', { text: j.nome })]),
        el('span', { class: 'mem-podio-montra-cartas', text: j.pares.length ? j.pares.join(' ') : '—' })
      ])));

      ecra.appendChild(el('div', { class: 'mem-final' }, [
        el('h2', { class: 'final-titulo mem-final-titulo', text: titulo }),
        palco,
        resto,
        montras,
        el('div', { class: 'final-botoes' }, [
          el('button', { class: 'btn-grande cor-verde', onclick: () => jogar(nivel), text: '🔁 Outra vez' }),
          el('button', { class: 'btn-grande cor-azul', onclick: ecraNiveis, text: '🏠 Níveis' }),
          el('button', { class: 'btn-grande cor-laranja', onclick: ecraJogadores, text: '👥 Jogadores' })
        ])
      ]));
      depois(1500, () => C.confetis(100));
    }

    ecraJogadores();
    return limparTudo;
  }

  App.registarJogo({
    id: 'memoria-imagens',
    categoria: 'memoria',
    nome: 'Memória',
    icone: '🃏',
    cor: 'roxo',
    descricao: 'Pares de imagens, de 1 a 4 jogadores',
    iniciar
  });
})();
