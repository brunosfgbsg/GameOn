/* Jogo: Ler e ligar. Ler as palavras e ligar cada uma à sua imagem.
 * Arrastar o dedo da palavra até à imagem, ou tocar na palavra e depois na imagem.
 */
(function () {
  'use strict';
  const el = App.el;
  const C = Comum;
  const P = Portugues;
  const NS = 'http://www.w3.org/2000/svg';

  const RONDAS = 5;

  const NIVEIS = [
    { id: 'maiusculas', nome: 'MAIÚSCULAS', icone: '🔗', cor: 'verde', descricao: '3 palavras', tipo: 'maiusculas', pares: 3 },
    { id: 'minusculas', nome: 'minúsculas', icone: '🔗', cor: 'laranja', descricao: '3 palavras', tipo: 'minusculas', pares: 3 },
    { id: 'desafio', nome: 'Desafio', icone: '🏆', cor: 'roxo', descricao: '4 palavras compridas', tipo: 'misto', pares: 4, desafio: true }
  ];

  function palavrasDoNivel(nivel) {
    const tipos = nivel.tipo === 'misto' ? ['minusculas', 'maiusculas'] : [nivel.tipo];
    for (const t of tipos) {
      const letras = P.permitidas(t);
      let lista = P.PALAVRAS.filter(p => p.imagem && P.palavraPermitida(p.palavra, t, letras));
      if (nivel.desafio) {
        const compridas = lista.filter(p => p.palavra.length >= 5);
        if (compridas.length >= nivel.pares * 2) lista = compridas;
      }
      if (lista.length >= nivel.pares) return { lista, tipo: t };
    }
    return null;
  }

  function iniciar(ecra) {
    let limpar = null;

    function menu() {
      if (limpar) { limpar(); limpar = null; }
      C.escolherNivel(ecra, 'ligar-palavras', 'Lê as palavras e liga-as às imagens!', NIVEIS, jogar);
    }

    function jogar(nivel) {
      const dados = palavrasDoNivel(nivel);
      if (!dados) {
        P.semLetras(ecra, 'Com as letras escolhidas há poucas palavras com imagem para este jogo.', menu);
        return;
      }
      const tipo = dados.tipo;
      let porUsar = C.baralhar(dados.lista);

      let ronda = 0;
      let perfeitas = 0;
      let erros = 0;
      let feitos = 0;
      let pares = [];
      let escolhida = null;
      const ligacoes = []; // { palavra, imagem } já certas

      ecra.replaceChildren();
      const barra = C.barraProgresso(RONDAS);
      const colPalavras = el('div', { class: 'lg-coluna palavras' });
      const colImagens = el('div', { class: 'lg-coluna imagens' });
      const linhas = document.createElementNS(NS, 'svg');
      linhas.setAttribute('class', 'lg-linhas');
      const mesa = el('div', { class: 'lg-mesa' }, [colPalavras, colImagens]);
      mesa.appendChild(linhas);
      const mensagem = el('div', { class: 'mensagem', 'aria-live': 'polite' });
      ecra.appendChild(el('div', { class: 'jogo-ligar' }, [barra.el, mesa, mensagem]));

      function centroLado(b, lado) {
        const r = b.getBoundingClientRect();
        const m = mesa.getBoundingClientRect();
        return { x: (lado === 'direita' ? r.right : r.left) - m.left, y: r.top + r.height / 2 - m.top };
      }

      function linha(a, b, classe) {
        const l = document.createElementNS(NS, 'line');
        l.setAttribute('x1', a.x); l.setAttribute('y1', a.y);
        l.setAttribute('x2', b.x); l.setAttribute('y2', b.y);
        l.setAttribute('class', classe);
        return l;
      }

      function redesenharLinhas(extra) {
        const m = mesa.getBoundingClientRect();
        linhas.setAttribute('width', m.width);
        linhas.setAttribute('height', m.height);
        linhas.replaceChildren(...ligacoes.map(x => linha(centroLado(x.palavra, 'direita'), centroLado(x.imagem, 'esquerda'), 'lg-linha certa')));
        if (extra) linhas.appendChild(extra);
      }

      function novaRonda() {
        erros = 0;
        feitos = 0;
        escolhida = null;
        ligacoes.length = 0;
        mensagem.textContent = 'Liga cada palavra à sua imagem.';
        mensagem.className = 'mensagem';
        if (porUsar.length < nivel.pares) porUsar = C.baralhar(dados.lista);
        pares = porUsar.splice(0, nivel.pares);

        colPalavras.replaceChildren(...C.baralhar(pares).map(p => {
          const b = el('button', { class: 'lg-palavra', 'data-palavra': p.palavra, text: P.escrever(p.palavra, tipo) });
          prepararPalavra(b, p);
          return b;
        }));
        colImagens.replaceChildren(...C.baralhar(pares).map(p => el('button', {
          class: 'lg-imagem', 'data-palavra': p.palavra, 'aria-label': 'Imagem', text: p.imagem,
          onclick: e => { if (escolhida) tentar(escolhida.p, escolhida.b, e.currentTarget); }
        })));
        requestAnimationFrame(() => redesenharLinhas());
      }

      function marcarEscolhida(b, p) {
        colPalavras.querySelectorAll('.lg-palavra').forEach(x => x.classList.remove('escolhida'));
        escolhida = b ? { b, p } : null;
        if (b) b.classList.add('escolhida');
      }

      function tentar(p, bPalavra, bImagem) {
        if (!bImagem || bImagem.classList.contains('feita') || bPalavra.classList.contains('feita')) return;
        if (bImagem.dataset.palavra === p.palavra) {
          bPalavra.classList.add('feita');
          bImagem.classList.add('feita');
          ligacoes.push({ palavra: bPalavra, imagem: bImagem });
          marcarEscolhida(null);
          redesenharLinhas();
          C.som('certo');
          feitos++;
          mensagem.textContent = P.elogio();
          mensagem.className = 'mensagem certo';
          if (feitos === pares.length) rondaCompleta();
        } else {
          erros++;
          C.som('errado');
          [bPalavra, bImagem].forEach(x => { x.classList.remove('abanar'); void x.offsetWidth; x.classList.add('abanar'); });
          mensagem.textContent = 'Lê outra vez a palavra com atenção.';
          mensagem.className = 'mensagem errado';
          marcarEscolhida(null);
          redesenharLinhas();
        }
      }

      // Arrastar uma linha da palavra até à imagem (ou tocar)
      function prepararPalavra(b, p) {
        let inicio = null;
        b.addEventListener('pointerdown', e => {
          if (b.classList.contains('feita') || e.button > 0) return;
          inicio = { x: e.clientX, y: e.clientY, id: e.pointerId, arrastou: false };
          try { b.setPointerCapture(e.pointerId); } catch (err) { /* ignorar */ }
        });
        b.addEventListener('pointermove', e => {
          if (!inicio || e.pointerId !== inicio.id) return;
          if (!inicio.arrastou && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > 8) inicio.arrastou = true;
          if (!inicio.arrastou) return;
          const m = mesa.getBoundingClientRect();
          redesenharLinhas(linha(centroLado(b, 'direita'), { x: e.clientX - m.left, y: e.clientY - m.top }, 'lg-linha a-puxar'));
          colImagens.querySelectorAll('.lg-imagem').forEach(x => x.classList.remove('alvo'));
          const sob = document.elementFromPoint(e.clientX, e.clientY);
          const img = sob && sob.closest('.lg-imagem');
          if (img && !img.classList.contains('feita')) img.classList.add('alvo');
        });
        function fim(e, cancelado) {
          if (!inicio || e.pointerId !== inicio.id) return;
          const arrastou = inicio.arrastou;
          inicio = null;
          colImagens.querySelectorAll('.lg-imagem').forEach(x => x.classList.remove('alvo'));
          redesenharLinhas();
          if (cancelado) return;
          if (arrastou) {
            const sob = document.elementFromPoint(e.clientX, e.clientY);
            const img = sob && sob.closest('.lg-imagem');
            if (img) tentar(p, b, img);
          } else {
            C.som('toque');
            marcarEscolhida(escolhida && escolhida.b === b ? null : b, p);
          }
        }
        b.addEventListener('pointerup', e => fim(e, false));
        b.addEventListener('pointercancel', e => fim(e, true));
        b.addEventListener('click', e => { if (e.detail === 0) marcarEscolhida(b, p); });
      }

      function rondaCompleta() {
        if (erros === 0) perfeitas++;
        barra.marcar(ronda, erros === 0 ? 'certo' : 'meio');
        C.confetis(30);
        setTimeout(() => {
          ronda++;
          if (ronda >= RONDAS) terminar();
          else novaRonda();
        }, 1300);
      }

      function terminar() {
        if (limpar) { limpar(); limpar = null; }
        const estrelas = perfeitas >= 5 ? 3 : perfeitas >= 3 ? 2 : 1;
        C.guardar('ligar-palavras:' + nivel.id, estrelas);
        C.ecraFinal(ecra, {
          estrelas,
          mensagem: 'Ligaste tudo à primeira em ' + perfeitas + ' de ' + RONDAS + ' rondas.',
          aoRepetir: () => jogar(nivel),
          aoVoltar: menu
        });
      }

      const aoRedimensionar = () => redesenharLinhas();
      window.addEventListener('resize', aoRedimensionar);
      limpar = () => window.removeEventListener('resize', aoRedimensionar);

      novaRonda();
    }

    menu();
    return () => { if (limpar) limpar(); };
  }

  App.registarJogo({
    id: 'ligar-palavras',
    categoria: 'portugues',
    nome: 'Ler e ligar',
    icone: '🔗',
    cor: 'verde',
    descricao: 'Liga a palavra à imagem',
    iniciar
  });
})();
