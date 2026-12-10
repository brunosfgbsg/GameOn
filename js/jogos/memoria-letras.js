/* Jogo: Memória das letras. Virar cartas e encontrar os pares:
 * a maiúscula com a sua minúscula (A e a), ou a letra com uma imagem que começa por ela.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = Portugues;

  const NIVEIS = [
    { id: 'facil', nome: 'Fácil', icone: '🃏', cor: 'verde', descricao: '4 pares: A e a', pares: 4, modo: 'letras' },
    { id: 'medio', nome: 'Médio', icone: '🃏', cor: 'azul', descricao: '6 pares: A e a', pares: 6, modo: 'letras' },
    { id: 'imagens', nome: 'Letra e imagem', icone: '🐱', cor: 'laranja', descricao: '6 pares: G e 🐱', pares: 6, modo: 'imagens' },
    { id: 'dificil', nome: 'Difícil', icone: '🧠', cor: 'roxo', descricao: '8 pares: A e a', pares: 8, modo: 'letras' }
  ];

  // Cria os pares a partir das letras escolhidas pelo adulto
  function criarPares(nivel) {
    const M = P.permitidas('maiusculas');
    const m = P.permitidas('minusculas');
    if (nivel.modo === 'imagens') {
      // Uma imagem por letra; a letra aparece em maiúscula ou minúscula conforme o escolhido
      const porLetra = new Map();
      C.baralhar(P.PALAVRAS).forEach(p => {
        const l = p.palavra[0];
        if (porLetra.has(l) || !p.imagem || P.temAcento(l)) return;
        const tipos = [];
        if (P.palavraPermitida(p.palavra, 'maiusculas', M)) tipos.push('maiusculas');
        if (P.palavraPermitida(p.palavra, 'minusculas', m)) tipos.push('minusculas');
        if (tipos.length) porLetra.set(l, { p, t: tipos[C.aleatorio(0, tipos.length - 1)] });
      });
      return C.baralhar([...porLetra.values()]).slice(0, nivel.pares).map(({ p, t }) => ({
        chave: p.palavra[0],
        a: { texto: P.escrever(p.palavra[0], t), fala: () => P.falarLetra(p.palavra[0]) },
        b: { texto: p.imagem, imagem: true, fala: () => P.falar(p.palavra) }
      }));
    }
    // A e a quando as duas formas estão escolhidas; senão a mesma letra duas vezes
    const ambas = M.filter(l => m.includes(l));
    const so = P.ALFABETO.filter(l => !ambas.includes(l) && (M.includes(l) || m.includes(l)));
    const letras = C.baralhar(ambas).concat(C.baralhar(so)).slice(0, nivel.pares);
    return letras.map(l => {
      const tA = ambas.includes(l) ? 'maiusculas' : (M.includes(l) ? 'maiusculas' : 'minusculas');
      const tB = ambas.includes(l) ? 'minusculas' : tA;
      return {
        chave: l,
        a: { texto: P.escrever(l, tA), fala: () => P.falarLetra(l) },
        b: { texto: P.escrever(l, tB), fala: () => P.falarLetra(l) }
      };
    });
  }

  function iniciar(ecra) {
    let temporizador = null;

    function menu() {
      clearTimeout(temporizador);
      C.escolherNivel(ecra, 'memoria-letras', 'Quantos pares queres encontrar?', NIVEIS, jogar);
    }

    function jogar(nivel) {
      const pares = criarPares(nivel);
      if (pares.length < 2) {
        P.semLetras(ecra, 'Este jogo precisa de pelo menos 2 letras escolhidas.', menu);
        return;
      }

      const cartas = C.baralhar(pares.flatMap((par, i) => [
        Object.assign({ id: 'a' + i, chave: par.chave }, par.a),
        Object.assign({ id: 'b' + i, chave: par.chave }, par.b)
      ]));
      let viradas = [];
      let encontrados = 0;
      let tentativas = 0;
      let bloqueado = false;

      ecra.replaceChildren();
      const info = el('p', { class: 'instrucao', 'aria-live': 'polite', text: 'Encontra os pares!' });
      const mesa = el('div', { class: 'memoria-mesa n' + cartas.length });

      cartas.forEach(c => {
        const b = el('button', { class: 'memoria-carta', 'aria-label': 'Carta escondida', onclick: () => virar(c, b) }, [
          el('span', { class: 'memoria-verso', 'aria-hidden': 'true', text: '⭐' }),
          el('span', { class: 'memoria-frente' + (c.imagem ? ' imagem' : ''), 'aria-hidden': 'true', text: c.texto })
        ]);
        c.botao = b;
        mesa.appendChild(b);
      });
      ecra.appendChild(el('div', { class: 'jogo-memoria' }, [info, mesa]));

      function virar(c, b) {
        if (bloqueado || b.classList.contains('virada') || b.classList.contains('feita')) return;
        b.classList.add('virada');
        b.setAttribute('aria-label', c.imagem ? 'Imagem' : 'Letra ' + c.texto);
        C.som('toque');
        c.fala();
        viradas.push(c);
        if (viradas.length < 2) return;

        tentativas++;
        const [x, y] = viradas;
        viradas = [];
        if (x.chave === y.chave) {
          encontrados++;
          setTimeout(() => {
            C.som('certo');
            x.botao.classList.add('feita');
            y.botao.classList.add('feita');
            info.textContent = encontrados === pares.length ? 'Todos os pares!' : P.elogio() + ' Faltam ' + (pares.length - encontrados) + '.';
          }, 350);
          if (encontrados === pares.length) temporizador = setTimeout(terminar, 1300);
        } else {
          bloqueado = true;
          temporizador = setTimeout(() => {
            x.botao.classList.remove('virada');
            y.botao.classList.remove('virada');
            x.botao.setAttribute('aria-label', 'Carta escondida');
            y.botao.setAttribute('aria-label', 'Carta escondida');
            bloqueado = false;
          }, 1100);
        }
      }

      function terminar() {
        const n = pares.length;
        const estrelas = tentativas <= n + 2 ? 3 : tentativas <= n * 2 ? 2 : 1;
        C.guardar('memoria-letras:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Encontraste ' + n + ' pares em ' + tentativas + ' tentativas.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }
    }

    menu();
    return () => { clearTimeout(temporizador); P.calar(); };
  }

  App.registarJogo({
    id: 'memoria-letras',
    categoria: 'portugues',
    nome: 'Memória',
    icone: '🃏',
    cor: 'roxo',
    descricao: 'Pares de letras',
    iniciar
  });
})();
