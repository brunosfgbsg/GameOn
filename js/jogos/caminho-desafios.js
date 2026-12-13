/* Jogos: Caminho das Letras e Caminho das Contas.
 * Usam o motor do Caminho Mágico (window.CaminhoMotor). Pelo caminho aparecem fichas:
 *  - Letras: apanhar as letras da palavra pela ordem certa.
 *  - Contas: apanhar o resultado certo de cada conta.
 * Apanhar uma ficha errada conta um erro; ao 3.º erro começa-se de novo (a palavra ou as contas).
 * Cada jogo tem as suas definições no ecrã de escolha (guardadas neste dispositivo).
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = window.Portugues;
  const M = window.CaminhoMotor;
  if (!M) return;

  const MAX_ERROS = 3;

  // ===== Definições guardadas =====
  function lerConfig(chave, omissao) {
    try { return Object.assign({}, omissao, JSON.parse(localStorage.getItem(chave) || '{}')); }
    catch (e) { return Object.assign({}, omissao); }
  }
  function guardarConfig(chave, cfg) { localStorage.setItem(chave, JSON.stringify(cfg)); }

  // Linha de botões para escolher uma opção
  function opcao(rotulo, valores, atual, aoMudar) {
    const botoes = valores.map(([v, t]) => el('button', {
      class: 'cam-def-opcao' + (v === atual ? ' ativa' : ''),
      'aria-pressed': v === atual ? 'true' : 'false',
      text: t,
      onclick: () => {
        botoes.forEach(b => { b.classList.remove('ativa'); b.setAttribute('aria-pressed', 'false'); });
        const b = botoes[valores.findIndex(x => x[0] === v)];
        b.classList.add('ativa');
        b.setAttribute('aria-pressed', 'true');
        C.som('toque');
        aoMudar(v);
      }
    }));
    return el('div', { class: 'cam-def-linha' }, [
      el('span', { class: 'cam-def-rotulo', text: rotulo }),
      el('div', { class: 'cam-def-opcoes' }, botoes)
    ]);
  }

  function painelDefinicoes(conteudo) {
    const corpo = el('div', { class: 'cam-def-corpo', hidden: '' }, conteudo);
    const botao = el('button', {
      class: 'cam-def-botao', 'aria-expanded': 'false', text: '⚙️ Definições do jogo',
      onclick: () => {
        corpo.hidden = !corpo.hidden;
        botao.setAttribute('aria-expanded', corpo.hidden ? 'false' : 'true');
        C.som('toque');
      }
    });
    return el('section', { class: 'cam-def' }, [botao, corpo]);
  }

  function niveis(texto2, texto3) {
    return M.NIVEIS.map(n => Object.assign({}, n, {
      descricao: n.id === '1' ? texto2 : n.id === '2' ? texto3 : texto3 + ', rápido!'
    }));
  }

  // Ecrã comum: escolher nível, jogar, final
  // motor: o motor do caminho (2D por omissão; o Caminho 3D usa o mesmo formato)
  function criarJogo({ id, nomePerdeu, niveisJogo, textoEscolha, definicoes, criarDesafio, motor }) {
    const MOTOR = motor || M;
    return function iniciar(ecra) {
      let limparAtual = null;
      const limpar = () => { if (limparAtual) { limparAtual(); limparAtual = null; } if (P) P.calar(); };

      function escolherNivel() {
        limpar();
        C.escolherNivel(ecra, id, textoEscolha, niveisJogo, jogar);
        if (window.CaminhoEscolhas) ecra.insertBefore(window.CaminhoEscolhas.painel({ doisJogadores: true }), ecra.firstChild);
        ecra.appendChild(painelDefinicoes(definicoes()));
      }

      function jogar(nivel) {
        limpar();
        ecra.replaceChildren();
        let desafio = criarDesafio();
        if (desafio.erro) {
          ecra.replaceChildren(el('div', { class: 'final' }, [
            el('div', { class: 'final-estrelas', 'aria-hidden': 'true', text: '🤔' }),
            el('h2', { class: 'final-titulo', text: 'Ups!' }),
            el('p', { class: 'final-texto', text: desafio.erro }),
            el('div', { class: 'final-botoes' }, [
              el('button', { class: 'btn-grande cor-azul', onclick: escolherNivel, text: '⚙️ Mudar as definições' })
            ])
          ]));
          return;
        }
        const motorVez = window.CaminhoEscolhas ? window.CaminhoEscolhas.comVez(MOTOR) : MOTOR;
        limparAtual = motorVez.montar(ecra, nivel, (resultado, extra) => {
          if (extra && extra.desafio) desafio = extra.desafio;   // vários jogadores: o resumo de quem ganhou
          limpar();
          const r = desafio.resumo();
          if (resultado.ganhou) {
            const tentativas = r.acertos + r.erros;
            const fim = M.ecraFinalCaminho(ecra, {
              titulo: 'Chegaste à meta!',
              frac: tentativas ? r.acertos / tentativas : 1,
              rotulo: '✅ ' + r.acertos + '  ❌ ' + r.erros,
              mensagem: r.mensagem,
              botoes: [
                { texto: '🔁 Outra vez', cor: 'verde', acao: () => jogar(nivel) },
                { texto: '🏠 Escolher', cor: 'azul', acao: escolherNivel }
              ]
            });
            C.guardar(id + ':' + nivel.id, fim.estrelas);
          } else {
            C.som('errado');
            ecra.replaceChildren(el('div', { class: 'final' }, [
              el('div', { class: 'final-estrelas', 'aria-hidden': 'true', text: '🙈' }),
              el('h2', { class: 'final-titulo', text: 'Oh não, caíste!' }),
              el('p', { class: 'final-texto', text: nomePerdeu }),
              el('div', { class: 'final-botoes' }, [
                el('button', { class: 'btn-grande cor-verde', onclick: () => jogar(nivel), text: '🔁 Outra vez' }),
                el('button', { class: 'btn-grande cor-azul', onclick: escolherNivel, text: '🏠 Escolher' })
              ])
            ]));
          }
        }, desafio, criarDesafio);
        // com vários jogadores, cada vez começa o seu próprio desafio
        const varios = window.CaminhoEscolhas && window.CaminhoEscolhas.jogadores() > 1;
        if (!varios) setTimeout(() => desafio.comecar && desafio.comecar(), 400);
      }

      escolherNivel();
      return limpar;
    };
  }

  function bolinhasErros(erros) {
    return el('span', { class: 'cam-erros', 'aria-label': erros + ' de ' + MAX_ERROS + ' erros' },
      Array.from({ length: MAX_ERROS }, (_, i) => el('i', { class: i < erros ? 'errou' : '' })));
  }

  // ===================================================================
  // Caminho das Letras
  // ===================================================================
  const CHAVE_LETRAS = 'caminho-letras:config';
  const OMISSAO_LETRAS = { tipo: 'maiusculas', quantas: 3, tamanho: 5, fonte: 'lista', minhas: '' };

  function definicoesLetras() {
    const cfg = lerConfig(CHAVE_LETRAS, OMISSAO_LETRAS);
    const mudar = (k, v) => { cfg[k] = v; guardarConfig(CHAVE_LETRAS, cfg); };
    const caixa = el('textarea', {
      class: 'cam-def-texto', rows: '2', placeholder: 'Ex.: gato, sapo, mota',
      'aria-label': 'As minhas palavras', autocapitalize: 'none', spellcheck: 'false'
    });
    caixa.value = cfg.minhas;
    caixa.addEventListener('input', () => mudar('minhas', caixa.value));
    const zonaMinhas = el('div', { class: 'cam-def-minhas' }, [
      el('p', { class: 'cam-def-nota', text: 'Escreve as palavras separadas por vírgulas:' }),
      caixa
    ]);
    zonaMinhas.hidden = cfg.fonte !== 'minhas';
    return [
      opcao('Letras', [['maiusculas', 'MAIÚSCULAS'], ['minusculas', 'minúsculas']], cfg.tipo, v => mudar('tipo', v)),
      opcao('Tipo de letra', [['computador', 'Computador'], ['manuscrita', 'Manuscrita']], P.estiloLetra(), v => P.definirEstilo(v)),
      opcao('Palavras por jogo', [[3, '3'], [5, '5'], [8, '8']], cfg.quantas, v => mudar('quantas', v)),
      opcao('Tamanho das palavras', [[4, 'Curtas'], [5, 'Médias'], [99, 'Todas']], cfg.tamanho, v => mudar('tamanho', v)),
      opcao('Que palavras?', [['lista', 'Da app'], ['minhas', 'As minhas']], cfg.fonte, v => { mudar('fonte', v); zonaMinhas.hidden = v !== 'minhas'; }),
      zonaMinhas,
      el('p', { class: 'cam-def-nota', text: 'As palavras da app usam só as letras escolhidas em Definições › Letras.' })
    ];
  }

  function escolherPalavras(cfg) {
    const tipo = cfg.tipo;
    if (cfg.fonte === 'minhas') {
      const lista = cfg.minhas.toLocaleLowerCase('pt-PT').split(/[\s,;.]+/)
        .filter(p => /^[a-zà-öø-ÿ]+$/i.test(p) && p.length >= 2 && p.length <= 12);
      const unicas = Array.from(new Set(lista));
      if (!unicas.length) return { erro: 'Ainda não escreveste palavras. Abre as Definições do jogo e escreve algumas, separadas por vírgulas.' };
      return { palavras: C.baralhar(unicas).slice(0, cfg.quantas).map(p => ({ palavra: p, imagem: (P.PALAVRAS.find(x => x.palavra === p) || {}).imagem || '' })) };
    }
    const ok = P.PALAVRAS.filter(x => x.palavra.length >= 2 && x.palavra.length <= cfg.tamanho && P.palavraPermitida(x.palavra, tipo));
    const lista = P.preferirImagens(ok.map(p => ({ p })), cfg.quantas * 2).map(x => x.p);
    if (!lista.length) return { erro: 'Não há palavras com as letras escolhidas. Escolhe mais letras em Definições › Letras ou palavras mais compridas.' };
    return { palavras: C.baralhar(lista).slice(0, cfg.quantas) };
  }

  function desafioLetras() {
    const cfg = lerConfig(CHAVE_LETRAS, OMISSAO_LETRAS);
    const escolha = escolherPalavras(cfg);
    if (escolha.erro) return { erro: escolha.erro };
    const palavras = escolha.palavras;
    const tipo = cfg.tipo;
    const escrever = t => P.escrever(t, tipo);
    let iPal = 0, iLetra = 0, erros = 0, totalErros = 0, recomecos = 0, acertos = 0;
    const permitidas = P.permitidas(tipo);
    const fonteDistratores = permitidas.length >= 4 ? permitidas : P.ALFABETO;

    const painel = el('div', { class: 'cam-desafio' });
    function desenhar() {
      const p = palavras[iPal];
      if (!p) return;
      const letras = p.palavra.split('').map((l, i) => el('span', {
        class: 'cam-letra' + (i < iLetra ? ' feita' : i === iLetra ? ' proxima' : ''),
        text: escrever(l)
      }));
      painel.replaceChildren(
        ...(p.imagem ? [el('span', { class: 'cam-desafio-imagem', 'aria-hidden': 'true', text: p.imagem })] : []),
        el('span', { class: 'cam-palavra', 'aria-label': 'Palavra: ' + p.palavra }, letras),
        el('span', { class: 'cam-desafio-lado' }, [
          el('span', { class: 'cam-desafio-conta', text: (iPal + 1) + '/' + palavras.length }),
          bolinhasErros(erros)
        ]),
      );
      const ouvir = P.botaoOuvir(() => dizerPalavra(), 'Ouvir a palavra');
      if (ouvir) { painel.appendChild(ouvir); ouvir.addEventListener('pointerdown', e => e.stopPropagation()); }
    }
    function dizerPalavra() { P.falar(palavras[iPal] ? palavras[iPal].palavra : ''); }
    desenhar();

    return {
      el: painel,
      comecar: () => P.falar('Apanha as letras de ' + palavras[0].palavra),
      valorCerto: () => {
        const p = palavras[iPal];
        return p ? escrever(p.palavra[iLetra]) : null;
      },
      distratores: n => {
        const certa = P.base(palavras[iPal].palavra[iLetra]);
        return C.baralhar(fonteDistratores.filter(l => l !== certa)).slice(0, n).map(escrever);
      },
      apanhar: valor => {
        const p = palavras[iPal];
        const certa = escrever(p.palavra[iLetra]);
        if (valor === certa) {
          acertos++;
          iLetra++;
          let res;
          if (iLetra >= p.palavra.length) {
            iPal++;
            iLetra = 0;
            erros = 0;
            P.falar(p.palavra);
            res = { tipo: iPal >= palavras.length ? 'fim' : 'completo', texto: escrever(p.palavra) + '!' };
            if (res.tipo === 'completo') setTimeout(() => P.falar('Agora: ' + palavras[iPal].palavra), 1600);
          } else {
            P.falarLetra(p.palavra[iLetra - 1]);
            res = { tipo: 'certo', texto: P.elogio() };
          }
          desenhar();
          return res;
        }
        erros++;
        totalErros++;
        if (erros >= MAX_ERROS) {
          erros = 0;
          iLetra = 0;
          recomecos++;
          desenhar();
          P.falar('Vamos começar a palavra de novo');
          return { tipo: 'recomecar', texto: 'Começa a palavra de novo!' };
        }
        desenhar();
        return { tipo: 'errado', texto: 'Essa não! Procura o ' + certa };
      },
      resumo: () => ({
        erros: totalErros, recomecos, acertos,
        mensagem: palavras.length === 1 ? 'Apanhaste as letras da palavra!' : 'Apanhaste as letras de ' + palavras.length + ' palavras!'
      })
    };
  }

  // ===================================================================
  // Caminho das Contas
  // ===================================================================
  const CHAVE_CONTAS = 'caminho-contas:config';
  const OMISSAO_CONTAS = { maximo: 10, quantas: 5, subtrair: false };

  function definicoesContas() {
    const cfg = lerConfig(CHAVE_CONTAS, OMISSAO_CONTAS);
    const mudar = (k, v) => { cfg[k] = v; guardarConfig(CHAVE_CONTAS, cfg); };
    return [
      opcao('Resultados até', [[5, '5'], [10, '10'], [20, '20']], cfg.maximo, v => mudar('maximo', v)),
      opcao('Contas por jogo', [[3, '3'], [5, '5'], [8, '8']], cfg.quantas, v => mudar('quantas', v)),
      opcao('Contas de', [[false, 'Somar ➕'], [true, 'Somar e subtrair ➕➖']], cfg.subtrair, v => mudar('subtrair', v))
    ];
  }

  function desafioContas() {
    const cfg = lerConfig(CHAVE_CONTAS, OMISSAO_CONTAS);
    const max = cfg.maximo;
    const contas = [];
    let ultima = '';
    while (contas.length < cfg.quantas) {
      let c;
      if (cfg.subtrair && Math.random() < 0.4) {
        const a = C.aleatorio(2, max), b = C.aleatorio(1, a - 1);
        c = { a, b, op: '−', res: a - b, fala: a + ' menos ' + b };
      } else {
        const a = C.aleatorio(1, max - 1), b = C.aleatorio(1, max - a);
        c = { a, b, op: '+', res: a + b, fala: a + ' mais ' + b };
      }
      const chave = c.a + c.op + c.b;
      if (chave === ultima) continue;
      ultima = chave;
      contas.push(c);
    }
    let i = 0, erros = 0, totalErros = 0, recomecos = 0, acertos = 0;

    const painel = el('div', { class: 'cam-desafio' });
    function desenhar() {
      const c = contas[i];
      if (!c) return;
      painel.replaceChildren(
        el('span', { class: 'cam-conta', 'aria-label': c.fala + ' são quantos?' }, [
          el('b', { text: String(c.a) }), el('i', { text: c.op }), el('b', { text: String(c.b) }),
          el('i', { text: '=' }), el('b', { class: 'cam-conta-resposta', text: '?' })
        ]),
        el('span', { class: 'cam-desafio-lado' }, [
          el('span', { class: 'cam-desafio-conta', text: (i + 1) + '/' + contas.length }),
          bolinhasErros(erros)
        ])
      );
      const ouvir = P ? P.botaoOuvir(() => dizer(), 'Ouvir a conta') : null;
      if (ouvir) { painel.appendChild(ouvir); ouvir.addEventListener('pointerdown', e => e.stopPropagation()); }
    }
    const dizer = () => { if (P && contas[i]) P.falar(contas[i].fala); };
    desenhar();

    return {
      el: painel,
      comecar: dizer,
      valorCerto: () => contas[i] ? String(contas[i].res) : null,
      distratores: n => {
        const r = contas[i].res;
        const perto = [];
        for (let d = 1; d <= 4; d++) { perto.push(r + d); if (r - d >= 0) perto.push(r - d); }
        return C.baralhar(perto.filter(v => v <= max + 2)).slice(0, n).map(String);
      },
      apanhar: valor => {
        const c = contas[i];
        if (valor === String(c.res)) {
          acertos++;
          i++;
          erros = 0;
          if (P) P.falar(c.fala + ' são ' + c.res);
          if (i >= contas.length) return { tipo: 'fim', texto: 'Certo! ' + c.res };
          desenhar();
          if (P) setTimeout(dizer, 2200);
          return { tipo: 'certo', texto: 'Certo! ' + c.res };
        }
        erros++;
        totalErros++;
        if (erros >= MAX_ERROS) {
          erros = 0;
          i = 0;
          recomecos++;
          desenhar();
          if (P) P.falar('Vamos começar as contas de novo');
          return { tipo: 'recomecar', texto: 'Começa as contas de novo!' };
        }
        desenhar();
        return { tipo: 'errado', texto: 'Essa não! Tenta outra vez' };
      },
      resumo: () => ({ erros: totalErros, recomecos, acertos, mensagem: 'Fizeste ' + contas.length + ' contas pelo caminho!' })
    };
  }

  window.CaminhoDesafios = { criarJogo, niveis, definicoesLetras, definicoesContas, desafioLetras, desafioContas };

  // ===== Registo =====
  if (P) {
    App.registarJogo({
      id: 'caminho-letras', categoria: 'aventura', ordem: 3,
      nome: 'Caminho das Letras', icone: '🔤', cor: 'azul', descricao: 'Apanha as letras da palavra',
      iniciar: criarJogo({
        id: 'caminho-letras',
        nomePerdeu: 'Cuidado com a beira do caminho. Vamos tentar outra vez?',
        niveisJogo: niveis('Caminho largo, 2 letras de cada vez', '3 letras de cada vez'),
        textoEscolha: 'Apanha as letras da palavra pela ordem certa!',
        definicoes: definicoesLetras,
        criarDesafio: desafioLetras
      })
    });
  }
  App.registarJogo({
    id: 'caminho-contas', categoria: 'aventura', ordem: 5,
    nome: 'Caminho das Contas', icone: '🧮', cor: 'laranja', descricao: 'Apanha o resultado certo',
    iniciar: criarJogo({
      id: 'caminho-contas',
      nomePerdeu: 'Cuidado com a beira do caminho. Vamos tentar outra vez?',
      niveisJogo: niveis('Caminho largo, 2 números de cada vez', '3 números de cada vez'),
      textoEscolha: 'Apanha o resultado certo de cada conta!',
      definicoes: definicoesContas,
      criarDesafio: desafioContas
    })
  });
})();
