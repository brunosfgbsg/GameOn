/* Jogos de Inglês de escolher a resposta certa (10 rondas, um tema de cada vez):
 *  - Que palavra é?   vê a imagem e escolhe a palavra em inglês
 *  - Encontra a imagem: lê a palavra em inglês e escolhe a imagem
 *  - Ouve e encontra:  ouve a palavra em inglês e escolhe a imagem (precisa de voz)
 * Depois de acertar aparece a tradução em português.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const I = Ingles;

  const RONDAS = 10;

  const MODOS = {
    palavra: { pergunta: 'Que palavra é? Escolhe o tema:', opcoes: 3 },
    imagem: { pergunta: 'Encontra a imagem. Escolhe o tema:', opcoes: 4 },
    ouvir: { pergunta: 'Ouve e encontra. Escolhe o tema:', opcoes: 4 }
  };

  function criar(id, modo) {
    const M = MODOS[modo];
    return function iniciar(ecra) {
      let limparTeclas = null;
      let temporizadores = [];
      function depois(ms, fn) { temporizadores.push(setTimeout(fn, ms)); }
      function parar() {
        temporizadores.forEach(clearTimeout);
        temporizadores = [];
        if (limparTeclas) { limparTeclas(); limparTeclas = null; }
        I.calar();
      }

      function menu() {
        parar();
        if (modo === 'ouvir' && !I.podeFalar()) return semVoz();
        C.escolherNivel(ecra, id, M.pergunta, I.niveisDeTemas(), jogar);
      }

      function semVoz() {
        ecra.replaceChildren(el('div', { class: 'final' }, [
          el('div', { class: 'final-estrelas', 'aria-hidden': 'true', text: '🔇' }),
          el('h2', { class: 'final-titulo', text: 'Sem voz' }),
          el('p', { class: 'final-texto', text: I.TEM_VOZ
            ? 'Este jogo precisa da voz em inglês e do som. Pede a um adulto para os ligar em ⚙️ Definições.'
            : 'Este dispositivo não tem voz em inglês. Experimenta os outros jogos de Inglês!' }),
          el('div', { class: 'final-botoes' }, [
            el('button', { class: 'btn-grande cor-azul', text: '🏠 Voltar', onclick: () => App.ir('#/ingles') })
          ])
        ]));
      }

      function jogar(tema) {
        parar();
        const lista = I.palavrasDe(tema.id);
        const total = Math.min(RONDAS, lista.length);
        const ordem = C.baralhar(lista).slice(0, total);
        let ronda = 0;
        let perfeitas = 0;
        let erros = 0;
        let bloqueado = false;
        let atual = null;

        ecra.replaceChildren();
        const barra = C.barraProgresso(total);
        const pergunta = el('div', { class: 'en-pergunta' });
        const traducao = el('div', { class: 'en-traducao', 'aria-live': 'polite' });
        const escolhas = el('div', { class: 'en-escolhas modo-' + modo, role: 'group', 'aria-label': 'Respostas para escolher' });
        const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });

        ecra.appendChild(el('div', { class: 'jogo-ingles' }, [
          barra.el,
          el('div', { class: 'quadro en-quadro' }, [pergunta, traducao]),
          mensagem,
          escolhas
        ]));

        function novaRonda() {
          erros = 0;
          bloqueado = false;
          mensagem.textContent = '';
          mensagem.className = 'mensagem';
          traducao.textContent = '';
          atual = ordem[ronda];
          const outras = C.baralhar(lista.filter(p => p.en !== atual.en)).slice(0, M.opcoes - 1);
          const opcoes = C.baralhar([atual].concat(outras));

          // Pergunta
          const ouvir = I.botaoOuvir(() => atual.en, 'Ouvir a palavra em inglês');
          if (modo === 'palavra') {
            pergunta.replaceChildren(el('div', { class: 'en-linha' }, [I.imagem(atual, 'grande')]));
          } else if (modo === 'imagem') {
            pergunta.replaceChildren(el('div', { class: 'en-linha' }, [
              el('span', { class: 'en-palavra', text: atual.en }), ouvir
            ]));
          } else {
            pergunta.replaceChildren(el('div', { class: 'en-linha' }, [
              el('button', { class: 'en-ouvir grande', 'aria-label': 'Ouvir outra vez', text: '🔊', onclick: () => I.falar(atual.en) }),
              el('span', { class: 'en-dica', text: 'Toca para ouvir outra vez' })
            ]));
          }

          // Respostas
          escolhas.replaceChildren(...opcoes.map((p, i) => {
            const b = el('button', {
              class: 'en-escolha', 'data-tecla': String(i + 1),
              'aria-label': modo === 'palavra' ? p.en : 'Imagem ' + (i + 1),
              onclick: e => escolher(p, e.currentTarget)
            });
            if (modo === 'palavra') b.appendChild(el('span', { class: 'en-texto', text: p.en }));
            else b.appendChild(I.imagem(p));
            return b;
          }));

          if (modo === 'ouvir') depois(350, () => I.falar(atual.en));
        }

        function escolher(p, botao) {
          if (bloqueado) return;
          if (p.en === atual.en) {
            bloqueado = true;
            if (erros === 0) perfeitas++;
            barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
            C.som('certo');
            botao.classList.add('certo');
            mensagem.textContent = I.elogio();
            mensagem.className = 'mensagem certo';
            traducao.replaceChildren(
              el('b', { text: atual.en }), document.createTextNode(' = '), el('span', { text: atual.pt + ' 🇵🇹' })
            );
            if (modo !== 'palavra') pergunta.querySelector('.en-linha').prepend(I.imagem(atual, 'resolvida'));
            depois(250, () => I.falar(atual.en));
            depois(1900, () => {
              ronda++;
              if (ronda >= total) terminar();
              else novaRonda();
            });
          } else {
            erros++;
            C.som('errado');
            botao.classList.add('errado');
            botao.disabled = true;
            mensagem.textContent = modo === 'palavra' ? 'Não é ' + p.en + '. Tenta outra!' : 'Essa é ' + p.en + '. Tenta outra!';
            mensagem.className = 'mensagem errado';
            if (modo === 'ouvir') depois(500, () => I.falar(atual.en));
          }
        }

        function terminar() {
          parar();
          const estrelas = perfeitas >= total - 1 ? 3 : perfeitas >= Math.ceil(total * 0.6) ? 2 : 1;
          C.guardar(id + ':' + tema.id, estrelas);
          C.ecraFinal(ecra, {
            estrelas,
            mensagem: 'Acertaste ' + perfeitas + ' de ' + total + ' à primeira.',
            aoRepetir: () => jogar(tema),
            aoVoltar: menu
          });
        }

        function teclaFisica(e) {
          if (e.metaKey || e.ctrlKey || e.altKey) return;
          if (e.key === ' ' && atual) { e.preventDefault(); I.falar(atual.en); return; }
          const b = escolhas.querySelector('.en-escolha[data-tecla="' + e.key + '"]:not(:disabled)');
          if (b) { e.preventDefault(); b.click(); }
        }
        document.addEventListener('keydown', teclaFisica);
        limparTeclas = () => document.removeEventListener('keydown', teclaFisica);

        novaRonda();
      }

      menu();
      return parar;
    };
  }

  App.registarJogo({
    id: 'ingles-palavra', categoria: 'ingles', nome: 'Que palavra é?', icone: '🔤', cor: 'azul',
    descricao: 'Vê a imagem, escolhe a palavra', iniciar: criar('ingles-palavra', 'palavra')
  });
  App.registarJogo({
    id: 'ingles-imagem', categoria: 'ingles', nome: 'Encontra a imagem', icone: '🖼️', cor: 'verde',
    descricao: 'Lê a palavra, escolhe a imagem', iniciar: criar('ingles-imagem', 'imagem')
  });
  App.registarJogo({
    id: 'ingles-ouvir', categoria: 'ingles', nome: 'Ouve e encontra', icone: '👂', cor: 'laranja',
    descricao: 'Ouve a palavra em inglês', iniciar: criar('ingles-ouvir', 'ouvir')
  });
})();
