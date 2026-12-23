/* Aventura 3D: os mesmos caminhos (Mágico, Letras, Contas, Radical), agora em 3D com o motor Caminho3D. */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const M = window.CaminhoMotor;
  const M3 = window.Caminho3D;
  const D = window.CaminhoDesafios;
  const R = window.CaminhoRadical;
  if (!M || !M3) return;

  // ===== Caminho Mágico 3D =====
  function iniciarMagico(ecra) {
    const JOGO = 'caminho3d';
    let limparAtual = null;
    const limpar = () => { if (limparAtual) { limparAtual(); limparAtual = null; } };

    function escolherNivel() {
      limpar();
      C.escolherNivel(ecra, JOGO, 'Escolhe o caminho. A câmara vira contigo!', M.NIVEIS, jogar);
      ecra.insertBefore(window.CaminhoEscolhas.painel({ doisJogadores: true }), ecra.firstChild);
    }
    function jogar(nivel) {
      limpar();
      ecra.replaceChildren();
      limparAtual = window.CaminhoEscolhas.comVez(M3).montar(ecra, nivel, resultado => {
        limpar();
        if (resultado.ganhou) {
          const fim = M.ecraFinalCaminho(ecra, {
            titulo: 'Chegaste à meta!',
            frac: resultado.total ? resultado.estrelas / resultado.total : 1,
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

  App.registarJogo({
    id: 'caminho3d', categoria: 'aventura', ordem: 2,
    nome: 'Caminho Mágico 3D', icone: '🌈', cor: 'roxo', descricao: 'Vira para ver o caminho!',
    iniciar: iniciarMagico
  });

  if (D && window.Portugues) {
    App.registarJogo({
      id: 'caminho3d-letras', categoria: 'aventura', ordem: 4,
      nome: 'Letras 3D', icone: '🔤', cor: 'azul', descricao: 'Apanha as letras da palavra',
      iniciar: D.criarJogo({
        id: 'caminho3d-letras',
        motor: M3,
        nomePerdeu: 'Cuidado com a beira do caminho. Vamos tentar outra vez?',
        niveisJogo: D.niveis('Caminho largo, 2 letras de cada vez', '3 letras de cada vez'),
        textoEscolha: 'Apanha as letras da palavra pela ordem certa!',
        definicoes: D.definicoesLetras,
        criarDesafio: D.desafioLetras
      })
    });
  }
  if (D) {
    App.registarJogo({
      id: 'caminho3d-contas', categoria: 'aventura', ordem: 6,
      nome: 'Contas 3D', icone: '🧮', cor: 'laranja', descricao: 'Apanha o resultado certo',
      iniciar: D.criarJogo({
        id: 'caminho3d-contas',
        motor: M3,
        nomePerdeu: 'Cuidado com a beira do caminho. Vamos tentar outra vez?',
        niveisJogo: D.niveis('Caminho largo, 2 números de cada vez', '3 números de cada vez'),
        textoEscolha: 'Apanha o resultado certo de cada conta!',
        definicoes: D.definicoesContas,
        criarDesafio: D.desafioContas
      })
    });
  }
  if (R) {
    // Modo aventureiro: subidas e descidas fortes, buracos para saltar (botão ⬆️ Saltar)
    const TOTAL_AV = 8;
    const nivelAventura = n => {
      const t = (n - 1) / (TOTAL_AV - 1);
      const velocidade = Math.round(130 + 35 * t);
      const tipos = [];
      if (n >= 4) tipos.push('joaninha');
      if (n >= 6) tipos.push('pedregulho');
      return {
        id: String(n), numero: n,
        largura: Math.round(150 - 40 * t),
        ponte: Math.round(110 - 30 * t),
        curva: Math.round(90 + 40 * t),
        espaco: Math.round(200 - 40 * t),
        velocidade,
        comprimento: velocidade * 55,
        pedras: 0.3 + 0.5 * t,
        pontes: 0.4,
        ajuda: n <= 2 ? 15 : 0,
        tema: [0, 2, 1, 3, 4][(n - 1) % 5],
        inimigos: tipos.length ? { tipos, densidade: 0.6 + 0.15 * n, rapidez: 0.85 + 0.03 * n } : null,
        aventura: {
          buracos: 0.35 + 0.35 * t,
          tamMin: 1.2 + 0.6 * t,
          tamMax: 1.9 + 1.0 * t,
          degraus: n >= 2,
          grandes: n >= 2 ? 0.1 + 0.1 * t : 0,     // buracos que só se passam com duplo salto
          muros: n >= 3 ? 0.07 + 0.08 * t : 0,     // muros altos (duplo salto)
          rampa: 1.3 + 0.8 * t
        }
      };
    };
    App.registarJogo({
      id: 'caminho3d-aventura', categoria: 'aventura', ordem: 9,
      nome: 'Aventureiro 3D', icone: '🧗', cor: 'verde', descricao: 'Subidas, descidas e saltos!',
      iniciar: R.criarIniciar(M3, 'caminho3d-aventura', {
        total: TOTAL_AV,
        nivel: nivelAventura,
        subtitulo: '8 níveis de aventura: sobe, desce e salta os buracos!',
        campeao: 'És um verdadeiro aventureiro!',
        tituloLegenda: 'Como jogar:',
        legenda: [
          ['⬆️', 'Toca em Saltar para saltar os buracos'],
          ['⏫', 'Toca 2 vezes seguidas para o duplo salto (buracos grandes e muros)'],
          ['✥', 'Arrasta a bolinha ✥ do botão para o pôr onde quiseres'],
          ['⛰️', 'Há subidas e descidas: arrasta para cima ou para baixo para olhar'],
          ['🪨', 'Também podes saltar por cima das pedras'],
          ['🫧', 'A bolha salva-te de uma queda'],
          ['🐞', 'Mais à frente aparecem joaninhas e pedregulhos']
        ],
        novidades: {
          1: '⬆️ Toca em Saltar antes do buraco!',
          2: '⬆️⬆️ Buracos grandes! Toca 2 vezes para o duplo salto.',
          3: '🧱 Muros altos! Salta duas vezes para passar por cima.',
          4: '🐞 Joaninhas! Salta por cima delas.',
          6: '🪨 Pedregulhos a rolar! Salta-os!',
          8: '🏆 Último nível!'
        }
      })
    });
    // Modo extremo: muito estreito, muito rápido, cheio de adversários e obstáculos (e saltos)
    const TOTAL_EX = 10;
    const nivelExtremo = n => {
      const t = (n - 1) / (TOTAL_EX - 1);
      const velocidade = Math.round(180 + 60 * t);           // 180 → 240 (o Radical vai até 190)
      const tipos = ['joaninha', 'pedregulho', 'vento'];
      if (n >= 2) tipos.push('passaro');
      return {
        id: String(n), numero: n,
        largura: Math.round(76 - 26 * t),                    // 76 → 50 (o Radical acaba em 66)
        ponte: Math.round(60 - 14 * t),
        curva: Math.round(150 + 40 * t),
        espaco: Math.round(150 - 50 * t),
        velocidade,
        comprimento: velocidade * 62,
        pedras: 1.3 + 1.0 * t,
        pontes: 0.9 + 0.3 * t,
        ajuda: 0,
        tema: [3, 6, 2, 4, 1][(n - 1) % 5],
        inimigos: { tipos, densidade: 2.6 + 0.35 * n, rapidez: 1.0 + 0.04 * n, ventoNasPontes: true, junto: true },
        aventura: {
          buracos: 0.18 + 0.2 * t,
          tamMin: 1.4 + 0.5 * t,
          tamMax: 2.2 + 0.8 * t,
          degraus: true,
          grandes: n >= 3 ? 0.06 + 0.08 * t : 0,
          muros: n >= 4 ? 0.05 + 0.07 * t : 0,
          rampa: 1.2 + 0.6 * t
        }
      };
    };
    App.registarJogo({
      id: 'caminho3d-extremo', categoria: 'aventura', ordem: 10,
      nome: 'Extremo 3D', icone: '💀', cor: 'laranja', descricao: '10 níveis só para os mais corajosos!',
      iniciar: R.criarIniciar(M3, 'caminho3d-extremo', {
        total: TOTAL_EX,
        nivel: nivelExtremo,
        todosAbertos: true,
        subtitulo: 'Modo EXTREMO! 10 níveis: escolhe por onde queres começar.',
        campeao: 'Venceste o modo Extremo!',
        tituloLegenda: 'No modo Extremo:',
        legenda: [
          ['🧵', 'Caminhos estreitíssimos e curvas apertadas'],
          ['⚡', 'Muito mais rápido do que o Radical'],
          ['🐞', 'Joaninhas, pedregulhos, vento e pássaros por todo o lado'],
          ['⬆️', 'Buracos e muros: toca 1 ou 2 vezes em Saltar'],
          ['🔓', 'Todos os níveis estão abertos: escolhe o teu desafio']
        ],
        novidades: {
          1: '💀 Modo Extremo! Boa sorte!',
          3: '⏫ Buracos grandes: duplo salto!',
          4: '🧱 Muros altos: duplo salto!',
          10: '🏆 O último e o mais difícil!'
        }
      })
    });
    // Sempre a Correr: a personagem nunca para, o dedo só vira. Cada nível é mais rápido do que o anterior.
    // As curvas abrem com a velocidade (espaco), para se poder virar a tempo sem travar.
    const TOTAL_CO = 10;
    const nivelCorrida = n => {
      const t = (n - 1) / (TOTAL_CO - 1);
      const velocidade = Math.round(125 + 135 * t);          // 125 → 260 (o Extremo acaba em 240)
      const v = velocidade / 26;
      const tipos = [];
      if (n >= 3) tipos.push('joaninha');
      if (n >= 5) tipos.push('pedregulho');
      if (n >= 6) tipos.push('vento');
      if (n >= 7) tipos.push('passaro');
      return {
        id: String(n), numero: n,
        sempreAnda: true,
        largura: Math.round(140 - 62 * t),
        ponte: Math.round(115 - 47 * t),
        curva: Math.round(80 + 50 * t),
        espaco: Math.round(55 * v / (0.85 + 0.75 * t)),      // viragem máxima: 0,85 → 1,6 rad por segundo
        velocidade,
        comprimento: velocidade * Math.round(45 + 17 * t),
        pedras: 0.5 + 0.5 * t,
        pontes: 0.4 + 0.4 * t,
        ajuda: n <= 2 ? 30 : n <= 5 ? 15 : 0,
        tema: [0, 5, 1, 4, 2, 6, 3][(n - 1) % 7],
        inimigos: tipos.length ? { tipos, densidade: 0.7 + 0.11 * n, rapidez: 0.8 + 0.03 * n, ventoNasPontes: n >= 9 } : null,
        aventura: {
          buracos: 0.16 + 0.16 * t,
          tamMin: v * 0.24,
          tamMax: v * (0.34 + 0.12 * t),                     // um salto simples passa ≈ v × 0,84
          degraus: n >= 3,
          grandes: n >= 4 ? 0.05 + 0.07 * t : 0,
          muros: n >= 5 ? 0.05 + 0.06 * t : 0,
          rampa: 0.9 + 0.2 * t
        }
      };
    };
    App.registarJogo({
      id: 'caminho3d-corrida', categoria: 'aventura', ordem: 11,
      nome: 'Sempre a Correr 3D', icone: '🏃', cor: 'azul', descricao: 'Nunca para! Só tens de virar e saltar.',
      iniciar: R.criarIniciar(M3, 'caminho3d-corrida', {
        total: TOTAL_CO,
        nivel: nivelCorrida,
        todosAbertos: true,
        subtitulo: 'A personagem nunca para! 10 níveis, cada um mais rápido do que o outro.',
        campeao: 'És o campeão da corrida!',
        tituloLegenda: 'Como jogar:',
        legenda: [
          ['🏃', 'A personagem corre sozinha, mesmo sem o dedo no ecrã'],
          ['👆', 'Desliza o dedo para os lados para virar'],
          ['⬆️', 'Toca em Saltar para saltar buracos, pedras e joaninhas'],
          ['⏫', 'Toca 2 vezes para o duplo salto (buracos grandes e muros)'],
          ['💥', 'Se bateres num obstáculo, perdes estrelas mas continuas a correr'],
          ['⚡', 'Em cada nível a corrida é mais rápida']
        ],
        novidades: {
          1: '🏃 Velocidade 1: vamos lá!',
          2: '⚡ Velocidade 2',
          3: '⚡ Velocidade 3 e joaninhas 🐞',
          4: '⚡ Velocidade 4 e buracos grandes ⏫',
          5: '⚡ Velocidade 5, muros e pedregulhos 🧱',
          6: '⚡ Velocidade 6 e vento 💨',
          7: '⚡ Velocidade 7 e pássaros 🦅',
          8: '⚡ Velocidade 8: que rapidez!',
          9: '⚡ Velocidade 9: vento nas pontes!',
          10: '🏆 Velocidade máxima!'
        }
      })
    });
    App.registarJogo({
      id: 'caminho3d-radical', categoria: 'aventura', ordem: 8,
      nome: 'Radical 3D', icone: '🔥', cor: 'rosa', descricao: '10 níveis difíceis!',
      iniciar: R.criarIniciar(M3, 'caminho3d-radical')
    });
  }
})();
