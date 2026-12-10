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
    }
    function jogar(nivel) {
      limpar();
      ecra.replaceChildren();
      limparAtual = M3.montar(ecra, nivel, resultado => {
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
    id: 'caminho3d', categoria: 'aventura3d',
    nome: 'Caminho Mágico 3D', icone: '🌈', cor: 'roxo', descricao: 'Vira para ver o caminho!',
    iniciar: iniciarMagico
  });

  if (D && window.Portugues) {
    App.registarJogo({
      id: 'caminho3d-letras', categoria: 'aventura3d',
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
      id: 'caminho3d-contas', categoria: 'aventura3d',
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
    App.registarJogo({
      id: 'caminho3d-radical', categoria: 'aventura3d',
      nome: 'Radical 3D', icone: '🔥', cor: 'rosa', descricao: '10 níveis difíceis!',
      iniciar: R.criarIniciar(M3, 'caminho3d-radical')
    });
  }
})();
