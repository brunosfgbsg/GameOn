/* Jogo: Cada coisa no seu lugar. Arrastar objetos para o sítio certo de cada cenário.
 * Cada nível tem vários cenários seguidos; passa-se o nível quando todos estão arrumados.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const JOGO = 'cenarios';
  const { CENARIOS, NIVEIS } = CenariosDados;

  function iniciar(ecra) {
    let limparAtual = null;
    const limpar = () => { if (limparAtual) { limparAtual(); limparAtual = null; } };

    function escolherNivel() {
      limpar();
      C.escolherNivel(ecra, JOGO, 'Escolhe um nível:', NIVEIS, jogarNivel);
    }

    function jogarNivel(nivel) {
      let indice = 0;
      let erros = 0;
      const total = nivel.cenarios.length;

      function proximo() {
        limpar();
        if (indice >= total) {
          const estrelas = erros <= 2 ? 3 : erros <= 6 ? 2 : 1;
          C.guardar(JOGO + ':' + nivel.id, estrelas);
          C.ecraFinal(ecra, {
            estrelas,
            mensagem: 'Arrumaste os ' + total + ' cenários do ' + nivel.nome + '!',
            aoRepetir: () => jogarNivel(nivel),
            aoVoltar: escolherNivel
          });
          return;
        }
        const cenario = CENARIOS[nivel.cenarios[indice]];
        limparAtual = montar(ecra, nivel, cenario, indice, total, {
          aoErrar: () => { erros++; },
          aoTerminar: () => { indice++; proximo(); }
        });
      }
      proximo();
    }

    escolherNivel();
    return limpar;
  }

  function montar(ecra, nivel, cenario, indice, total, eventos) {
    ecra.replaceChildren();

    const progresso = C.barraProgresso(total);
    for (let i = 0; i < indice; i++) progresso.marcar(i, 'certo');
    ecra.appendChild(progresso.el);
    ecra.appendChild(el('p', { class: 'subtitulo puzzle-dica', text: cenario.nome + ': arrasta cada coisa para o seu lugar!' }));

    const cena = el('div', { class: 'cen-cena' + (cenario.claro ? ' sombras-claras' : '') });
    cena.appendChild(el('img', { class: 'cen-fundo', src: cenario.url, alt: cenario.nome, draggable: 'false' }));
    const bandeja = el('div', { class: 'cen-bandeja' });
    ecra.appendChild(el('div', { class: 'cen-area' }, [cena, bandeja]));

    // Sombras dos objetos no cenário
    const objetos = cenario.objetos.map(o => {
      const lugar = el('span', { class: 'cen-lugar', 'aria-hidden': 'true', text: o.e });
      lugar.style.left = o.x + '%';
      lugar.style.top = o.y + '%';
      lugar.style.fontSize = o.t + 'cqw';
      lugar.style.setProperty('--sombra', nivel.sombra);
      cena.appendChild(lugar);
      return { ...o, lugar, colocado: false };
    });

    // Objetos para arrastar (baralhados, com os intrusos)
    const itens = C.baralhar(objetos.map(o => ({ e: o.e, objeto: o }))
      .concat((cenario.intrusos || []).map(e => ({ e, objeto: null }))));
    itens.forEach(item => {
      item.botao = el('div', { class: 'cen-item', role: 'button', 'aria-label': 'Arrastar ' + item.e, text: item.e });
      bandeja.appendChild(item.botao);
      ligarArrasto(item);
    });

    let terminado = false;

    function ligarArrasto(item) {
      const b = item.botao;
      let arr = null;

      b.addEventListener('pointerdown', e => {
        if (arr || terminado || item.usado) return;
        e.preventDefault();
        const largura = cena.clientWidth;
        const tam = item.objeto ? item.objeto.t * largura / 100 : 11 * largura / 100;
        const fantasma = el('div', { class: 'cen-fantasma', text: item.e });
        fantasma.style.fontSize = Math.max(40, tam) + 'px';
        document.body.appendChild(fantasma);
        arr = { id: e.pointerId, fantasma };
        posicionar(e);
        b.classList.add('a-arrastar');
        try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        C.som('toque');
      });

      function posicionar(e) {
        arr.x = e.clientX; arr.y = e.clientY;
        arr.fantasma.style.transform = 'translate(' + e.clientX + 'px,' + e.clientY + 'px) translate(-50%, -60%)';
      }

      b.addEventListener('pointermove', e => {
        if (!arr || e.pointerId !== arr.id) return;
        e.preventDefault();
        posicionar(e);
      });

      function soltar(e) {
        if (!arr || e.pointerId !== arr.id) return;
        const { fantasma, x, y } = arr;
        arr = null;
        b.classList.remove('a-arrastar');
        fantasma.remove();
        if (e.type === 'pointercancel') return;

        const r = cena.getBoundingClientRect();
        const dentro = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        if (!dentro) return; // largado fora do cenário: volta para a bandeja sem contar como erro

        const o = item.objeto;
        if (o) {
          const ox = r.left + o.x / 100 * r.width, oy = r.top + o.y / 100 * r.height;
          const tam = o.t / 100 * r.width;
          if (Math.hypot(x - ox, y - oy) < Math.max(34, tam * 0.7)) { colocar(item); return; }
        }
        // Lugar errado
        eventos.aoErrar();
        C.som('errado');
        b.classList.add('abanar');
        setTimeout(() => b.classList.remove('abanar'), 400);
        if (!o) App.mostrarAviso(item.e + ' não pertence a este cenário!');
      }
      b.addEventListener('pointerup', soltar);
      b.addEventListener('pointercancel', soltar);
    }

    function colocar(item) {
      item.usado = true;
      item.objeto.colocado = true;
      item.objeto.lugar.classList.add('colocado');
      item.botao.classList.add('usado');
      C.som('certo');
      if (objetos.every(o => o.colocado)) terminar();
    }

    function terminar() {
      terminado = true;
      // os intrusos que sobraram desaparecem
      itens.forEach(i => { if (!i.objeto) i.botao.classList.add('usado'); });
      C.confetis(40);
      setTimeout(() => {
        if (!cena.isConnected) return;
        const ultimo = indice === total - 1;
        cena.appendChild(el('div', { class: 'cen-feito' }, [
          el('div', { class: 'cen-feito-texto', text: 'Muito bem! ⭐' }),
          el('button', {
            class: 'btn-grande cor-verde',
            text: ultimo ? 'Terminar 🏁' : 'Próximo cenário ➡️',
            onclick: () => { C.som('toque'); eventos.aoTerminar(); }
          })
        ]));
      }, 700);
    }

    // Evita scroll do iOS enquanto se arrasta
    const bloquear = e => { if (e.target.closest && e.target.closest('.cen-item')) e.preventDefault(); };
    bandeja.addEventListener('touchmove', bloquear, { passive: false });

    return () => { document.querySelectorAll('.cen-fantasma').forEach(f => f.remove()); };
  }

  App.registarJogo({
    id: 'cenarios',
    categoria: 'puzzles',
    nome: 'Cada coisa no seu lugar',
    icone: '🏡',
    cor: 'verde',
    descricao: 'Arruma os cenários',
    iniciar
  });
})();
