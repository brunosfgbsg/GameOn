/* Jogo: Caminho Radical. Usa o motor do Caminho Mágico (window.CaminhoMotor).
 * 10 níveis seguidos, cada um com mais de 1 minuto: curvas mais apertadas, caminho mais estreito,
 * mais rapidez e adversários (joaninhas, pedregulhos a rolar, vento e pássaros).
 * Ao passar um nível, o seguinte começa sozinho. Os níveis abrem-se um a um.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const M = window.CaminhoMotor;
  if (!M) return;
  const JOGO = 'caminho-radical';
  const TOTAL = 10, TOTAL_RADICAL = TOTAL;

  const NOVIDADES_RADICAL = {
    1: '🐞 Cuidado com as joaninhas!',
    2: '🪨 Foge dos pedregulhos a rolar!',
    3: '💨 O vento empurra-te para o lado!',
    4: '🦅 Pássaros! Para e deixa-os passar.',
    7: '💨 Agora também há vento nas pontes!',
    10: '🏆 Último nível!'
  };

  function nivelRadicalBase(n) {
    const t = (n - 1) / (TOTAL - 1);
    const largura = Math.round(118 - 52 * t);   // 118 → 66
    const velocidade = Math.round(140 + 50 * t); // 140 → 190
    const tipos = ['joaninha'];
    if (n >= 2) tipos.push('pedregulho');
    if (n >= 3) tipos.push('vento');
    if (n >= 4) tipos.push('passaro');
    return {
      id: String(n),
      numero: n,
      largura,
      ponte: Math.max(50, Math.round(largura * 0.72)),
      curva: Math.round(110 + 60 * t),
      espaco: Math.round(190 - 60 * t),        // curvas mais seguidas = mais apertadas
      velocidade,
      comprimento: velocidade * 68,            // mais de 1 minuto a andar sempre
      pedras: 0.6 + 0.8 * t,
      pontes: 0.6 + 0.4 * t,
      ajuda: 0,
      tema: [0, 1, 3, 2, 4][(n - 1) % 5],
      inimigos: {
        tipos,
        densidade: n <= 4 ? 0.8 + 0.2 * n : 1.6 + 0.25 * (n - 4),
        rapidez: 0.85 + 0.04 * n,
        ventoNasPontes: n >= 7
      }
    };
  }

  // Cria o jogo para um motor (2D: CaminhoMotor; 3D: Caminho3D). Cada um guarda as suas estrelas.
  // opcoes (para outros modos com níveis seguidos): { nivel(n), total, novidades, subtitulo, campeao, legenda }
  function criarIniciar(MOTOR, JOGO, opcoes) {
  const o = opcoes || {};
  const TOTAL = o.total || TOTAL_RADICAL;
  const nivelRadical = o.nivel || nivelRadicalBase;
  const NOVIDADES = o.novidades || NOVIDADES_RADICAL;
  const LEGENDA = o.legenda || [
    ['🐞', 'Joaninhas andam de um lado para o outro'],
    ['🪨', 'Pedregulhos rolam na tua direção'],
    ['💨', 'O vento empurra-te para a beira'],
    ['🦅', 'Os pássaros atravessam o caminho'],
    ['🍄', 'Gigante: derruba tudo à frente!']
  ];
  const chaveEstrelas = n => JOGO + ':' + n;
  const aberto = n => n === 1 || C.melhor(chaveEstrelas(n - 1)) > 0;

  return function iniciar(ecra) {
    let limparAtual = null;
    let pararFim = null;
    const limpar = () => {
      if (pararFim) { pararFim(); pararFim = null; }
      if (limparAtual) { limparAtual(); limparAtual = null; }
    };

    function escolherNivel() {
      limpar();
      ecra.replaceChildren();
      ecra.appendChild(el('p', { class: 'subtitulo', text: o.subtitulo || TOTAL + ' níveis, cada vez mais difíceis! Escolhe onde começar:' }));
      const grelha = el('div', { class: 'cam-rad-grelha' });
      for (let n = 1; n <= TOTAL; n++) {
        const livre = aberto(n);
        const est = C.melhor(chaveEstrelas(n));
        grelha.appendChild(el('button', {
          class: 'cam-rad-nivel' + (livre ? '' : ' fechado'),
          'aria-label': 'Nível ' + n + (livre ? ', ' + est + ' de 3 estrelas' : ', fechado'),
          onclick: () => {
            if (!livre) { App.mostrarAviso('Passa o nível ' + (n - 1) + ' para abrir este! 🔒'); C.som('errado'); return; }
            C.som('toque');
            jogar(n);
          }
        }, [
          el('span', { class: 'cam-rad-numero', text: livre ? String(n) : '🔒' }),
          el('span', { class: 'cam-rad-estrelas', text: livre ? C.textoEstrelas(est) : '' })
        ]));
      }
      ecra.appendChild(grelha);
      ecra.appendChild(el('div', { class: 'cam-legenda' }, [
        el('p', { class: 'cam-legenda-titulo', text: o.tituloLegenda || 'Adversários pelo caminho:' }),
        el('ul', null, LEGENDA.map(([i, t]) => el('li', null, [el('span', { class: 'cam-legenda-icone', 'aria-hidden': 'true', text: i }), el('span', { text: t })])))
      ]));
    }

    function jogar(n) {
      limpar();
      ecra.replaceChildren();
      const nivel = nivelRadical(n);
      limparAtual = MOTOR.montar(ecra, nivel, resultado => {
        limpar();
        if (resultado.ganhou) {
          const frac = resultado.total ? resultado.estrelas / resultado.total : 1;
          const ultimo = n >= TOTAL;
          const fim = M.ecraFinalCaminho(ecra, {
            titulo: ultimo ? (o.campeao || 'És campeão do Caminho Radical!') : 'Nível ' + n + ' completo!',
            emoji: ultimo ? '🏆' : '',
            frac,
            rotulo: '⭐ ' + resultado.estrelas + ' / ' + resultado.total,
            mensagem: ultimo ? 'Passaste os ' + TOTAL + ' níveis!' : 'A seguir: nível ' + (n + 1) + '.',
            botoes: ultimo
              ? [{ texto: '🔁 Outra vez', cor: 'verde', acao: () => jogar(n) }, { texto: '🏠 Escolher', cor: 'azul', acao: escolherNivel }]
              : [{ texto: '▶ Nível ' + (n + 1), cor: 'verde', acao: () => jogar(n + 1), contagem: 6 }, { texto: '🏠 Parar', cor: 'azul', acao: escolherNivel }]
          });
          pararFim = fim.parar;
          C.guardar(chaveEstrelas(n), fim.estrelas);
        } else {
          C.som('errado');
          ecra.replaceChildren(el('div', { class: 'final' }, [
            el('div', { class: 'final-estrelas', 'aria-hidden': 'true', text: '🙈' }),
            el('h2', { class: 'final-titulo', text: 'Oh não, caíste!' }),
            el('p', { class: 'final-texto', text: 'O nível ' + n + ' é difícil. Tu consegues!' }),
            el('div', { class: 'final-botoes' }, [
              el('button', { class: 'btn-grande cor-verde', onclick: () => jogar(n), text: '🔁 Tentar o nível ' + n }),
              el('button', { class: 'btn-grande cor-azul', onclick: escolherNivel, text: '🏠 Escolher' })
            ])
          ]));
        }
      });
      // faixa com o número do nível (e o que há de novo)
      const palco = ecra.querySelector('.cam-palco');
      if (palco) {
        palco.appendChild(el('div', { class: 'cam-rad-faixa', 'aria-live': 'polite' }, [
          el('b', { text: 'Nível ' + n }),
          NOVIDADES[n] ? el('span', { text: NOVIDADES[n] }) : null
        ]));
      }
    }

    escolherNivel();
    return limpar;
  };
  }

  window.CaminhoRadical = { nivelRadical: nivelRadicalBase, criarIniciar, TOTAL };
  const iniciar = criarIniciar(M, JOGO);

  App.registarJogo({
    id: JOGO,
    categoria: 'aventura',
    nome: 'Caminho Radical',
    icone: '🔥',
    cor: 'rosa',
    descricao: '10 níveis difíceis!',
    iniciar
  });
})();
