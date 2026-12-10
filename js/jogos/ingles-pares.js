/* Jogo de Inglês: Pares. Cada par é uma imagem e a palavra em inglês.
 * Vira duas cartas; se a imagem e a palavra combinam, ficam viradas.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const I = Ingles;

  const PARES = 6;

  function iniciar(ecra) {
    let temporizadores = [];
    function depois(ms, fn) { temporizadores.push(setTimeout(fn, ms)); }
    function parar() { temporizadores.forEach(clearTimeout); temporizadores = []; I.calar(); }

    function menu() {
      parar();
      C.escolherNivel(ecra, 'ingles-pares', 'Junta a imagem à palavra. Escolhe o tema:', I.niveisDeTemas(), jogar);
    }

    function jogar(tema) {
      parar();
      const palavras = C.baralhar(I.palavrasDe(tema.id)).slice(0, PARES);
      const cartas = C.baralhar(palavras.flatMap((p, i) => [
        { par: i, p, tipo: 'imagem' }, { par: i, p, tipo: 'palavra' }
      ]));
      let abertas = [];
      let feitos = 0;
      let tentativas = 0;
      let bloqueado = false;

      const info = el('div', { class: 'en-pares-info', 'aria-live': 'polite' });
      const traducao = el('div', { class: 'en-traducao', 'aria-live': 'polite' });
      function atualizarInfo() {
        info.textContent = 'Pares: ' + feitos + ' de ' + PARES + ' · Tentativas: ' + tentativas;
      }
      const grelha = el('div', { class: 'en-pares-grelha' });
      cartas.forEach((c, i) => {
        const frente = el('span', { class: 'en-carta-frente' }, [
          c.tipo === 'imagem' ? I.imagem(c.p) : el('span', { class: 'en-texto', text: c.p.en })
        ]);
        const b = el('button', {
          class: 'en-carta', 'aria-label': 'Carta ' + (i + 1),
          onclick: () => virar(c, b)
        }, [el('span', { class: 'en-carta-costas', 'aria-hidden': 'true', text: '🇬🇧' }), frente]);
        c.botao = b;
        grelha.appendChild(b);
      });
      ecra.replaceChildren(el('div', { class: 'jogo-ingles' }, [info, traducao, grelha]));
      atualizarInfo();

      function virar(c, b) {
        if (bloqueado || c.feita || abertas.includes(c)) return;
        C.som('toque');
        b.classList.add('virada');
        b.setAttribute('aria-label', c.tipo === 'palavra' ? c.p.en : 'Imagem de ' + c.p.en);
        if (c.tipo === 'palavra') I.falar(c.p.en);
        abertas.push(c);
        if (abertas.length < 2) return;
        tentativas++;
        const [a, d] = abertas;
        if (a.par === d.par) {
          a.feita = d.feita = true;
          feitos++;
          abertas = [];
          depois(200, () => {
            C.som('certo');
            [a, d].forEach(x => x.botao.classList.add('certa'));
            traducao.replaceChildren(el('b', { text: a.p.en }), document.createTextNode(' = '), el('span', { text: a.p.pt + ' 🇵🇹' }));
            I.falar(a.p.en);
          });
          atualizarInfo();
          if (feitos === PARES) depois(1600, terminar);
        } else {
          bloqueado = true;
          atualizarInfo();
          depois(1100, () => {
            [a, d].forEach(x => { x.botao.classList.remove('virada'); x.botao.setAttribute('aria-label', 'Carta'); });
            abertas = [];
            bloqueado = false;
          });
        }
      }

      function terminar() {
        const estrelas = tentativas <= PARES + 3 ? 3 : tentativas <= PARES * 2 + 2 ? 2 : 1;
        C.guardar('ingles-pares:' + tema.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Encontraste os ' + PARES + ' pares em ' + tentativas + ' tentativas.',
          aoRepetir: () => jogar(tema),
          aoVoltar: menu
        });
      }
    }

    menu();
    return parar;
  }

  App.registarJogo({
    id: 'ingles-pares', categoria: 'ingles', nome: 'Pares', icone: '🃏', cor: 'roxo',
    descricao: 'Imagem e palavra', iniciar
  });
})();
