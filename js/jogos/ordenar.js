/* Jogo: Ordenar. Pôr números ou grupos de imagens por ordem crescente ou decrescente.
 * Arrastar os cartões para os lugares, ou tocar num cartão para o pôr no próximo lugar livre.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;

  const RONDAS = 5;
  const OBJETOS = ['🍎', '⭐', '🐟', '🌸', '🍓', '🎈', '🐞', '🐥', '⚽', '🍪'];

  const NIVEIS = [
    { id: 'numeros-crescente', nome: 'Números', icone: '🔼', cor: 'azul', descricao: 'Do menor para o maior', tipo: 'numeros', crescente: true },
    { id: 'numeros-decrescente', nome: 'Números', icone: '🔽', cor: 'laranja', descricao: 'Do maior para o menor', tipo: 'numeros', crescente: false },
    { id: 'imagens-crescente', nome: 'Imagens', icone: '🍎', cor: 'verde', descricao: 'De poucos para muitos', tipo: 'imagens', crescente: true },
    { id: 'imagens-decrescente', nome: 'Imagens', icone: '🍓', cor: 'rosa', descricao: 'De muitos para poucos', tipo: 'imagens', crescente: false }
  ];

  function gerarRonda(nivel, ronda) {
    const quantos = ronda < 2 ? 4 : 5;
    const max = nivel.tipo === 'imagens' ? 9 : (ronda < 2 ? 10 : 20);
    const min = nivel.tipo === 'imagens' ? 1 : 0;
    const valores = C.baralhar(Array.from({ length: max - min + 1 }, (_, i) => i + min)).slice(0, quantos);
    const emoji = OBJETOS[C.aleatorio(0, OBJETOS.length - 1)];
    return valores.map((v, i) => ({ id: 'c' + ronda + '-' + i, valor: v, emoji }));
  }

  function iniciar(ecra) {
    let limparArrasto = null;

    function menu() {
      C.escolherNivel(ecra, 'ordenar', 'O que queres ordenar?', NIVEIS, jogar);
    }

    function jogar(nivel) {
      let ronda = 0;
      let rondasPerfeitas = 0;
      let errosRonda = 0;
      let lugares = [];
      let monte = [];
      let bloqueado = false;

      ecra.replaceChildren();
      const barra = C.barraProgresso(RONDAS);
      const instrucao = el('p', { class: 'instrucao' });
      const zonaLugares = el('div', { class: 'lugares' });
      const zonaMonte = el('div', { class: 'monte', 'aria-label': 'Cartões para ordenar' });
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });

      instrucao.replaceChildren(
        el('span', { text: nivel.crescente ? 'Do menor para o maior' : 'Do maior para o menor' }),
        el('span', { class: 'seta', 'aria-hidden': 'true', text: '➡️' })
      );

      ecra.appendChild(el('div', { class: 'jogo-ordenar' }, [
        barra.el, instrucao,
        el('div', { class: 'etiquetas-lugares', 'aria-hidden': 'true' }, [
          el('span', { text: nivel.crescente ? 'menor' : 'maior' }),
          el('span', { text: nivel.crescente ? 'maior' : 'menor' })
        ]),
        zonaLugares, mensagem, zonaMonte
      ]));

      function novaRonda() {
        const cartoes = gerarRonda(nivel, ronda);
        lugares = cartoes.map(() => null);
        monte = cartoes;
        errosRonda = 0;
        bloqueado = false;
        mensagem.textContent = '';
        mensagem.className = 'mensagem';
        desenhar();
      }

      function cartao(c, onde, marca) {
        const conteudo = nivel.tipo === 'numeros'
          ? el('span', { class: 'numero', text: String(c.valor) })
          : el('span', { class: 'mini-objetos n' + c.valor }, Array.from({ length: c.valor }, () => el('span', { text: c.emoji })));
        const b = el('button', {
          class: 'cartao-ordenar' + (nivel.tipo === 'imagens' ? ' com-imagens' : '') + (marca ? ' ' + marca : ''),
          'data-id': c.id,
          'data-onde': onde,
          'aria-label': nivel.tipo === 'numeros' ? 'Número ' + c.valor : c.valor + ' ' + (c.valor === 1 ? 'objeto' : 'objetos')
        }, [conteudo]);
        prepararArrasto(b, c);
        return b;
      }

      function desenhar(marcas) {
        zonaLugares.replaceChildren();
        lugares.forEach((c, i) => {
          const lugar = el('div', { class: 'lugar' + (c ? ' ocupado' : ''), 'data-lugar': String(i) });
          if (c) lugar.appendChild(cartao(c, 'lugar', marcas && marcas[i]));
          else lugar.appendChild(el('span', { class: 'lugar-num', 'aria-hidden': 'true', text: String(i + 1) }));
          zonaLugares.appendChild(lugar);
        });
        zonaMonte.replaceChildren(...monte.map(c => cartao(c, 'monte')));
      }

      // ----- Mover cartões -----
      function tirar(c) {
        const i = lugares.indexOf(c);
        if (i >= 0) { lugares[i] = null; return { onde: 'lugar', i }; }
        monte = monte.filter(x => x !== c);
        return { onde: 'monte' };
      }

      function porNoLugar(c, i) {
        const origem = tirar(c);
        const ocupante = lugares[i];
        lugares[i] = c;
        if (ocupante) {
          if (origem.onde === 'lugar') lugares[origem.i] = ocupante;
          else monte.push(ocupante);
        }
      }

      function porNoMonte(c) {
        tirar(c);
        monte.push(c);
      }

      function aoTocar(c) {
        if (bloqueado) return;
        C.som('toque');
        if (lugares.includes(c)) porNoMonte(c);
        else {
          const livre = lugares.indexOf(null);
          if (livre >= 0) porNoLugar(c, livre);
        }
        depoisDeMover();
      }

      function aoLargar(c, x, y) {
        if (bloqueado) return;
        const alvo = document.elementFromPoint(x, y);
        const lugar = alvo && alvo.closest('.lugar');
        if (lugar) { porNoLugar(c, Number(lugar.dataset.lugar)); C.som('toque'); }
        else if (alvo && alvo.closest('.monte')) porNoMonte(c);
        depoisDeMover();
      }

      function depoisDeMover() {
        desenhar();
        if (lugares.every(Boolean)) verificar();
      }

      function verificar() {
        const ordenados = lugares.map(c => c.valor).slice().sort((a, b) => nivel.crescente ? a - b : b - a);
        const marcas = lugares.map((c, i) => c.valor === ordenados[i] ? 'certo' : 'errado');
        if (marcas.every(m => m === 'certo')) {
          bloqueado = true;
          if (errosRonda === 0) rondasPerfeitas++;
          barra.marcar(ronda, errosRonda === 0 ? 'certo' : 'meio');
          C.som('certo');
          C.confetis(30);
          mensagem.textContent = ['Boa!', 'Muito bem!', 'Perfeito!', 'Isso mesmo!'][C.aleatorio(0, 3)];
          mensagem.className = 'mensagem certo';
          desenhar(marcas);
          setTimeout(() => {
            ronda++;
            if (ronda >= RONDAS) terminar();
            else novaRonda();
          }, 1400);
        } else {
          bloqueado = true;
          errosRonda++;
          C.som('errado');
          mensagem.textContent = 'Alguns estão fora do lugar. Tenta outra vez!';
          mensagem.className = 'mensagem errado';
          desenhar(marcas);
          setTimeout(() => {
            lugares.forEach((c, i) => { if (marcas[i] === 'errado') { lugares[i] = null; monte.push(c); } });
            bloqueado = false;
            desenhar();
          }, 1200);
        }
      }

      function terminar() {
        const estrelas = rondasPerfeitas >= 5 ? 3 : rondasPerfeitas >= 3 ? 2 : 1;
        C.guardar('ordenar:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Ordenaste ' + rondasPerfeitas + ' de ' + RONDAS + ' à primeira.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      // ----- Arrastar com o dedo ou o rato -----
      function prepararArrasto(b, c) {
        let inicio = null;
        let fantasma = null;
        let desvio = null;

        b.addEventListener('pointerdown', e => {
          if (bloqueado || e.button > 0) return;
          inicio = { x: e.clientX, y: e.clientY, id: e.pointerId };
          try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        });

        b.addEventListener('pointermove', e => {
          if (!inicio || e.pointerId !== inicio.id) return;
          const dx = e.clientX - inicio.x;
          const dy = e.clientY - inicio.y;
          if (!fantasma && Math.hypot(dx, dy) > 8) {
            const r = b.getBoundingClientRect();
            desvio = { x: inicio.x - r.left, y: inicio.y - r.top };
            fantasma = b.cloneNode(true);
            fantasma.classList.add('fantasma');
            fantasma.style.width = r.width + 'px';
            fantasma.style.height = r.height + 'px';
            document.body.appendChild(fantasma);
            b.classList.add('a-arrastar');
            limparArrasto = () => { if (fantasma) fantasma.remove(); fantasma = null; inicio = null; };
          }
          if (fantasma) {
            fantasma.style.transform = 'translate(' + (e.clientX - desvio.x) + 'px,' + (e.clientY - desvio.y) + 'px) rotate(-4deg) scale(1.06)';
            document.querySelectorAll('.lugar.alvo').forEach(l => l.classList.remove('alvo'));
            const sob = document.elementFromPoint(e.clientX, e.clientY);
            const lugar = sob && sob.closest('.lugar');
            if (lugar) lugar.classList.add('alvo');
          }
        });

        function fim(e, cancelado) {
          if (!inicio || e.pointerId !== inicio.id) return;
          const arrastou = !!fantasma;
          if (fantasma) { fantasma.remove(); fantasma = null; }
          inicio = null;
          limparArrasto = null;
          document.querySelectorAll('.lugar.alvo').forEach(l => l.classList.remove('alvo'));
          b.classList.remove('a-arrastar');
          if (cancelado) return;
          if (arrastou) aoLargar(c, e.clientX, e.clientY);
          else aoTocar(c);
        }
        b.addEventListener('pointerup', e => fim(e, false));
        b.addEventListener('pointercancel', e => fim(e, true));
        // Teclado / leitor de ecrã (Enter ou Espaço)
        b.addEventListener('click', e => { if (e.detail === 0) aoTocar(c); });
      }

      novaRonda();
    }

    menu();
    return () => { if (limparArrasto) limparArrasto(); };
  }

  App.registarJogo({
    id: 'ordenar',
    categoria: 'matematica',
    nome: 'Ordenar',
    icone: '📶',
    cor: 'verde',
    descricao: 'Crescente e decrescente',
    iniciar
  });
})();
